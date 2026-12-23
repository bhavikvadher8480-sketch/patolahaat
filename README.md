# PatolaHaat – Multi-Vendor Patola Marketplace

**Tagline:** *"Connecting Tradition with the World."*

PatolaHaat is a responsive multi-vendor marketplace with an **AngularJS 1.x** storefront and a **Node.js/Express + PostgreSQL** backend. Sellers fulfill their own orders and provide courier/AWB details; customers and admins can review order progress in the existing portals.

> **Payment status:** Razorpay server checkout support is implemented behind environment configuration. Checkout remains disabled until approved live/test credentials and the webhook secret are configured. The app does not accept COD or create paid orders from frontend state.

---

## Technology Stack

- **HTML5 & CSS3** (Custom design system using CSS Variables, CSS Grid, Flexbox, responsive breakpoints)
- **Vanilla JavaScript & AngularJS 1.8.3** (`ngRoute`, `ngAnimate` via CDN)
- **3D & Motion:** Three.js (`r128`) interactive WebGL silk drapes & Gujarat craft constellation, GSAP (`3.12.5`) + ScrollTrigger choreography, HTML5 Canvas Warp & Weft visualizer
- **Typography:** Google Fonts (`Cormorant Garamond` for headings & `Lora` / `Lora Medium` for body and buttons)
- **Icons:** Font Awesome 6 (CDN)
- **Visual Assets:** Custom local SVG textile patterns, hero artwork, category visuals, and seller emblems (`assets/images/`)
- **Persistence:** Browser `localStorage` (`patolahaat_v1_*` namespace)
- **Backend:** Node.js 20+, Express, PostgreSQL, server-side sessions
- **Courier tracking:** Manual seller updates by default; optional Shiprocket API and webhook support

---

## Folder Structure

```text
patola/
├── index.html
├── README.md
├── assets/
│   └── images/
│       ├── logo-patolahaat.svg
│       ├── patolahaat-logo.png
│       ├── patolahaat-wordmark.png
│       ├── hero-patola.svg
│       ├── craft-story.svg
│       ├── placeholder-patola.svg
│       ├── categories/        (cat-1.svg .. cat-8.svg)
│       ├── sellers/           (seller-1.svg .. seller-12.svg)
│       └── products/          (prod-1.svg .. prod-32.svg + detail SVGs)
├── css/
│   ├── variables.css
│   ├── main.css
│   ├── components.css
│   ├── public.css
│   ├── customer.css
│   ├── seller.css
│   ├── admin.css
│   └── responsive.css
├── js/
│   ├── app.js
│   ├── routes.js
│   ├── utils/formatters.js
│   ├── data/                  (categories, sellers, products, customers, orders, reviews, coupons)
│   ├── services/              (Storage, Data, Notification, Auth, Product, Seller, Customer, Cart, Wishlist, Commission, Order)
│   ├── directives/commonDirectives.js
│   ├── filters/commonFilters.js
│   └── controllers/           (public, auth, customer, seller, admin)
└── views/
    ├── public/                (16 public views)
    ├── auth/                  (5 auth views)
    ├── customer/              (11 customer/cart/checkout views)
    ├── seller/                (14 seller studio views)
    └── admin/                 (16 admin console views)
```

---

## Run the Application

1. Install Node.js 20+ and PostgreSQL. Create a database named `patolahaat` and a database user with permission to connect and create tables.
2. Copy `.env.example` to `.env` and set `DATABASE_URL` and a random `SESSION_SECRET` of at least 32 characters.
3. Install dependencies, create the schema, and load the development catalog and demo accounts:

```powershell
npm install
npm run db:migrate
npm run db:seed
npm start
```

Open `http://localhost:1000/`. Express serves both the app and its `/api` endpoints. Do not use a separate static server for this backend setup.

For development with automatic server restarts, run `npm run dev` instead of `npm start`.

The development seeder is intended for local/demo use. It does not create demo accounts in production unless `ALLOW_DEMO_SEED=true` is explicitly set.

