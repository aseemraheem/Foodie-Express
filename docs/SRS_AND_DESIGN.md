# FOODIE EXPRESS — Software Requirements Specification (SRS) & System Design

**Version:** 1.0.0  
**Brand Identity:** FOODIE EXPRESS (Original Food Delivery Platform)  
**Architecture:** Full-Stack Multi-Platform (Next.js Web + Expo Android Mobile + Node.js/Express REST API + Lakebase PostgreSQL on Neon)

---

## 1. Project Introduction

**FOODIE EXPRESS** is a commercial-grade, full-stack food ordering and delivery management platform that connects hungry customers with local partner restaurants. Customers can browse cuisines, search restaurants and dishes, customize items, manage a persistent server-side cart, calculate fees/discounts automatically, place orders with Cash on Delivery (or simulated demo online payment), and monitor order progress in real time using Server-Sent Events (SSE). Restaurant administrators manage the entire ecosystem—restaurants, menus, pricing, categories, users, sales analytics, and live order fulfillment—through a role-protected Admin Control Center.

### Architectural Justification
While Firebase Firestore was considered, **Lakebase PostgreSQL (Neon)** paired with **Node.js + Express** was selected because:
1. Food ordering requires **strict ACID transactions** during checkout (verifying prices server-side, creating `orders`, `order_items`, `payments`, and `order_status_history`, and emptying `cart_items` atomically).
2. **Third Normal Form (3NF) relational integrity** prevents orphaned records and enforces constraints via foreign keys and `CHECK` clauses.
3. **Server-Sent Events (SSE)** provide lightweight, zero-cost, firewall-friendly real-time order tracking across web and admin views.
4. **Built-in Node.js `crypto.scrypt` + signed JWT** delivers secure password hashing and stateless RBAC without fragile native C++ addon builds on Windows/Node 26.

---

## 2. Problem Statement

Local diners and small-to-medium restaurants often struggle with fragmented ordering workflows—manual phone orders, inaccurate pricing, unverified totals, lack of live delivery visibility, and poor administrative insight into daily revenue and popular dishes. FOODIE EXPRESS solves this with a unified, validated, real-time digital ordering ecosystem.

---

## 3. Project Objectives

1. Provide a fast, responsive, commercial-quality web application and Android-compatible mobile application sharing one unified backend API.
2. Enforce secure authentication (`scrypt` salted password hashes + JWT) and strict role-based access control (`customer` vs. `admin`).
3. Ensure accurate server-side price, delivery fee, service fee, and promo discount calculations.
4. Enable real-time order status tracking across all 6 lifecycle states (`Pending`, `Confirmed`, `Preparing`, `Out for Delivery`, `Delivered`, `Cancelled`).
5. Deliver a comprehensive Admin Console with live sales statistics and full CRUD management.

---

## 4. Scope

### In Scope
- Customer Web App (Home, Browse/Search, Restaurant Details, Menu Item Modal, Cart Drawer & Page, Checkout, Live Order Tracking, Order History, Profile & Address Book, Login/Register).
- Android-compatible Expo Mobile App sharing the same Express API.
- Admin Control Center (Sales Overview + 7-day chart, Live Order Management, Restaurants CRUD, Food Items CRUD, Categories CRUD, Users Management).
- Relational PostgreSQL database hosted on Neon with automated migrations & idempotent seeding.
- Automated integration test suite verifying core API, RBAC, cart, checkout, and admin flows.

### Out of Scope (Requires External Credentials)
- Live credit/debit card charging (Stripe/JazzCash/Easypaisa gateway keys not provided; replaced with safe `ONLINE_SIMULATED` demo toggle alongside full Cash on Delivery).
- Live GPS rider map telemetry (requires Google Maps / Mapbox keys and dedicated rider app).
- Production SMS/Email OTP verification (requires Twilio/Resend credentials).

---

## 5. Functional Requirements

