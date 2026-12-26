require("dotenv").config();

const dns = require("dns");
const mongoose = require("mongoose");
const { Product } = require("./index");

// Original starter products from flipkart_backend_tech git history (commit 613c269)
const BASE_PRODUCTS = [
  {
    title: "iPhone 9",
    description: "Sleek aluminum design with crisp Retina display and fast A-series chip",
    price: 993,
    discountPercentage: 12.96,
    rating: 4.69,
    stock: 94,
    brand: "Apple",
    category: "smartphones",
    thumbnail: "/images/phones/iphone-9.webp",
    images: [
      "/images/phones/iphone-9.webp",
      "/images/phones/iphone-13-pro.webp",
    ],
  },
  {
    title: "Samsung Galaxy S22",
    description: "Flagship performance with excellent camera and display",
    price: 899,
    discountPercentage: 10.2,
    rating: 4.5,
    stock: 52,
    brand: "Samsung",
    category: "smartphones",
    thumbnail: "/images/phones/galaxy-s22.webp",
    images: [
      "/images/phones/galaxy-s22.webp",
    ],
  },
  {
    title: "Pixel 7",
    description: "Google's flagship camera phone with clean Android experience",
    price: 799,
    discountPercentage: 11.5,
    rating: 4.7,
    stock: 63,
    brand: "Google",
    category: "smartphones",
    thumbnail: "/images/phones/pixel-7.webp",
    images: [
      "/images/phones/pixel-7.webp",
    ],
  },
  {
    title: "iPhone 13 Pro",
    description: "ProMotion OLED display with triple-camera system and all-day battery",
    price: 1099,
    discountPercentage: 14.5,
    rating: 4.8,
    stock: 38,
    brand: "Apple",
    category: "smartphones",
    thumbnail: "/images/phones/iphone-13-pro.webp",
    images: [
      "/images/phones/iphone-13-pro.webp",
      "/images/phones/iphone-9.webp",
    ],
  },
  {
    title: "Realme XT",
    description: "64MP quad-camera smartphone with Super AMOLED display and VOOC fast charging",
    price: 349,
    discountPercentage: 16.4,
    rating: 4.4,
    stock: 74,
    brand: "Realme",
    category: "smartphones",
    thumbnail: "/images/phones/realme-xt.webp",
    images: [
      "/images/phones/realme-xt.webp",
    ],
  },
];

async function fetchCatalogProducts() {
  try {
    const res = await fetch("https://dummyjson.com/products?limit=30");
    if (!res.ok) return [];
    const json = await res.json();
    const list = Array.isArray(json.products) ? json.products : [];
    return list.map((p) => ({
      title: String(p.title || "").trim(),
      description: String(p.description || ""),
      price: Number(p.price) || 0,
      discountPercentage: Math.min(100, Math.max(0, Number(p.discountPercentage) || 0)),
      rating: Math.min(5, Math.max(0, Number(p.rating) || 0)),
      stock: Math.max(0, Number(p.stock) || 0),
      brand: String(p.brand || p.category || "Generic"),
      category: String(p.category || "general"),
      thumbnail: String(p.thumbnail || ""),
      images: Array.isArray(p.images) ? p.images.map(String) : [],
    })).filter((p) => p.title);
  } catch (err) {
    console.warn("Could not fetch extended DummyJSON catalog, using base products:", err.message);
    return [];
  }
}

async function seed() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI is missing in .env");
  }

  const currentDns = dns.getServers();
  if (
    mongoUri.startsWith("mongodb+srv://") &&
    currentDns.length > 0 &&
    currentDns.every((s) => s === "127.0.0.1" || s === "::1")
  ) {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  }

  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB for seeding...");

  const fetched = await fetchCatalogProducts();
  const seen = new Set();
  const merged = [];

  for (const item of [...BASE_PRODUCTS, ...fetched]) {
    const key = item.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }

  let inserted = 0;
  for (const prod of merged) {
    const isBase = BASE_PRODUCTS.some((b) => b.title.toLowerCase() === prod.title.toLowerCase());
    const res = await Product.updateOne(
      { title: prod.title },
      isBase ? { $set: prod } : { $setOnInsert: prod },
      { upsert: true }
    );
    if (res.upsertedCount > 0) inserted++;
  }

  const total = await Product.countDocuments();
  console.log(`Seed complete: inserted ${inserted} new products. Total products in DB: ${total}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
