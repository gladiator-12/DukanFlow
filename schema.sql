-- =============================================================
-- DukanFlow - Shop Management Platform
-- MULTI-TENANT DATABASE-PER-SHOP ARCHITECTURE
-- =============================================================
--
-- ARCHITECTURE OVERVIEW:
-- ┌─────────────────────────────────────────────────────────┐
-- │  CENTRAL DATABASE: dukanflow_db                         │
-- │  Stores ONLY:                                           │
-- │    • users (authentication for all accounts)            │
-- │    • shops (platform-level shop registry)               │
-- └─────────────────────────────────────────────────────────┘
--                          │
--        ┌─────────────────┼─────────────────┐
--        ▼                 ▼                 ▼
-- ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
-- │ dukanflow_   │  │ dukanflow_   │  │ dukanflow_   │
-- │ shop_shop-001│  │ shop_shop-002│  │ shop_shop-003│
-- │              │  │              │  │              │
-- │ • employees  │  │ • employees  │  │ • employees  │
-- │ • categories │  │ • categories │  │ • categories │
-- │ • products   │  │ • products   │  │ • products   │
-- │ • inventory_ │  │ • inventory_ │  │ • inventory_ │
-- │   movements  │  │   movements  │  │   movements  │
-- │ • sales      │  │ • sales      │  │ • sales      │
-- │ • sale_items │  │ • sale_items │  │ • sale_items │
-- └──────────────┘  └──────────────┘  └──────────────┘
--
-- Each shop gets its OWN dedicated MySQL database for:
--   • Products inventory
--   • Sales & invoices
--   • Employees (staff)
--   • Categories
--   • Inventory movements (append-only audit log)
--
-- This provides complete data isolation between shops.
-- =============================================================

-- =============================================================
-- 1. CENTRAL DATABASE (dukanflow_db)
-- Stores platform-level data: users & shops registry
-- =============================================================

