#LINK WEB https://ecommerce-application-ivory.vercel.app/
# MONOLITH — Full-Stack E-Commerce Web Application

A complete, production-structured full-stack e-commerce web application built with **React**, **TypeScript**, **Tailwind CSS**, **Node.js**, **Express.js**, and **MySQL** (`mysql2`), featuring JWT authentication, bcrypt password hashing, transactional checkout, order tracking, and a role-protected Admin Dashboard.

---

## Project Architecture

```text
├── backend/
│   ├── config/db.ts              # MySQL (mysql2) connection pool + SQLite preview fallback
│   ├── controllers/              # Auth, Products, Categories, Cart, Orders, Admin logic
│   ├── middleware/auth.ts        # JWT verification & Admin RBAC middleware
│   ├── routes/                   # REST API route definitions & multer image uploads
│   ├── utils/validation.ts       # Input validation & URL sanitization
│   └── uploads/                  # Uploaded product images
├── database/
│   └── ecommerce.sql             # MySQL schema (ecommerce_db) + 5 categories & 14 products
├── src/
│   ├── components/               # Navbar, Footer, ProductCard, ProductVisual, CartDrawer, AuthModal
│   ├── pages/                    # Home, Catalog, ProductDetail, Checkout, Orders, Profile, AdminDashboard
│   ├── services/api.ts           # Typed REST API client
│   ├── types/index.ts            # Shared TypeScript interfaces
│   └── App.tsx                   # SPA router & state orchestration
├── server.ts                     # Express server + Vite middleware entry point
├── .env.example                  # Environment variable template
└── package.json
```

---

## Database Schema (`ecommerce_db`)

Defined in `database/ecommerce.sql`:

1. `users` (`id`, `name`, `email`, `password`, `role`, `created_at`)
2. `categories` (`id`, `category_name`, `description`)
3. `products` (`id`, `product_name`, `description`, `price`, `image`, `stock`, `category_id`, `created_at`)
4. `cart_items` (`id`, `user_id`, `product_id`, `quantity`)
5. `orders` (`id`, `user_id`, `total_amount`, `shipping_address`, `payment_method`, `order_status`, `created_at`)
6. `order_items` (`id`, `order_id`, `product_id`, `quantity`, `price`)

---

## Setup & Installation Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Create & Import the MySQL Database
Ensure MySQL 8.0+ is running, then create the database and import the schema + 14 sample products:
```bash
mysql -u root -p < database/ecommerce.sql
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your MySQL credentials:
```bash
cp .env.example .env
```
Example `.env`:
```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=ecommerce_db
ADMIN_PASSCODE=your_optional_admin_setup_passcode
```
> Note: When `DB_HOST` is omitted, the backend automatically uses Node's built-in SQLite engine (`database/ecommerce.sqlite`) with the identical relational schema and sample catalog so the application runs immediately in preview sandboxes.

### 4. Start the Application
Development mode (Express API + Vite frontend on port 3000):
```bash
npm run dev
```

Production build & start:
```bash
npm run build
npm start
```

---

## REST API Endpoints

### Authentication
- `POST /api/auth/register` — Register a customer account (bcrypt hashed)
- `POST /api/auth/login` — Authenticate and receive a signed JWT
- `GET /api/auth/profile` — Get logged-in user profile

### Products & Categories
- `GET /api/products` — List, search (`?search=`), filter (`?category=`), and sort (`?sort=`)
- `GET /api/products/:id` — Product details
- `POST /api/products` — Create product (Admin)
- `PUT /api/products/:id` — Update product or stock (Admin)
- `DELETE /api/products/:id` — Delete product (Admin)
- `GET /api/categories` — List categories with product counts
- `POST /api/categories` / `PUT /api/categories/:id` / `DELETE /api/categories/:id` — Manage categories (Admin)

### Shopping Cart & Orders
- `GET /api/cart` — Get logged-in user's cart
- `POST /api/cart` — Add product to cart
- `PUT /api/cart/:id` — Update cart item quantity
- `DELETE /api/cart/:id` — Remove item from cart
- `POST /api/orders` — Place order inside a database transaction (creates order, order items, decrements stock, clears cart)
- `GET /api/orders/my-orders` — View customer order history
- `GET /api/orders/:id` — View individual order receipt

### Admin Portal
- `GET /api/admin/bootstrap-status` — Check whether an initial admin exists
- `POST /api/admin/bootstrap` — Claim the first admin account (or verify `ADMIN_PASSCODE`)
- `GET /api/admin/dashboard` — KPIs (products, customers, orders, revenue), low-stock alerts, recent orders
- `GET /api/admin/orders` — List all customer orders
- `PUT /api/admin/orders/:id/status` — Update order status (`Pending`, `Confirmed`, `Shipped`, `Delivered`, `Cancelled`)
- `GET /api/admin/users` — List registered users and order totals
- `POST /api/admin/upload` — Upload product image file (`JPG`, `PNG`, `WebP`)
