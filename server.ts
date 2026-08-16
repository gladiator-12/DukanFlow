import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db';
import { User, Shop, MovementType } from './src/types';

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3001;

app.use(express.json());

// Extend Express Request to include authenticated user and shop
interface AuthenticatedRequest extends Request {
  user?: User;
  shop?: Shop;
}

// Authentication Middleware
async function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : req.query.token as string;

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: Missing session token.' });
  }

  const session = await db.getUserByToken(token);
  if (!session) {
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired session.' });
  }

  req.user = session.user;
  req.shop = session.shop;
  next();
}

// Role Middleware
function ownerOnlyMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== 'owner' && req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'PERMISSION DENIED: This action requires Shop Owner credentials.' });
  }
  next();
}

function ownerOrManagerMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== 'owner' && req.user?.role !== 'manager' && req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'PERMISSION DENIED: This action requires Owner or Manager credentials.' });
  }
  next();
}

function adminOnlyMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'PERMISSION DENIED: This action requires Platform Admin credentials.' });
  }
  next();
}

// ==========================================
// API ROUTES
// ==========================================

// 1. REGISTER SHOP & OWNER
// Self-registration is disabled — access is restricted exclusively to the
// platform owner. Shop & owner accounts are created by the platform owner
// from the admin dashboard ("Manage Stores & Owners").
app.post('/api/register', async (req: Request, res: Response) => {
  return res.status(403).json({
    error: 'Self-registration is disabled. Please contact the platform owner to request a shop account.',
  });
});

// 2. LOGIN — restricted exclusively to the platform owner's account
app.post('/api/login', async (req: Request, res: Response) => {
  console.log("🔥 /api/login endpoint called");
  console.log("Request body:", req.body);

  try {
    const { email, password } = req.body;

    if (!email || !password) {
      console.log("❌ Missing email or password");
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    console.log("📧 Trying login for:", email);

    const result = await db.authenticateUser(email.trim(), password);

    console.log("Authenticate result:", result);

    if (!result) {
      console.log("❌ Login failed");
      return res.status(401).json({ error: 'Invalid email address or password.' });
    }

    // Restrict login to the platform owner (admin) account only.
    if (result.user.role !== 'admin') {
      console.log("❌ Login blocked: only the platform owner may log in.");
      return res.status(403).json({
        error: 'Access is restricted to the platform owner. Please contact the platform owner if you need access.',
      });
    }

    console.log("✅ Login successful");

    return res.json(result);

  } catch (err: any) {
    console.error("🔥 Login exception:", err);
    return res.status(500).json({ error: err.message || 'Login failed.' });
  }
});
// 3. GET CURRENT SESSION (ME)
app.get('/api/me', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.user, shop: req.shop });
});

// 4. LOGOUT
app.post('/api/logout', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.split(' ')[1]
        : (req.query.token as string);

    if (token) {
      await db.logout(token);
    }

    res.json({
      success: true,
      message: 'Logged out successfully.'
    });
  } catch (err: any) {
    console.error('🔥 Logout exception:', err);
    res.status(500).json({
      error: err.message || 'Logout failed.'
    });
  }
});

// ==========================================
// PLATFORM ADMIN ENDPOINTS (SUPER ADMIN)
// ==========================================

