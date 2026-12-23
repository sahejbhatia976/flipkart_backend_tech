const mongoose = require("mongoose");
const express = require("express");
const { authenticateJWT } = require("./auth");

const router = express.Router();

const cartSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["active", "ordered"],
      default: "active",
    },
    items: [
      {
        productId: {
          type: String,
          required: true,
        },
        quantity: {
          type: Number,
          required: true,
          min: 1,
        },
      },
    ],
  },
  { timestamps: true }
);

const Cart = mongoose.models.Cart || mongoose.model("Cart", cartSchema);

// Get current user's active cart
router.get("/cart", authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.userId;
    let cart = await Cart.findOne({ userId, status: "active" });
    if (!cart) {
      cart = { userId, status: "active", items: [] };
    }
    return res.status(200).json({ success: true, data: cart });
  } catch (error) {
    console.error("Error fetching cart:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch cart",
      error: error.message,
    });
  }
});

// Add item to current user's active cart
router.post("/cart/add", authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { productId, quantity = 1 } = req.body ?? {};
    const parsedQty = Number(quantity);

    if (typeof productId !== "string" || !productId.trim()) {
      return res.status(400).json({
        success: false,
        message: "Valid productId is required",
      });
    }

    if (!Number.isInteger(parsedQty) || parsedQty < 1 || parsedQty > 99) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be an integer between 1 and 99",
      });
    }

    let cart = await Cart.findOne({ userId, status: "active" });
    if (!cart) {
      cart = new Cart({ userId, items: [], status: "active" });
    }

    const existingItem = cart.items.find((item) => item.productId === productId);
    if (existingItem) {
      existingItem.quantity = Math.min(99, existingItem.quantity + parsedQty);
    } else {
      cart.items.push({ productId, quantity: parsedQty });
    }

    await cart.save();

    return res.status(201).json({
      success: true,
      message: "Item added to cart",
      data: cart,
    });
  } catch (error) {
    console.error("Error adding to cart:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to add item to cart",
      error: error.message,
    });
  }
});

// Set exact quantity (or remove if quantity === 0) for a product in cart
router.patch("/cart/item", authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { productId, quantity } = req.body ?? {};
    const parsedQty = Number(quantity);

    if (typeof productId !== "string" || !productId.trim()) {
      return res.status(400).json({
        success: false,
        message: "Valid productId is required",
      });
    }

    if (!Number.isInteger(parsedQty) || parsedQty < 0 || parsedQty > 99) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be an integer between 0 and 99",
      });
    }

    const cart = await Cart.findOne({ userId, status: "active" });
    if (!cart) {
      return res.status(404).json({ success: false, message: "Cart not found" });
    }

    if (parsedQty === 0) {
      cart.items = cart.items.filter((item) => item.productId !== productId);
    } else {
      const target = cart.items.find((item) => item.productId === productId);
      if (!target) {
        return res.status(404).json({ success: false, message: "Item not found in cart" });
      }
      target.quantity = parsedQty;
    }

    await cart.save();
    return res.status(200).json({ success: true, data: cart });
  } catch (error) {
    console.error("Error updating cart item:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update cart item",
      error: error.message,
    });
  }
});

// Remove a single product from current user's cart
router.delete("/cart/item/:productId", authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { productId } = req.params;

    const cart = await Cart.findOne({ userId, status: "active" });
    if (!cart) {
      return res.status(404).json({ success: false, message: "Cart not found" });
    }

    cart.items = cart.items.filter((item) => item.productId !== productId);
    await cart.save();

    return res.status(200).json({
      success: true,
      message: "Item removed from cart",
      data: cart,
    });
  } catch (error) {
    console.error("Error removing cart item:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to remove item from cart",
      error: error.message,
    });
  }
});

// Legacy-compatible route scoped strictly to the authenticated user's cart
router.get("/carts", authenticateJWT, async (req, res) => {
  try {
    const carts = await Cart.find({ userId: req.user.userId });
    return res.status(200).json({
      success: true,
      count: carts.length,
      data: carts,
    });
  } catch (error) {
    console.error("Error fetching carts:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch cart data",
      error: error.message,
    });
  }
});

// Delete Cart by ID (ownership enforced)
router.delete("/cart/:id", authenticateJWT, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid cart ID",
      });
    }

    const deletedCart = await Cart.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!deletedCart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Cart deleted successfully",
      data: deletedCart,
    });
  } catch (error) {
    console.error("Error deleting cart:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
});

module.exports = { router, Cart };
