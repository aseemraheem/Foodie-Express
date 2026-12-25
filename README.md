# 🍔 FOODIE EXPRESS
### Full-Stack Food Ordering & Delivery Platform

A commercial-quality, Foodpanda-inspired full-stack food delivery platform built to provide a seamless food ordering experience through web and mobile applications.

Foodie Express combines modern frontend technologies, a secure backend API, real-time order tracking, and a PostgreSQL database to deliver a complete food ordering solution.

---

## 🚀 Technology Stack

| Layer | Technologies |
|---|---|
| **Web Frontend (`web/`)** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons |
| **Mobile App (`mobile/`)** | React Native, Expo, Android Support, EAS APK Build |
| **Backend API (`backend/`)** | Node.js, Express.js, Zod Validation, JWT Authentication |
| **Password Security** | Salted `scrypt` Password Hashing |
| **Real-Time Updates** | Server-Sent Events (SSE) |
| **Database** | Lakebase PostgreSQL 18 hosted on Neon |
| **Testing** | Automated Backend Integration Tests |

---

## ✨ Key Features

### 🛍️ Customer Features

- Browse available restaurants.
- Search and filter restaurants and food items.
- Explore restaurant-specific menus.
- View detailed food information through item modals.
- Add food items to a persistent shopping cart.
- Apply promotional discount codes.
- Free delivery threshold support.
- Manage delivery addresses through an address book.
- Complete checkout using:
  - Cash on Delivery (COD)
  - Demo Online Payment
- Track orders with real-time SSE updates.
- View previous orders and order history.
- Manage customer profile information.

### 🛡️ Admin Dashboard

A protected, role-based admin dashboard for managing platform operations.

- Sales KPIs and business statistics.
- 7-Day Revenue Chart.
- Live Order Stream.
- Real-time order monitoring.
- Update and manage order statuses.
- Restaurant management (CRUD).
- Menu item management (CRUD).
- Food category management (CRUD).
- User management.

### 📱 Responsive Design

- Responsive desktop, tablet, and mobile layouts.
- Mobile-friendly bottom navigation bar.
- Consistent user experience across screen sizes.
- Modern and intuitive user interface.

### 🔐 Security & Reliability

- JWT-based authentication.
- Role-Based Access Control (RBAC).
- Salted `scrypt` password hashing.
- Request validation using Zod.
- ACID-compliant database transactions during checkout.
- Real-time order updates using Server-Sent Events.

---

## 🧪 Testing & Quality Assurance

**Backend Integration Tests: 12/12 Passing**

- Automated backend integration testing.
- Tests executed against the live Neon PostgreSQL database.
- Database transaction testing.
- API validation and functionality testing.

---

## 🗄️ Database

Foodie Express uses PostgreSQL 18 hosted on Neon.

**Database Highlights:**
- 10 normalized database tables.
- ACID-compliant checkout transactions.
- Structured relational data management.
- Secure authentication and user management.
- Persistent order and restaurant records.

---

## 📚 Software Engineering Documentation

Complete Software Engineering documentation is available in the `docs/` directory.

| Document | Description |
|---|---|
| [SRS & System Design](./docs/SRS_AND_DESIGN.md) | SRS, UML, DFD, ER Diagram, Class Diagram, Sequence Diagram, and Activity Diagram |
| [Testing Report](./docs/TESTING_REPORT.md) | Testing strategy, test cases, and results |
| [Installation & Deployment Guide](./docs/INSTALLATION_AND_DEPLOYMENT.md) | Installation, deployment, and Android APK build instructions |
| [User Manual](./docs/USER_MANUAL.md) | Complete platform usage instructions |

---

## 📁 Project Structure

```text
FOODIE-EXPRESS/
│
├── web/              # Next.js Web Application
│
├── mobile/           # React Native + Expo Mobile App
│
├── backend/          # Node.js + Express Backend API
│
├── docs/             # Software Engineering Documentation
│   ├── SRS_AND_DESIGN.md
│   ├── TESTING_REPORT.md
│   ├── INSTALLATION_AND_DEPLOYMENT.md
│   └── USER_MANUAL.md
│
└── README.md         # Project Overview
```

---

## 🔗 Quick Links

- 📄 [SRS & System Design](./docs/SRS_AND_DESIGN.md)
- 🧪 [Testing Report](./docs/TESTING_REPORT.md)
- ⚙️ [Installation, Deployment & APK Build Guide](./docs/INSTALLATION_AND_DEPLOYMENT.md)
- 📖 [User Manual](./docs/USER_MANUAL.md)

---

## 🎯 Project Objective

The main objective of Foodie Express is to develop a modern, reliable, and user-friendly food ordering platform that simplifies the process of discovering restaurants, ordering food, making payments, and tracking deliveries.

The platform also provides administrators with an efficient dashboard to manage restaurants, menus, customers, and orders.

---

<p align="center">
  <strong>FOODIE EXPRESS</strong><br>
  <em>Good Food. Easy Ordering.</em>
</p>