| ID | Module | Requirement |
|---|---|---|
| FR-01 | Auth | Users can register with name, email, phone, and password (min 6 chars). Duplicate emails are rejected (`409`). |
| FR-02 | Auth | Users can log in with email/password. Invalid credentials return `401`. Inactive accounts return `403`. |
| FR-03 | Catalog | Customers can browse categories, restaurants, ratings, delivery times, and fees without logging in. |
| FR-04 | Search | Customers can search restaurants and food items dynamically and filter by cuisine, open status, or sort order. |
| FR-05 | Menu | Clicking a restaurant shows its full menu, dietary tags (`Popular`, `Vegetarian`, `Spicy`), and item details modal. |
| FR-06 | Cart | Authenticated customers can add items with special instructions, update quantities, remove items, or replace basket when switching restaurants. |
| FR-07 | Pricing | Backend calculates subtotal, delivery fee (free over Rs. 2,500), 5% service fee (cap Rs. 120), promo discounts (`FOODIE10`, `WELCOME200`, `EXPRESS50`), and final total. |
| FR-08 | Address | Customers can create, view, delete, and mark default delivery addresses. |
| FR-09 | Checkout | Orders are placed atomically inside a DB transaction creating order, item snapshots, payment record, and initial status history. |
| FR-10 | Orders | Customers can track live order progress via SSE, view full order history, and cancel orders while `Pending` or `Confirmed`. |
| FR-11 | Admin | Only `role = 'admin'` users can access `/api/admin/*`. Non-admins receive `403`. |
| FR-12 | Admin | Admins can manage categories, restaurants, menu items, prices, order statuses, users, and view revenue analytics. |

---

## 6. Non-Functional Requirements

- **Security:** Salted `scrypt` hashing (`timingSafeEqual`), JWT expiry (`7d`), `helmet` security headers, CORS rules, `express-rate-limit` on auth endpoints, Zod input validation, parameterized SQL queries (zero SQL injection), no secrets in frontend code.
- **Performance:** Indexed foreign keys, pooled Neon connections for runtime traffic, direct URL for migrations, lazy loading and skeleton loaders on frontend.
- **Reliability:** Atomic database transactions for checkout and status updates, graceful error handling, idempotent schema & seed scripts.
- **Usability:** Responsive mobile-first design (`320px` to `4K`), sticky mobile bottom navigation bar, clear empty/loading/error states, instant toast feedback.
- **Maintainability:** Clean separation of concerns (`routes`, `middleware`, `utils`, `db`, `context`, `components`), strict TypeScript on web and mobile.

---

## 7. UML & System Architecture Diagrams

### 7.1 Use Case Diagram
```mermaid
flowchart LR
    Guest([Guest Visitor])
    Customer([Customer])
    Admin([Administrator])

    subgraph FE["FOODIE EXPRESS Platform"]
        UC1["Browse Restaurants & Categories"]
        UC2["Search Food & Menus"]
        UC3["Register / Login"]
        UC4["Manage Cart & Promo Codes"]
        UC5["Manage Delivery Addresses"]
        UC6["Place Order (COD / Demo Pay)"]
        UC7["Track Order Status (Live SSE)"]
        UC8["View Order History & Cancel"]
        UC9["Manage Profile"]
        UC10["View Sales & Analytics Dashboard"]
        UC11["CRUD Restaurants, Menu & Categories"]
        UC12["Update Order Status"]
        UC13["Manage Customer Accounts"]
    end

    Guest --> UC1
    Guest --> UC2
    Guest --> UC3
    Customer --> UC1
    Customer --> UC2
    Customer --> UC4
    Customer --> UC5
    Customer --> UC6
    Customer --> UC7
    Customer --> UC8
    Customer --> UC9
    Admin --> UC10
    Admin --> UC11
    Admin --> UC12
    Admin --> UC13
```

### 7.2 DFD Level 0 (Context Diagram)
```mermaid
flowchart LR
    Customer["Customer (Web / Mobile)"]
    Admin["Administrator"]
    DB[("Lakebase PostgreSQL")]
    System(("FOODIE EXPRESS Platform"))

    Customer -->|"Browse, Cart, Address, Order, Auth"| System
    System -->|"Menus, Pricing, Confirmation, Live Status"| Customer
    Admin -->|"CRUD Catalog, Status Updates, User Actions"| System
    System -->|"Sales Stats, New Order Alerts, Reports"| Admin
    System <-->|"SQL Reads / ACID Transactions"| DB
```

