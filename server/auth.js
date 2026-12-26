const mongoose = require("mongoose");
const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const argon2 = require("argon2");

const router = express.Router();

const AUTH_COOKIE_NAME = "fk_token";
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      default: "",
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["customer", "admin"],
      default: "customer",
    },
  },
  { timestamps: true }
);

const User = mongoose.models.User || mongoose.model("User", userSchema);

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is not configured");
  }
  return secret;
}

function isValidEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function hashPassword(plainPassword) {
  return argon2.hash(plainPassword, {
    type: argon2.argon2id,
    memoryCost: 19456, // 19 MiB (OWASP recommended baseline, safe on 512 MB free tier)
    timeCost: 2,
    parallelism: 1,
  });
}

async function verifyPassword(storedHash, plainPassword) {
  if (typeof storedHash !== "string" || !storedHash) {
    return { valid: false, needsRehash: false };
  }
  if (storedHash.startsWith("$argon2")) {
    const valid = await argon2.verify(storedHash, plainPassword);
    return { valid, needsRehash: false };
  }
  // Backward-compatible verification for legacy bcryptjs hashes
  const valid = await bcrypt.compare(plainPassword, storedHash);
  return { valid, needsRehash: valid };
}

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: TOKEN_TTL_MS,
    path: "/",
  };
}

function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions());
}

function clearAuthCookie(res) {
  const { maxAge: _omit, ...opts } = getCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, opts);
}

function serializeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role || "customer",
  };
}

function signAuthToken(user) {
  return jwt.sign(
    {
      userId: user._id.toString(),
      email: user.email,
      role: user.role || "customer",
    },
    getJwtSecret(),
    { expiresIn: "7d" }
  );
}

// Signup route (always forces role: "customer" server-side, never trusts client role)
router.post("/auth/signup", async (req, res) => {
  try {
    const rawEmail = req.body?.email;
    const password = req.body?.password;
    const name = typeof req.body?.name === "string" ? req.body.name.trim().slice(0, 80) : "";

    const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: "Valid email is required" });
    }
    if (typeof password !== "string" || password.length < 6) {
      return res
        .status(400)
        .json({ error: "Password must be at least 6 characters long" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ error: "User already exists" });
    }

    const hashedPassword = await hashPassword(password);
    const user = new User({ name, email, password: hashedPassword, role: "customer" });
    await user.save();

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    console.error("Signup error:", err);
    return res.status(500).json({ error: "Failed to register user" });
  }
});

// Login route (verifies Argon2id or legacy bcryptjs and auto-upgrades legacy hashes)
router.post("/auth/login", async (req, res) => {
  try {
    const rawEmail = req.body?.email;
    const password = req.body?.password;
    const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";

    if (!isValidEmail(email) || typeof password !== "string" || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const { valid, needsRehash } = await verifyPassword(user.password, password);
    if (!valid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    if (needsRehash) {
      user.password = await hashPassword(password);
      await user.save();
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.json({
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Failed to log in" });
  }
});

// Logout route (clears HttpOnly auth cookie)
router.post("/auth/logout", (req, res) => {
  clearAuthCookie(res);
  return res.json({ ok: true });
});

// JWT middleware: accepts Authorization Bearer token OR HttpOnly cookie
function authenticateJWT(req, res, next) {
  let token = "";
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7).trim();
  } else if (req.cookies && typeof req.cookies[AUTH_COOKIE_NAME] === "string") {
    token = req.cookies[AUTH_COOKIE_NAME].trim();
  }

  if (!token) {
    return res.status(401).json({ error: "Authorization token required" });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    req.user = {
      ...decoded,
      role: decoded.role || "customer",
    };
    return next();
  } catch {
    return res.status(403).json({ error: "Invalid or expired token" });
  }
}

// RBAC guard middleware: checks server-verified role on protected admin/privileged routes
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Authorization token required" });
    }
    const role = req.user.role || "customer";
    if (!allowedRoles.includes(role)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }
    return next();
  };
}

// Authenticated session profile
router.get("/auth/me", authenticateJWT, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    return res.json({ user: serializeUser(user) });
  } catch (err) {
    console.error("Auth profile error:", err);
    return res.status(500).json({ error: "Failed to fetch profile" });
  }
});

module.exports = {
  router,
  authenticateJWT,
  requireRole,
  User,
  AUTH_COOKIE_NAME,
};
