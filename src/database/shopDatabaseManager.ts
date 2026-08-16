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
      for (const categoryName of categories) {
        await connection.query(
          `INSERT INTO categories (id, name, created_at) VALUES (?, ?, ?)`,
          [this.generateId('cat'), categoryName, new Date()]
        );
      }

      console.log(`✅ Created dedicated database '${dbName}' for shop ${shopId} with business type '${businessType}'`);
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