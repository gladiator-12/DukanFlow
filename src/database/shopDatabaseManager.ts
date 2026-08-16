import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { SHOP_DB_SCHEMA, getShopDatabaseName } from "./shopSchema";

dotenv.config();

// =============================================================
// ShopDatabaseManager
// Manages dedicated MySQL databases for each shop.
// Each shop gets its own isolated database containing:
//   - employees
//   - categories
//   - products
//   - inventory_movements
//   - sales
//   - sale_items
// =============================================================

class ShopDatabaseManager {
  private pools: Map<string, mysql.Pool> = new Map();
  private adminPool: mysql.Pool;

  constructor() {
    // Admin pool with multipleStatements to execute full schema in one query
    this.adminPool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
      multipleStatements: true,
    });
  }

  /**
   * Create a dedicated database for a new shop and initialize its schema.
   */
  async createShopDatabase(shopId: string, ownerId: string, ownerFullName: string, ownerEmail: string, ownerPasswordHash: string, businessType: string = 'retail'): Promise<void> {
    const dbName = getShopDatabaseName(shopId);
    const connection = await this.adminPool.getConnection();

    try {
      await connection.query(
        `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      await connection.query(`USE \`${dbName}\``);
      await connection.query(SHOP_DB_SCHEMA);

      await connection.query(
        `INSERT INTO employees (id, full_name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, 'owner', ?)`,
        [ownerId, ownerFullName, ownerEmail, ownerPasswordHash, new Date()]
      );

      const defaultCategories = {
        cafe: ['قهوة', 'حلويات', 'مشروبات', 'سندويشات', 'عام'],
        restaurant: ['مشروبات', 'طبق رئيسي', 'حلويات', 'مقبلات', 'عام'],
        retail: ['عام', 'ملابس', 'إلكترونيات', 'تجميل', 'منزل'],
        pharmacy: ['أدوية', 'مستلزمات', 'عناية', 'مكملات', 'عام'],
      } as Record<string, string[]>;

      const categories = defaultCategories[businessType] || defaultCategories.retail;
      const categoryIds: Record<string, string> = {};
      for (const categoryName of categories) {
        const categoryId = this.generateId('cat');
        categoryIds[categoryName] = categoryId;
        await connection.query(
          `INSERT INTO categories (id, name, created_at) VALUES (?, ?, ?)`,
          [categoryId, categoryName, new Date()]
        );
      }

      const demoCatalogs = {
        cafe: [
          { name: 'قهوة عربية', category: 'قهوة', price: 18, cost: 6, quantity: 25, threshold: 5 },
          { name: 'كابتشينو', category: 'قهوة', price: 24, cost: 8, quantity: 18, threshold: 5 },
          { name: 'كروسان', category: 'حلويات', price: 15, cost: 5, quantity: 16, threshold: 4 },
          { name: 'شاي مثلج', category: 'مشروبات', price: 20, cost: 7, quantity: 20, threshold: 5 },
          { name: 'ساندويتش تورنيدي', category: 'سندويشات', price: 32, cost: 12, quantity: 12, threshold: 4 },
          { name: 'كيك الشوكولاتة', category: 'حلويات', price: 28, cost: 10, quantity: 10, threshold: 3 },
        ],
        restaurant: [
          { name: 'مشروب غازي', category: 'مشروبات', price: 14, cost: 4, quantity: 30, threshold: 6 },
          { name: 'برجر لحم', category: 'طبق رئيسي', price: 48, cost: 18, quantity: 14, threshold: 4 },
          { name: 'دجاج مشوي', category: 'طبق رئيسي', price: 52, cost: 20, quantity: 12, threshold: 4 },
          { name: 'سلطة سيزر', category: 'مقبلات', price: 30, cost: 10, quantity: 18, threshold: 5 },
          { name: 'بيتزا خضار', category: 'طبق رئيسي', price: 45, cost: 17, quantity: 15, threshold: 4 },
          { name: 'تيراميسو', category: 'حلويات', price: 25, cost: 9, quantity: 10, threshold: 3 },
        ],
        retail: [
          { name: 'تي شيرت أساسي', category: 'ملابس', price: 120, cost: 45, quantity: 20, threshold: 6 },
          { name: 'سماعات لاسلكية', category: 'إلكترونيات', price: 280, cost: 120, quantity: 8, threshold: 3 },
          { name: 'كريم يد', category: 'تجميل', price: 60, cost: 22, quantity: 16, threshold: 4 },
          { name: 'مصباح LED', category: 'منزل', price: 150, cost: 55, quantity: 14, threshold: 4 },
          { name: 'حقيبة سفر', category: 'ملابس', price: 200, cost: 75, quantity: 9, threshold: 3 },
          { name: 'ماء معطر', category: 'تجميل', price: 80, cost: 25, quantity: 12, threshold: 3 },
        ],
        pharmacy: [
          { name: 'باراسيتامول', category: 'أدوية', price: 18, cost: 6, quantity: 40, threshold: 8 },
          { name: 'فيتامين سي', category: 'مكملات', price: 35, cost: 12, quantity: 25, threshold: 6 },
          { name: 'معقم يدين', category: 'مستلزمات', price: 22, cost: 8, quantity: 30, threshold: 8 },
          { name: 'كريم مرطب', category: 'عناية', price: 40, cost: 15, quantity: 18, threshold: 5 },
          { name: 'قطن طبي', category: 'مستلزمات', price: 15, cost: 5, quantity: 35, threshold: 10 },
          { name: 'مضاد للحكة', category: 'عناية', price: 28, cost: 9, quantity: 15, threshold: 4 },
        ],
      } as Record<string, Array<{ name: string; category: string; price: number; cost: number; quantity: number; threshold: number }>>;

      const demoProducts = demoCatalogs[businessType] || demoCatalogs.retail;
      for (const item of demoProducts) {
        const categoryId = categoryIds[item.category];
        if (!categoryId) continue;
        await connection.query(
          `INSERT INTO products (id, category_id, name, price, cost_price, quantity, low_stock_threshold, barcode, image_url, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`,
          [
            this.generateId('prd'),
            categoryId,
            item.name,
            item.price,
            item.cost,
            item.quantity,
            item.threshold,
            `demo-${item.name.replace(/\s+/g, '-').toLowerCase()}`,
            null,
            new Date(),
            new Date(),
          ]
        );
      }

      console.log(`✅ Created dedicated database '${dbName}' for shop ${shopId} with business type '${businessType}' and demo catalog`);
    } catch (err) {
      console.error(`❌ Failed to create database '${dbName}' for shop ${shopId}:`, err);
      throw err;
    } finally {
      connection.release();
    }
  }

  /**
   * Get (or create) a connection pool for a specific shop's database.
   */
  getShopPool(shopId: string): mysql.Pool {
    const dbName = getShopDatabaseName(shopId);

    if (!this.pools.has(shopId)) {
      const pool = mysql.createPool({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: dbName,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
      });
      this.pools.set(shopId, pool);
    }

    return this.pools.get(shopId)!;
  }

  /**
   * Check if a shop's database exists.
   */
  async shopDatabaseExists(shopId: string): Promise<boolean> {
    const dbName = getShopDatabaseName(shopId);
    const [rows] = await this.adminPool.query(
      `SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ?`,
      [dbName]
    );
    return (rows as any[]).length > 0;
  }

  /**
   * Delete a shop's dedicated database (used when admin deletes a shop).
   */
  async deleteShopDatabase(shopId: string): Promise<void> {
    const dbName = getShopDatabaseName(shopId);

    // Close any existing pool
    const existingPool = this.pools.get(shopId);
    if (existingPool) {
      await existingPool.end();
      this.pools.delete(shopId);
    }

    await this.adminPool.query(`DROP DATABASE IF EXISTS \`${dbName}\``);
    console.log(`🗑️ Deleted dedicated database '${dbName}' for shop ${shopId}`);
  }

  /**
   * Close all shop database pools (on server shutdown).
   */
  async closeAllPools(): Promise<void> {
    for (const [shopId, pool] of this.pools) {
      await pool.end();
      this.pools.delete(shopId);
    }
    await this.adminPool.end();
  }

  private generateId(prefix: string): string {
    return `${prefix}-${Math.random().toString(36).substring(2, 9)}-${Date.now().toString(36)}`;
  }
}

export const shopDatabaseManager = new ShopDatabaseManager();