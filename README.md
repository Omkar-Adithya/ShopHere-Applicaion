# ShopHere — Full-Stack E-Commerce Application

ShopHere is a modern full-stack e-commerce web application built with React, TypeScript, Tailwind CSS, Express.js, and MongoDB (Mongoose ODM). It includes a curated customer storefront, persistent cart and wishlist, Razorpay test-mode and Cash on Delivery checkout, customer order tracking, and a dedicated protected Admin Dashboard.

## Features

### Customer Storefront
- **Home & Discovery**: Hero showcase, tabbed Featured / Trending / Best Sellers collections, department showcase, seasonal offers, and newsletter subscription.
- **Catalog & Filtering**: Live product search, category filtering, price range filtering, minimum rating filter, sorting (newest, popularity, price, rating), and pagination.
- **Product Details**: Multi-image gallery, discount pricing and savings calculation, real-time stock indicator, quantity selector, Add to Cart, Buy Now, Wishlist toggle, verified customer reviews, and related products.
- **Shopping Bag & Wishlist**: Live quantity steppers, discount and shipping threshold calculation (complimentary shipping over $150), wishlist saving, and one-click Move to Bag.
- **Checkout & Payments**: Saved address selection, Cash on Delivery (COD), and Razorpay Test Mode checkout with server-side HMAC-SHA256 payment verification.
- **Customer Dashboard**: Profile editing, saved shipping addresses, order history, live shipment status tracking, eligible order cancellation (with stock restoration), and password updates.

### Admin Dashboard (`/admin`)
- **First-Run Admin Setup & Role Protection**: Secure one-time administrator bootstrap when no admin exists (or environment credential verification via `ADMIN_EMAIL` / `ADMIN_PASSWORD`).
- **Overview & Sales Analytics**: Total revenue, orders, customers, catalog SKUs, 7-day daily revenue chart, department inventory breakdown, recent orders, and low-stock watchlist.
- **Catalog & Inventory CRUD**: Create, edit, and delete products; upload product images; manage stock counts and featured/trending/best-seller flags.
- **Category, Order & Customer Management**: Create/edit/delete departments, update order lifecycle statuses (`Processing`, `Confirmed`, `Shipped`, `Delivered`, `Cancelled`), and inspect customer accounts and addresses.

## Technology Stack

- **Frontend**: React 19, TypeScript, React Router DOM, Axios, Context API, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express.js, Mongoose ODM, JSON Web Tokens (JWT), bcryptjs, Multer, CORS
- **Database**: MongoDB via Mongoose (with automatic persistent local store fallback when `MONGODB_URI` is unset for instant preview)

## Project Structure

```text
├── backend/
│   ├── config/          # Database connection & runtime secret helpers
│   ├── controllers/     # Auth, Product, Category, Cart, Wishlist, Order, Admin, Misc
│   ├── middleware/      # JWT auth, role checks, NoSQL sanitization, error handler
│   ├── models/          # Mongoose schemas (User, Product, Category, Cart, Wishlist, Order)
│   ├── routes/          # Express REST route definitions
│   ├── services/        # Dual-mode Mongoose + persistent store repository
│   ├── uploads/         # Uploaded product imagery
│   ├── utils/           # Sample catalog seed data
│   └── seed.ts          # CLI seed script
├── public/
│   └── images/products/ # Studio SVG product visuals
├── src/
│   ├── assets/images/   # Generated storefront photography
│   ├── components/      # Reusable UI components (Navbar, Footer, ProductCard, etc.)
│   ├── context/         # AuthContext, StoreContext, ToastContext
│   ├── layouts/         # StoreLayout
│   ├── pages/           # Storefront, Checkout, Customer Dashboard, Admin Dashboard
│   ├── services/        # Axios API client
│   ├── types/           # TypeScript interfaces
│   └── utils/           # Formatting & URL safety helpers
├── server.ts            # Unified Express + Vite full-stack entry point
├── .env.example         # Environment configuration template
├── .gitignore
└── package.json
```

## Installation & Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and set your values:
   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/shophere
   JWT_SECRET=your_random_32_byte_hex_secret
   ADMIN_EMAIL=admin@shophere.com
   ADMIN_PASSWORD=your_strong_admin_password
   RAZORPAY_KEY_ID=
   RAZORPAY_KEY_SECRET=
   ```
   > **Note**: If `MONGODB_URI` is omitted, ShopHere persists data to `.data/shophere-db.json` so you can preview and test immediately without a local MongoDB daemon. If `ADMIN_PASSWORD` is omitted, visit `/admin` to claim your initial administrator account via the First-Run Admin Setup form.

3. **Seed sample catalog data**:
   ```bash
   npm run seed
   ```

4. **Run in development** (port `3000`):
   ```bash
   npm run dev
   ```

5. **Build & run in production**:
   ```bash
   npm run build
   npm start
   ```

## API Documentation

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a customer account
- `POST /api/auth/login` — Authenticate and issue JWT session
- `GET /api/auth/me` — Retrieve authenticated user profile
- `POST /api/auth/logout` — Clear session cookie
- `GET /api/auth/admin-status` — Check first-run admin bootstrap status
- `POST /api/auth/claim-admin` — Claim initial admin account (locks once claimed)
- `PUT /api/auth/profile` — Update user name and phone
- `PUT /api/auth/password` — Change user password
- `PUT /api/auth/addresses` — Save shipping addresses

### Products & Categories (`/api/products`, `/api/categories`)
- `GET /api/products` — Filter, search, sort, and paginate products
- `GET /api/products/search` — Search catalog by keyword
- `GET /api/products/:id` — Product details and related products
- `POST /api/products/:id/reviews` — Submit a customer review (Auth)
- `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` — Admin CRUD
- `GET /api/categories` — List departments (`POST`/`PUT`/`DELETE` Admin)

### Cart, Wishlist & Orders (`/api/cart`, `/api/wishlist`, `/api/orders`)
- `GET /api/cart`, `POST /api/cart`, `PUT /api/cart/:productId`, `DELETE /api/cart/:productId`
- `GET /api/wishlist`, `POST /api/wishlist`, `DELETE /api/wishlist/:productId`
- `POST /api/orders/razorpay/create-order` — Compute server-verified Razorpay order
- `POST /api/orders/razorpay/test-authorize` — Issue server-signed test authorization
- `POST /api/orders` — Place order (`COD` or `Razorpay`)
- `GET /api/orders/my-orders`, `GET /api/orders/:id`, `PUT /api/orders/:id/cancel`

### Admin (`/api/admin`)
- `GET /api/admin/dashboard` — Store KPIs, 7-day revenue series, category stats, low stock
- `GET /api/admin/users` — Customer directory and order totals
- `GET /api/admin/orders` — All storefront orders
- `PUT /api/admin/orders/:id/status` — Update shipment and payment status
- `POST /api/admin/upload` — Upload product images (`multipart/form-data`)

## Screenshots

- **Storefront Home**: Curated hero showcase, tabbed collections, and department grid.
- **Catalog & Filters**: Multi-faceted search, price, rating, and category filtering.
- **Product Details**: Sticky multi-image gallery, quantity stepper, and verified reviews.
- **Admin Console**: 7-day revenue analytics, inventory management, and order fulfillment.
