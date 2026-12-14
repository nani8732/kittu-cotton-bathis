# Cotton Wicks Store — Full-Stack E-Commerce Platform

**Tagline:** *Pure Cotton Wicks for Every Sacred Moment*

A complete, production-oriented MERN e-commerce platform exclusively built for selling Cotton Wicks (Cotton Batti / Pooja Wicks), featuring separate **Customer** and **Admin** dashboards, Google Sign-In via Firebase project **`kittu-cotton-bathis`**, **UPI & Dynamic QR Code** payment checkout with UTR verification, GST PDF invoice generation, automated inventory reservation & deduction, and CSV/Excel analytics reporting.

---

## Architecture & Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Redux Toolkit, React Router DOM, Axios, Lucide React, Firebase Web SDK (`kittu-cotton-bathis`)
- **Backend:** Node.js, Express.js, Mongoose (MongoDB), Zod, Helmet, Rate Limiter, NoSQL & XSS Sanitization, PDFKit, ExcelJS, QRCode, Nodemailer, Cloudinary, Firebase Admin SDK
- **Payments:** Exclusive **UPI ID** & **Dynamic Amount-Locked UPI QR Code** (`upi://pay?...`) with duplicate-UTR prevention and Admin verification workflow
- **Database Collections (20):** `Users`, `Products`, `Categories`, `Orders`, `Payments`, `Invoices`, `Cart`, `Wishlist`, `Reviews`, `Coupons`, `Inventory`, `StockTransactions`, `Notifications`, `Banners`, `Addresses`, `Returns`, `Refunds`, `AdminSettings`, `AuditLogs`, `ContactInquiries`

---

## Prerequisites

1. **Node.js** v18+ (tested on Node v24.1.0)
2. **MongoDB** (Local MongoDB Community Server or MongoDB Atlas cluster)
3. **Firebase Project (`kittu-cotton-bathis`)** for Google Sign-In:
   - Web App Config: `https://console.firebase.google.com/project/kittu-cotton-bathis/settings/general`
   - Service Account JSON: `https://console.firebase.google.com/project/kittu-cotton-bathis/settings/serviceaccounts/adminsdk`
4. Optional:
   - **Cloudinary Account** (for cloud image uploads; automatically falls back to `/uploads` locally if unconfigured)
   - **SMTP Credentials** (for Nodemailer order/auth emails)

---

## MongoDB Setup Instructions

### Option A: Local MongoDB
1. Install MongoDB Community Server and ensure the MongoDB daemon is running on `mongodb://127.0.0.1:27017`.
2. Use `MONGODB_URI=mongodb://127.0.0.1:27017/cotton_wicks_store` in `backend/.env`.

### Option B: MongoDB Atlas (Cloud)
1. Create a free M0 cluster at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Whitelist your server IP (or `0.0.0.0/0` for dev) and create a database user.
3. Copy your SRV connection string into `MONGODB_URI`.

---

## Installation & Local Development

### 1. Environment Configuration
Copy the example environment files and populate your credentials:

```bash
cp .env.example backend/.env
cp frontend/.env.example frontend/.env
```

Set your store UPI ID in `backend/.env` (or configure it anytime inside **Admin Dashboard → Settings**):
```env
STORE_UPI_ID=yourmerchant@upi
STORE_UPI_PAYEE_NAME=Kittu Cotton Bathis
```

### 2. Install Dependencies
```bash
npm --prefix backend install
npm --prefix frontend install
```

### 3. Seed Initial Categories, Products, Coupons & Admin Account
```bash
npm --prefix backend run seed
```
Default seeded Admin credentials (configurable via `.env`):
- **Email:** `admin@cottonwicksstore.com`
- **Password:** `Admin@123456`

### 4. Start Backend & Frontend
Terminal 1 (Backend REST API on port `5000`):
```bash
npm --prefix backend run dev
```

Terminal 2 (React Vite Frontend on port `5173`):
```bash
npm --prefix frontend run dev
```

Open `http://localhost:5173` in your browser.

---

## Running Automated Integration Tests

The backend includes a full MongoDB-backed integration test suite using `mongodb-memory-server` and `supertest`:

```bash
npm --prefix backend test
```

---

## Production Build & Deployment

1. **Frontend Build:**
   ```bash
   npm --prefix frontend run build
   ```
   Deploy `frontend/dist` to Vercel, Netlify, or serve behind Nginx.
2. **Backend Deployment:**
   Run `npm --prefix backend start` behind PM2 or a container platform (Render, Railway, AWS ECS) with `NODE_ENV=production` and production secrets set in environment variables.
