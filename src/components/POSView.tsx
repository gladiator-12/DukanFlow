import React, { useState } from 'react';
import { ShoppingCart, Search, Plus, Minus, Trash2, Barcode, AlertTriangle, CheckCircle, User, Phone, CreditCard, DollarSign, Receipt, Sparkles, Wifi, WifiOff, RefreshCw, Zap } from 'lucide-react';
import { Product, CartItem, PaymentMethod, Language } from '../types';
import { getTranslation } from '../i18n';

interface POSViewProps {
  products: Product[];
  language: Language;
  currency: string;
  onOpenScanner: () => void;
  onCompleteSale: (saleData: {
    items: { product_id: string; quantity: number; unit_price: number }[];
    customer_name?: string;
    customer_phone?: string;
    discount: number;
    payment_method: PaymentMethod;
  }) => Promise<any>;
  isOnline?: boolean;
}

export const POSView: React.FC<POSViewProps> = ({
  products,
  language,
  currency,
  onOpenScanner,
  onCompleteSale,
  isOnline = true,
}) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');
  
  // Cart state
  const [cart, setCart] = useState<CartItem[]>([]);
  
  // Sale details state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discount, setDiscount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Active products only
  const activeProducts = products.filter((p) => p.status === 'active');

  const filteredProducts = activeProducts.filter((p) => {
    const q = searchQuery.toLowerCase();
    return p.name.toLowerCase().includes(q) || (p.barcode && p.barcode.toLowerCase().includes(q));
  });

  // Add product to cart
  const addToCart = (product: Product) => {
    setErrorMsg(null);
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1, unit_price: product.price }];
    });
  };

  // Update item quantity
  const updateQuantity = (productId: string, delta: number) => {
    setErrorMsg(null);
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  // Direct quantity input change
  const setExactQuantity = (productId: string, value: number) => {
    setErrorMsg(null);
    const qty = Math.max(1, value || 1);
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity: qty } : item
      )
    );
  };

  // Remove item from cart
  const removeFromCart = (productId: string) => {
    setErrorMsg(null);
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  // Clear entire cart
  const clearCart = () => {
    setCart([]);
    setErrorMsg(null);
  };

  // Check if any cart item exceeds stock
  const hasStockIssues = cart.some((item) => {
    const liveProd = products.find((p) => p.id === item.product.id);
    const stock = liveProd ? liveProd.quantity : item.product.quantity;
    return item.quantity > stock;
  });

  // Totals calculations
  const subtotal = cart.reduce((acc, item) => acc + item.unit_price * item.quantity, 0);
  const finalDiscount = Math.min(subtotal, Math.max(0, discount));
  const total = Math.max(0, subtotal - finalDiscount);

  // Submit Sale
  const handleSubmitSale = async () => {
    if (cart.length === 0) {
      setErrorMsg(t('cart_empty'));
      return;
    }

    if (hasStockIssues) {
      setErrorMsg('تنبيه: تحتوي السلة على كميات تتجاوز المخزون المتوفر حالياً!');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg(null);

      const items = cart.map((item) => ({
        product_id: item.product.id,
        quantity: item.quantity,
        unit_price: item.unit_price,
      }));

      await onCompleteSale({
        items,
        customer_name: customerName,
        customer_phone: customerPhone,
        discount: finalDiscount,
        payment_method: paymentMethod,
      });

      // Clear form after success
      clearCart();
      setCustomerName('');
      setCustomerPhone('');
      setDiscount(0);
      setPaymentMethod('cash');
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء تسجيل البيع.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Offline Alert Banner */}
      {!isOnline && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-pulse">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md">
              <WifiOff className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-xs sm:text-sm text-amber-950">
                {t('offline_status')}
              </h4>
              <p className="text-[11px] text-amber-800 font-medium">
                أنت غير متصل بالإنترنت. يرجى التحقق من اتصالك بالمزود.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center font-bold shadow-lg shadow-indigo-600/20">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-slate-900 tracking-tight">{t('pos')}</h2>
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                isOnline
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  : 'bg-amber-100 text-amber-800 border border-amber-200'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                <span>{isOnline ? t('online_status') : t('offline_status')}</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">{t('pos_subtitle')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={onOpenScanner}
            className="px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-2xl border border-indigo-200 transition flex items-center gap-2 shadow-sm"
          >
            <Barcode className="w-4 h-4 text-indigo-600" />
            <span>{t('scan_barcode')}</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Left Products Catalog / Right Cart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* PRODUCTS CATALOG SECTION (7 COLS) */}
        <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          
          {/* Search Bar */}
          <div className="relative">
            <Search className="w-5 h-5 absolute right-3.5 rtl:right-3.5 ltr:left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('search_products')}
              className="w-full pr-11 rtl:pr-11 ltr:pl-11 pl-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
            />
          </div>

          {/* Products Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[580px] overflow-y-auto pr-1">
            {filteredProducts.length === 0 ? (
              <div className="col-span-full py-12 text-center text-slate-400 text-xs font-medium">
                لا توجد منتجات مطابقة للبحث.
              </div>
            ) : (
              filteredProducts.map((product) => {
                const inCart = cart.find((item) => item.product.id === product.id);
                const isLowStock = product.quantity <= product.low_stock_threshold;
                const isOutOfStock = product.quantity <= 0;

                return (
                  <button
                    key={product.id}
                    onClick={() => !isOutOfStock && addToCart(product)}
                    disabled={isOutOfStock}
                    className={`p-3.5 rounded-2xl border text-right rtl:text-right ltr:text-left transition flex flex-col justify-between relative group ${
                      isOutOfStock
                        ? 'opacity-50 bg-slate-100 border-slate-200 cursor-not-allowed'
                        : inCart
                        ? 'bg-indigo-50/80 border-indigo-300 ring-2 ring-indigo-500/20 shadow-sm'
                        : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300 shadow-xs'
                    }`}
                  >
                    <div className="flex gap-3 items-start w-full">
                      {/* Product Thumbnail */}
                      <div className="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center relative shadow-xs">
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=400&q=80';
                            }}
                          />
                        ) : (
                          <ShoppingCart className="w-6 h-6 text-slate-300" />
                        )}

                        {inCart && (
                          <span className="absolute top-1 right-1 rtl:right-1 ltr:left-1 bg-indigo-600 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-md shadow-md">
                            {inCart.quantity}x
                          </span>
                        )}
                      </div>

                      {/* Product Name & Barcode */}
                      <div className="flex-1 min-w-0">
                        <span className="font-bold text-xs sm:text-sm text-slate-900 group-hover:text-indigo-600 transition leading-snug line-clamp-2 block mb-1">
                          {product.name}
                        </span>

                        {product.barcode && (
                          <p className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                            <Barcode className="w-3 h-3 text-slate-300 shrink-0" />
                            <span className="truncate">{product.barcode}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between w-full">
                      <span className="text-sm font-black text-indigo-600">
                        {product.price.toFixed(2)} {currency}
                      </span>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isOutOfStock
                            ? 'bg-rose-100 text-rose-700'
                            : isLowStock
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {t('available_stock')} {product.quantity}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

        </div>

        {/* CART & CHECKOUT SECTION (5 COLS) */}
        <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-indigo-600" />
              <h3 className="font-bold text-slate-900 text-base">{t('cart')}</h3>
              {cart.length > 0 && (
                <span className="bg-slate-100 text-slate-700 text-xs font-extrabold px-2.5 py-0.5 rounded-full">
                  {cart.reduce((a, b) => a + b.quantity, 0)} عناصر
                </span>
              )}
            </div>

            {cart.length > 0 && (
              <button
                onClick={clearCart}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 transition flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>تفريغ السلة</span>
              </button>
            )}
          </div>

          {/* Cart Items Table / List */}
          {cart.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <ShoppingCart className="w-10 h-10 mx-auto text-slate-200" />
              <p className="text-xs font-semibold">{t('cart_empty')}</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {cart.map((item) => {
                const liveProd = products.find((p) => p.id === item.product.id);
                const stock = liveProd ? liveProd.quantity : item.product.quantity;
                const isOverStock = item.quantity > stock;

                return (
                  <div
                    key={item.product.id}
                    className={`p-3.5 rounded-2xl border transition ${
                      isOverStock
                        ? 'bg-rose-50/70 border-rose-200'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {item.product.image_url ? (
                          <img
                            src={item.product.image_url}
                            alt={item.product.name}
                            className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=400&q=80';
                            }}
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-slate-200 flex items-center justify-center shrink-0 text-slate-400">
                            <ShoppingCart className="w-4 h-4" />
                          </div>
                        )}
                        <span className="font-bold text-xs text-slate-900 leading-snug truncate">
                          {item.product.name}
                        </span>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.product.id)}
                        className="text-slate-400 hover:text-rose-600 transition p-0.5 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Quantity warning badge */}
                    {isOverStock && (
                      <div className="mt-1 text-[11px] font-bold text-rose-600 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>
                          {t('insufficient_stock_warning')} ({t('available_stock')} {stock})
                        </span>
                      </div>
                    )}

                    <div className="mt-3 flex items-center justify-between">
                      {/* Quantity Controls */}
                      <div className="flex items-center gap-1 bg-white rounded-xl border border-slate-200 p-0.5">
                        <button
                          onClick={() => updateQuantity(item.product.id, -1)}
                          className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 font-bold transition text-xs"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => setExactQuantity(item.product.id, parseInt(e.target.value))}
                          className="w-10 text-center text-xs font-bold text-slate-900 focus:outline-none"
                        />
                        <button
                          onClick={() => updateQuantity(item.product.id, 1)}
                          className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 font-bold transition text-xs"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Line Total */}
                      <div className="text-right rtl:text-right ltr:text-left">
                        <span className="text-[10px] text-slate-400 block font-medium">
                          {item.unit_price.toFixed(2)} x {item.quantity}
                        </span>
                        <span className="font-black text-sm text-indigo-600">
                          {(item.unit_price * item.quantity).toFixed(2)} {currency}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Customer & Payment Options Form */}
          {cart.length > 0 && (
            <div className="space-y-4 pt-4 border-t border-slate-100">
              
              {/* Optional Customer info */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>{t('customer_info')}</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={t('customer_name')}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <input
                    type="text"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder={t('customer_phone')}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500 dir-ltr text-left"
                  />
                </div>
              </div>

              {/* Payment Method & Discount */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {t('payment_method')}
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="cash">{t('payment_cash')}</option>
                    <option value="card">{t('payment_card')}</option>
                    <option value="credit">{t('payment_credit')}</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {t('discount')} ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={discount}
                    onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-rose-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Totals Summary */}
              <div className="bg-slate-900 text-white p-4 rounded-2xl space-y-2 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>{t('subtotal')}:</span>
                  <span className="font-semibold">{subtotal.toFixed(2)} {currency}</span>
                </div>

                {finalDiscount > 0 && (
                  <div className="flex justify-between text-rose-400 font-medium">
                    <span>{t('discount')}:</span>
                    <span>- {finalDiscount.toFixed(2)} {currency}</span>
                  </div>
                )}

                <div className="flex justify-between items-center text-white pt-2 border-t border-slate-800 text-base font-black">
                  <span>{t('total_amount')}:</span>
                  <span className="text-amber-400 text-xl">{total.toFixed(2)} {currency}</span>
                </div>
              </div>

              {/* Error Alert */}
              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                onClick={handleSubmitSale}
                disabled={isSubmitting || cart.length === 0 || hasStockIssues}
                className={`w-full py-3.5 px-4 text-xs sm:text-sm font-black rounded-2xl shadow-lg transition flex items-center justify-center gap-2 ${
                  isSubmitting || cart.length === 0 || hasStockIssues
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30'
                }`}
              >
                <Receipt className="w-4 h-4" />
                <span>
                  {isSubmitting ? 'جاري التسجيل...' : t('confirm_sale_print')}
                </span>
              </button>

            </div>
          )}

        </div>

      </div>

    </div>
  );
};