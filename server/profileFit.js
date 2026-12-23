const express = require("express");
const mongoose = require("mongoose");
const { authenticateJWT } = require("./auth");

const router = express.Router();

const fitProfileSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    heightCm: { type: Number, required: true, min: 100, max: 240, default: 174 },
    weightKg: { type: Number, required: true, min: 30, max: 220, default: 70 },
    shoulderWidthCm: { type: Number, required: true, min: 30, max: 70, default: 44 },
    waistCm: { type: Number, required: true, min: 55, max: 150, default: 82 },
    handWidthCm: { type: Number, required: true, min: 6, max: 13, default: 8.6 },
    roomWidthCm: { type: Number, required: true, min: 80, max: 600, default: 260 },
    shoeSizeUk: { type: Number, min: 3, max: 15, default: 9 },
    fitPreference: {
      type: String,
      enum: ["slim", "regular", "relaxed"],
      default: "regular",
    },
    unitSystem: {
      type: String,
      enum: ["metric", "imperial"],
      default: "metric",
    },
  },
  { timestamps: true }
);

const FitProfile =
  mongoose.models.FitProfile || mongoose.model("FitProfile", fitProfileSchema);

function clampNumber(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

// Get authenticated user's saved fit profile
router.get("/profile/fit", authenticateJWT, async (req, res) => {
  try {
    const profile = await FitProfile.findOne({ userId: String(req.user.userId) }).lean();
    return res.json({ success: true, data: profile || null });
  } catch (err) {
    console.error("Get fit profile error:", err);
    return res.status(500).json({ error: "Failed to load fit profile" });
  }
});

// Create or update user's fit profile
router.put("/profile/fit", authenticateJWT, async (req, res) => {
  try {
    const b = req.body || {};
    const fitPreference = ["slim", "regular", "relaxed"].includes(b.fitPreference)
      ? b.fitPreference
      : "regular";
    const unitSystem = ["metric", "imperial"].includes(b.unitSystem)
      ? b.unitSystem
      : "metric";

    const payload = {
      heightCm: clampNumber(b.heightCm, 100, 240, 174),
      weightKg: clampNumber(b.weightKg, 30, 220, 70),
      shoulderWidthCm: clampNumber(b.shoulderWidthCm, 30, 70, 44),
      waistCm: clampNumber(b.waistCm, 55, 150, 82),
      handWidthCm: clampNumber(b.handWidthCm, 6, 13, 8.6),
      roomWidthCm: clampNumber(b.roomWidthCm, 80, 600, 260),
      shoeSizeUk: clampNumber(b.shoeSizeUk, 3, 15, 9),
      fitPreference,
      unitSystem,
    };

    const profile = await FitProfile.findOneAndUpdate(
      { userId: String(req.user.userId) },
      { $set: payload },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );

    return res.json({ success: true, data: profile });
  } catch (err) {
    console.error("Save fit profile error:", err);
    return res.status(500).json({ error: "Failed to save fit profile" });
  }
});

// Clear user's saved fit profile
router.delete("/profile/fit", authenticateJWT, async (req, res) => {
  try {
    await FitProfile.findOneAndDelete({ userId: String(req.user.userId) });
    return res.json({ success: true });
  } catch (err) {
    console.error("Delete fit profile error:", err);
    return res.status(500).json({ error: "Failed to clear fit profile" });
  }
});

module.exports = { router, FitProfile };
