require("dotenv").config();

const http = require("http");
const dns = require("dns");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const compression = require("compression");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const { rateLimit } = require("express-rate-limit");
const { Server } = require("socket.io");

const { router: authRoutes } = require("./auth");
const { router: cartRoutes } = require("./cart");
const { router: orderRoutes } = require("./orders");
const { router: reviewRoutes } = require("./reviews");
const { router: groupCartRoutes } = require("./groupCart");
const { router: profileFitRoutes } = require("./profileFit");
const { router: siteFormRoutes } = require("./siteForms");
const { attachDynamicPricing, getActiveFestivalId, getFlashWindow } = require("./pricing");
const { initCache, getBackendName, cacheGet, cacheSet } = require("./cache");

const app = express();
const PORT = Number(process.env.PORT) || 8080;

// Required behind Render/reverse proxies so rate-limiter IP checks and Secure cookies work correctly
app.set("trust proxy", 1);

const allowedOrigins = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(",")
      .map((s) => s.trim().replace(/\/$/, ""))
      .filter(Boolean)
  : true;

// Security headers (cross-origin resource policy allows Vercel frontend to read Render API assets)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
// Brotli (when Accept-Encoding includes br) with gzip/deflate fallback
app.use(compression({ threshold: 1024 }));
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    exposedHeaders: ["X-Total-Count", "X-Page", "X-Limit", "X-Total-Pages", "X-Cache"],
  })
);
app.use(cookieParser());
app.use(express.json({ limit: "256kb" }));

// Express 5-safe NoSQL injection sanitizer: strip $-prefixed / dotted keys from request bodies
// and reject object-injected query operators (e.g. ?q[$ne]=1) with 400.
function stripUnsafeKeys(value) {
  if (Array.isArray(value)) {
    return value.map(stripUnsafeKeys);
  }
  if (value && typeof value === "object") {
    const clean = {};
    for (const key of Object.keys(value)) {
      if (key.startsWith("$") || key.includes(".") || key === "__proto__" || key === "constructor") {
        continue;
      }
      clean[key] = stripUnsafeKeys(value[key]);
    }
    return clean;
  }
  return value;
}

function hasUnsafeQueryOperators(obj) {
  if (!obj || typeof obj !== "object") return false;
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    // Express 5 uses simple query parsing, so ?q[$ne]=1 arrives as literal key "q[$ne]"
    if (key.startsWith("$") || key.includes(".") || key.includes("$") || /\[.*\]/.test(key)) {
      return true;
    }
    if (val && typeof val === "object" && !Array.isArray(val)) return true;
    if (Array.isArray(val) && val.some((item) => item && typeof item === "object")) return true;
  }
  return false;
}

app.use((req, res, next) => {
  if (req.body && typeof req.body === "object") {
    req.body = stripUnsafeKeys(req.body);
  }
  if (hasUnsafeQueryOperators(req.query)) {
    return res.status(400).json({ error: "Invalid query parameters" });
  }
  return next();
});

// Rate limiting: stricter on auth, moderate on writes, generous on general reads
const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: (req) => req.path === "/health",
  message: { error: "Too many requests. Please slow down and try again." },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many authentication attempts. Please wait 15 minutes and try again." },
});

const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: (req) =>
    req.method === "GET" ||
    req.method === "HEAD" ||
    req.method === "OPTIONS" ||
    req.path === "/auth/login" ||
    req.path === "/auth/signup",
  message: { error: "Too many write requests. Please try again shortly." },
});

app.use(generalLimiter);
app.use(["/auth/login", "/auth/signup"], authLimiter);
app.use(writeLimiter);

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
    cacheBackend: getBackendName(),
  });
});

app.use(authRoutes);
app.use(cartRoutes);
app.use(orderRoutes);
app.use(reviewRoutes);
app.use(groupCartRoutes);
app.use(profileFitRoutes);
app.use(siteFormRoutes);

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

const MAX_PAGE_LIMIT = 100;
const CATALOG_CACHE_TTL_SEC = 60;

function parsePagination(query = {}) {
  const hasPage = query.page !== undefined;
  const hasLimit = query.limit !== undefined;
  if (!hasPage && !hasLimit) return null;

  const rawPage = Number(query.page);
  const rawLimit = Number(query.limit);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isInteger(rawLimit) && rawLimit > 0
      ? Math.min(rawLimit, MAX_PAGE_LIMIT)
      : 12;
  return { page, limit, skip: (page - 1) * limit };
}

function sendPaginated(res, items, total, pagination, wantEnvelope) {
  if (pagination) {
    const totalPages = Math.max(1, Math.ceil(total / pagination.limit));
    res.set({
      "X-Total-Count": String(total),
      "X-Page": String(pagination.page),
      "X-Limit": String(pagination.limit),
      "X-Total-Pages": String(totalPages),
    });
    if (wantEnvelope) {
      return res.json({
        items,
        pagination: {
          page: pagination.page,
          limit: pagination.limit,
          total,
          totalPages,
          hasNext: pagination.page < totalPages,
          hasPrev: pagination.page > 1,
        },
      });
    }
  } else {
    res.set("X-Total-Count", String(total));
  }
  return res.json(items);
}

// List distinct product categories (cached)
app.get("/categories", async (req, res) => {
  try {
    const cacheKey = "categories:all";
    const cached = await cacheGet(cacheKey);
    if (cached) {
      res.set("X-Cache", "HIT");
      return res.json(cached);
    }

    const categories = (await Product.distinct("category")).filter(Boolean).sort();
    await cacheSet(cacheKey, categories, CATALOG_CACHE_TTL_SEC * 2);
    res.set("X-Cache", "MISS");
    return res.json(categories);
  } catch (err) {
    console.error("Error fetching categories:", err);
    return res.status(500).json({ error: "Failed to fetch categories" });
  }
});

