# MiniLaundry — AI-First Laundry Order Management System

A lightweight full-stack system for dry cleaning stores to manage daily orders, track status, compute billing, and view operational metrics. Built as part of an AI-first engineering assignment with a focus on speed, execution, and demonstrating real AI leverage.

---

## Live Demo

| Service | URL |
|---|---|
| Frontend | https://minilaundary.vercel.app/ |
| Backend | Render (free tier) |
| Database | MongoDB Atlas (free tier) |

> **Note on cold starts:** The project runs on free-tier infrastructure. First API hit after 15 minutes of inactivity may take 20–30 seconds due to Render's sleep behavior. This is expected and noted as a known tradeoff.

---

## Code Repository

https://github.com/Vandan1423/minilaundary

---

## Features Implemented

### Core (Assignment Requirements)

- **Create Order** — customer name, phone, garments list with quantity and price per item; price defaults applied for known garment types if omitted
- **Auto-generated Order ID** — unique format `ORD-<timestamp>-<random>`, collision-safe
- **Billing calculation** — auto-computed from garment line totals, stored on the order document
- **Order status lifecycle** — `RECEIVED → PROCESSING → READY → DELIVERED`
- **Update order status** — PATCH endpoint + UI action button per order
- **View all orders** — paginated list with filter by status and search by customer name, phone number, and garment type
- **Dashboard summary** — total orders, total revenue, breakdown of orders per status

### Bonus Features

- React frontend with Vite, React Router, protected routes
- Authentication with JWT access token + refresh token (httpOnly cookie)
- MongoDB persistence via Mongoose
- Deployed to production (Vercel + Render + MongoDB Atlas)

---

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite, React Router, Axios |
| Backend | Node.js, Express |
| Auth | JWT access token (Bearer) + refresh token (httpOnly cookie) |
| Database | MongoDB Atlas + Mongoose |
| Deployment | Vercel (frontend), Render (backend) |

---

## Project Structure

```
minilaundary/
├── backend/
│   ├── config/
│   │   └── db.js                  # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── orderController.js
│   │   └── dashboardController.js
│   ├── middlewares/
│   │   └── authMiddleware.js      # JWT verification
│   ├── models/
│   │   ├── Order.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── orderRoutes.js
│   │   └── dashboardRoutes.js
│   └── server.js
├── frontend/
│   └── src/
│       ├── components/
|       |   ├── Dashboard.jsx
|       |   ├── Dashboard.module.css
|       |   ├── Navbar.jsx
|       |   ├── Navbar.module.css
|       |   ├── OrderCard.jsx
|       |   ├── OrderCard.module.css
|       |   ├── StatusBadge.jsx
|       |   ├── StatusBadge.module.css
│       ├── pages/
|       |   ├── CreateOrder.jsx
|       |   ├── CreateOrder.module.css
|       |   ├── Dashboard.jsx
|       |   ├── Dashboard.module.css
|       |   ├── Home.jsx
|       |   ├── Home.module.css
|       |   ├── Login.jsx
|       |   ├── Login.module.css
|       |   ├── Orders.jsx
|       |   ├── Orders.module.css
|       |   ├── Register.jsx
|       |   ├── Register.module.css
|       |   ├── App.jsx
|       |   ├── App.css
|       |   ├── main.jsx
|       |   └── index.css
│       ├── services/
│       |   └── api.js             # Axios instance + interceptors
│       ├── .gitignore
│       ├── eslint.config.js
│       ├── package.json
│       ├── package-lock.json
│       ├── vite.config.json
│       └── .env
├──.gitignore
└── README.md
```

---

## Setup Instructions

### Prerequisites

- Node.js 18+
- npm
- MongoDB Atlas account (free tier is enough)

### 1. Clone and Install

```bash
git clone https://github.com/Vandan1423/minilaundary
cd minilaundary

cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Environment Variables

Create `backend/.env`:

```env
PORT=5001
MONGO_URI=<your_mongodb_atlas_connection_string>
CLIENT_URL=http://localhost:5173,https://minilaundary.vercel.app

JWT_ACCESS_SECRET=<strong_random_secret>
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_SECRET=<strong_random_secret>
JWT_REFRESH_EXPIRES_IN=7d

