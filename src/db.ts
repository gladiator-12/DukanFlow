import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import {
  User,
  Shop,
  Category,
  Product,
  InventoryMovement,
  DashboardStats,
  MovementType,
  ProductStatus,
  Sale,
  SaleItem,
  PaymentMethod,
  SaleStatus
} from './types';

import { pool } from "./database/connection";
import { shopDatabaseManager } from "./database/shopDatabaseManager";

// Helper to generate UUIDs
function generateId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).substring(2, 9)}-${Date.now().toString(36)}`;
}
console.log("✅ LOADED src/db.ts (Per-Shop Database Architecture)");

// =============================================================
// Database Class - Per-Shop Database Architecture
// Each shop has its OWN dedicated MySQL database containing:
//   - employees
//   - categories
//   - products
//   - inventory_movements
//   - sales
//   - sale_items
// The central `dukanflow_db` database only stores:
//   - users (for authentication)
//   - shops (for platform-level management)
// =============================================================
class Database {
  shopInvoiceSequences: Map<string, number> = new Map();

  constructor() {
    console.log("🗄️ Database layer initialized — all data sourced from MySQL");
  }

private getNextInvoiceNumber(shopId: string): string {
    const year = new Date().getFullYear();
    const currentSeq = (this.shopInvoiceSequences.get(shopId) || 0) + 1;
    this.shopInvoiceSequences.set(shopId, currentSeq);
    const padded = String(currentSeq).padStart(5, '0');
    return `INV-${year}-${padded}`;
  }

  private async createSession(userId: string): Promise<string> {
    const token = `tok-${randomBytes(32).toString('hex')}`;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await pool.query(
      `
      INSERT INTO sessions (token, user_id, expires_at)
      VALUES (?, ?, ?)
      `,
      [token, userId, expiresAt]
    );

    return token;
  }

  // --- AUTH METHODS ---
  async authenticateUser(
    email: string,
    password: string
  ): Promise<{ user: User; shop: Shop; token: string } | null> {
    console.log("========== LOGIN ==========");
    console.log("📧 Email:", email);

    // Query user from MySQL database (LAMPP)
    const [rows] = await pool.query(
      `
      SELECT *
      FROM users
      WHERE email = ?
      LIMIT 1
      `,
      [email]
    );

    const users = rows as any[];

    if (users.length === 0) {
      console.log("❌ User not found");
      return null;
    }

    const dbUser = users[0];
    const isValid = await bcrypt.compare(password, dbUser.password_hash);

    if (!isValid) {
      console.log("❌ Invalid password");
      return null;
    }

    const user = dbUser;

    const token = await this.createSession(user.id);

    console.log("✅ Login successful");

    // Platform admin
    if (user.role === "admin") {
      const systemShop: Shop = {
        id: "platform-admin",
        owner_id: user.id,
        name: "إدارة منصة DukanFlow (Platform Admin)",
        currency: "MAD",
        created_at: new Date().toISOString(),
      };

      return {
        user: this.sanitizeUser(user),
        shop: systemShop,
        token,
      };
    }

    if (!user.shop_id) {
      console.log("❌ User has no shop_id");
      return null;
    }

    // Look up shop in MySQL (LAMPP)
    const [shopRows] = await pool.query(
      `
      SELECT *
      FROM shops
      WHERE id = ?
      LIMIT 1
      `,
      [user.shop_id]
    );

    const shops = shopRows as any[];

    if (shops.length === 0) {
      console.log("❌ Shop not found");
      return null;
    }

    const shop = shops[0];

    // Ensure the shop's dedicated database exists
    const dbExists = await shopDatabaseManager.shopDatabaseExists(user.shop_id);
    if (!dbExists) {
      console.log(`⚠️ Shop database for ${user.shop_id} does not exist, creating...`);
      await shopDatabaseManager.createShopDatabase(
        user.shop_id,
        user.id,
        user.full_name,
        user.email,
        user.password_hash
      );
    }

    return {
      user: this.sanitizeUser(user),
      shop,
      token,
    };
  }

  async registerShop(shopName: string, fullName: string, email: string, password: string): Promise<{ user: User; shop: Shop; token: string }> {
    // Check MySQL database for existing email
    const [existingRows] = await pool.query(
      `SELECT id FROM users WHERE email = ? LIMIT 1`,
      [email.toLowerCase()]
    );
    const existingUsers = existingRows as any[];
    if (existingUsers.length > 0) {
      throw new Error('Email address is already registered.');
    }

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);

    const userId = generateId('usr');
    const shopId = generateId('shop');
    const categoryId = generateId('cat');

    const newShop: Shop = {
      id: shopId,
      owner_id: userId,
      name: shopName,
      currency: 'MAD',
      created_at: new Date().toISOString(),
    };

    const newUser: User = {
      id: userId,
      shop_id: shopId,
      full_name: fullName,
      email: email.toLowerCase(),
      role: 'owner',
      created_at: new Date().toISOString(),
    };
    (newUser as any).password_hash = passwordHash;

    // Persist to central MySQL database in a transaction (accounts are stored in the DB)
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // 1. Insert user first with shop_id = NULL (shops.owner_id FK requires user to exist)
      await connection.query(
        `INSERT INTO users (id, shop_id, full_name, email, password_hash, role, created_at) VALUES (?, NULL, ?, ?, ?, ?, ?)`,
        [userId, fullName, email.toLowerCase(), passwordHash, 'owner', new Date()]
      );

      // 2. Insert shop (owner_id references the user we just created)
      await connection.query(
        `INSERT INTO shops (id, owner_id, name, currency, created_at) VALUES (?, ?, ?, ?, ?)`,
        [shopId, userId, shopName, 'MAD', new Date()]
      );

      // 3. Update user's shop_id now that the shop exists
      await connection.query(
        `UPDATE users SET shop_id = ? WHERE id = ?`,
        [shopId, userId]
      );

      await connection.commit();
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }

    // Create the shop's dedicated database with full schema
    try {
      await shopDatabaseManager.createShopDatabase(
        shopId,
        userId,
        fullName,
        email.toLowerCase(),
        passwordHash,
        'retail'
      );
    } catch (err) {
      console.error("❌ Failed to create shop database:", err);
      throw err;
    }

    const token = await this.createSession(userId);

    return { user: this.sanitizeUser(newUser), shop: newShop, token };
  }

  async getUserByToken(token: string): Promise<{ user: User; shop: Shop } | null> {
    const [sessionRows] = await pool.query(
      `
      SELECT user_id
      FROM sessions
      WHERE token = ?
        AND expires_at > NOW()
      LIMIT 1
      `,
      [token]
    );

    const sessions = sessionRows as any[];

    if (sessions.length === 0) {
      return null;
    }

    const userId = sessions[0].user_id;

    // Query user from MySQL database
    const [userRows] = await pool.query(
      `
      SELECT *
      FROM users
      WHERE id = ?
      LIMIT 1
      `,
      [userId]
    );

    const users = userRows as any[];

    if (users.length === 0) {
      return null;
    }

    const user = users[0];

    // Admin account
    if (user.role === "admin") {
      return {
        user: this.sanitizeUser(user),
        shop: {
          id: "platform-admin",
          owner_id: user.id,
          name: "إدارة منصة DukanFlow (Platform Admin)",
          currency: "MAD",
          created_at: new Date().toISOString(),
        },
      };
    }

    if (!user.shop_id) {
      return null;
    }

    // Look up shop in MySQL (LAMPP)
    const [shopRows] = await pool.query(
      `
      SELECT *
      FROM shops
      WHERE id = ?
      LIMIT 1
      `,
      [user.shop_id]
    );

    const shops = shopRows as any[];

    if (shops.length === 0) {
      return null;
    }

    const shop = shops[0];

    return {
      user: this.sanitizeUser(user),
      shop,
    };
  }

  async logout(token: string): Promise<void> {
    await pool.query(
      `DELETE FROM sessions WHERE token = ?`,
      [token]
    );
  }

  private sanitizeUser(user: User): User {
    const { ...safeUser } = user;
    delete (safeUser as any).password_hash;
    return safeUser;
  }

  // --- PRODUCTS MANAGEMENT (Per-Shop Database) ---
  async getSuppliers(shopId: string): Promise<any[]> {
    const shopPool = shopDatabaseManager.getShopPool(shopId);
    const [rows] = await shopPool.query(
      `SELECT * FROM suppliers ORDER BY created_at DESC`
    );
    return rows as any[];
  }

  async addSupplier(shopId: string, currentUser: User, data: { name: string; company_name?: string; phone?: string; email?: string; note?: string }): Promise<any> {
    if (currentUser.shop_id !== shopId) throw new Error('FORBIDDEN');
    if (currentUser.role !== 'owner' && currentUser.role !== 'manager') {
      throw new Error('PERMISSION DENIED: Only owners or managers can manage suppliers.');
    }
    const shopPool = shopDatabaseManager.getShopPool(shopId);
    const supplierId = generateId('sup');
    await shopPool.query(
      `INSERT INTO suppliers (id, name, company_name, phone, email, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [supplierId, data.name.trim(), data.company_name?.trim() || null, data.phone?.trim() || null, data.email?.trim() || null, data.note?.trim() || null, new Date()]
    );
    const [rows] = await shopPool.query(`SELECT * FROM suppliers WHERE id = ? LIMIT 1`, [supplierId]);
    return (rows as any[])[0];
  }

  async createPurchase(shopId: string, currentUser: User, data: {
    supplier_id?: string | null;
    invoice_number?: string;
    note?: string | null;
    tax?: number;
    shipping?: number;
    items: { product_id?: string | null; product_name: string; quantity: number; unit_cost: number }[]
  }): Promise<any> {
    if (currentUser.shop_id !== shopId) throw new Error('FORBIDDEN');
    if (currentUser.role !== 'owner' && currentUser.role !== 'manager') {
      throw new Error('PERMISSION DENIED: Only owners or managers can record purchases.');
    }
    if (!data.items || data.items.length === 0) {
      throw new Error('Purchase must contain at least one item.');
    }

    const shopPool = shopDatabaseManager.getShopPool(shopId);
    const purchaseId = generateId('pur');
    const invoiceNumber = data.invoice_number || `PO-${Date.now()}`;
    let totalCost = 0;

    for (const item of data.items) {
      const itemQty = Number(item.quantity) || 0;
      const itemCost = Number(item.unit_cost) || 0;
      if (itemQty <= 0 || itemCost < 0) {
        throw new Error('Invalid purchase item quantity or unit cost.');
      }
      totalCost += itemQty * itemCost;
    }

    const tax = Number(data.tax) || 0;
    const shipping = Number(data.shipping) || 0;
    const netTotal = totalCost + tax + shipping;

    await shopPool.query(
      `INSERT INTO purchases (id, supplier_id, invoice_number, total_cost, tax, shipping, net_total, paid_amount, status, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'completed', ?, ?)`,
      [purchaseId, data.supplier_id || null, invoiceNumber, totalCost, tax, shipping, netTotal, data.note || null, new Date()]
    );

    for (const item of data.items) {
      const qty = Number(item.quantity) || 0;
      const cost = Number(item.unit_cost) || 0;
      const lineTotal = qty * cost;
      const itemId = generateId('pui');
      await shopPool.query(
        `INSERT INTO purchase_items (id, purchase_id, product_id, product_name, quantity, unit_cost, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [itemId, purchaseId, item.product_id || null, item.product_name.trim(), qty, cost, lineTotal]
      );

      if (item.product_id) {
        const [prodRows] = await shopPool.query(`SELECT * FROM products WHERE id = ? LIMIT 1`, [item.product_id]);
        const products = prodRows as any[];
        if (products.length) {
          const product = products[0];
          const newQty = Number(product.quantity) + qty;
          await shopPool.query(`UPDATE products SET quantity = ?, cost_price = ?, updated_at = ? WHERE id = ?`, [newQty, cost, new Date(), item.product_id]);
          await this.recordInventoryMovement({
            shop_id: shopId,
            product_id: item.product_id,
            user_id: currentUser.id,
            type: 'purchase',
            quantity_change: qty,
            note: `شراء من مورد: ${invoiceNumber}`,
          });
        }
      }
    }

    const [purchaseRows] = await shopPool.query(`SELECT * FROM purchases WHERE id = ? LIMIT 1`, [purchaseId]);
    return (purchaseRows as any[])[0];
  }

  async getPurchases(shopId: string): Promise<any[]> {
    const shopPool = shopDatabaseManager.getShopPool(shopId);
    const [rows] = await shopPool.query(
      `SELECT p.*, s.name as supplier_name FROM purchases p LEFT JOIN suppliers s ON p.supplier_id = s.id ORDER BY p.created_at DESC`
    );
    const results: any[] = [];
    for (const row of rows as any[]) {
      const [items] = await shopPool.query(`SELECT * FROM purchase_items WHERE purchase_id = ? ORDER BY product_name ASC`, [row.id]);
      results.push({ ...row, supplier_name: row.supplier_name || 'بدون مورد', items: items as any[] });
    }
    return results;
  }

  async getDashboardStats(shopId: string): Promise<DashboardStats> {
    const shopPool = shopDatabaseManager.getShopPool(shopId);

    const [productRows] = await shopPool.query(`SELECT * FROM products WHERE status = 'active'`);
    const products = productRows as any[];
    const lowStock = products.filter((p) => Number(p.quantity) <= Number(p.low_stock_threshold));

    const totalVal = products.reduce((acc, p) => acc + Number(p.price) * Number(p.quantity), 0);
    const totalCost = products.reduce((acc, p) => acc + (Number(p.cost_price) || 0) * Number(p.quantity), 0);
    const totalEstimatedProfit = totalVal - totalCost;

    const [purchaseRows] = await shopPool.query(`SELECT COALESCE(SUM(net_total), 0) as total_purchase_cost FROM purchases`);
    const totalPurchaseCost = Number((purchaseRows as any[])[0]?.total_purchase_cost || 0);

    const [saleRows] = await shopPool.query(`SELECT * FROM sales WHERE status = 'completed'`);
    const completedSales = saleRows as any[];
    const totalRevenue = completedSales.reduce((acc, s) => acc + Number(s.total), 0);
    const grossProfit = totalRevenue - totalCost;

    const movements = await this.getMovements(shopId);
    const lowStockProducts = lowStock.map((p) => this.mapProductRow(p, shopId));
    const topProducts = [...products].sort((a, b) => Number(b.quantity) - Number(a.quantity)).slice(0, 5).map((p) => this.mapProductRow(p, shopId));

    const monthNamesAr = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
    const now = new Date();
    const monthlyTrafficMap = new Map<string, { month: string; month_name: string; year: number; revenue: number; sales_count: number; items_sold: number; profit: number }>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const monthIdx = d.getMonth();
      const key = `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
      monthlyTrafficMap.set(key, { month: key, month_name: `${monthNamesAr[monthIdx]} ${year}`, year, revenue: 0, sales_count: 0, items_sold: 0, profit: 0 });
    }

    for (const sale of completedSales) {
      const sDate = new Date(sale.created_at);
      const key = `${sDate.getFullYear()}-${String(sDate.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyTrafficMap.has(key)) {
        const entry = monthlyTrafficMap.get(key)!;
        entry.revenue += Number(sale.total);
        entry.sales_count += 1;
        const [saleItemRows] = await shopPool.query(`SELECT * FROM sale_items WHERE sale_id = ?`, [sale.id]);
        const saleItems = saleItemRows as any[];
        entry.items_sold += saleItems.reduce((sum, it) => sum + Number(it.quantity), 0);
        let saleProfit = 0;
        for (const item of saleItems) {
          const prod = products.find((p) => p.id === item.product_id);
          const cost = prod ? (Number(prod.cost_price) || 0) : 0;
          saleProfit += (Number(item.unit_price) - cost) * Number(item.quantity);
        }
        if (Number(sale.discount) && Number(sale.subtotal) > 0) {
          saleProfit -= Number(sale.discount);
        }
        entry.profit += Math.max(0, saleProfit);
      }
    }

    return {
      total_products: products.length,
      low_stock_count: lowStock.length,
      total_inventory_value: Math.round(totalVal * 100) / 100,
      total_estimated_cost: Math.round(totalCost * 100) / 100,
      total_estimated_profit: Math.round(totalEstimatedProfit * 100) / 100,
      total_purchase_cost: Math.round(totalPurchaseCost * 100) / 100,
      total_sales_count: completedSales.length,
      total_sales_revenue: Math.round(totalRevenue * 100) / 100,
      gross_profit: Math.round(grossProfit * 100) / 100,
      recent_movements: movements.slice(0, 8),
      low_stock_products: lowStockProducts,
      top_products: topProducts,
      monthly_traffic: Array.from(monthlyTrafficMap.values()).map((m) => ({ ...m, revenue: Math.round(m.revenue * 100) / 100, profit: Math.round(m.profit * 100) / 100 })),
    };
  }

  async getProducts(shopId: string, search?: string, categoryId?: string, status: ProductStatus = 'active'): Promise<Product[]> {
    const shopPool = shopDatabaseManager.getShopPool(shopId);
    let query = `
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.status = ?
    `;
    const params: any[] = [status];

    if (categoryId) {
      query += ` AND p.category_id = ?`;
      params.push(categoryId);
    }

    if (search) {
      query += ` AND (p.name LIKE ? OR p.barcode LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY p.created_at DESC`;

    const [rows] = await shopPool.query(query, params);
    return (rows as any[]).map((row) => this.mapProductRow(row, shopId));
  }

  async getProductById(shopId: string, productId: string): Promise<Product | null> {
    const shopPool = shopDatabaseManager.getShopPool(shopId);
    const [rows] = await shopPool.query(
      `
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
      LIMIT 1
      `,
      [productId]
    );
    const products = rows as any[];
    if (products.length === 0) return null;
    return this.mapProductRow(products[0], shopId);
  }

  // Add product with atomic initial restock movement
  async addProduct(
    shopId: string,
    currentUser: User,
    data: {
      name: string;
      price: number;
      cost_price?: number;
      quantity: number;
      low_stock_threshold?: number;
      category_id?: string | null;
      barcode?: string | null;
      image_url?: string | null;
    }
  ): Promise<Product> {
    if (currentUser.shop_id !== shopId) {
      throw new Error('FORBIDDEN: Tenant mismatch.');
    }

    const shopPool = shopDatabaseManager.getShopPool(shopId);
    const productId = generateId('prd');
    const now = new Date();

    await shopPool.query(
      `INSERT INTO products (id, category_id, name, price, cost_price, quantity, low_stock_threshold, barcode, image_url, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`,
      [
        productId,
        data.category_id || null,
        data.name,
        Number(data.price) || 0,
        Number(data.cost_price) || 0,
        Math.max(0, Number(data.quantity) || 0),
        Number(data.low_stock_threshold) || 3,
        data.barcode?.trim() || null,
        data.image_url?.trim() || null,
        now,
        now,
      ]
    );

    // ATOMIC: If initial quantity > 0, record restock movement log automatically!
    const initialQty = Math.max(0, Number(data.quantity) || 0);
    if (initialQty > 0) {
      await this.recordInventoryMovement({
        shop_id: shopId,
        product_id: productId,
        user_id: currentUser.id,
        type: 'restock',
        quantity_change: initialQty,
        note: 'المخزون الأولي عند إضافة المنتج (Initial Stock Creation)',
      });
    }

    return (await this.getProductById(shopId, productId))!;
  }

  // Update product with strict Trigger Rule Check: Employees cannot modify price/cost_price
  async updateProduct(
    shopId: string,
    productId: string,
    currentUser: User,
    updates: Partial<Product>
  ): Promise<Product> {
    if (currentUser.shop_id !== shopId) {
      throw new Error('FORBIDDEN: Tenant isolation violation.');
    }

    const shopPool = shopDatabaseManager.getShopPool(shopId);

    // Get current product
    const [rows] = await shopPool.query(
      `SELECT * FROM products WHERE id = ? LIMIT 1`,
      [productId]
    );
    const products = rows as any[];
    if (products.length === 0) {
      throw new Error('Product not found.');
    }
    const product = products[0];

    // TRIGGER CHECK: Check if employee is attempting to modify price or cost_price!
    if (currentUser.role === 'employee') {
      if (
        (updates.price !== undefined && Number(updates.price) !== Number(product.price)) ||
        (updates.cost_price !== undefined && Number(updates.cost_price) !== Number(product.cost_price))
      ) {
        throw new Error('PERMISSION DENIED: Employees are prohibited from altering product selling prices or cost prices.');
      }
    }

    // Build update query
    const setClauses: string[] = [];
    const params: any[] = [];

    if (updates.name !== undefined) {
      setClauses.push('name = ?');
      params.push(updates.name);
    }
    if (updates.category_id !== undefined) {
      setClauses.push('category_id = ?');
      params.push(updates.category_id);
    }
    if (updates.low_stock_threshold !== undefined) {
      setClauses.push('low_stock_threshold = ?');
      params.push(Number(updates.low_stock_threshold));
    }
    if (updates.barcode !== undefined) {
      setClauses.push('barcode = ?');
      params.push(updates.barcode);
    }
    if (updates.image_url !== undefined) {
      setClauses.push('image_url = ?');
      params.push(updates.image_url);
    }
    if (updates.status !== undefined) {
      setClauses.push('status = ?');
      params.push(updates.status);
    }

    // Only owners or identical values can update price/cost_price
    if (currentUser.role === 'owner') {
      if (updates.price !== undefined) {
        setClauses.push('price = ?');
        params.push(Number(updates.price));
      }
      if (updates.cost_price !== undefined) {
        setClauses.push('cost_price = ?');
        params.push(Number(updates.cost_price));
      }
    }

    if (setClauses.length > 0) {
      setClauses.push('updated_at = ?');
      params.push(new Date());
      params.push(productId);
      await shopPool.query(
        `UPDATE products SET ${setClauses.join(', ')} WHERE id = ?`,
        params
      );
    }

    return (await this.getProductById(shopId, productId))!;
  }

  // Delete product (Owner only)
  async deleteProduct(shopId: string, productId: string, currentUser: User): Promise<boolean> {
    if (currentUser.shop_id !== shopId) {
      throw new Error('FORBIDDEN: Tenant mismatch.');
    }
    if (currentUser.role !== 'owner') {
      throw new Error('PERMISSION DENIED: Only shop owners can delete products.');
    }

    const shopPool = shopDatabaseManager.getShopPool(shopId);

    const [rows] = await shopPool.query(
      `SELECT * FROM products WHERE id = ? LIMIT 1`,
      [productId]
    );
    const products = rows as any[];
    if (products.length === 0) return false;

    const prd = products[0];

    // Record archive movement log
    await this.recordInventoryMovement({
      shop_id: shopId,
      product_id: productId,
      user_id: currentUser.id,
      type: 'archive',
      quantity_change: -prd.quantity,
      note: 'تم حذف / أرشفة المنتج من طرف صاحب المحل',
    });

    // Archive the product
    await shopPool.query(
      `UPDATE products SET status = 'archived', quantity = 0, updated_at = ? WHERE id = ?`,
      [new Date(), productId]
    );

    return true;
  }

  // --- RESTOCK & MOVEMENT ATOMIC LOGGING ---
  async recordInventoryMovement(data: {
    shop_id: string;
    product_id: string;
    user_id: string | null;
    type: MovementType;
    quantity_change: number;
    note?: string | null;
  }): Promise<InventoryMovement> {
    const shopPool = shopDatabaseManager.getShopPool(data.shop_id);

    // Get product
    const [productRows] = await shopPool.query(
      `SELECT * FROM products WHERE id = ? LIMIT 1`,
      [data.product_id]
    );
    const products = productRows as any[];
    if (products.length === 0) {
      throw new Error('Product not found for movement.');
    }
    const product = products[0];

    // Get user
    let userName = 'النظام';
    if (data.user_id) {
      const [userRows] = await shopPool.query(
        `SELECT full_name FROM employees WHERE id = ? LIMIT 1`,
        [data.user_id]
      );
      const users = userRows as any[];
      if (users.length > 0) {
        userName = users[0].full_name;
      }
    }

    // Calculate new stock quantity atomically
    const qtyChange = Number(data.quantity_change);
    const newQty = Number(product.quantity) + qtyChange;
    if (newQty < 0) {
      throw new Error(`INSUFFICIENT STOCK: Current quantity is ${product.quantity}, cannot deduct ${Math.abs(qtyChange)}.`);
    }

    // Apply quantity update
    await shopPool.query(
      `UPDATE products SET quantity = ?, updated_at = ? WHERE id = ?`,
      [newQty, new Date(), data.product_id]
    );

    // Create movement record (APPEND-ONLY)
    const movementId = generateId('mov');
    const movement: InventoryMovement = {
      id: movementId,
      shop_id: data.shop_id,
      product_id: data.product_id,
      product_name: product.name,
      user_id: data.user_id || null,
      user_name: userName,
      type: data.type,
      quantity_change: qtyChange,
      note: data.note || null,
      created_at: new Date().toISOString(),
    };

    await shopPool.query(
      `INSERT INTO inventory_movements (id, product_id, employee_id, type, quantity_change, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [movementId, data.product_id, data.user_id || null, data.type, qtyChange, data.note || null, new Date()]
    );

    return movement;
  }

  async getMovements(shopId: string, productId?: string): Promise<InventoryMovement[]> {
    const shopPool = shopDatabaseManager.getShopPool(shopId);
    let query = `
      SELECT m.*, p.name as product_name, e.full_name as user_name
      FROM inventory_movements m
      LEFT JOIN products p ON m.product_id = p.id
      LEFT JOIN employees e ON m.employee_id = e.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (productId) {
      query += ` AND m.product_id = ?`;
      params.push(productId);
    }

    query += ` ORDER BY m.created_at DESC`;

    const [rows] = await shopPool.query(query, params);
    return (rows as any[]).map((row) => ({
      id: row.id,
      shop_id: shopId,
      product_id: row.product_id,
      product_name: row.product_name || 'غير معروف',
      user_id: row.employee_id,
      user_name: row.user_name || 'غير معروف',
      type: row.type,
      quantity_change: Number(row.quantity_change),
      note: row.note,
      created_at: row.created_at instanceof Date ? row.created_at.toISOString() : new Date(row.created_at).toISOString(),
    }));
  }

  // --- CATEGORIES MANAGEMENT ---
  async getCategories(shopId: string): Promise<Category[]> {
    const shopPool = shopDatabaseManager.getShopPool(shopId);
    const [rows] = await shopPool.query(
      `
      SELECT c.*, 
        (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'active') as product_count
      FROM categories c
      ORDER BY c.created_at DESC
      `
    );
    return (rows as any[]).map((row) => ({
      id: row.id,
      shop_id: shopId,
      name: row.name,
      created_at: row.created_at instanceof Date ? row.created_at.toISOString() : new Date(row.created_at).toISOString(),
      product_count: Number(row.product_count),
    }));
  }

  async addCategory(shopId: string, currentUser: User, name: string): Promise<Category> {
    if (currentUser.shop_id !== shopId) throw new Error('FORBIDDEN');
    if (currentUser.role !== 'owner') {
      throw new Error('PERMISSION DENIED: Only shop owners can create categories.');
    }

    const shopPool = shopDatabaseManager.getShopPool(shopId);
    const categoryId = generateId('cat');
    const now = new Date();

    await shopPool.query(
      `INSERT INTO categories (id, name, created_at) VALUES (?, ?, ?)`,
      [categoryId, name.trim(), now]
    );

    return {
      id: categoryId,
      shop_id: shopId,
      name: name.trim(),
      created_at: now.toISOString(),
    };
  }

  async deleteCategory(shopId: string, currentUser: User, categoryId: string): Promise<boolean> {
    if (currentUser.shop_id !== shopId) throw new Error('FORBIDDEN');
    if (currentUser.role !== 'owner') {
      throw new Error('PERMISSION DENIED: Only shop owners can delete categories.');
    }

    const shopPool = shopDatabaseManager.getShopPool(shopId);

    // Unassign category from products first
    await shopPool.query(
      `UPDATE products SET category_id = NULL WHERE category_id = ?`,
      [categoryId]
    );

    const [result] = await shopPool.query(
      `DELETE FROM categories WHERE id = ?`,
      [categoryId]
    );
    return (result as any).affectedRows > 0;
  }

  // --- STAFF MANAGEMENT (Per-Shop Database) ---
  async getShopUsers(shopId: string, currentUser: User): Promise<User[]> {
    if (currentUser.shop_id !== shopId) throw new Error('FORBIDDEN');
    const shopPool = shopDatabaseManager.getShopPool(shopId);
    const [rows] = await shopPool.query(
      `SELECT id, full_name, email, role, created_at FROM employees ORDER BY created_at DESC`
    );
    return (rows as any[]).map((row) => ({
      id: row.id,
      shop_id: shopId,
      full_name: row.full_name,
      email: row.email,
      role: row.role,
      created_at: row.created_at instanceof Date ? row.created_at.toISOString() : new Date(row.created_at).toISOString(),
    }));
  }

  async addEmployee(shopId: string, currentUser: User, data: { fullName: string; email: string; password: string }): Promise<User> {
    if (currentUser.shop_id !== shopId) throw new Error('FORBIDDEN');
    if (currentUser.role !== 'owner') {
      throw new Error('PERMISSION DENIED: Only shop owners can add staff.');
    }

    // Check central MySQL database for existing email
    const [existingRows] = await pool.query(
      `SELECT id FROM users WHERE email = ? LIMIT 1`,
      [data.email.toLowerCase()]
    );
    const existingUsers = existingRows as any[];
    if (existingUsers.length > 0) {
      throw new Error('Email address already registered.');
    }

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(data.password, salt);

    const userId = generateId('usr');
    const newUser: User = {
      id: userId,
      shop_id: shopId,
      full_name: data.fullName,
      email: data.email.toLowerCase(),
      role: 'employee',
      created_at: new Date().toISOString(),
    };
    (newUser as any).password_hash = passwordHash;

    // Persist to central MySQL database (for authentication)
    await pool.query(
      `INSERT INTO users (id, shop_id, full_name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, shopId, data.fullName, data.email.toLowerCase(), passwordHash, 'employee', new Date()]
    );

    // Persist to shop's dedicated database (for shop-level operations)
    const shopPool = shopDatabaseManager.getShopPool(shopId);
    await shopPool.query(
      `INSERT INTO employees (id, full_name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, 'employee', ?)`,
      [userId, data.fullName, data.email.toLowerCase(), passwordHash, new Date()]
    );

    return this.sanitizeUser(newUser);
  }

  // --- SALES & POS MANAGEMENT (Per-Shop Database) ---
  async createSale(
    shopId: string,
    currentUser: User,
    data: {
      customer_name?: string | null;
      customer_phone?: string | null;
      discount?: number;
      payment_method?: PaymentMethod;
      items: { product_id: string; quantity: number; unit_price?: number }[];
    }
  ): Promise<Sale> {
    if (currentUser.shop_id !== shopId) {
      throw new Error('FORBIDDEN: Shop mismatch.');
    }

    if (!data.items || data.items.length === 0) {
      throw new Error('السلة فارغة. يرجى اختيار منتج واحد على الأقل.');
    }

    const shopPool = shopDatabaseManager.getShopPool(shopId);

    // 1. Stock check & Validation
    for (const item of data.items) {
      const [productRows] = await shopPool.query(
        `SELECT * FROM products WHERE id = ? AND status = 'active' LIMIT 1`,
        [item.product_id]
      );
      const products = productRows as any[];
      if (products.length === 0) {
        throw new Error('إحدى المنتجات المطلوبة غير متوفرة أو معطلة.');
      }
      const product = products[0];
      const reqQty = Number(item.quantity) || 0;
      if (reqQty <= 0) {
        throw new Error(`كمية غير صحيحة للمنتج: ${product.name}`);
      }
      if (Number(product.quantity) < reqQty) {
        throw new Error(`الكمية المتوفرة غير كافية بالنسبة لـ (${product.name}). المتبقي بالمخزون: ${product.quantity}`);
      }
    }

    const invoiceNumber = this.getNextInvoiceNumber(shopId);
    const saleId = generateId('sale');

    // 2. Build Sale Items & Calculate subtotal
    let subtotal = 0;
    const createdItems: SaleItem[] = [];

    for (const item of data.items) {
      const [productRows] = await shopPool.query(
        `SELECT * FROM products WHERE id = ? LIMIT 1`,
        [item.product_id]
      );
      const products = productRows as any[];
      const product = products[0];
      const reqQty = Number(item.quantity);
      const unitPrice = item.unit_price !== undefined ? Number(item.unit_price) : Number(product.price);
      const lineTotal = unitPrice * reqQty;
      subtotal += lineTotal;

      const saleItem: SaleItem = {
        id: generateId('sli'),
        sale_id: saleId,
        product_id: product.id,
        product_name: product.name,
        unit_price: unitPrice,
        quantity: reqQty,
        line_total: lineTotal,
      };
      createdItems.push(saleItem);
    }

    const discount = Math.max(0, Number(data.discount) || 0);
    const total = Math.max(0, subtotal - discount);

    // 3. Insert sale header
    await shopPool.query(
      `INSERT INTO sales (id, employee_id, invoice_number, customer_name, customer_phone, subtotal, discount, total, payment_method, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed', ?)`,
      [
        saleId,
        currentUser.id,
        invoiceNumber,
        data.customer_name?.trim() || null,
        data.customer_phone?.trim() || null,
        Math.round(subtotal * 100) / 100,
        Math.round(discount * 100) / 100,
        Math.round(total * 100) / 100,
        data.payment_method || 'cash',
        new Date(),
      ]
    );

    // 4. Insert sale items
    for (const item of createdItems) {
      await shopPool.query(
        `INSERT INTO sale_items (id, sale_id, product_id, product_name, unit_price, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [item.id, saleId, item.product_id, item.product_name, item.unit_price, item.quantity, item.line_total]
      );
    }

    // 5. Atomically record inventory movements for each product
    for (const item of createdItems) {
      await this.recordInventoryMovement({
        shop_id: shopId,
        product_id: item.product_id,
        user_id: currentUser.id,
        type: 'sale',
        quantity_change: -item.quantity,
        note: `فاتورة مبيعات ${invoiceNumber}`,
      });
    }

    const newSale: Sale = {
      id: saleId,
      shop_id: shopId,
      user_id: currentUser.id,
      user_name: currentUser.full_name,
      invoice_number: invoiceNumber,
      customer_name: data.customer_name?.trim() || null,
      customer_phone: data.customer_phone?.trim() || null,
      subtotal: Math.round(subtotal * 100) / 100,
      discount: Math.round(discount * 100) / 100,
      total: Math.round(total * 100) / 100,
      payment_method: data.payment_method || 'cash',
      status: 'completed',
      created_at: new Date().toISOString(),
      items: createdItems,
    };

    return newSale;
  }

  async getSales(shopId: string, search?: string, filterDate?: 'today' | 'week' | 'month' | 'all'): Promise<Sale[]> {
    const shopPool = shopDatabaseManager.getShopPool(shopId);
    let query = `
      SELECT s.*, e.full_name as user_name
      FROM sales s
      LEFT JOIN employees e ON s.employee_id = e.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (filterDate && filterDate !== 'all') {
      const now = new Date();
      if (filterDate === 'today') {
        query += ` AND DATE(s.created_at) = CURDATE()`;
      } else if (filterDate === 'week') {
        query += ` AND s.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)`;
      } else if (filterDate === 'month') {
        query += ` AND MONTH(s.created_at) = MONTH(NOW()) AND YEAR(s.created_at) = YEAR(NOW())`;
      }
    }

    if (search) {
      query += ` AND (s.invoice_number LIKE ? OR s.customer_name LIKE ? OR s.customer_phone LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY s.created_at DESC`;

    const [rows] = await shopPool.query(query, params);
    const sales = rows as any[];

    const result: Sale[] = [];
    for (const row of sales) {
      const [itemRows] = await shopPool.query(
        `SELECT * FROM sale_items WHERE sale_id = ?`,
        [row.id]
      );
      const items = (itemRows as any[]).map((item) => ({
        id: item.id,
        sale_id: item.sale_id,
        product_id: item.product_id,
        product_name: item.product_name,
        unit_price: Number(item.unit_price),
        quantity: Number(item.quantity),
        line_total: Number(item.line_total),
      }));

      result.push({
        id: row.id,
        shop_id: shopId,
        user_id: row.employee_id,
        user_name: row.user_name || 'غير معروف',
        invoice_number: row.invoice_number,
        customer_name: row.customer_name,
        customer_phone: row.customer_phone,
        subtotal: Number(row.subtotal),
        discount: Number(row.discount),
        total: Number(row.total),
        payment_method: row.payment_method,
        status: row.status,
        created_at: row.created_at instanceof Date ? row.created_at.toISOString() : new Date(row.created_at).toISOString(),
        items,
      });
    }

    return result;
  }

  async getSaleById(shopId: string, saleId: string): Promise<Sale | null> {
    const shopPool = shopDatabaseManager.getShopPool(shopId);
    const [rows] = await shopPool.query(
      `
      SELECT s.*, e.full_name as user_name
      FROM sales s
      LEFT JOIN employees e ON s.employee_id = e.id
      WHERE s.id = ?
      LIMIT 1
      `,
      [saleId]
    );
    const sales = rows as any[];
    if (sales.length === 0) return null;

    const row = sales[0];
    const [itemRows] = await shopPool.query(
      `SELECT * FROM sale_items WHERE sale_id = ?`,
      [saleId]
    );
    const items = (itemRows as any[]).map((item) => ({
      id: item.id,
      sale_id: item.sale_id,
      product_id: item.product_id,
      product_name: item.product_name,
      unit_price: Number(item.unit_price),
      quantity: Number(item.quantity),
      line_total: Number(item.line_total),
    }));

    return {
      id: row.id,
      shop_id: shopId,
      user_id: row.employee_id,
      user_name: row.user_name || 'غير معروف',
      invoice_number: row.invoice_number,
      customer_name: row.customer_name,
      customer_phone: row.customer_phone,
      subtotal: Number(row.subtotal),
      discount: Number(row.discount),
      total: Number(row.total),
      payment_method: row.payment_method,
      status: row.status,
      created_at: row.created_at instanceof Date ? row.created_at.toISOString() : new Date(row.created_at).toISOString(),
      items,
    };
  }

  async cancelSale(shopId: string, saleId: string, currentUser: User): Promise<Sale> {
    if (currentUser.shop_id !== shopId) throw new Error('FORBIDDEN');
    if (currentUser.role !== 'owner') {
      throw new Error('PERMISSION DENIED: إلغاء الفواتير محصور في صاحب المحل فقط.');
    }

    const shopPool = shopDatabaseManager.getShopPool(shopId);

    const [rows] = await shopPool.query(
      `SELECT * FROM sales WHERE id = ? LIMIT 1`,
      [saleId]
    );
    const sales = rows as any[];
    if (sales.length === 0) throw new Error('الفاتورة غير موجودة.');
    if (sales[0].status === 'cancelled') {
      throw new Error('الفاتورة ملغاة مسبقاً.');
    }

    // Update sale status
    await shopPool.query(
      `UPDATE sales SET status = 'cancelled' WHERE id = ?`,
      [saleId]
    );

    // Get sale items for inventory restoration
    const [itemRows] = await shopPool.query(
      `SELECT * FROM sale_items WHERE sale_id = ?`,
      [saleId]
    );
    const items = itemRows as any[];

    // Automatic inventory restoration with +qty adjustment log
    for (const item of items) {
      await this.recordInventoryMovement({
        shop_id: shopId,
        product_id: item.product_id,
        user_id: currentUser.id,
        type: 'adjustment',
        quantity_change: Number(item.quantity),
        note: `إلغاء واسترجاع الفاتورة ${sales[0].invoice_number}`,
      });
    }

    return (await this.getSaleById(shopId, saleId))!;
  }

  // --- PLATFORM ADMIN METHODS ---
  async getPlatformAdminOverview() {
    // Query shops from MySQL database (LAMPP)
    const [shopRows] = await pool.query(`SELECT * FROM shops ORDER BY created_at DESC`);
    const allShops = shopRows as any[];

    // Query users from MySQL database (LAMPP)
    const [userRows] = await pool.query(`SELECT id, shop_id, full_name, email, password_hash, role, created_at FROM users`);
    const allUsers = userRows as any[];

    const totalShops = allShops.length;
    const totalOwners = allUsers.filter((u) => u.role === 'owner').length;
    const totalEmployees = allUsers.filter((u) => u.role === 'employee').length;

    // Aggregate stats from all shop databases
    let totalProducts = 0;
    let totalSalesCount = 0;
    let totalPlatformRevenue = 0;

    const shopDetails = [];

    for (const shop of allShops) {
      const owner = allUsers.find((u) => u.id === shop.owner_id || (u.shop_id === shop.id && u.role === 'owner'));
      const employees = allUsers.filter((u) => u.shop_id === shop.id && u.role === 'employee');

      let shopProducts = 0;
      let shopSales = 0;
      let shopRevenue = 0;

      try {
        const shopPool = shopDatabaseManager.getShopPool(shop.id);
        const [productRows] = await shopPool.query(`SELECT COUNT(*) as count FROM products`);
        shopProducts = Number((productRows as any[])[0].count);

        const [saleRows] = await shopPool.query(`SELECT COUNT(*) as count, COALESCE(SUM(total), 0) as revenue FROM sales WHERE status = 'completed'`);
        shopSales = Number((saleRows as any[])[0].count);
        shopRevenue = Number((saleRows as any[])[0].revenue);
      } catch (err) {
        console.error(`⚠️ Could not query shop database for ${shop.id}:`, err);
      }

      totalProducts += shopProducts;
      totalSalesCount += shopSales;
      totalPlatformRevenue += shopRevenue;

      shopDetails.push({
        shop,
        owner: owner ? this.sanitizeUser(owner) : null,
        employee_count: employees.length,
        product_count: shopProducts,
        sales_count: shopSales,
        total_revenue: shopRevenue,
      });
    }

    return {
      total_shops: totalShops,
      total_owners: totalOwners,
      total_employees: totalEmployees,
      total_products: totalProducts,
      total_sales_count: totalSalesCount,
      total_platform_revenue: Math.round(totalPlatformRevenue * 100) / 100,
      shops: shopDetails,
    };
  }

  async adminCreateShopAndOwner(data: { shop_name: string; currency?: string; business_type?: string; owner_full_name: string; owner_email: string; owner_password: string }) {
    // Check MySQL database for existing email
    const [existingRows] = await pool.query(
      `SELECT id FROM users WHERE email = ? LIMIT 1`,
      [data.owner_email.trim().toLowerCase()]
    );
    const existingUsers = existingRows as any[];
    if (existingUsers.length > 0) {
      throw new Error('هذا البريد الإلكتروني مستعمل بالفعل لصاحب محل آخر.');
    }

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(data.owner_password, salt);

    const userId = generateId('usr');
    const shopId = generateId('shop');

    const newShop: Shop = {
      id: shopId,
      owner_id: userId,
      name: data.shop_name.trim(),
      currency: data.currency || 'MAD',
      business_type: (data.business_type as any) || 'retail',
      created_at: new Date().toISOString(),
    };

    const newOwner: User = {
      id: userId,
      shop_id: shopId,
      full_name: data.owner_full_name.trim(),
      email: data.owner_email.trim().toLowerCase(),
      role: 'owner',
      created_at: new Date().toISOString(),
    };
    (newOwner as any).password_hash = passwordHash;

    // Persist to central MySQL database in a transaction
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // 1. Insert user first with shop_id = NULL
      await connection.query(
        `INSERT INTO users (id, shop_id, full_name, email, password_hash, role, created_at) VALUES (?, NULL, ?, ?, ?, ?, ?)`,
        [userId, data.owner_full_name.trim(), data.owner_email.trim().toLowerCase(), passwordHash, 'owner', new Date()]
      );

      // 2. Insert shop
      await connection.query(
        `INSERT INTO shops (id, owner_id, name, currency, business_type, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [shopId, userId, data.shop_name.trim(), data.currency || 'MAD', data.business_type || 'retail', new Date()]
      );

      // 3. Update user's shop_id
      await connection.query(
        `UPDATE users SET shop_id = ? WHERE id = ?`,
        [shopId, userId]
      );

      await connection.commit();
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }

    // Create the shop's dedicated database
    await shopDatabaseManager.createShopDatabase(
      shopId,
      userId,
      data.owner_full_name.trim(),
      data.owner_email.trim().toLowerCase(),
      passwordHash,
      (data.business_type as any) || 'retail'
    );

    return { shop: newShop, owner: this.sanitizeUser(newOwner) };
  }

  async adminResetOwnerPassword(ownerUserId: string, newPassword: string) {
    const [userRows] = await pool.query(
      `SELECT id, shop_id FROM users WHERE id = ? LIMIT 1`,
      [ownerUserId]
    );
    const usersFound = userRows as any[];
    if (usersFound.length === 0) {
      throw new Error('حساب المالك غير موجود.');
    }

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(newPassword, salt);

    // Update central MySQL database
    await pool.query(
      `UPDATE users SET password_hash = ? WHERE id = ?`,
      [passwordHash, ownerUserId]
    );

    // Also update in shop's dedicated database if shop exists
    const shopId = usersFound[0].shop_id;
    if (shopId) {
      try {
        const shopPool = shopDatabaseManager.getShopPool(shopId);
        await shopPool.query(
          `UPDATE employees SET password_hash = ? WHERE id = ?`,
          [passwordHash, ownerUserId]
        );
      } catch (err) {
        console.error(`⚠️ Could not update password in shop database for ${shopId}:`, err);
      }
    }

    return { success: true, message: 'تم تحديث كلمة السر بنجاح.' };
  }

  async adminDeleteShop(shopId: string) {
    // Delete from central database
    await pool.query(`DELETE FROM shops WHERE id = ?`, [shopId]);
    await pool.query(`DELETE FROM users WHERE shop_id = ?`, [shopId]);

    // Delete the shop's dedicated database
    await shopDatabaseManager.deleteShopDatabase(shopId);

    return { success: true };
  }

  async adminSwitchToOwnerSession(ownerUserId: string) {
    // Query user from MySQL database (LAMPP)
    const [userRows] = await pool.query(
      `SELECT * FROM users WHERE id = ? LIMIT 1`,
      [ownerUserId]
    );
    const users = userRows as any[];
    if (users.length === 0 || !users[0].shop_id) throw new Error('صاحب المحل غير موجود.');

    const user = users[0];

    // Query shop from MySQL database (LAMPP)
    const [shopRows] = await pool.query(
      `SELECT * FROM shops WHERE id = ? LIMIT 1`,
      [user.shop_id]
    );
    const shops = shopRows as any[];
    if (shops.length === 0) throw new Error('المحل غير موجود.');

    const shop = shops[0];

    const token = await this.createSession(user.id);

    return { user: this.sanitizeUser(user), shop, token };
  }

  // --- HELPER METHODS ---
  private mapProductRow(row: any, shopId: string): Product {
    return {
      id: row.id,
      shop_id: shopId,
      category_id: row.category_id,
      category_name: row.category_name,
      name: row.name,
      price: Number(row.price),
      cost_price: Number(row.cost_price) || 0,
      quantity: Number(row.quantity),
      low_stock_threshold: Number(row.low_stock_threshold),
      barcode: row.barcode,
      image_url: row.image_url,
      status: row.status,
      created_at: row.created_at instanceof Date ? row.created_at.toISOString() : new Date(row.created_at).toISOString(),
      updated_at: row.updated_at instanceof Date ? row.updated_at.toISOString() : new Date(row.updated_at).toISOString(),
    };
  }
}

export const db = new Database();