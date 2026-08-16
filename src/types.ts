export type Role = 'admin' | 'owner' | 'manager' | 'employee';

export type MovementType = 'sale' | 'restock' | 'adjustment' | 'archive' | 'purchase';

export type ProductStatus = 'active' | 'archived';

export type Language = 'ar' | 'fr' | 'en';

export type PaymentMethod = 'cash' | 'card' | 'credit';

export type SaleStatus = 'completed' | 'refunded' | 'cancelled';

export type BusinessType = 'cafe' | 'restaurant' | 'retail' | 'pharmacy';

export interface User {
  id: string;
  shop_id: string | null;
  full_name: string;
  email: string;
  role: Role;
  created_at: string;
}

export interface Shop {
  id: string;
  owner_id: string;
  name: string;
  logo_url?: string | null;
  currency: string;
  business_type?: BusinessType | null;
  created_at: string;
}

export interface Category {
  id: string;
  shop_id: string;
  name: string;
  created_at: string;
  product_count?: number;
}

export interface Product {
  id: string;
  shop_id: string;
  category_id?: string | null;
  category_name?: string;
  name: string;
  price: number;
  cost_price: number;
  quantity: number;
  low_stock_threshold: number;
  barcode?: string | null;
  image_url?: string | null;
  status: ProductStatus;
  created_at: string;
  updated_at: string;
}

export interface InventoryMovement {
  id: string;
  shop_id: string;
  product_id: string;
  product_name?: string;
  user_id?: string | null;
  user_name?: string;
  type: MovementType;
  quantity_change: number;
  note?: string | null;
  created_at: string;
}

export interface Supplier {
  id: string;
  shop_id: string;
  name: string;
  company_name?: string | null;
  phone?: string | null;
  email?: string | null;
  note?: string | null;
  created_at: string;
}

export interface PurchaseItem {
  id: string;
  purchase_id: string;
  product_id?: string | null;
  product_name: string;
  quantity: number;
  unit_cost: number;
  line_total: number;
}

export interface Purchase {
  id: string;
  shop_id: string;
  supplier_id?: string | null;
  supplier_name?: string | null;
  invoice_number: string;
  total_cost: number;
  tax: number;
  shipping: number;
  net_total: number;
  paid_amount: number;
  status: 'draft' | 'completed' | 'partial' | 'cancelled';
  note?: string | null;
  created_at: string;
  items?: PurchaseItem[];
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string;
  product_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface Sale {
  id: string;
  shop_id: string;
  user_id?: string | null;
  user_name?: string;
  invoice_number: string;
  customer_name?: string | null;
  customer_phone?: string | null;
  subtotal: number;
  discount: number;
  total: number;
  payment_method: PaymentMethod;
  status: SaleStatus;
  created_at: string;
  items?: SaleItem[];
}

export interface CartItem {
  product: Product;
  quantity: number;
  unit_price: number;
}

export interface MonthlyTraffic {
  month: string;       // e.g. "2026-08"
  month_name: string;  // e.g. "أغسطس"
  year: number;
  revenue: number;
  sales_count: number;
  items_sold: number;
  profit: number;
}

export interface DashboardStats {
  total_products: number;
  low_stock_count: number;
  total_inventory_value: number;
  total_estimated_cost: number;
  total_estimated_profit: number;
  total_purchase_cost: number;
  total_sales_count: number;
  total_sales_revenue: number;
  gross_profit: number;
  recent_movements: InventoryMovement[];
  low_stock_products: Product[];
  top_products: Product[];
  monthly_traffic: MonthlyTraffic[];
}

export interface AuthResponse {
  user: User;
  shop: Shop;
  token: string;
}