### Environment variables

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `SESSION_SECRET` | Yes | Random server-side session signing secret; 32+ characters |
| `DEMO_ADMIN_PASSWORD` / `DEMO_SELLER_PASSWORD` / `DEMO_CUSTOMER_PASSWORD` | Local seed | Set each to a private password of at least 10 characters before running the development seeder |
| `SESSION_SECURE_COOKIE` | Production | Set `true` when served over HTTPS |
| `DATABASE_SSL` | No | Set `true` when PostgreSQL requires verified TLS |
| `DATABASE_POOL_SIZE` | No | PostgreSQL connection pool size (default `10`) |
| `TRUST_PROXY` | No | Set `true` behind one trusted reverse proxy |
| `CORS_ALLOWED_ORIGINS` | No | Comma-separated additional HTTPS origins permitted to call the API |
| `SHIPROCKET_EMAIL` | No | Shiprocket API account email; enables live AWB tracking |
| `SHIPROCKET_PASSWORD` | No | Shiprocket API password |
| `SHIPROCKET_API_BASE_URL` | No | Defaults to `https://apiv2.shiprocket.in/v1/external` |
| `SHIPROCKET_WEBHOOK_SECRET` | No | HMAC-SHA256 signing secret for authenticated courier webhooks |
| `RAZORPAY_KEY_ID` | Payment | Razorpay API key ID; required to create checkout orders |
| `RAZORPAY_KEY_SECRET` | Payment | Razorpay API key secret; server-side only |
| `RAZORPAY_WEBHOOK_SECRET` | Payment | HMAC signing secret for verified payment webhooks |
| `FIREBASE_API_KEY` / `FIREBASE_AUTH_DOMAIN` / `FIREBASE_PROJECT_ID` | Push notifications | Public Firebase Web App configuration |
| `FIREBASE_STORAGE_BUCKET` / `FIREBASE_MESSAGING_SENDER_ID` / `FIREBASE_APP_ID` | Push notifications | Remaining Firebase Web App configuration |
| `FIREBASE_VAPID_KEY` | Push notifications | Web Push certificate public key from Firebase Cloud Messaging |
| `GOOGLE_APPLICATION_CREDENTIALS` | Push notifications | Server-only path to a Firebase service-account JSON file; never expose or commit this file |
| `OTP_SECRET` | OTP | Random secret used to HMAC OTP codes; defaults to the session secret only if omitted |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` | Email OTP | SMTP server settings for email verification |
| `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | Email OTP | SMTP credentials and sender address |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_FROM_NUMBER` | SMS OTP | Twilio credentials and sender number |

Keep `.env` out of source control and configure courier credentials only on the server. Without Shiprocket credentials, sellers can still enter shipping details and seller-reported tracking notes; live courier events and verified delivery are unavailable.

To receive Shiprocket webhook events, configure the provider to call `https://<your-host>/api/webhooks/shiprocket` and send an HMAC-SHA256 signature of the exact raw request body in `x-shiprocket-signature` (hex, optionally prefixed with `sha256=`). Configure the same signing secret in `SHIPROCKET_WEBHOOK_SECRET`. The endpoint stores provider event IDs and deduplicates replayed events; only enable it if the courier provider supports signed webhooks with this format.

### Seller mobile push notifications

The seller push flow uses the signed Razorpay `payment.captured` webhook as its sole sale-confirmation trigger. The seller's device token and a privacy-safe notification history entry are stored in PostgreSQL. FCM data messages are sent only to that seller's registered devices; Socket.IO sends an in-app refresh event only to the same seller's authenticated session. Browser push requires HTTPS (localhost is allowed for development), Android Chrome support, and the seller's explicit notification permission.

Configure the Firebase Web App values and VAPID public key above, then set `GOOGLE_APPLICATION_CREDENTIALS` to an absolute path to the Firebase service-account JSON on the server. Keep that JSON outside the project/repository. The PostgreSQL migration is applied by the existing `npm run db:migrate` command and on server startup.

---

### Demo accounts

After setting the demo password variables in `.env` and running `npm run db:seed`, sign in via `#!/login` or use the demo role switcher:

| Role | Email | Password environment variable | Portal Route |
| :--- | :--- | :--- | :--- |
| **Customer** | `customer@patolahaat.demo` | `DEMO_CUSTOMER_PASSWORD` | `#!/account` |
| **Seller** | `seller@patolahaat.demo` | `DEMO_SELLER_PASSWORD` | `#!/seller-dashboard` |
| **Admin** | `admin@patolahaat.demo` | `DEMO_ADMIN_PASSWORD` | `#!/admin` |