### 7.3 DFD Level 1
```mermaid
flowchart TD
    C["Customer"]
    A["Admin"]

    P1(("1.0 Auth & RBAC"))
    P2(("2.0 Catalog & Search"))
    P3(("3.0 Cart & Pricing"))
    P4(("4.0 Order Processing"))
    P5(("5.0 Live Tracking (SSE)"))
    P6(("6.0 Admin Management"))

    DS1[("Users & Addresses")]
    DS2[("Categories, Restaurants & Food Items")]
    DS3[("Cart Items")]
    DS4[("Orders, Order Items, Payments & History")]

    C -->|"Credentials"| P1
    P1 <--> DS1
    C -->|"Search / Filter"| P2
    P2 <--> DS2
    C -->|"Add / Update Qty / Promo"| P3
    P3 <--> DS3
    P3 --> DS2
    C -->|"Checkout Request"| P4
    P4 <--> DS3
    P4 <--> DS1
    P4 --> DS4
    P4 -->|"Emit Events"| P5
    P5 -->|"Live Updates"| C
    A -->|"Catalog & Status Commands"| P6
    P6 <--> DS2
    P6 <--> DS4
    P6 <--> DS1
    P6 -->|"Status Broadcast"| P5
```

### 7.4 Entity-Relationship (ER) Diagram
```mermaid
erDiagram
    USERS ||--o{ ADDRESSES : has
    USERS ||--o{ CART_ITEMS : owns
    USERS ||--o{ ORDERS : places
    USERS ||--o{ PAYMENTS : makes
    USERS ||--o{ ORDER_STATUS_HISTORY : updates

    CATEGORIES ||--o{ RESTAURANTS : classifies
    CATEGORIES ||--o{ FOOD_ITEMS : tags

    RESTAURANTS ||--o{ FOOD_ITEMS : offers
    RESTAURANTS ||--o{ ORDERS : receives

    FOOD_ITEMS ||--o{ CART_ITEMS : referenced_in
    FOOD_ITEMS ||--o{ ORDER_ITEMS : snapshotted_in

    ORDERS ||--|{ ORDER_ITEMS : contains
    ORDERS ||--|| PAYMENTS : settled_by
    ORDERS ||--|{ ORDER_STATUS_HISTORY : tracks
    ADDRESSES ||--o{ ORDERS : shipped_to

    USERS {
        uuid id PK
        varchar full_name
        varchar email UK
        varchar phone
        text password_hash
        varchar role
        boolean is_active
        timestamptz created_at
    }
    RESTAURANTS {
        uuid id PK
        uuid category_id FK
        varchar name
        varchar slug UK
        varchar cuisine_type
        numeric rating
        int delivery_time_min
        int delivery_time_max
        numeric delivery_fee
        numeric min_order_amount
        boolean is_featured
        boolean is_open
    }
    FOOD_ITEMS {
        uuid id PK
        uuid restaurant_id FK
        uuid category_id FK
        varchar name
        numeric price
        numeric original_price
        boolean is_popular
        boolean is_vegetarian
        boolean is_spicy
        boolean is_available
    }
    ORDERS {
        uuid id PK
        varchar order_number UK
        uuid user_id FK
        uuid restaurant_id FK
        uuid address_id FK
        jsonb delivery_address_snapshot
        varchar status
        numeric subtotal
        numeric delivery_fee
        numeric service_fee
        numeric discount_amount
        numeric total_amount
        timestamptz created_at
    }
    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid food_item_id FK
        varchar item_name_snapshot
        numeric unit_price
        int quantity
        numeric line_total
    }
    PAYMENTS {
        uuid id PK
        uuid order_id FK
        uuid user_id FK
        varchar method
        varchar status
        numeric amount
        varchar transaction_ref
    }
```

### 7.5 Class Diagram (Core Domain Services)
```mermaid
classDiagram
    class User {
        +UUID id
        +String fullName
        +String email
        +String role
        +Boolean isActive
        +register()
        +login()
        +updateProfile()
    }
    class Restaurant {
        +UUID id
        +String name
        +String cuisineType
        +Decimal rating
        +Decimal deliveryFee
        +Boolean isOpen
        +getMenu()
    }
    class FoodItem {
        +UUID id
        +String name
        +Decimal price
        +Boolean isAvailable
    }
    class CartService {
        +addItem(foodItemId, qty, notes)
        +updateQuantity(cartItemId, qty)
        +removeItem(cartItemId)
        +calculateTotals(promoCode)
    }
    class OrderService {
        +placeOrder(addressId, paymentMethod, promoCode)
        +cancelOrder(orderId)
        +updateStatus(orderId, status, note)
        +streamOrderUpdates(orderId)
    }
    class PricingEngine {
        +SERVICE_FEE_RATE: 0.05
        +MAX_SERVICE_FEE: 120
        +FREE_DELIVERY_THRESHOLD: 2500
        +calculateTotals(items, fee, promo)
    }
    User "1" --> "*" OrderService : creates
    User "1" --> "1" CartService : maintains
    Restaurant "1" --> "*" FoodItem : lists
    OrderService --> PricingEngine : validates totals
    CartService --> PricingEngine : previews totals
```

