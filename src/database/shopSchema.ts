// =============================================================
// DukanFlow - Per-Shop Database Schema
// Each shop gets its OWN dedicated MySQL database containing:
//   - employees
//   - categories
//   - products
//   - inventory_movements
//   - sales
//   - sale_items
// =============================================================
// Security rules are enforced at the application layer in db.ts:
// - Inventory movements are append-only (no UPDATE/DELETE allowed)
// - Employees cannot modify product prices or cost prices
// - Users cannot self-elevate their roles
// =============================================================

export const SHOP_DB_SCHEMA = `
CREATE TABLE IF NOT EXISTS \`employees\` (
  \`id\` CHAR(36) NOT NULL,
  \`full_name\` VARCHAR(255) NOT NULL,
  \`email\` VARCHAR(255) NOT NULL UNIQUE,
  \`password_hash\` VARCHAR(255) NOT NULL,
  \`role\` ENUM('owner', 'employee') NOT NULL DEFAULT 'employee',
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  INDEX \`idx_employees_email\` (\`email\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`categories\` (
  \`id\` CHAR(36) NOT NULL,
  \`name\` VARCHAR(255) NOT NULL,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`suppliers\` (
  \`id\` CHAR(36) NOT NULL,
  \`name\` VARCHAR(255) NOT NULL,
  \`company_name\` VARCHAR(255) DEFAULT NULL,
  \`phone\` VARCHAR(50) DEFAULT NULL,
  \`email\` VARCHAR(255) DEFAULT NULL,
  \`note\` TEXT DEFAULT NULL,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  INDEX \`idx_suppliers_name\` (\`name\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`purchases\` (
  \`id\` CHAR(36) NOT NULL,
  \`supplier_id\` CHAR(36) DEFAULT NULL,
  \`invoice_number\` VARCHAR(80) NOT NULL,
  \`total_cost\` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  \`tax\` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  \`shipping\` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  \`net_total\` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  \`paid_amount\` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  \`status\` ENUM('draft', 'completed', 'partial', 'cancelled') NOT NULL DEFAULT 'completed',
  \`note\` TEXT DEFAULT NULL,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  INDEX \`idx_purchases_supplier_id\` (\`supplier_id\`),
  FOREIGN KEY (\`supplier_id\`) REFERENCES \`suppliers\` (\`id\`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`purchase_items\` (
  \`id\` CHAR(36) NOT NULL,
  \`purchase_id\` CHAR(36) NOT NULL,
  \`product_id\` CHAR(36) DEFAULT NULL,
  \`product_name\` VARCHAR(200) NOT NULL,
  \`quantity\` INT NOT NULL,
  \`unit_cost\` DECIMAL(12,2) NOT NULL,
  \`line_total\` DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (\`id\`),
  INDEX \`idx_purchase_items_purchase_id\` (\`purchase_id\`),
  INDEX \`idx_purchase_items_product_id\` (\`product_id\`),
  FOREIGN KEY (\`purchase_id\`) REFERENCES \`purchases\` (\`id\`) ON DELETE CASCADE,
  FOREIGN KEY (\`product_id\`) REFERENCES \`products\` (\`id\`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`products\` (
  \`id\` CHAR(36) NOT NULL,
  \`category_id\` CHAR(36) DEFAULT NULL,
  \`name\` VARCHAR(255) NOT NULL,
  \`price\` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  \`cost_price\` DECIMAL(12, 2) DEFAULT 0.00,
  \`quantity\` INT NOT NULL DEFAULT 0,
  \`low_stock_threshold\` INT NOT NULL DEFAULT 3,
  \`barcode\` VARCHAR(100) DEFAULT NULL,
  \`image_url\` VARCHAR(500) DEFAULT NULL,
  \`status\` ENUM('active', 'archived') NOT NULL DEFAULT 'active',
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  INDEX \`idx_products_category_id\` (\`category_id\`),
  INDEX \`idx_products_barcode\` (\`barcode\`),
  FOREIGN KEY (\`category_id\`) REFERENCES \`categories\` (\`id\`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`inventory_movements\` (
  \`id\` CHAR(36) NOT NULL,
  \`product_id\` CHAR(36) NOT NULL,
  \`employee_id\` CHAR(36) DEFAULT NULL,
  \`type\` ENUM('sale', 'restock', 'adjustment', 'archive', 'purchase') NOT NULL,
  \`quantity_change\` INT NOT NULL,
  \`note\` TEXT DEFAULT NULL,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  INDEX \`idx_movements_product_id\` (\`product_id\`),
  INDEX \`idx_movements_employee_id\` (\`employee_id\`),
  FOREIGN KEY (\`product_id\`) REFERENCES \`products\` (\`id\`) ON DELETE CASCADE,
  FOREIGN KEY (\`employee_id\`) REFERENCES \`employees\` (\`id\`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`sales\` (
  \`id\` CHAR(36) NOT NULL,
  \`employee_id\` CHAR(36) DEFAULT NULL,
  \`invoice_number\` VARCHAR(30) NOT NULL,
  \`customer_name\` VARCHAR(150) DEFAULT NULL,
  \`customer_phone\` VARCHAR(30) DEFAULT NULL,
  \`subtotal\` DECIMAL(12,2) NOT NULL,
  \`discount\` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  \`total\` DECIMAL(12,2) NOT NULL,
  \`payment_method\` ENUM('cash','card','credit') NOT NULL DEFAULT 'cash',
  \`status\` ENUM('completed','refunded','cancelled') NOT NULL DEFAULT 'completed',
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uk_invoice_number\` (\`invoice_number\`),
  INDEX \`idx_sales_employee_id\` (\`employee_id\`),
  FOREIGN KEY (\`employee_id\`) REFERENCES \`employees\` (\`id\`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`sale_items\` (
  \`id\` CHAR(36) NOT NULL,
  \`sale_id\` CHAR(36) NOT NULL,
  \`product_id\` CHAR(36) NOT NULL,
  \`product_name\` VARCHAR(200) NOT NULL,
  \`unit_price\` DECIMAL(12,2) NOT NULL,
  \`quantity\` INT NOT NULL,
  \`line_total\` DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (\`id\`),
  INDEX \`idx_sale_items_sale_id\` (\`sale_id\`),
  INDEX \`idx_sale_items_product_id\` (\`product_id\`),
  FOREIGN KEY (\`sale_id\`) REFERENCES \`sales\` (\`id\`) ON DELETE CASCADE,
  FOREIGN KEY (\`product_id\`) REFERENCES \`products\` (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;export function getShopDatabaseName(shopId: string): string { const sanitized = shopId.replace(/[^a-zA-Z0-9_]/g, '_'); return 'dukanflow_shop_' + sanitized; }
