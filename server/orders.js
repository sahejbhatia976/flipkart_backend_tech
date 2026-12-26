const mongoose = require("mongoose");
const express = require("express");
const { authenticateJWT } = require("./auth");
const { Cart } = require("./cart");
const { computeDynamicPrice } = require("./pricing");

const router = express.Router();

const PAYMENT_METHODS = ["upi", "card", "netbanking", "cod"];

const orderSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    items: [
      {
        productId: { type: String, required: true },
        title: { type: String, required: true },
        price: { type: Number, required: true, min: 0 },
        quantity: { type: Number, required: true, min: 1 },
        thumbnail: { type: String, default: "" },
      },
    ],
    shippingAddress: {
      fullName: { type: String, required: true, trim: true },
      street: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      postalCode: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: "cod",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "refunded"],
      default: "pending",
    },
    paymentDetails: {
      upiId: { type: String, default: "" },
      cardLast4: { type: String, default: "" },
      bankName: { type: String, default: "" },
    },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["placed", "processing", "shipped", "delivered", "cancelled"],
      default: "placed",
    },
  },
  { timestamps: true }
);

const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);

// List authenticated user's orders
router.get("/orders", authenticateJWT, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user.userId }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    console.error("Error fetching orders:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch orders" });
  }
});

// Place an order with payment choice and server-authoritative dynamic sale pricing
router.post("/orders", authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { items, shippingAddress, paymentMethod = "cod", paymentDetails = {} } = req.body ?? {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: "Order must contain at least one item" });
    }

    const addr = shippingAddress ?? {};
    const requiredAddr = ["fullName", "street", "city", "postalCode", "phone"];
    for (const field of requiredAddr) {
      if (typeof addr[field] !== "string" || !addr[field].trim()) {
        return res.status(400).json({ success: false, message: `Shipping ${field} is required` });
      }
    }

    const method = PAYMENT_METHODS.includes(paymentMethod) ? paymentMethod : null;
    if (!method) {
      return res.status(400).json({ success: false, message: "Invalid payment method selected" });
    }

    const sanitizedPaymentDetails = { upiId: "", cardLast4: "", bankName: "" };
    if (method === "upi") {
      const upiId = String(paymentDetails?.upiId || "").trim();
      if (!upiId || !upiId.includes("@")) {
        return res.status(400).json({ success: false, message: "Please enter a valid UPI ID (e.g. name@okaxis)" });
      }
      sanitizedPaymentDetails.upiId = upiId.slice(0, 80);
    } else if (method === "card") {
      const last4 = String(paymentDetails?.cardLast4 || "").replace(/\D/g, "").slice(-4);
      if (last4.length !== 4) {
        return res.status(400).json({ success: false, message: "Please provide valid card details" });
      }
      sanitizedPaymentDetails.cardLast4 = last4;
    } else if (method === "netbanking") {
      const bankName = String(paymentDetails?.bankName || "").trim();
      if (!bankName) {
        return res.status(400).json({ success: false, message: "Please select a bank for Net Banking" });
      }
      sanitizedPaymentDetails.bankName = bankName.slice(0, 60);
    }

    const paymentStatus = method === "cod" ? "pending" : "paid";

    const sanitizedItems = [];
    let totalAmount = 0;
    const nowMs = Date.now();
    const Product = mongoose.models.Product;

    // Batch product lookup in a single $in query to avoid N+1 database round-trips
    const validProductIds = [
      ...new Set(
        items
          .map((item) => (typeof item?.productId === "string" ? item.productId.trim() : ""))
          .filter((id) => Product && mongoose.isValidObjectId(id))
      ),
    ];
    const productDocs =
      validProductIds.length > 0
        ? await Product.find({ _id: { $in: validProductIds } }).lean()
        : [];
    const productMap = new Map(productDocs.map((doc) => [String(doc._id), doc]));

    for (const item of items) {
      const qty = Number(item?.quantity);
      if (
        typeof item?.productId !== "string" ||
        !item.productId.trim() ||
        !Number.isInteger(qty) ||
        qty < 1
      ) {
        return res.status(400).json({ success: false, message: "Invalid order item payload" });
      }

      const productId = item.productId.trim();
      let authoritativePrice = Number(item?.price);
      let authoritativeTitle = typeof item?.title === "string" ? item.title.trim() : "Product";
      let authoritativeThumb = typeof item?.thumbnail === "string" ? item.thumbnail : "";

      if (Product && mongoose.isValidObjectId(productId)) {
        const dbProduct = productMap.get(productId);
        if (!dbProduct) {
          return res.status(404).json({ success: false, message: `Product ${productId} not found` });
        }
        const pricing = computeDynamicPrice(dbProduct, undefined, nowMs);
        authoritativePrice = pricing.finalPrice;
        authoritativeTitle = dbProduct.title;
        authoritativeThumb = dbProduct.thumbnail || "";
      }

      if (!Number.isFinite(authoritativePrice) || authoritativePrice < 0) {
        return res.status(400).json({ success: false, message: "Invalid product price" });
      }

      sanitizedItems.push({
        productId,
        title: authoritativeTitle,
        price: authoritativePrice,
        quantity: qty,
        thumbnail: authoritativeThumb,
      });
      totalAmount += authoritativePrice * qty;
    }

    const order = await Order.create({
      userId,
      items: sanitizedItems,
      shippingAddress: {
        fullName: addr.fullName.trim(),
        street: addr.street.trim(),
        city: addr.city.trim(),
        postalCode: addr.postalCode.trim(),
        phone: addr.phone.trim(),
      },
      paymentMethod: method,
      paymentStatus,
      paymentDetails: sanitizedPaymentDetails,
      totalAmount: Number(totalAmount.toFixed(2)),
      status: "placed",
    });

    await Cart.findOneAndUpdate(
      { userId, status: "active" },
      { $set: { items: [], status: "ordered" } }
    );

    return res.status(201).json({ success: true, data: order });
  } catch (error) {
    console.error("Error placing order:", error);
    return res.status(500).json({ success: false, message: "Failed to place order" });
  }
});

// Cancel a placed order owned by the authenticated user
router.patch("/orders/:id/cancel", authenticateJWT, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid order ID" });
    }

    const order = await Order.findOne({ _id: id, userId: req.user.userId });
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (order.status === "cancelled") {
      return res.status(400).json({ success: false, message: "Order is already cancelled" });
    }
    if (order.status === "shipped" || order.status === "delivered") {
      return res.status(400).json({ success: false, message: "Cannot cancel a shipped or delivered order" });
    }

    order.status = "cancelled";
    if (order.paymentStatus === "paid") {
      order.paymentStatus = "refunded";
    }
    await order.save();

    return res.json({ success: true, data: order });
  } catch (error) {
    console.error("Error cancelling order:", error);
    return res.status(500).json({ success: false, message: "Failed to cancel order" });
  }
});

module.exports = { router, Order };
