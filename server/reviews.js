const mongoose = require("mongoose");
const express = require("express");
const { authenticateJWT, User } = require("./auth");
const { Order } = require("./orders");
const { cacheClearProducts } = require("./cache");

const router = express.Router();

const reviewSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    userName: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, default: "", trim: true, maxlength: 120 },
    comment: { type: String, required: true, trim: true, maxlength: 1500 },
    verifiedPurchase: { type: Boolean, default: false },
    helpfulCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

reviewSchema.index({ productId: 1, userId: 1 }, { unique: true });

const Review = mongoose.models.Review || mongoose.model("Review", reviewSchema);

async function computeSummaryAndSync(productId, syncProductRating = false) {
  const reviews = await Review.find({ productId }).sort({ createdAt: -1 }).lean();
  const totalReviews = reviews.length;
  const ratingBreakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  let sum = 0;
  for (const r of reviews) {
    const bucket = Math.min(5, Math.max(1, Math.round(r.rating)));
    ratingBreakdown[bucket] += 1;
    sum += r.rating;
  }

  const averageRating = totalReviews > 0 ? Number((sum / totalReviews).toFixed(1)) : 0;

  if (syncProductRating && totalReviews > 0 && mongoose.isValidObjectId(productId)) {
    const Product = mongoose.models.Product;
    if (Product) {
      await Product.findByIdAndUpdate(productId, { $set: { rating: averageRating } });
      await cacheClearProducts();
    }
  }

  return {
    reviews,
    summary: {
      totalReviews,
      averageRating,
      ratingBreakdown,
    },
  };
}

// Get all reviews and rating breakdown for a product
router.get("/products/:id/reviews", async (req, res) => {
  try {
    const productId = req.params.id;
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ error: "Invalid product ID" });
    }
    const data = await computeSummaryAndSync(productId, false);
    return res.json({ success: true, data });
  } catch (err) {
    console.error("Error fetching reviews:", err);
    return res.status(500).json({ error: "Failed to load reviews" });
  }
});

// Create or update the authenticated user's review for a product
router.post("/products/:id/reviews", authenticateJWT, async (req, res) => {
  try {
    const productId = req.params.id;
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ error: "Invalid product ID" });
    }

    const Product = mongoose.models.Product;
    if (Product) {
      const exists = await Product.exists({ _id: productId });
      if (!exists) {
        return res.status(404).json({ error: "Product not found" });
      }
    }

    const rating = Number(req.body.rating);
    const title = String(req.body.title || "").trim().slice(0, 120);
    const comment = String(req.body.comment || "").trim().slice(0, 1500);

    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: "Please select a rating between 1 and 5 stars" });
    }
    if (comment.length < 5) {
      return res.status(400).json({ error: "Review comment must be at least 5 characters" });
    }

    const userId = String(req.user.userId);
    const userDoc = await User.findById(userId).select("name email").lean();
    const userName =
      (userDoc?.name && userDoc.name.trim()) ||
      (userDoc?.email ? userDoc.email.split("@")[0] : "Verified Shopper");

    const hasOrdered = await Order.exists({
      userId,
      "items.productId": productId,
    });

    const review = await Review.findOneAndUpdate(
      { productId, userId },
      {
        $set: {
          userName,
          rating: Math.round(rating),
          title,
          comment,
          verifiedPurchase: Boolean(hasOrdered),
        },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );

    const data = await computeSummaryAndSync(productId, true);
    return res.status(201).json({
      success: true,
      data: {
        ...data,
        review,
      },
    });
  } catch (err) {
    console.error("Error submitting review:", err);
    return res.status(500).json({ error: "Failed to submit review" });
  }
});

// Mark a review as helpful
router.post("/reviews/:reviewId/helpful", async (req, res) => {
  try {
    const { reviewId } = req.params;
    if (!mongoose.isValidObjectId(reviewId)) {
      return res.status(400).json({ error: "Invalid review ID" });
    }

    const updated = await Review.findByIdAndUpdate(
      reviewId,
      { $inc: { helpfulCount: 1 } },
      { returnDocument: "after" }
    );
    if (!updated) {
      return res.status(404).json({ error: "Review not found" });
    }
    return res.json({ success: true, data: updated });
  } catch (err) {
    console.error("Error marking review helpful:", err);
    return res.status(500).json({ error: "Failed to update helpful count" });
  }
});

// Delete the authenticated user's own review
router.delete("/reviews/:reviewId", authenticateJWT, async (req, res) => {
  try {
    const { reviewId } = req.params;
    if (!mongoose.isValidObjectId(reviewId)) {
      return res.status(400).json({ error: "Invalid review ID" });
    }

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ error: "Review not found" });
    }
    if (String(review.userId) !== String(req.user.userId)) {
      return res.status(403).json({ error: "You can only delete your own review" });
    }

    const { productId } = review;
    await review.deleteOne();

    const data = await computeSummaryAndSync(productId, true);
    return res.json({ success: true, data });
  } catch (err) {
    console.error("Error deleting review:", err);
    return res.status(500).json({ error: "Failed to delete review" });
  }
});

module.exports = { router, Review };
