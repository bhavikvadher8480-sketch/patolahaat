# PatolaHaat – Multi-Vendor Patola Marketplace (Frontend Prototype)

**Tagline:** *"Connecting Tradition with the World."*

PatolaHaat is a complete, responsive, frontend-only multi-vendor ecommerce marketplace prototype built with **AngularJS 1.x**, **HTML5**, **CSS3**, and **browser LocalStorage**. It demonstrates how independent Patola weavers and textile houses across Gujarat can showcase and sell through six fixed collections: Double Ikat Patola, Rajkot Single Ikat Patola, Semi Ikat Patola, Traditional Patola Sarees, Fancy Patola Sarees, and Twill Ikat Sarees.

> **Prototype Disclaimer:** This is a frontend-only prototype. There is no backend server, database, real authentication, or real payment gateway. All data and actions run locally in your browser using mock datasets and `localStorage`.

---

## Technology Stack

- **HTML5 & CSS3** (Custom design system using CSS Variables, CSS Grid, Flexbox, responsive breakpoints)
- **Vanilla JavaScript & AngularJS 1.8.3** (`ngRoute`, `ngAnimate` via CDN)
- **3D & Motion:** Three.js (`r128`) interactive WebGL silk drapes & Gujarat craft constellation, GSAP (`3.12.5`) + ScrollTrigger choreography, HTML5 Canvas Warp & Weft visualizer
- **Typography:** Google Fonts (`Cormorant Garamond` for headings & `Lora` / `Lora Medium` for body and buttons)
- **Icons:** Font Awesome 6 (CDN)
- **Visual Assets:** Custom local SVG textile patterns, hero artwork, category visuals, and seller emblems (`assets/images/`)
- **Persistence:** Browser `localStorage` (`patolahaat_v1_*` namespace)

---

## Folder Structure

```text
patola/
├── index.html
├── README.md
├── assets/
│   └── images/
│       ├── logo-patolahaat.svg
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

## How to Run the Application

Because AngularJS `ngRoute` loads HTML view templates via XHR, serve the folder using any local static HTTP server:

```bash
# Windows (PowerShell / Command Prompt)
python -m http.server 8080
# or:
py -m http.server 8080

# macOS / Linux
python3 -m http.server 8080

# Or using Node.js (if Python is unavailable)
npx serve -l 8080
```

Then open `http://localhost:8080/` in your browser.

---

## Demo Account Credentials (Simulated)

You can sign in via `#!/login` or use the 1-click role switcher buttons in the top **Demo Environment** strip:

| Role | Email | Password | Portal Route |
| :--- | :--- | :--- | :--- |
| **Customer** | `customer@patolahaat.demo` | `customer123` | `#!/account` |
| **Seller** | `seller@patolahaat.demo` | `seller123` | `#!/seller-dashboard` |
| **Admin** | `admin@patolahaat.demo` | `admin123` | `#!/admin` |

*(Demo coupon codes for Cart/Checkout: `HERITAGE10`, `PATOLA15`, `FESTIVE2500`, `WELCOME500`)*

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

### Authentication (Simulated)
- `#!/login`, `#!/register`, `#!/seller-register`, `#!/forgot-password`, `#!/reset-password`

### Customer Portal
- `#!/account`, `#!/account/profile`, `#!/account/addresses`, `#!/account/orders`, `#!/account/orders/:id`, `#!/account/wishlist`, `#!/cart`, `#!/checkout`, `#!/payment-result`, `#!/account/reviews`, `#!/account/settings`

### Seller Portal
- `#!/seller-dashboard`, `#!/seller-dashboard/products`, `#!/seller-dashboard/products/add`, `#!/seller-dashboard/products/:id/edit`, `#!/seller-dashboard/products/:id`, `#!/seller-dashboard/orders`, `#!/seller-dashboard/orders/:id`, `#!/seller-dashboard/earnings`, `#!/seller-dashboard/transactions`, `#!/seller-dashboard/promotions`, `#!/seller-dashboard/reviews`, `#!/seller-dashboard/profile`, `#!/seller-dashboard/settings`, `#!/seller-dashboard/help`

### Admin Portal
- `#!/admin`, `#!/admin/sellers`, `#!/admin/sellers/:id`, `#!/admin/products`, `#!/admin/products/:id`, `#!/admin/orders`, `#!/admin/orders/:id`, `#!/admin/customers`, `#!/admin/customers/:id`, `#!/admin/commissions`, `#!/admin/promotions`, `#!/admin/reports`, `#!/admin/categories`, `#!/admin/coupons`, `#!/admin/settings`, `#!/admin/profile`

---

## Prototype Limitations

- Product category selections and seller listings are persisted in browser `localStorage` (`patolahaat_v1_*`); the shop filters that catalog by category. Existing demo products are migrated from legacy category slugs into the six fixed categories on load.
- This prototype has no server-side database; clearing browser storage or clicking **Reset Demo Data** in Admin Settings restores defaults.
- Image uploads inside the Seller Portal use browser `FileReader` to store base64 previews locally (large images are subject to browser `localStorage` quota limits).
- Authentication and role protection are client-side UI simulations only.