### 7.6 Sequence Diagram — Order Checkout & Live Status Update
```mermaid
sequenceDiagram
    actor C as Customer
    participant W as Web / Mobile App
    participant API as Express REST API
    participant DB as Neon PostgreSQL
    participant SSE as SSE Event Bus
    actor A as Admin

    C->>W: Click "Place Order" (COD)
    W->>API: POST /api/orders (JWT, address_id, promo)
    API->>DB: BEGIN TRANSACTION
    API->>DB: Verify address & lock cart_items
    API->>API: Recalculate totals server-side
    API->>DB: INSERT orders, order_items, payments, status_history
    API->>DB: DELETE FROM cart_items
    API->>DB: COMMIT
    API->>SSE: emitNewOrder(order)
    SSE-->>A: Real-time new_order alert
    API-->>W: 201 Created (OrderDetail)
    W->>API: GET /api/orders/:id/stream (SSE)
    A->>API: PATCH /api/admin/orders/:id/status (Preparing)
    API->>DB: UPDATE orders + INSERT status_history
    API->>SSE: emitOrderUpdate(order)
    SSE-->>W: Instant status update (Preparing)
```

### 7.7 Activity Diagram — Customer Ordering Flow
```mermaid
flowchart TD
    Start([Start]) --> Browse["Browse Restaurants / Search Food"]
    Browse --> Select["Select Restaurant & Open Menu"]
    Select --> Pick["Open Dish Modal & Add to Cart"]
    Pick --> AuthCheck{"Logged In?"}
    AuthCheck -- No --> Login["Login / Register"]
    Login --> Pick
    AuthCheck -- Yes --> RestCheck{"Same Restaurant as Cart?"}
    RestCheck -- No --> Replace["Prompt Replace Basket"]
    Replace --> Cart["Update Cart Quantities / Promo"]
    RestCheck -- Yes --> Cart
    Cart --> Checkout["Select Address & Payment (COD / Demo)"]
    Checkout --> Place["Place Order (ACID Transaction)"]
    Place --> Track["Live Track Status (SSE)"]
    Track --> Delivered{"Delivered?"}
    Delivered -- No --> Cancel{"Cancel Requested?"}
    Cancel -- Yes --> Cancelled([Order Cancelled])
    Cancel -- No --> Track
    Delivered -- Yes --> End([Order Complete])
```

---

## 8. Database Design Summary

All 10 tables live in PostgreSQL 18 (`backend/src/db/schema.sql`):
1. `users` — customer/admin profiles with salted `scrypt` password hashes & RBAC role check.
2. `addresses` — user delivery addresses with default address flag.
3. `categories` — food cuisines (`Burgers`, `Pizza`, `Biryani`, `BBQ & Grill`, `Sushi`, `Asian Wok`, `Tacos`, `Healthy`, `Desserts`, `Cafe`).
4. `restaurants` — partner kitchens with ratings, prep windows, fees, minimum order, and open/featured flags.
5. `food_items` — menu items linked to restaurants and categories with price & dietary flags.
6. `cart_items` — persistent server-side cart unique per `(user_id, food_item_id)`.
7. `orders` — order headers with immutable `delivery_address_snapshot` JSONB and verified totals.
8. `order_items` — immutable line-item snapshots (protecting order history from future menu price edits).
9. `payments` — COD or `ONLINE_SIMULATED` payment records with status transitions (`Pending`, `Paid`, `Failed`, `Refunded`).
10. `order_status_history` — timestamped audit trail powering the live status timeline.

All tables include `created_at` and automatic `updated_at` triggers.