CREATE DATABASE IF NOT EXISTS `dukanflow_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `dukanflow_db`;

-- -------------------------------------------------------------
-- 1.1 Table: users
-- Stores ALL system users (Platform Admin, Shop Owners, Employees)
-- Used for authentication across the entire platform
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` CHAR(36) NOT NULL,
  `shop_id` CHAR(36) DEFAULT NULL,
  `full_name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'owner', 'employee') NOT NULL DEFAULT 'employee',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_users_shop_id` (`shop_id`),
  INDEX `idx_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 1.2 Table: shops
-- Stores multi-tenant shop records (platform registry)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shops` (
  `id` CHAR(36) NOT NULL,
  `owner_id` CHAR(36) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `logo_url` VARCHAR(500) DEFAULT NULL,
  `currency` VARCHAR(10) NOT NULL DEFAULT 'MAD',
  `business_type` VARCHAR(50) DEFAULT 'retail',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Add Foreign Key constraint for users.shop_id -> shops.id
ALTER TABLE `users`
  ADD CONSTRAINT `fk_users_shop`
  FOREIGN KEY (`shop_id`) REFERENCES `shops` (`id`) ON DELETE SET NULL;

-- =============================================================
-- 2. PER-SHOP DATABASE TEMPLATE
-- Each shop gets its own database named: dukanflow_shop_{shopId}
-- The schema below is applied automatically when a shop registers
-- =============================================================

-- Example: CREATE DATABASE `dukanflow_shop_shop-001` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE `dukanflow_shop_shop-001`;

-- -------------------------------------------------------------
-- 2.1 Table: employees
-- Stores shop employees (staff members) - isolated per shop
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `employees` (
  `id` CHAR(36) NOT NULL,
  `full_name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('owner', 'employee') NOT NULL DEFAULT 'employee',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_employees_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 2.2 Table: categories
-- Product categories for this shop
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `categories` (
  `id` CHAR(36) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 2.3 Table: products
-- Products inventory for this shop
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `products` (
  `id` CHAR(36) NOT NULL,
  `category_id` CHAR(36) DEFAULT NULL,
  `name` VARCHAR(255) NOT NULL,
  `price` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `cost_price` DECIMAL(12, 2) DEFAULT 0.00,
  `quantity` INT NOT NULL DEFAULT 0,
  `low_stock_threshold` INT NOT NULL DEFAULT 3,
  `barcode` VARCHAR(100) DEFAULT NULL,
  `image_url` VARCHAR(500) DEFAULT NULL,
  `status` ENUM('active', 'archived') NOT NULL DEFAULT 'active',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_products_category_id` (`category_id`),
  INDEX `idx_products_barcode` (`barcode`),
  FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 2.4 Table: inventory_movements (APPEND-ONLY LOG)
-- Records every inventory change (sale, restock, adjustment, archive)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `inventory_movements` (
  `id` CHAR(36) NOT NULL,
  `product_id` CHAR(36) NOT NULL,
  `employee_id` CHAR(36) DEFAULT NULL,
  `type` ENUM('sale', 'restock', 'adjustment', 'archive') NOT NULL,
  `quantity_change` INT NOT NULL,
  `note` TEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_movements_product_id` (`product_id`),
  INDEX `idx_movements_employee_id` (`employee_id`),
  FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 2.5 Table: sales (Invoices Header)
-- Stores POS sales headers for this shop
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `sales` (
  `id` CHAR(36) NOT NULL,
  `employee_id` CHAR(36) DEFAULT NULL,
  `invoice_number` VARCHAR(30) NOT NULL,
  `customer_name` VARCHAR(150) DEFAULT NULL,
  `customer_phone` VARCHAR(30) DEFAULT NULL,
  `subtotal` DECIMAL(12,2) NOT NULL,
  `discount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total` DECIMAL(12,2) NOT NULL,
  `payment_method` ENUM('cash','card','credit') NOT NULL DEFAULT 'cash',
  `status` ENUM('completed','refunded','cancelled') NOT NULL DEFAULT 'completed',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_invoice_number` (`invoice_number`),
  INDEX `idx_sales_employee_id` (`employee_id`),
  FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 2.6 Table: sale_items (Invoice Line Items - Append-Only)
-- Stores detailed items for each sale
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `sale_items` (
  `id` CHAR(36) NOT NULL,
  `sale_id` CHAR(36) NOT NULL,
  `product_id` CHAR(36) NOT NULL,
  `product_name` VARCHAR(200) NOT NULL,
  `unit_price` DECIMAL(12,2) NOT NULL,
  `quantity` INT NOT NULL,
  `line_total` DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_sale_items_sale_id` (`sale_id`),
  INDEX `idx_sale_items_product_id` (`product_id`),
  FOREIGN KEY (`sale_id`) REFERENCES `sales` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- DATABASE TRIGGERS FOR SECURITY & APPEND-ONLY AUDIT LOGS
-- (Applied to each shop's database)
-- =============================================================

DELIMITER $$

-- Trigger 1: Prevent any UPDATE on inventory_movements (Append-Only)
CREATE TRIGGER `trg_prevent_movement_update`
BEFORE UPDATE ON `inventory_movements`
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
  SET MESSAGE_TEXT = 'SECURITY ERROR: Inventory movements log is append-only and cannot be modified.';
END$$

-- Trigger 2: Prevent any DELETE on inventory_movements (Append-Only)
CREATE TRIGGER `trg_prevent_movement_delete`
BEFORE DELETE ON `inventory_movements`
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
  SET MESSAGE_TEXT = 'SECURITY ERROR: Inventory movements log is append-only and cannot be deleted.';
END$$

-- Trigger 3: Prevent employees from modifying product price or cost_price
CREATE TRIGGER `trg_check_product_price_permissions`
BEFORE UPDATE ON `products`
FOR EACH ROW
BEGIN
  DECLARE user_role VARCHAR(20);
  
  -- Check user session variable @current_user_id set by backend API
  IF @current_user_id IS NOT NULL THEN
    SELECT `role` INTO user_role FROM `employees` WHERE `id` = @current_user_id LIMIT 1;
    
    IF user_role = 'employee' AND (OLD.price != NEW.price OR OLD.cost_price != NEW.cost_price) THEN
      SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'PERMISSION DENIED: Employees are not allowed to modify product prices or cost prices.';
    END IF;
  END IF;
END$$

-- Trigger 4: Prevent users from self-elevating their role
CREATE TRIGGER `trg_prevent_role_escalation`
BEFORE UPDATE ON `employees`
FOR EACH ROW
BEGIN
  IF @current_user_id IS NOT NULL THEN
    -- If a user tries to change their own role
    IF @current_user_id = OLD.id AND OLD.role != NEW.role THEN
      SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'SECURITY ERROR: Users cannot alter their own role.';
    END IF;
  END IF;
END$$

DELIMITER ;

-- =============================================================
-- INITIAL DEMO SEED DATA (Central Database)
-- =============================================================

-- Sample Shop Owners & Employees (Password is 'password123')
-- NOTE: The bcrypt hash below is a VALID hash for 'password123'

INSERT INTO `shops` (`id`, `owner_id`, `name`, `currency`) VALUES
('shop-001', NULL, 'متجر البركة - Matjar Al Baraka', 'MAD'),
('shop-002', NULL, 'إلكترو سوس - Électro Souss', 'MAD');

INSERT INTO `users` (`id`, `shop_id`, `full_name`, `email`, `password_hash`, `role`) VALUES
('usr-admin-001', NULL, 'مدير المنصة الرئيسي (Super Admin)', 'admin@dukanflow.com', '$2b$10$0T0UQ1uZzgMDW2IwcTQkYugcPcDSHP6S/I.K5hmCOxlMYJDKRdeF6', 'admin'),
('usr-owner-001', 'shop-001', 'Amine Al-Fassi', 'owner@baraka.ma', '$2b$10$0T0UQ1uZzgMDW2IwcTQkYugcPcDSHP6S/I.K5hmCOxlMYJDKRdeF6', 'owner'),
('usr-emp-001', 'shop-001', 'Youssef El-Amrani', 'employee@baraka.ma', '$2b$10$0T0UQ1uZzgMDW2IwcTQkYugcPcDSHP6S/I.K5hmCOxlMYJDKRdeF6', 'employee'),
('usr-owner-002', 'shop-002', 'Khadija Souss', 'owner@electrosouss.ma', '$2b$10$0T0UQ1uZzgMDW2IwcTQkYugcPcDSHP6S/I.K5hmCOxlMYJDKRdeF6', 'owner'),
('usr-emp-002', 'shop-002', 'Hassan Benchekroun', 'employee@electrosouss.ma', '$2b$10$0T0UQ1uZzgMDW2IwcTQkYugcPcDSHP6S/I.K5hmCOxlMYJDKRdeF6', 'employee');

UPDATE `shops` SET `owner_id`='usr-owner-001' WHERE `id`='shop-001';
UPDATE `shops` SET `owner_id`='usr-owner-002' WHERE `id`='shop-002';

-- NOTE: The per-shop databases (dukanflow_shop_shop-001, etc.)
-- are created automatically by the application when:
--   1. A new shop registers via /api/register
--   2. An admin creates a shop via /api/admin/shops
--   3. An existing shop owner logs in and their DB doesn't exist yet