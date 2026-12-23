const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");
const { authenticateJWT, User } = require("./auth");

const router = express.Router();

const groupSessionSchema = new mongoose.Schema(
  {
    inviteCode: { type: String, required: true, unique: true, uppercase: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    hostId: { type: String, required: true, index: true },
    hostName: { type: String, required: true, trim: true },
    defaultPermissions: {
      canAdd: { type: Boolean, default: true },
      canRemove: { type: Boolean, default: false },
      canDelete: { type: Boolean, default: false },
    },
    isActive: { type: Boolean, default: true },
    members: [
      {
        userId: { type: String, required: true },
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, trim: true },
        role: { type: String, enum: ["host", "member"], default: "member" },
        permissions: {
          canAdd: { type: Boolean, default: true },
          canRemove: { type: Boolean, default: false },
          canDelete: { type: Boolean, default: false },
        },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
    items: [
      {
        productId: { type: String, required: true },
        title: { type: String, required: true },
        thumbnail: { type: String, default: "" },
        price: { type: Number, required: true, min: 0 },
        discountPercentage: { type: Number, default: 0, min: 0, max: 100 },
        category: { type: String, default: "" },
        quantity: { type: Number, required: true, min: 1, default: 1 },
        addedByUserId: { type: String, required: true },
        addedByName: { type: String, required: true },
        addedAt: { type: Date, default: Date.now },
      },
    ],
    activityLog: [
      {
        actorName: { type: String, required: true },
        action: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

const GroupSession =
  mongoose.models.GroupSession || mongoose.model("GroupSession", groupSessionSchema);

function generateInviteCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return `GRP-${code}`;
}

function pushActivity(session, actorName, action) {
  session.activityLog.unshift({ actorName, action, createdAt: new Date() });
  if (session.activityLog.length > 40) {
    session.activityLog = session.activityLog.slice(0, 40);
  }
}

function broadcastGroup(req, session, eventMessage) {
  const io = req.app.get("io");
  if (!io || !session) return;
  const room = `group:${session.inviteCode.toUpperCase()}`;
  const payload = typeof session.toObject === "function" ? session.toObject() : session;
  io.to(room).emit("group:updated", payload);
  if (eventMessage) {
    io.to(room).emit("group:event", { message: eventMessage, at: Date.now() });
  }
}

async function resolveUserInfo(reqUser) {
  const doc = await User.findById(reqUser.userId).select("name email").lean();
  const email = doc?.email || reqUser.email || "";
  const name = (doc?.name && doc.name.trim()) || (email ? email.split("@")[0] : "Shopper");
  return { userId: String(reqUser.userId), name, email };
}

function getMemberAndRole(session, userId) {
  const member = session.members.find((m) => String(m.userId) === String(userId));
  const isHost = String(session.hostId) === String(userId);
  return { member, isHost };
}

// Create a new Group Shopping session (User 1 becomes Host)
router.post("/group/sessions", authenticateJWT, async (req, res) => {
  try {
    const actor = await resolveUserInfo(req.user);
    const title = String(req.body?.title || `${actor.name}'s Group Cart`).trim().slice(0, 80);
    const defaultPermissions = {
      canAdd: req.body?.defaultPermissions?.canAdd !== false,
      canRemove: Boolean(req.body?.defaultPermissions?.canRemove),
      canDelete: Boolean(req.body?.defaultPermissions?.canDelete),
    };

    let inviteCode = generateInviteCode();
    for (let attempt = 0; attempt < 5; attempt++) {
      const exists = await GroupSession.exists({ inviteCode });
      if (!exists) break;
      inviteCode = generateInviteCode();
    }

    const session = await GroupSession.create({
      inviteCode,
      title,
      hostId: actor.userId,
      hostName: actor.name,
      defaultPermissions,
      members: [
        {
          userId: actor.userId,
          name: actor.name,
          email: actor.email,
          role: "host",
          permissions: { canAdd: true, canRemove: true, canDelete: true },
        },
      ],
      items: [],
      activityLog: [{ actorName: actor.name, action: `created "${title}"`, createdAt: new Date() }],
    });

    return res.status(201).json({
      success: true,
      data: session,
      invitePath: `/group/${session.inviteCode}`,
    });
  } catch (err) {
    console.error("Create group session error:", err);
    return res.status(500).json({ error: "Failed to create group shopping room" });
  }
});

// List active sessions the current user hosts or joined
router.get("/group/sessions/mine", authenticateJWT, async (req, res) => {
  try {
    const userId = String(req.user.userId);
    const sessions = await GroupSession.find({
      isActive: true,
      $or: [{ hostId: userId }, { "members.userId": userId }],
    })
      .sort({ updatedAt: -1 })
      .lean();
    return res.json({ success: true, data: sessions });
  } catch (err) {
    console.error("List group sessions error:", err);
    return res.status(500).json({ error: "Failed to load group rooms" });
  }
});

// Get session details by invite code
router.get("/group/sessions/:code", authenticateJWT, async (req, res) => {
  try {
    const code = String(req.params.code || "").trim().toUpperCase();
    const session = await GroupSession.findOne({ inviteCode: code, isActive: true });
    if (!session) {
      return res.status(404).json({ error: "Group shopping room not found or ended" });
    }
    const { member, isHost } = getMemberAndRole(session, req.user.userId);
    return res.json({
      success: true,
      data: session,
      isMember: Boolean(member),
      isHost,
    });
  } catch (err) {
    console.error("Get group session error:", err);
    return res.status(500).json({ error: "Failed to fetch group room" });
  }
});

// Join a session via invite code / link (User 2)
router.post("/group/sessions/:code/join", authenticateJWT, async (req, res) => {
  try {
    const code = String(req.params.code || "").trim().toUpperCase();
    const session = await GroupSession.findOne({ inviteCode: code, isActive: true });
    if (!session) {
      return res.status(404).json({ error: "Invite link is invalid or room has ended" });
    }

    const actor = await resolveUserInfo(req.user);
    const { member } = getMemberAndRole(session, actor.userId);

    if (!member) {
      session.members.push({
        userId: actor.userId,
        name: actor.name,
        email: actor.email,
        role: "member",
        permissions: {
          canAdd: session.defaultPermissions?.canAdd !== false,
          canRemove: Boolean(session.defaultPermissions?.canRemove),
          canDelete: Boolean(session.defaultPermissions?.canDelete),
        },
        joinedAt: new Date(),
      });
      pushActivity(session, actor.name, "joined via invite link");
      await session.save();
      broadcastGroup(req, session, `${actor.name} joined the group cart!`);
    }

    return res.json({ success: true, data: session });
  } catch (err) {
    console.error("Join group session error:", err);
    return res.status(500).json({ error: "Failed to join group room" });
  }
});

// Update member permissions (Add / Remove / Delete) — HOST (User 1) ONLY
router.patch(
  "/group/sessions/:code/members/:memberUserId/permissions",
  authenticateJWT,
  async (req, res) => {
    try {
      const code = String(req.params.code || "").trim().toUpperCase();
      const targetUserId = String(req.params.memberUserId);
      const session = await GroupSession.findOne({ inviteCode: code, isActive: true });
      if (!session) {
        return res.status(404).json({ error: "Group room not found" });
      }

      const { isHost } = getMemberAndRole(session, req.user.userId);
      if (!isHost) {
        return res.status(403).json({ error: "Only the room host can change permissions" });
      }

      if (String(session.hostId) === targetUserId) {
        return res.status(400).json({ error: "Host permissions cannot be restricted" });
      }

      const targetMember = session.members.find((m) => String(m.userId) === targetUserId);
      if (!targetMember) {
        return res.status(404).json({ error: "Member not found in this room" });
      }

      const changes = [];
      for (const key of ["canAdd", "canRemove", "canDelete"]) {
        if (typeof req.body?.[key] === "boolean") {
          targetMember.permissions[key] = req.body[key];
          const label = key === "canAdd" ? "Add" : key === "canRemove" ? "Remove" : "Delete";
          changes.push(`${label}: ${req.body[key] ? "ON" : "OFF"}`);
        }
      }

      const actor = await resolveUserInfo(req.user);
      if (changes.length > 0) {
        pushActivity(session, actor.name, `set ${targetMember.name} (${changes.join(", ")})`);
      }
      await session.save();
      broadcastGroup(req, session, `Permissions updated for ${targetMember.name}`);

      return res.json({ success: true, data: session });
    } catch (err) {
      console.error("Update permissions error:", err);
      return res.status(500).json({ error: "Failed to update permissions" });
    }
  }
);

// Kick / remove a member from the room — HOST ONLY
router.delete(
  "/group/sessions/:code/members/:memberUserId",
  authenticateJWT,
  async (req, res) => {
    try {
      const code = String(req.params.code || "").trim().toUpperCase();
      const targetUserId = String(req.params.memberUserId);
      const session = await GroupSession.findOne({ inviteCode: code, isActive: true });
      if (!session) {
        return res.status(404).json({ error: "Group room not found" });
      }

      const { isHost } = getMemberAndRole(session, req.user.userId);
      if (!isHost) {
        return res.status(403).json({ error: "Only the room host can remove members" });
      }
      if (String(session.hostId) === targetUserId) {
        return res.status(400).json({ error: "Host cannot remove themselves" });
      }

      const idx = session.members.findIndex((m) => String(m.userId) === targetUserId);
      if (idx === -1) {
        return res.status(404).json({ error: "Member not found" });
      }

      const removedName = session.members[idx].name;
      session.members.splice(idx, 1);
      const actor = await resolveUserInfo(req.user);
      pushActivity(session, actor.name, `removed ${removedName} from room`);
      await session.save();
      broadcastGroup(req, session, `${removedName} was removed from the group`);

      return res.json({ success: true, data: session });
    } catch (err) {
      console.error("Remove member error:", err);
      return res.status(500).json({ error: "Failed to remove member" });
    }
  }
);

// Add item to group cart — requires HOST or canAdd permission
router.post("/group/sessions/:code/items", authenticateJWT, async (req, res) => {
  try {
    const code = String(req.params.code || "").trim().toUpperCase();
    const session = await GroupSession.findOne({ inviteCode: code, isActive: true });
    if (!session) {
      return res.status(404).json({ error: "Group room not found" });
    }

    const { member, isHost } = getMemberAndRole(session, req.user.userId);
    if (!member) {
      return res.status(403).json({ error: "Join the room via invite link first" });
    }
    if (!isHost && !member.permissions?.canAdd) {
      return res.status(403).json({ error: "Host has not granted you Add permission" });
    }

    const productId = String(req.body?.productId || "").trim();
    const qty = Math.max(1, Math.min(99, Number(req.body?.quantity) || 1));

    const Product = mongoose.models.Product;
    if (!Product || !mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ error: "Invalid product ID" });
    }

    const product = await Product.findById(productId).lean();
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    const actor = await resolveUserInfo(req.user);
    const existing = session.items.find((i) => String(i.productId) === productId);
    if (existing) {
      existing.quantity = Math.min(99, existing.quantity + qty);
      pushActivity(session, actor.name, `increased ${product.title} qty to ${existing.quantity}`);
    } else {
      session.items.push({
        productId: String(product._id),
        title: product.title,
        thumbnail: product.thumbnail || "",
        price: Number(product.price) || 0,
        discountPercentage: Number(product.discountPercentage) || 0,
        category: product.category || "",
        quantity: qty,
        addedByUserId: actor.userId,
        addedByName: actor.name,
        addedAt: new Date(),
      });
      pushActivity(session, actor.name, `added ${product.title}`);
    }

    await session.save();
    broadcastGroup(req, session, `${actor.name} added ${product.title}`);
    return res.status(201).json({ success: true, data: session });
  } catch (err) {
    console.error("Add group item error:", err);
    return res.status(500).json({ error: "Failed to add item to group cart" });
  }
});

// Update item quantity — increasing requires canAdd; decreasing/removing requires canRemove
router.patch("/group/sessions/:code/items/:productId", authenticateJWT, async (req, res) => {
  try {
    const code = String(req.params.code || "").trim().toUpperCase();
    const productId = String(req.params.productId);
    const nextQty = Number(req.body?.quantity);

    if (!Number.isInteger(nextQty) || nextQty < 0 || nextQty > 99) {
      return res.status(400).json({ error: "Quantity must be an integer between 0 and 99" });
    }

    const session = await GroupSession.findOne({ inviteCode: code, isActive: true });
    if (!session) {
      return res.status(404).json({ error: "Group room not found" });
    }

    const { member, isHost } = getMemberAndRole(session, req.user.userId);
    if (!member) {
      return res.status(403).json({ error: "Join the room first" });
    }

    const idx = session.items.findIndex((i) => String(i.productId) === productId);
    if (idx === -1) {
      return res.status(404).json({ error: "Item not found in group cart" });
    }

    const current = session.items[idx];
    const actor = await resolveUserInfo(req.user);

    if (nextQty === 0) {
      if (!isHost && !member.permissions?.canRemove && !member.permissions?.canDelete) {
        return res.status(403).json({ error: "Host has not granted you Remove/Delete permission" });
      }
      const title = current.title;
      session.items.splice(idx, 1);
      pushActivity(session, actor.name, `removed ${title}`);
      await session.save();
      broadcastGroup(req, session, `${actor.name} removed ${title}`);
      return res.json({ success: true, data: session });
    }

    if (nextQty > current.quantity && !isHost && !member.permissions?.canAdd) {
      return res.status(403).json({ error: "Host has not granted you Add permission" });
    }
    if (nextQty < current.quantity && !isHost && !member.permissions?.canRemove) {
      return res.status(403).json({ error: "Host has not granted you Remove permission" });
    }

    current.quantity = nextQty;
    pushActivity(session, actor.name, `updated ${current.title} qty to ${nextQty}`);
    await session.save();
    broadcastGroup(req, session, `${actor.name} updated ${current.title} quantity`);
    return res.json({ success: true, data: session });
  } catch (err) {
    console.error("Update group item error:", err);
    return res.status(500).json({ error: "Failed to update group item" });
  }
});

// Remove single item — requires HOST, canRemove, or canDelete
router.delete("/group/sessions/:code/items/:productId", authenticateJWT, async (req, res) => {
  try {
    const code = String(req.params.code || "").trim().toUpperCase();
    const productId = String(req.params.productId);
    const session = await GroupSession.findOne({ inviteCode: code, isActive: true });
    if (!session) {
      return res.status(404).json({ error: "Group room not found" });
    }

    const { member, isHost } = getMemberAndRole(session, req.user.userId);
    if (!member) {
      return res.status(403).json({ error: "Join the room first" });
    }
    if (!isHost && !member.permissions?.canRemove && !member.permissions?.canDelete) {
      return res.status(403).json({ error: "Host has not granted you Remove permission" });
    }

    const idx = session.items.findIndex((i) => String(i.productId) === productId);
    if (idx === -1) {
      return res.status(404).json({ error: "Item not found in group cart" });
    }

    const removedTitle = session.items[idx].title;
    session.items.splice(idx, 1);
    const actor = await resolveUserInfo(req.user);
    pushActivity(session, actor.name, `removed ${removedTitle}`);
    await session.save();
    broadcastGroup(req, session, `${actor.name} removed ${removedTitle}`);

    return res.json({ success: true, data: session });
  } catch (err) {
    console.error("Delete group item error:", err);
    return res.status(500).json({ error: "Failed to remove item" });
  }
});

// Delete / Clear entire group cart — strictly requires HOST or canDelete permission
router.delete("/group/sessions/:code/items", authenticateJWT, async (req, res) => {
  try {
    const code = String(req.params.code || "").trim().toUpperCase();
    const session = await GroupSession.findOne({ inviteCode: code, isActive: true });
    if (!session) {
      return res.status(404).json({ error: "Group room not found" });
    }

    const { member, isHost } = getMemberAndRole(session, req.user.userId);
    if (!member) {
      return res.status(403).json({ error: "Join the room first" });
    }
    if (!isHost && !member.permissions?.canDelete) {
      return res.status(403).json({ error: "Host has not granted you Delete permission" });
    }

    const actor = await resolveUserInfo(req.user);
    session.items = [];
    pushActivity(session, actor.name, "cleared the entire shared cart");
    await session.save();
    broadcastGroup(req, session, `${actor.name} cleared the shared cart`);

    return res.json({ success: true, data: session });
  } catch (err) {
    console.error("Clear group cart error:", err);
    return res.status(500).json({ error: "Failed to clear group cart" });
  }
});

// End / delete a group room — HOST ONLY
router.delete("/group/sessions/:code", authenticateJWT, async (req, res) => {
  try {
    const code = String(req.params.code || "").trim().toUpperCase();
    const session = await GroupSession.findOne({ inviteCode: code });
    if (!session) {
      return res.status(404).json({ error: "Group room not found" });
    }
    const { isHost } = getMemberAndRole(session, req.user.userId);
    if (!isHost) {
      return res.status(403).json({ error: "Only the room host can end this session" });
    }

    session.isActive = false;
    await session.save();
    const io = req.app.get("io");
    if (io) {
      io.to(`group:${code}`).emit("group:ended", { inviteCode: code });
    }
    return res.json({ success: true });
  } catch (err) {
    console.error("End group room error:", err);
    return res.status(500).json({ error: "Failed to end group room" });
  }
});

module.exports = { router, GroupSession };
