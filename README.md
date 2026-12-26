# Flipkart Reinvented — Full-Stack MERN E-Commerce Platform

A modern, multi-page reimagining of Flipkart built on the **MERN Stack** (MongoDB, Express 5, React 19, Node.js) with **real-time WebSockets (Socket.IO)**, dynamic seasonal theming, multi-language & multi-currency localization, and three original shopping experiences: **Real-Time Group Shopping**, **Profile Fit Matcher**, and a **Product Comparison Studio**.

> **Live Demo:** [flipkart-reinvented.vercel.app](https://flipkart-reinvented.vercel.app)  
> **Backend API Health:** [flipkart-mern-api.onrender.com/health](https://flipkart-mern-api.onrender.com/health) *(Render free tier sleeps after 15 min idle — first load may take ~30–60s to wake up.)*

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, React Router 7, Tailwind CSS v4, Framer Motion, Lucide Icons, Socket.IO Client |
| **Backend** | Node.js, Express 5, Socket.IO, JSON Web Tokens (JWT), bcryptjs, CORS, dotenv |
| **Database** | MongoDB Atlas with Mongoose 8 |
| **Tooling** | Oxlint, Vite production bundler, Render Blueprint (`render.yaml`), Vercel SPA config (`vercel.json`) |

---

## Real Application Preview

A quick look at the live storefront and signature features (captured at `1440×900`). Explore the full multi-page experience — Diwali & seasonal themes, Hindi/`₹ INR` localization, flash sales, reviews, checkout & orders — in the live app.

| Reinvented Storefront (Christmas Theme) | Animated Festive Logo Loader |
| :---: | :---: |
| ![Home Christmas Theme](docs/screenshots/home-christmas.png) | ![Christmas Reindeer Sleigh Loader](docs/screenshots/christmas-loader.png) |

| Real-Time Group Shopping | Profile Fit Matcher |
| :---: | :---: |
| ![Group Shopping Host](docs/screenshots/group-shopping-host.png) | ![Profile Fit Matcher](docs/screenshots/fit-matcher.png) |

| Product Comparison Studio |
| :---: |
| ![Product Comparison Studio](docs/screenshots/compare-studio.png) |

---

## Core Features

### Storefront & Localization
- **Complete Multi-Page Architecture:** Dedicated routes for home (`/`), category listings (`/category/:slug`), product details (`/product/:id`), debounced live search (`/search`), **Become a Seller (`/sell`)**, **24/7 Customer Support (`/support`)**, and **20 individual footer/company/policy pages (`/info/:slug`)** — zero dead links.
- **Indian & Holiday Festival Calendar Theming:** The entire storefront automatically adapts its palette, banners, hero imagery, and subtle ambient animations based on the date (Christmas, Diwali, Holi, Republic Day, Independence Day, Navratri, etc.), plus a live theme switcher for instant previews.
- **Animated Festive Logo Loader:** Theme-aware startup transition featuring the Flipkart mark (e.g., reindeer sleigh ride with subtle synthesized chime audio during the Christmas window) and a quick Skip option.
- **Multi-Language & Multi-Currency Support:** Defaults to `₹ INR` with instant switching across `INR`, `USD`, `EUR`, `GBP`, and `AED`, alongside English, Hindi, Hinglish, and Spanish UI translations.
- **Studio Product Renders & Responsive UI:** Clean custom product visuals, auto-playing hero/deal carousels, smart budget bundle planner, and mobile-safe responsive layouts.

### Commerce, Auth & Security
- **JWT Authentication:** Secure signup/login backed by `bcryptjs` password hashing and protected account endpoints.
- **Server-Authoritative Cart & Checkout:** Persistent MongoDB cart, checkout portal with selectable payment methods (UPI, Credit/Debit Card, Net Banking, Cash on Delivery), and an orders portal featuring status timelines, item thumbnails, and order cancellation.
- **Dynamic Sale Pricing Engine:** Pricing adapts dynamically on the backend for seasonal events and rotating flash deals so totals always stay consistent between product views, carts, and orders.
- **Ratings & Reviews:** MongoDB-persisted customer reviews with star breakdowns, helpfulness votes, owner deletion, and verified purchase indicators.

### Signature Additions (High-Level Overview)
> *Note: To protect the project's original design, only user-facing concepts are summarized here; internal weighting, pricing schedules, and matching logic remain outside documentation.*

1. **Real-Time Group Shopping (`/group`, `/group/:code`):** Shop together in a shared cart via an invite code/link. Updates appear live for every participant over WebSockets, while the session host keeps full control over member permissions (`Add`, `Remove`, `Delete`) and session management.
2. **Profile Fit Matcher (`/fit-matcher`):** Save personal preferences and body/ergonomic measurements once (metric or imperial) with a live silhouette preview. The storefront then surfaces personalized fit indicators across compatible categories to help shoppers pick the right size or form factor faster.
3. **Product Comparison Studio (`/compare`):** Compare up to four products side by side with a shareable comparison link, a "Differences Only" filter, structured category specifications, and quick winner highlights to speed up buying decisions.

---

## Project Structure

```text
flipkart-mern/
├── client/                  # React 19 + Vite + Tailwind CSS v4 frontend
│   ├── public/images/       # Static product studio renders
│   ├── src/
│   │   ├── components/      # Reusable UI, modals, portals, loaders & ambience
│   │   ├── context/         # Global storefront, auth, theme, i18n & socket state
│   │   ├── lib/             # API client, socket helper, formatting & domain utils
│   │   └── pages/           # Multi-page route views
│   ├── .env.example
│   └── vercel.json          # SPA rewrite rules for Vercel deployment
├── server/                  # Express 5 + Socket.IO + MongoDB backend
│   ├── auth.js              # Registration, login & JWT middleware
│   ├── cart.js              # Authenticated cart API
│   ├── groupCart.js         # Real-time group session & host control API
│   ├── index.js             # HTTP server, Socket.IO bootstrap & catalog routes
│   ├── orders.js            # Checkout, payment method & order tracking API
│   ├── pricing.js           # Dynamic sale pricing module
│   ├── profileFit.js        # Saved fit profile persistence API
│   ├── reviews.js           # Product ratings & reviews API
│   ├── seed.js              # Sample product catalog seeder
│   └── .env.example
├── docs/screenshots/        # Real captured screenshots used in this README
├── render.yaml              # Render Blueprint for backend deployment
└── .gitignore
```

---

## Local Setup

### Prerequisites
- Node.js 18+ (20+ recommended)
- A MongoDB Atlas cluster (or local MongoDB instance)

### 1. Clone the repository
```bash
git clone https://github.com/sahejbhatia976/flipkart_backend_tech.git
cd flipkart_backend_tech
```

### 2. Configure & run the backend (`server/`)
```bash
cd server
npm install
cp .env.example .env
```
Edit `server/.env` with your own values:
```env
PORT=8080
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/ecommerce?retryWrites=true&w=majority
JWT_SECRET=<your-long-random-secret>
CLIENT_ORIGIN=http://localhost:5173
```
Seed the sample catalog and start the server:
```bash
npm run seed
npm run dev
```
The API and Socket.IO server will start at `http://localhost:8080` (health check: `GET /health`).

### 3. Configure & run the frontend (`client/`)
```bash
cd ../client
npm install
cp .env.example .env
```
Verify `client/.env`:
```env
VITE_API_URL=http://localhost:8080
```
Start the Vite dev server:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Deployment Guide

### Backend on Render (supports WebSockets / Socket.IO)
1. Push this repository to GitHub (already done).
2. On [Render](https://render.com/), create a **Web Service** (or import `render.yaml`) pointing to `rootDir: server`.
3. Set build command `npm install` and start command `npm start`.
4. Add environment variables: `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_ORIGIN` (your deployed Vercel frontend URL).
5. Copy the deployed backend URL (e.g., `https://flipkart-mern-api.onrender.com`).

### Frontend on Vercel
1. On [Vercel](https://vercel.com/), import this repository and set the **Root Directory** to `client`.
2. Add environment variable `VITE_API_URL` pointing to your Render backend URL.
3. `client/vercel.json` handles SPA client-side routing automatically.
4. After deployment, update `CLIENT_ORIGIN` on Render with your live Vercel URL so CORS and Socket.IO connections work seamlessly.

---

## Security & Performance Highlights
- **Zero Committed Secrets:** No `.env` files, database URIs, JWT secrets, or API keys are committed.
- **Hardened Auth & API:** `Argon2id` password hashing (with automatic legacy `bcryptjs` upgrade on login), `HttpOnly` / `SameSite` (`Secure` in production) session cookies with `Bearer` fallback, server-side RBAC, `Helmet` security headers, multi-tier `express-rate-limit`, and Express 5-safe NoSQL input sanitization.
- **Server-Authoritative Commerce:** Order totals, dynamic pricing, seller applications (`SLR-XXXXXX`), and support tickets (`SUP-XXXXXX`) are validated and persisted on the backend.
- **Speed & UX Polish:** Brotli/gzip compression, Redis-ready TTL caching, batched DB lookups (no N+1), pagination, optimized `.webp` imagery, lazy loading, debounced search with request cancellation, optimistic UI with rollback, and smooth reduced-motion-safe route transitions.

---

## Author

**Sahej Bhatia** — Full Stack Developer (MERN) | AI Automation & Python
- GitHub: [@sahejbhatia976](https://github.com/sahejbhatia976)