REFRESH_TOKEN_COOKIE_NAME=refreshToken
COOKIE_SECURE=false
COOKIE_SAME_SITE=lax
COOKIE_DOMAIN=
NODE_ENV=development
```

Create `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5001/api
```

> **Why port 5001?** On macOS, port 5000 is reserved by AirPlay Receiver (a system service). Using 5001 locally avoids silent conflicts where the OS intercepts requests before Express even receives them.

> **Why `/api` suffix in `VITE_API_BASE_URL`?** All backend routes are mounted under `/api`. Including it in the base URL keeps every service call clean (`/orders` instead of `/api/orders`).

### 3. Run Locally

```bash
# Terminal 1 — backend
cd backend && npm run dev

# Terminal 2 — frontend
cd frontend && npm run dev
```

Frontend will be at `http://localhost:5173`.

---

## API Reference

Base URL (local): `http://localhost:5001/api`

### Auth

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Login, returns access token + sets refresh cookie |
| POST | `/auth/refresh` | Issue new access token using refresh cookie |
| POST | `/auth/logout` | Clear refresh token cookie |
| GET | `/auth/me` | Get current user profile |

### Orders *(Bearer token required)*

| Method | Endpoint | Description |
|---|---|---|
| POST | `/orders` | Create new order |
| GET | `/orders` | List all orders (supports `?status=`, `?search=`) |
| GET | `/orders/:orderId` | Get single order detail |
| PATCH | `/orders/:orderId/status` | Update order status |

### Dashboard *(Bearer token required)*

| Method | Endpoint | Description |
|---|---|---|
| GET | `/dashboard` | Total orders, revenue, orders per status |

### Health

| Method | Endpoint |
|---|---|
| GET | `/health` |

---

## AI Usage Report

### Tools Used

- **GitHub Copilot** — in-editor generation, completions, refactoring
- **Claude** — architecture planning, debugging production issues, reviewing tradeoffs

---

### Prompts Used

These are the actual prompts (or close reconstructions) from the workflow : 

**1. Schema design**
> "I'm building a laundry order management system for a dry cleaning store. Design a Mongoose schema for orders that stores: customer name, phone number, an array of garments where each item has garment type, quantity, price per item, and line total, and computed fields for total bill amount, order status as an enum with values RECEIVED / PROCESSING / READY / DELIVERED, and timestamps. The order ID should be a human-readable string like ORD-timestamp-random, not a Mongo ObjectId."

**2. Controller scaffolding**
> "Generate Express controller functions for this order system: createOrder (validate garments, compute total, generate orderId, save), getAllOrders (support optional query params for status filter and a general search across customer name, phone, and garment type), getOrderById, and updateOrderStatus (validate that the new status is one of the allowed enum values). Use async/await, wrap in try/catch, and return consistent JSON error shapes."

**3. Garment pricing defaults**
> "In the createOrder function, price per garment item should be optional in the request body. If a client omits it, apply a default price mapping based on garment type — for example Shirt: 30, Pants: 40, Saree: 80, and so on. If the garment type is not in the map and price is also not provided, reject the request with a 400 error explaining that price is required for unknown garment types."

**4. Case-insensitive search across multiple fields**
> "Write a Mongoose query for getAllOrders that, when a `search` query param is present, matches orders where customer name, phone number, or any garment name inside the garments array contains the search term — case insensitive. Use a single `$or` with `$regex` and combine it with any active status filter using `$and`."

**5. JWT auth with access + refresh token pattern**
> "Implement a full JWT auth flow in Express: register stores hashed password using bcrypt, login returns a short-lived access token (15 min) as JSON and sets a long-lived refresh token (7 days) as an httpOnly cookie. Build a /refresh endpoint that reads the cookie, verifies it, and issues a new access token. Build /logout to clear the cookie. The authMiddleware should extract the Bearer token from Authorization header, verify it, and attach the decoded user to req.user."

**6. Axios interceptors for token refresh**
> "Set up an Axios instance in a React app that: attaches the JWT access token from memory (not localStorage) to every request as a Bearer header, intercepts 401 responses, automatically calls the /auth/refresh endpoint once to get a new access token, retries the original failed request with the new token, and if refresh also fails, redirects the user to /login. Handle the case where multiple concurrent requests fail with 401 — only one refresh call should be made, and all queued requests should resolve after it."

**7. CORS and cookie configuration for cross-origin production**
> "My frontend is on Vercel (https://minilaundary.vercel.app) and my backend is on Render (different domain). I'm using httpOnly cookies for refresh tokens. What exact Express CORS config and cookie settings do I need so that: (a) preflight OPTIONS requests succeed, (b) cookies are sent cross-origin, and (c) this doesn't break local development on localhost? Write the actual config code."