// GET PLATFORM OVERVIEW (ALL SHOPS & OWNERS)
app.get('/api/admin/overview', authMiddleware, adminOnlyMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const overview = await db.getPlatformAdminOverview();
    res.json(overview);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ADMIN CREATE NEW SHOP & OWNER ACCOUNT
app.post('/api/admin/shops', authMiddleware, adminOnlyMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { shop_name, currency, business_type, owner_full_name, owner_email, owner_password } = req.body;
    if (!shop_name || !owner_full_name || !owner_email || !owner_password) {
      return res.status(400).json({ error: 'جميع الحقول مطلوبة: اسم المحل، اسم المالك، البريد، وكلمة السر.' });
    }
    if (owner_password.length < 6) {
      return res.status(400).json({ error: 'يجب أن تكون كلمة السر من 6 أحرف أو أكثر.' });
    }

    const result = await db.adminCreateShopAndOwner({
      shop_name,
      currency,
      business_type,
      owner_full_name,
      owner_email,
      owner_password,
    });

    res.status(201).json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ADMIN RESET SHOP OWNER PASSWORD
app.post('/api/admin/reset-owner-password', authMiddleware, adminOnlyMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { owner_user_id, new_password } = req.body;
    if (!owner_user_id || !new_password || new_password.length < 6) {
      return res.status(400).json({ error: 'يرجى تقديم كلمة سر جديدة من 6 أحرف على الأقل.' });
    }

    const result = await db.adminResetOwnerPassword(owner_user_id, new_password);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ADMIN DELETE SHOP
app.delete('/api/admin/shops/:id', authMiddleware, adminOnlyMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await db.adminDeleteShop(req.params.id);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ADMIN SWITCH TO OWNER SESSION (FOR INSPECTION / ASSISTANCE)
app.post('/api/admin/switch-owner', authMiddleware, adminOnlyMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { owner_user_id } = req.body;
    if (!owner_user_id) {
      return res.status(400).json({ error: 'يرجى تحديد معرف صاحب المحل.' });
    }

    const result = await db.adminSwitchToOwnerSession(owner_user_id);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 5. GET PRODUCTS
app.get('/api/products', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const search = req.query.search as string;
    const categoryId = req.query.category_id as string;
    const status = (req.query.status as any) || 'active';

    const products = await db.getProducts(req.shop!.id, search, categoryId, status);
    res.json(products);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. CREATE PRODUCT
app.post('/api/products', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, price, cost_price, quantity, low_stock_threshold, category_id, barcode, image_url } = req.body;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({ error: 'Product name is required.' });
    }

    const product = await db.addProduct(req.shop!.id, req.user!, {
      name: name.trim(),
      price: Number(price) || 0,
      cost_price: Number(cost_price) || 0,
      quantity: Number(quantity) || 0,
      low_stock_threshold: Number(low_stock_threshold) || 3,
      category_id: category_id || null,
      barcode: barcode || null,
      image_url: image_url || null,
    });

    res.status(201).json(product);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 7. UPDATE PRODUCT (WITH EMPLOYEE PRICE MODIFICATION TRIGGER CHECK)
app.put('/api/products/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const productId = req.params.id;
    const updated = await db.updateProduct(req.shop!.id, productId, req.user!, req.body);
    res.json(updated);
  } catch (err: any) {
    const isPermissionError = err.message.includes('PERMISSION DENIED');
    res.status(isPermissionError ? 403 : 400).json({ error: err.message });
  }
});

// 8. DELETE / ARCHIVE PRODUCT (OWNER ONLY)
app.delete('/api/products/:id', authMiddleware, ownerOnlyMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const productId = req.params.id;
    const success = await db.deleteProduct(req.shop!.id, productId, req.user!);
    if (!success) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.json({ success: true, message: 'Product deleted/archived successfully.' });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 9. LOG INVENTORY MOVEMENT (SALE / RESTOCK / ADJUSTMENT)
app.post('/api/restock', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { product_id, quantity_change, type, note } = req.body;

    if (!product_id || quantity_change === undefined || !type) {
      return res.status(400).json({ error: 'product_id, quantity_change, and type are required.' });
    }

    const validTypes: MovementType[] = ['sale', 'restock', 'adjustment', 'archive'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: `Invalid movement type. Must be one of: ${validTypes.join(', ')}` });
    }

    const movement = await db.recordInventoryMovement({
      shop_id: req.shop!.id,
      product_id,
      user_id: req.user!.id,
      type,
      quantity_change: Number(quantity_change),
      note: note || null,
    });

    res.status(201).json(movement);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 10. GET MOVEMENTS LOG (APPEND-ONLY READ)
app.get('/api/movements', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const productId = req.query.product_id as string;
    const list = await db.getMovements(req.shop!.id, productId);
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 11. CATEGORIES API
app.get('/api/categories', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const cats = await db.getCategories(req.shop!.id);
    res.json(cats);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/categories', authMiddleware, ownerOnlyMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name } = req.body;
    if (!name || name.trim().length === 0) {
      return res.status(400).json({ error: 'Category name is required.' });
    }
    const cat = await db.addCategory(req.shop!.id, req.user!, name);
    res.status(201).json(cat);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/categories/:id', authMiddleware, ownerOnlyMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const categoryId = req.params.id;
    const success = await db.deleteCategory(req.shop!.id, req.user!, categoryId);
    if (!success) {
      return res.status(404).json({ error: 'Category not found.' });
    }
    res.json({ success: true, message: 'Category removed.' });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 12. STAFF / USERS API
app.get('/api/users', authMiddleware, ownerOnlyMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const users = await db.getShopUsers(req.shop!.id, req.user!);
    res.json(users);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/suppliers', authMiddleware, ownerOrManagerMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const suppliers = await db.getSuppliers(req.shop!.id);
    res.json(suppliers);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/suppliers', authMiddleware, ownerOrManagerMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, company_name, phone, email, note } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Supplier name is required.' });
    }
    const supplier = await db.addSupplier(req.shop!.id, req.user!, { name, company_name, phone, email, note });
    res.status(201).json(supplier);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/purchases', authMiddleware, ownerOrManagerMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const purchases = await db.getPurchases(req.shop!.id);
    res.json(purchases);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/purchases', authMiddleware, ownerOrManagerMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { supplier_id, invoice_number, note, tax, shipping, items } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'At least one purchase item is required.' });
    }
    const purchase = await db.createPurchase(req.shop!.id, req.user!, { supplier_id, invoice_number, note, tax, shipping, items });
    res.status(201).json(purchase);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/users', authMiddleware, ownerOnlyMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { full_name, email, password } = req.body;
    if (!full_name || !email || !password) {
      return res.status(400).json({ error: 'full_name, email, and password are required.' });
    }
    const newUser = await db.addEmployee(req.shop!.id, req.user!, {
      fullName: full_name,
      email,
      password,
    });
    res.status(201).json(newUser);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 13. DASHBOARD ANALYTICS API
app.get('/api/dashboard', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const stats = await db.getDashboardStats(req.shop!.id);
    res.json(stats);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 14. SALES & POS ENDPOINTS
app.get('/api/sales', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const search = req.query.search as string;
    const filter = req.query.filter as any;
    const sales = await db.getSales(req.shop!.id, search, filter);
    res.json(sales);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/sales/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const sale = await db.getSaleById(req.shop!.id, req.params.id);
    if (!sale) {
      return res.status(404).json({ error: 'Invoice not found.' });
    }
    res.json(sale);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sales', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const action = req.query.action as string;
    const saleId = req.query.id as string;

    if (action === 'cancel' && saleId) {
      if (req.user?.role !== 'owner') {
        return res.status(403).json({ error: 'PERMISSION DENIED: Only shop owner can cancel invoices.' });
      }
      const cancelled = await db.cancelSale(req.shop!.id, saleId, req.user!);
      return res.json(cancelled);
    }

    const { items, customer_name, customer_phone, discount, payment_method } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'السلة فارغة. يجب إضافة منتج واحد على الأقل.' });
    }

    const sale = await db.createSale(req.shop!.id, req.user!, {
      items,
      customer_name,
      customer_phone,
      discount,
      payment_method,
    });

    res.status(201).json(sale);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/sales/:id/cancel', authMiddleware, ownerOnlyMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const cancelled = await db.cancelSale(req.shop!.id, req.params.id, req.user!);
    res.json(cancelled);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 14. EXPORT CSV
app.get('/api/export/csv', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const type = req.query.type as string; // 'products' | 'movements'
    const shopId = req.shop!.id;

    if (type === 'movements') {
      const movements = await db.getMovements(shopId);
      let csv = 'ID,Product,Type,Quantity Change,User,Note,Date\n';
      movements.forEach((m) => {
        const cleanNote = (m.note || '').replace(/,/g, ' ');
        const cleanProduct = (m.product_name || '').replace(/,/g, ' ');
        csv += `"${m.id}","${cleanProduct}","${m.type}",${m.quantity_change},"${m.user_name}","${cleanNote}","${m.created_at}"\n`;
      });
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="inventory_movements.csv"');
      return res.send(csv);
    } else {
      const products = await db.getProducts(shopId, undefined, undefined, 'active');
      let csv = 'ID,Name,Category,Price (MAD),Cost Price (MAD),Quantity,Low Stock Threshold,Barcode,Status\n';
      products.forEach((p) => {
        const cleanName = p.name.replace(/,/g, ' ');
        const cleanCat = (p.category_name || '').replace(/,/g, ' ');
        csv += `"${p.id}","${cleanName}","${cleanCat}",${p.price},${p.cost_price},${p.quantity},${p.low_stock_threshold},"${p.barcode || ''}","${p.status}"\n`;
      });
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="products_inventory.csv"');
      return res.send(csv);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 15. GET SQL SCHEMA TEXT
app.get('/api/schema.sql', (req: Request, res: Response) => {
  const schemaPath = path.join(process.cwd(), 'schema.sql');
  if (fs.existsSync(schemaPath)) {
    const content = fs.readFileSync(schemaPath, 'utf8');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.send(content);
  }
  return res.status(404).json({ error: 'schema.sql file not found.' });
});

// ==========================================
// VITE MIDDLEWARE & SERVER STARTUP
// ==========================================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 DukanFlow Server running at http://localhost:${PORT}`);
  });
}

startServer();