// List products with optional search (?q=), category (?category=), and pagination (?page=&limit=)
app.get("/products", async (req, res) => {
  try {
    const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const festivalOverride = typeof req.query.festival === "string" ? req.query.festival.trim() : "";
    const pagination = parsePagination(req.query);
    const wantEnvelope = req.query.paginated === "true";

    const filter = {};
    if (category) filter.category = category;
    if (q) {
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ title: regex }, { brand: regex }, { category: regex }];
    }

    const cacheKey = `products:list:c=${category}|q=${q.toLowerCase()}|p=${pagination ? `${pagination.page}x${pagination.limit}` : "all"}`;
    let payload = await cacheGet(cacheKey);
    let cacheStatus = "HIT";
    if (!payload) {
      cacheStatus = "MISS";
      const total = await Product.countDocuments(filter);
      let cursor = Product.find(filter).sort({ createdAt: -1 }).lean();
      if (pagination) cursor = cursor.skip(pagination.skip).limit(pagination.limit);
      const rawProducts = await cursor;
      payload = { total, rawProducts };
      await cacheSet(cacheKey, payload, CATALOG_CACHE_TTL_SEC);
    }

    const nowMs = Date.now();
    const priced = payload.rawProducts.map((p) =>
      attachDynamicPricing(p, festivalOverride || undefined, nowMs)
    );
    res.set("X-Cache", cacheStatus);
    return sendPaginated(res, priced, payload.total, pagination, wantEnvelope);
  } catch (err) {
    console.error("Error fetching products:", err);
    return res.status(500).json({ error: "Failed to fetch products" });
  }
});

// Get products by category path (cached + optional pagination)
app.get("/products/category/:category", async (req, res) => {
  try {
    const category = req.params.category;
    const festivalOverride = typeof req.query.festival === "string" ? req.query.festival.trim() : "";
    const pagination = parsePagination(req.query);
    const wantEnvelope = req.query.paginated === "true";

    const cacheKey = `products:cat:${category}:p=${pagination ? `${pagination.page}x${pagination.limit}` : "all"}`;
    let payload = await cacheGet(cacheKey);
    let cacheStatus = "HIT";
    if (!payload) {
      cacheStatus = "MISS";
      const filter = { category };
      const total = await Product.countDocuments(filter);
      let cursor = Product.find(filter).sort({ createdAt: -1 }).lean();
      if (pagination) cursor = cursor.skip(pagination.skip).limit(pagination.limit);
      const rawProducts = await cursor;
      payload = { total, rawProducts };
      await cacheSet(cacheKey, payload, CATALOG_CACHE_TTL_SEC);
    }

    const nowMs = Date.now();
    const priced = payload.rawProducts.map((p) =>
      attachDynamicPricing(p, festivalOverride || undefined, nowMs)
    );
    res.set("X-Cache", cacheStatus);
    return sendPaginated(res, priced, payload.total, pagination, wantEnvelope);
  } catch (err) {
    console.error("Error fetching category products:", err);
    return res.status(500).json({ error: "Failed to fetch category products" });
  }
});

// Search products by path query (cached + optional pagination)
app.get("/products/search/:query", async (req, res) => {
  try {
    const query = req.params.query.trim();
    const festivalOverride = typeof req.query.festival === "string" ? req.query.festival.trim() : "";
    const pagination = parsePagination(req.query);
    const wantEnvelope = req.query.paginated === "true";

    const cacheKey = `products:search:${query.toLowerCase()}:p=${pagination ? `${pagination.page}x${pagination.limit}` : "all"}`;
    let payload = await cacheGet(cacheKey);
    let cacheStatus = "HIT";
    if (!payload) {
      cacheStatus = "MISS";
      const regex = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      const filter = {
        $or: [{ title: regex }, { description: regex }, { brand: regex }, { category: regex }],
      };
      const total = await Product.countDocuments(filter);
      let cursor = Product.find(filter).sort({ createdAt: -1 }).lean();
      if (pagination) cursor = cursor.skip(pagination.skip).limit(pagination.limit);
      const rawProducts = await cursor;
      payload = { total, rawProducts };
      await cacheSet(cacheKey, payload, CATALOG_CACHE_TTL_SEC);
    }

    const nowMs = Date.now();
    const priced = payload.rawProducts.map((p) =>
      attachDynamicPricing(p, festivalOverride || undefined, nowMs)
    );
    res.set("X-Cache", cacheStatus);
    return sendPaginated(res, priced, payload.total, pagination, wantEnvelope);
  } catch (err) {
    console.error("Error searching products:", err);
    return res.status(500).json({ error: "Failed to search products" });
  }
});

// Get single product by ID (cached)
app.get("/product/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid product ID" });
    }

    const cacheKey = `product:${req.params.id}`;
    let product = await cacheGet(cacheKey);
    let cacheStatus = "HIT";
    if (!product) {
      cacheStatus = "MISS";
      product = await Product.findById(req.params.id).lean();
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      await cacheSet(cacheKey, product, CATALOG_CACHE_TTL_SEC);
    }

    res.set("X-Cache", cacheStatus);
    return res.json(
      attachDynamicPricing(product, typeof req.query.festival === "string" ? req.query.festival : undefined)
    );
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
  if (process.env.NODE_ENV === "production" && process.env.JWT_SECRET.length < 24) {
    console.warn("Security warning: JWT_SECRET is shorter than 24 characters — use a longer random secret in production.");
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
  await initCache();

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
