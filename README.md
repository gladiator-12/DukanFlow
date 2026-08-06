# DukanFlow - Shop Management Platform (منصة تسيير المحلات)

DukanFlow is a robust multi-tenant Shop & Inventory Management platform built with a high-security backend architecture, role-based permissions (Owner vs. Employee), append-only inventory audit logging, and responsive RTL/LTR UI supporting Arabic, French, and English.

---

## 🌟 Key Features

1. **Multi-Tenant Shop Architecture**:
   - Every database record is strictly tied to a `shop_id`.
   - Complete tenant isolation prevents cross-store data leaks.

2. **Role-Based Access Control (RBAC)**:
   - **Shop Owner (`owner`)**:
     - Full management of products, pricing, cost prices, categories, and staff accounts.
     - Permission to add/edit/delete products and change product pricing.
   - **Employee (`employee`)**:
     - Permission to view products, log sales (`sale`), restocks (`restock`), and inventory adjustments (`adjustment`).
     - **STRICTLY PROHIBITED** from altering product sell prices (`price`) or cost prices (`cost_price`).
     - Cannot delete products or manage user roles.

3. **Append-Only Inventory Log (`inventory_movements`)**:
   - Immutable historical audit log.
   - Database triggers prohibit any `UPDATE` or `DELETE` operations on movement records.

4. **Automated Stock Movements**:
   - Creating a product with initial stock automatically records an atomic `restock` movement log.
   - Stock updates are atomic to prevent race conditions.

5. **Multi-Language & RTL Support**:
   - 🇲🇦 **العربية (Arabic - Moroccan Dialect / MSA)** with automatic Right-to-Left (RTL) layout.
   - 🇫🇷 **Français**.
   - 🇬🇧 **English**.

6. **Barcode Scanner & Camera Integration**:
   - Live camera barcode reader for fast mobile POS lookup.

7. **Export & Analytics**:
   - CSV export for products and movement history.
   - Interactive SQL Schema viewer to inspect database structure and triggers.

---

## 🗄️ Database Architecture (`schema.sql`)

The system relies on 5 core relational tables:
1. `users`: System users with `role` (`owner` or `employee`) and `shop_id`.
2. `shops`: Multi-tenant shop definitions linked to `owner_id`.
3. `categories`: Product categories per shop.
4. `products`: Inventory items with `price`, `cost_price`, `quantity`, `low_stock_threshold`, and `barcode`.
5. `inventory_movements`: Immutable log of stock changes (`type`: `sale`, `restock`, `adjustment`, `archive`).

### Database Triggers Included:
- `trg_prevent_movement_update`: Blocks modifications to movement records.
- `trg_prevent_movement_delete`: Blocks deletions from movement records.
- `trg_check_product_price_permissions`: Enforces employee price modification ban at the DB layer using `@current_user_id`.
- `trg_prevent_role_escalation`: Blocks self-role/shop modifications.

---

## 🚀 Setup & Installation Guide

### Option 1: Running in XAMPP / PHP / MySQL Environment
1. Start **Apache** and **MySQL** in XAMPP Control Panel.
2. Open **phpMyAdmin** (`http://localhost/phpmyadmin`).
3. Create a new database named `dukanflow_db`.
4. Import the `schema.sql` file provided in the repository root.
5. Deploy PHP API scripts to your `htdocs` directory.

### Option 2: Running Node.js / Express Full-Stack App
1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:3000` in your browser.

---

## 🔑 Demo Account Credentials

Use these credentials to test role-based behavior:

| Role | Email | Password | Permissions |
|---|---|---|---|
| **Shop Owner** | `owner@baraka.ma` | `password123` | Full access (price editing, employee management, categories) |
| **Employee** | `employee@baraka.ma` | `password123` | Operational access (sales, restock, view history; price edit blocked) |

---

## 📡 API Reference

### Auth Endpoints
- `POST /api/register` -> `{ shop_name, full_name, email, password }`
- `POST /api/login` -> `{ email, password }`
- `POST /api/logout` -> Destroys session
- `GET  /api/me` -> Returns active user session & shop metadata

### Products API
- `GET    /api/products` -> List shop products (filterable by search, category, status)
- `POST   /api/products` -> Create product (creates initial `restock` log if quantity > 0)
- `PUT    /api/products/:id` -> Update product (Role check: Employees blocked from updating price/cost_price)
- `DELETE /api/products/:id` -> Delete/archive product (Owner only)

### Stock Movements API
- `POST /api/restock` -> `{ product_id, quantity_change, type, note }` -> Updates stock & creates audit movement log in single transaction
- `GET  /api/movements` -> List immutable movement history

### Categories & Users API
- `GET    /api/categories` -> List categories
- `POST   /api/categories` -> Add category (Owner only)
- `DELETE /api/categories/:id` -> Remove category (Owner only)
- `GET    /api/users` -> List shop staff (Owner only)
- `POST   /api/users` -> Add employee (Owner only)
- `GET    /api/dashboard` -> Summary analytics & low stock warnings
- `GET    /api/export/csv` -> Download CSV report
