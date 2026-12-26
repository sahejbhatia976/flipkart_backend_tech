const express = require("express");
const mongoose = require("mongoose");
const crypto = require("crypto");

const router = express.Router();

const sellerApplicationSchema = new mongoose.Schema(
  {
    referenceId: { type: String, required: true, unique: true, index: true },
    storeName: { type: String, required: true, trim: true, maxlength: 100 },
    ownerName: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    category: { type: String, required: true, trim: true, maxlength: 50 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    gstin: { type: String, default: "", trim: true, uppercase: true, maxlength: 20 },
    businessNote: { type: String, default: "", trim: true, maxlength: 600 },
    status: { type: String, enum: ["received", "reviewing", "approved"], default: "received" },
  },
  { timestamps: true }
);

const supportTicketSchema = new mongoose.Schema(
  {
    ticketId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
    orderId: { type: String, default: "", trim: true, maxlength: 64 },
    topic: { type: String, required: true, trim: true, maxlength: 60 },
    message: { type: String, required: true, trim: true, maxlength: 1500 },
    status: { type: String, enum: ["open", "in_progress", "resolved"], default: "open" },
  },
  { timestamps: true }
);

const SellerApplication =
  mongoose.models.SellerApplication || mongoose.model("SellerApplication", sellerApplicationSchema);
const SupportTicket =
  mongoose.models.SupportTicket || mongoose.model("SupportTicket", supportTicketSchema);

function isValidEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function makeCode(prefix) {
  return `${prefix}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

// POST /seller/applications — Persist a new Become a Seller onboarding application
router.post("/seller/applications", async (req, res) => {
  try {
    const storeName = typeof req.body?.storeName === "string" ? req.body.storeName.trim() : "";
    const ownerName = typeof req.body?.ownerName === "string" ? req.body.ownerName.trim() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
    const category = typeof req.body?.category === "string" ? req.body.category.trim() : "";
    const city = typeof req.body?.city === "string" ? req.body.city.trim() : "";
    const gstin = typeof req.body?.gstin === "string" ? req.body.gstin.trim().toUpperCase() : "";
    const businessNote =
      typeof req.body?.businessNote === "string" ? req.body.businessNote.trim() : "";

    if (storeName.length < 2) {
      return res.status(400).json({ error: "Store name is required (min 2 characters)." });
    }
    if (ownerName.length < 2) {
      return res.status(400).json({ error: "Owner name is required." });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (!/^[+\d\s-]{8,16}$/.test(phone)) {
      return res.status(400).json({ error: "Please enter a valid contact phone number." });
    }
    if (!category) {
      return res.status(400).json({ error: "Please select a primary product category." });
    }
    if (city.length < 2) {
      return res.status(400).json({ error: "Please enter your business city." });
    }

    const referenceId = makeCode("SLR");
    const appDoc = await SellerApplication.create({
      referenceId,
      storeName: storeName.slice(0, 100),
      ownerName: ownerName.slice(0, 80),
      email,
      phone: phone.slice(0, 20),
      category: category.slice(0, 50),
      city: city.slice(0, 80),
      gstin: gstin.slice(0, 20),
      businessNote: businessNote.slice(0, 600),
    });

    return res.status(201).json({
      success: true,
      application: {
        referenceId: appDoc.referenceId,
        storeName: appDoc.storeName,
        status: appDoc.status,
        createdAt: appDoc.createdAt,
      },
    });
  } catch (err) {
    console.error("Seller application error:", err);
    return res.status(500).json({ error: "Could not submit seller application right now." });
  }
});

// POST /support/tickets — Persist a 24/7 Customer Support / Contact Us ticket
router.post("/support/tickets", async (req, res) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const orderId = typeof req.body?.orderId === "string" ? req.body.orderId.trim() : "";
    const topic = typeof req.body?.topic === "string" ? req.body.topic.trim() : "General Query";
    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";

    if (name.length < 2) {
      return res.status(400).json({ error: "Please enter your full name." });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (message.length < 10) {
      return res.status(400).json({ error: "Please share at least 10 characters about your issue." });
    }

    const ticketId = makeCode("SUP");
    const ticket = await SupportTicket.create({
      ticketId,
      name: name.slice(0, 80),
      email,
      orderId: orderId.slice(0, 64),
      topic: topic.slice(0, 60),
      message: message.slice(0, 1500),
    });

    return res.status(201).json({
      success: true,
      ticket: {
        ticketId: ticket.ticketId,
        topic: ticket.topic,
        status: ticket.status,
        createdAt: ticket.createdAt,
      },
    });
  } catch (err) {
    console.error("Support ticket error:", err);
    return res.status(500).json({ error: "Could not create support ticket right now." });
  }
});

module.exports = { router, SellerApplication, SupportTicket };
