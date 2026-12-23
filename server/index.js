require("dotenv").config();

const http = require("http");
const dns = require("dns");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const { Server } = require("socket.io");

const { router: authRoutes } = require("./auth");
const { router: cartRoutes } = require("./cart");
const { router: orderRoutes } = require("./orders");
const { router: reviewRoutes } = require("./reviews");
const { router: groupCartRoutes } = require("./groupCart");
const { router: profileFitRoutes } = require("./profileFit");
const { attachDynamicPricing, getActiveFestivalId, getFlashWindow } = require("./pricing");

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const allowedOrigins = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(",")
      .map((s) => s.trim().replace(/\/$/, ""))
      .filter(Boolean)
  : true;

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json());

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    discountPercentage: { type: Number, default: 0, min: 0, max: 100 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    stock: { type: Number, default: 0, min: 0 },
    brand: { type: String, default: "" },
    category: { type: String, default: "" },
    thumbnail: { type: String, default: "" },
    images: { type: [String], default: [] },
  },
  { timestamps: true }
);

const Product = mongoose.models.Product || mongoose.model("Product", productSchema);

app.get("/health", (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    ok: dbReady,
    service: "flipkart-mern-server",
    dbState: mongoose.connection.readyState,
  });
});

app.use(authRoutes);
app.use(cartRoutes);
app.use(orderRoutes);
app.use(reviewRoutes);
app.use(groupCartRoutes);
app.use(profileFitRoutes);

// Live server-authoritative sale & flash-window status
app.get("/pricing/status", (req, res) => {
  const nowMs = Date.now();
  return res.json({
    ok: true,
    serverTimeMs: nowMs,
    festivalId: getActiveFestivalId(nowMs),
    flash: getFlashWindow(nowMs),
  });
});

// List distinct product categories
app.get("/categories", async (req, res) => {
  try {
    const categories = await Product.distinct("category");
    return res.json(categories.filter(Boolean).sort());
  } catch (err) {
    console.error("Error fetching categories:", err);
    return res.status(500).json({ error: "Failed to fetch categories" });
  }
});

// List products with optional search (?q=) and category (?category=) filters
app.get("/products", async (req, res) => {
  try {
    const filter = {};
    if (typeof req.query.category === "string" && req.query.category.trim()) {
      filter.category = req.query.category.trim();
    }
    if (typeof req.query.q === "string" && req.query.q.trim()) {
      const regex = new RegExp(req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ title: regex }, { brand: regex }, { category: regex }];
    }

    const products = await Product.find(filter).sort({ createdAt: -1 });
    const nowMs = Date.now();
    const festivalOverride = typeof req.query.festival === "string" ? req.query.festival : undefined;
    return res.json(products.map((p) => attachDynamicPricing(p, festivalOverride, nowMs)));
  } catch (err) {
    console.error("Error fetching products:", err);
    return res.status(500).json({ error: "Failed to fetch products" });
  }
});

// Get products by category path
app.get("/products/category/:category", async (req, res) => {
  try {
    const products = await Product.find({ category: req.params.category }).sort({ createdAt: -1 });
    const nowMs = Date.now();
    const festivalOverride = typeof req.query.festival === "string" ? req.query.festival : undefined;
    return res.json(products.map((p) => attachDynamicPricing(p, festivalOverride, nowMs)));
  } catch (err) {
    console.error("Error fetching category products:", err);
    return res.status(500).json({ error: "Failed to fetch category products" });
  }
});

// Search products by path query
app.get("/products/search/:query", async (req, res) => {
  try {
    const regex = new RegExp(req.params.query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const products = await Product.find({
      $or: [{ title: regex }, { description: regex }, { brand: regex }, { category: regex }],
    }).sort({ createdAt: -1 });
    const nowMs = Date.now();
    const festivalOverride = typeof req.query.festival === "string" ? req.query.festival : undefined;
    return res.json(products.map((p) => attachDynamicPricing(p, festivalOverride, nowMs)));
  } catch (err) {
    console.error("Error searching products:", err);
    return res.status(500).json({ error: "Failed to search products" });
  }
});

// Get single product by ID
app.get("/product/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid product ID" });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }
    return res.json(attachDynamicPricing(product, typeof req.query.festival === "string" ? req.query.festival : undefined));
  } catch (err) {
    console.error("Error fetching product:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
});

async function startServer() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI is missing. Copy .env.example to .env and configure it.");
  }
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing. Copy .env.example to .env and configure it.");
  }

  // On some Windows setups, Node's c-ares DNS defaults to 127.0.0.1 and refuses SRV lookups.
  const currentDns = dns.getServers();
  if (
    mongoUri.startsWith("mongodb+srv://") &&
    currentDns.length > 0 &&
    currentDns.every((s) => s === "127.0.0.1" || s === "::1")
  ) {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  }

  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB");

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  app.set("io", io);

  const emitPresence = (room) => {
    const size = io.sockets.adapter.rooms.get(room)?.size || 0;
    io.to(room).emit("group:presence", { onlineCount: size });
  };

  io.on("connection", (socket) => {
    socket.on("group:join-room", ({ inviteCode } = {}) => {
      if (typeof inviteCode !== "string" || !inviteCode.trim()) return;
      const room = `group:${inviteCode.trim().toUpperCase()}`;
      socket.join(room);
      socket.data.groupRooms = socket.data.groupRooms || new Set();
      socket.data.groupRooms.add(room);
      emitPresence(room);
    });

    socket.on("group:leave-room", ({ inviteCode } = {}) => {
      if (typeof inviteCode !== "string" || !inviteCode.trim()) return;
      const room = `group:${inviteCode.trim().toUpperCase()}`;
      socket.leave(room);
      socket.data.groupRooms?.delete(room);
      emitPresence(room);
    });

    socket.on("disconnect", () => {
      if (!socket.data.groupRooms) return;
      for (const room of socket.data.groupRooms) {
        emitPresence(room);
      }
    });
  });

  server.listen(PORT, () => {
    console.log(`Server + Socket.IO running on http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error("Startup failed:", err.message);
    process.exit(1);
  });
}

module.exports = { app, Product, startServer };