Use private local-only values and remove demo accounts before exposing a deployment to the public internet.

### Shipping workflow

- Checkout prices and available stock are loaded from PostgreSQL; mixed-vendor carts become separate seller orders.
- Sellers confirm orders, move them through processing and packing, then submit courier, AWB, shipment date, and optional HTTPS tracking URL. Seller status changes are limited to Confirmed, Processing, Packed, and Shipped.
- Sellers can add non-verified tracking-history notes. These do not change the order status or confirm courier movement.
- Customer and seller order pages can request a Shiprocket refresh. Signed webhooks and authenticated API refreshes store verified courier events; only a verified courier event can automatically set `In Transit`, `Out for Delivery`, or `Delivered`.
- Admins can view all orders, support cases, and audit history. Status corrections require a reason and are logged with the admin ID. Setting Delivered without courier proof is labeled as an admin override and does not invent a delivery date.
- Real payment capture and refunds are not yet integrated; checkout remains disabled until a verified online payment provider is configured.

---

## Available Routes (62 Routes)

### Public Website
- `#!/` – Home
- `#!/shop` – Explore Patola / Shop (filters, search, sorting, grid/list toggle, pagination)
- `#!/product/:id` – Product Details
- `#!/categories` – Categories
- `#!/category/:slug` – Category Details
- `#!/sellers` – Explore Sellers
- `#!/seller/:id` – Individual Seller Store
- `#!/about`, `#!/contact`, `#!/faq`, `#!/how-it-works`, `#!/become-a-seller`
- `#!/privacy-policy`, `#!/terms`, `#!/refund-policy`, `#!/shipping-policy`

### Authentication
- `#!/login`, `#!/register`, `#!/seller-register`, `#!/forgot-password`, `#!/reset-password`

### Customer Portal
- `#!/account`, `#!/account/profile`, `#!/account/addresses`, `#!/account/orders`, `#!/account/orders/:id`, `#!/account/wishlist`, `#!/cart`, `#!/checkout`, `#!/payment-result`, `#!/account/reviews`, `#!/account/settings`

### Seller Portal
- `#!/seller-dashboard`, `#!/seller-dashboard/products`, `#!/seller-dashboard/products/add`, `#!/seller-dashboard/products/:id/edit`, `#!/seller-dashboard/products/:id`, `#!/seller-dashboard/orders`, `#!/seller-dashboard/orders/:id`, `#!/seller-dashboard/earnings`, `#!/seller-dashboard/transactions`, `#!/seller-dashboard/promotions`, `#!/seller-dashboard/reviews`, `#!/seller-dashboard/profile`, `#!/seller-dashboard/settings`, `#!/seller-dashboard/help`

### Admin Portal
- `#!/admin`, `#!/admin/sellers`, `#!/admin/sellers/:id`, `#!/admin/products`, `#!/admin/products/:id`, `#!/admin/orders`, `#!/admin/orders/:id`, `#!/admin/customers`, `#!/admin/customers/:id`, `#!/admin/commissions`, `#!/admin/promotions`, `#!/admin/reports`, `#!/admin/categories`, `#!/admin/coupons`, `#!/admin/settings`, `#!/admin/profile`

---

## Current Limitations

- Product category selections and seller listings are persisted in browser `localStorage` (`patolahaat_v1_*`); the shop filters that catalog by category. Existing demo products are migrated from legacy category slugs into the six fixed categories on load.
- Order, user, shipment, notification, audit, and support-case data are stored in PostgreSQL. Catalog/profile management screens that have not been migrated still use the existing browser demo data.
- Image uploads inside the Seller Portal use browser `FileReader` to store base64 previews locally (large images are subject to browser `localStorage` quota limits).
- API authentication and role checks use server-side sessions. Demo role-switch buttons only work when the seeded demo accounts exist.
- Shiprocket integration is optional; automatic courier updates require valid account credentials and a correctly configured webhook. No live tracking is fabricated when it is unavailable.
#   p a t o l a h a a t  
 #   p a t o l a h a a t  
 