**8. Dashboard aggregation**
> "Write a Mongoose aggregation pipeline for a dashboard endpoint that returns in a single DB call: total number of orders, total revenue summed across all orders, and a breakdown of order count per status. The response shape should be `{ totalOrders, totalRevenue, ordersByStatus: { RECEIVED, PROCESSING, READY, DELIVERED } }`."

**9. React protected routes and auth state**
> "Build a React auth context that: stores the access token in memory (not localStorage for security), exposes login/logout functions, persists the logged-in session across page refresh by calling /auth/me on app mount using the refresh cookie to get a new access token silently, and provides a ProtectedRoute component that redirects unauthenticated users to /login."

**10. Order status update UI**
> "Build a React order card component that shows customer name, phone, order ID, garment line items with quantity and price, computed total, current status as a colored badge, and a dropdown or button group to update the status. On status change, call PATCH /orders/:orderId/status, optimistically update the UI, and rollback on error with a toast notification."

---

### Where AI Helped Most

- Scaffolding the full route/controller structure in minutes instead of hours
- Producing the Axios interceptor retry logic which is tricky to get right manually
- Writing the MongoDB aggregation pipeline for the dashboard in one shot

---

### What AI Got Wrong — And What I Fixed

**1. Hardcoded port 5000 everywhere**

Every AI-generated snippet defaulted to `port 5000`. On macOS this port is occupied by the AirPlay Receiver system service, so Express would silently bind but requests would get intercepted by the OS. The symptom was confusing — the server appeared to start but API calls returned HTML instead of JSON. I had to diagnose this myself and shift everything to port 5001.

**2. Missing `/api` prefix in frontend base URL**

AI-generated service files used `http://localhost:5001` as the base URL and then called endpoints like `/api/orders`. This worked locally but broke in production because the Vite proxy wasn't configured. The fix was to bake `/api` into `VITE_API_BASE_URL` and call endpoints as `/orders`, keeping the pattern consistent across environments.

**3. Cookie `sameSite` and `secure` misconfiguration for cross-origin production**

The AI suggested `sameSite: 'strict'` for the refresh token cookie. This works on same-origin but silently drops the cookie when the frontend (Vercel) and backend (Render) are on different domains. The cookie just never arrives. I had to research the cross-site cookie spec, switch to `sameSite: 'none'` with `secure: true` in production, and add environment-based config to keep `lax` + `secure: false` working locally.

**4. Mongoose pre-save middleware written in callback style**

AI generated `schema.pre('save', function(next) { ...; next(); })` with the old callback pattern. With newer Mongoose versions and async operations inside the hook, this caused unhandled promise rejections that were hard to trace because the error didn't surface cleanly. Fixed it by switching to `async function` with `await` and removing the `next()` call entirely, which is the correct pattern for Mongoose 7+.

**5. `$regex` search breaking on phone numbers with special characters**

The AI's search implementation passed the raw query string directly into `$regex`. When a user typed `+91` in the search box, the `+` character broke the regex and threw a MongoDB error. I wrapped the input in `escapeRegex()` before passing it to the query so special characters are treated as literals.

**6. Concurrent 401 requests causing multiple refresh calls**

The Axios interceptor the AI generated worked fine for a single failed request but caused a race condition when multiple requests fired simultaneously and all got 401 — it would call `/auth/refresh` three or four times in parallel, and the later calls would fail because the first had already rotated the token. I fixed this by adding a `isRefreshing` flag and a request queue that holds pending calls while the refresh is in flight, then replays them once the new token is ready.

---

## Tradeoffs

### Intentionally Skipped

- Automated tests (unit/integration/E2E) — time constraint
- Advanced analytics or chart visualizations
- Pagination for large order volumes
- File upload for garment photos
- Centralized API documentation (OpenAPI/Swagger)
- Estimated delivery date (listed as bonus, skipped for time)

### Practical Tradeoffs Made

- Free-tier deployment: zero cost but cold starts on Render after inactivity
- In-memory token storage on the frontend: more secure than localStorage but lost on page refresh — mitigated by silent refresh via the cookie on mount
- No rate limiting on auth endpoints — acceptable for an internal store tool, would add it before any public exposure

### What I'd Improve With More Time

- Add comprehensive tests for auth flow, order CRUD, and dashboard aggregation
- Add role-based access control (admin vs staff)
- Add order audit log — every status change recorded with timestamp and actor
- Add estimated delivery date with configurable SLA per garment type
- Add server-side pagination and sorting for the orders list
- Add OpenAPI/Swagger docs auto-generated from route definitions
- Move to paid Render plan to eliminate cold start latency