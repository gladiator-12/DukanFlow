import React, { useState, useEffect } from 'react';
import { User, Shop, Category, Product, InventoryMovement, DashboardStats, Language, AuthResponse, Sale } from './types';
import { Header } from './components/Header';
import { AuthModal } from './components/AuthModal';
import { Dashboard } from './components/Dashboard';
import { ProductsList } from './components/ProductsList';
import { ProductModal } from './components/ProductModal';
import { RestockModal } from './components/RestockModal';
import { MovementsList } from './components/MovementsList';
import { CategoriesModal } from './components/CategoriesModal';
import { StaffModal } from './components/StaffModal';
import { BarcodeScannerModal } from './components/BarcodeScannerModal';
import { SchemaViewerModal } from './components/SchemaViewerModal';
import { POSView } from './components/POSView';
import { SalesHistoryList } from './components/SalesHistoryList';
import { InvoiceModal } from './components/InvoiceModal';
import { AdminView } from './components/AdminView';

export default function App() {
  // 1. Language state with RTL support
  const [language, setLanguage] = useState<Language>('ar');

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  // 2. Auth state
  const [user, setUser] = useState<User | null>(null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('dukanflow_token'));
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  // 3. Navigation
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // 4. Data states
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);

  // 5. Product filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  // 6. Modals & Offline States
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isRestockOpen, setIsRestockOpen] = useState(false);
  const [restockProduct, setRestockProduct] = useState<Product | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isSchemaOpen, setIsSchemaOpen] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<Sale | null>(null);

  // 7. Online Status
  const [isOnline, setIsOnline] = useState<boolean>(() => navigator.onLine);

  // Online / Offline Listeners
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Check Session on Mount
  useEffect(() => {
    if (!token) {
      setAuthLoading(false);
      return;
    }

    fetch('/api/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Session invalid');
        return res.json();
      })
      .then((data) => {
        setUser(data.user);
        setShop(data.shop);
        if (data.user.role === 'admin') {
          setActiveTab('admin');
        } else {
          // Store owners land on POS (New Sale Entry) screen
          setActiveTab('pos');
        }
      })
      .catch(() => {
        localStorage.removeItem('dukanflow_token');
        setToken(null);
        setUser(null);
        setShop(null);
      })
      .finally(() => {
        setAuthLoading(false);
      });
  }, [token]);

  // Load Data when User & Token exist
  const loadData = async () => {
    if (!token) return;

    try {
      const headers = { Authorization: `Bearer ${token}` };

      // Fetch Products
      const prodRes = await fetch('/api/products', { headers });
      if (prodRes.ok) {
        const prods = await prodRes.json();
        setProducts(prods);
      }

      // Fetch Dashboard Stats
      const statsRes = await fetch('/api/dashboard', { headers });
      if (statsRes.ok) setStats(await statsRes.json());

      // Fetch Categories
      const catRes = await fetch('/api/categories', { headers });
      if (catRes.ok) setCategories(await catRes.json());

      // Fetch Movements
      const movRes = await fetch('/api/movements', { headers });
      if (movRes.ok) setMovements(await movRes.json());

      // Fetch Sales
      const salesRes = await fetch('/api/sales', { headers });
      if (salesRes.ok) setSales(await salesRes.json());

      // Fetch Users
      const usrRes = await fetch('/api/users', { headers });
      if (usrRes.ok) setUsersList(await usrRes.json());
    } catch (err) {
      console.error('Network load error:', err);
    }
  };

  // Complete a Sale via POS
  const handleCompleteSale = async (saleData: any) => {
    const res = await fetch('/api/sales', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(saleData),
    });

    const result = await res.json();
    if (!res.ok) {
      throw new Error(result.error || 'Failed to complete sale.');
    }

    await loadData();
    setActiveInvoice(result);
    return result;
  };

  // Cancel a Sale (Owner only)
  const handleCancelSale = async (saleId: string) => {
    const res = await fetch(`/api/sales/${saleId}/cancel`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const result = await res.json();
    if (!res.ok) {
      throw new Error(result.error || 'Failed to cancel invoice.');
    }

    await loadData();
  };

  useEffect(() => {
    if (user && token) {
      loadData();
    }
  }, [user, token, activeTab]);

  // Auth Success Handler
  const handleAuthSuccess = (data: AuthResponse) => {
    localStorage.setItem('dukanflow_token', data.token);
    setToken(data.token);
    setUser(data.user);
    setShop(data.shop);
    if (data.user.role === 'admin') {
      setActiveTab('admin');
    } else {
      // Store owners go directly to POS (New Sale Entry) instead of dashboard
      setActiveTab('pos');
    }
  };

  // Logout Handler
  const handleLogout = async () => {
    if (token) {
      fetch('/api/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    localStorage.removeItem('dukanflow_token');
    setToken(null);
    setUser(null);
    setShop(null);
  };

  // Save Product (Add or Edit)
  const handleSaveProduct = async (data: any) => {
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    const isEdit = !!editingProduct;
    const url = isEdit ? `/api/products/${editingProduct.id}` : '/api/products';
    const method = isEdit ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers,
      body: JSON.stringify(data),
    });

    const result = await res.json();
    if (!res.ok) {
      throw new Error(result.error || 'Failed to save product');
    }

    await loadData();
    setIsProductModalOpen(false);
    setEditingProduct(null);
  };

  // Delete Product
  const handleDeleteProduct = async (productId: string) => {
    const res = await fetch(`/api/products/${productId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      const result = await res.json();
      alert(result.error || 'Failed to delete product');
      return;
    }

    await loadData();
  };

  // Record Movement (Sale / Restock / Adjustment)
  const handleSaveMovement = async (data: any) => {
    const res = await fetch('/api/restock', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    const result = await res.json();
    if (!res.ok) {
      throw new Error(result.error || 'Failed to record movement');
    }

    await loadData();
    setIsRestockOpen(false);
    setRestockProduct(null);
  };

  // Add Category
  const handleAddCategory = async (name: string) => {
    const res = await fetch('/api/categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name }),
    });

    const result = await res.json();
    if (!res.ok) {
      throw new Error(result.error || 'Failed to add category');
    }

    await loadData();
  };

  // Delete Category
  const handleDeleteCategory = async (id: string) => {
    const res = await fetch(`/api/categories/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      const result = await res.json();
      alert(result.error || 'Failed to delete category');
      return;
    }

    await loadData();
  };

  // Add Employee
  const handleAddEmployee = async (data: any) => {
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    const result = await res.json();
    if (!res.ok) {
      throw new Error(result.error || 'Failed to add employee');
    }

    await loadData();
  };

  // CSV Export Download
  const handleExportCSV = (type: 'products' | 'movements') => {
    if (!token) return;
    window.open(`/api/export/csv?type=${type}&token=${token}`, '_blank');
  };

  // Loading Screen
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-amber-400 font-bold text-sm">
        <div className="animate-pulse flex items-center gap-2">
          <span>جاري فتح المنصة... DukanFlow</span>
        </div>
      </div>
    );
  }

  // Auth Screen if unauthenticated
  if (!user || !shop) {
    return (
      <AuthModal
        language={language}
        onLanguageChange={setLanguage}
        onSuccess={handleAuthSuccess}
      />
    );
  }

  // Filtered Products for view
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.barcode && p.barcode.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCat = !selectedCategory || p.category_id === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      
      {/* Navbar Header */}
      <Header
        user={user}
        shop={shop}
        language={language}
        onLanguageChange={setLanguage}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLogout={handleLogout}
        onOpenSchema={() => setIsSchemaOpen(true)}
        onOpenScanner={() => setIsScannerOpen(true)}
        isOnline={isOnline}
      />

      {/* Main Workspace Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {activeTab === 'admin' && user?.role === 'admin' && token && (
          <AdminView
            token={token}
            language={language}
            onSessionSwitch={handleAuthSuccess}
          />
        )}

        {activeTab === 'dashboard' && stats && (
          <Dashboard
            stats={stats}
            language={language}
            user={user}
            businessType={shop?.business_type || 'retail'}
            currency={shop?.currency || 'MAD'}
            onNavigate={setActiveTab}
            onOpenRestock={() => {
              setRestockProduct(null);
              setIsRestockOpen(true);
            }}
            onOpenAddProduct={() => {
              setEditingProduct(null);
              setIsProductModalOpen(true);
            }}
            onOpenScanner={() => setIsScannerOpen(true)}
          />
        )}

        {activeTab === 'pos' && (
          <POSView
            products={products}
            language={language}
            currency={shop.currency || 'درهم'}
            onOpenScanner={() => setIsScannerOpen(true)}
            onCompleteSale={handleCompleteSale}
            isOnline={isOnline}
          />
        )}

        {activeTab === 'sales_history' && (
          <SalesHistoryList
            sales={sales}
            currentUser={user}
            currency={shop.currency || 'درهم'}
            language={language}
            onSelectSaleForPrint={(sale) => setActiveInvoice(sale)}
            onCancelSale={handleCancelSale}
          />
        )}

        {activeTab === 'products' && (
          <ProductsList
            products={filteredProducts}
            categories={categories}
            user={user}
            language={language}
            businessType={shop?.business_type || 'retail'}
            onAddProduct={() => {
              setEditingProduct(null);
              setIsProductModalOpen(true);
            }}
            onEditProduct={(prd) => {
              setEditingProduct(prd);
              setIsProductModalOpen(true);
            }}
            onDeleteProduct={handleDeleteProduct}
            onRestockProduct={(prd) => {
              setRestockProduct(prd);
              setIsRestockOpen(true);
            }}
            onExportCSV={() => handleExportCSV('products')}
            onOpenScanner={() => setIsScannerOpen(true)}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
          />
        )}

        {activeTab === 'movements' && (
          <MovementsList
            movements={movements}
            language={language}
            onExportCSV={() => handleExportCSV('movements')}
          />
        )}

        {activeTab === 'categories' && (
          <CategoriesModal
            categories={categories}
            user={user}
            language={language}
            businessType={shop?.business_type || 'retail'}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
          />
        )}

        {activeTab === 'staff' && (
          <StaffModal
            users={usersList}
            currentUser={user}
            language={language}
            onAddEmployee={handleAddEmployee}
          />
        )}

      </main>

      {/* MODALS */}

      {/* Add / Edit Product Modal */}
      {isProductModalOpen && (
        <ProductModal
          product={editingProduct}
          categories={categories}
          user={user}
          language={language}
          onClose={() => {
            setIsProductModalOpen(false);
            setEditingProduct(null);
          }}
          onSave={handleSaveProduct}
          onOpenScanner={() => setIsScannerOpen(true)}
        />
      )}

      {/* Record Stock Movement Modal */}
      {isRestockOpen && (
        <RestockModal
          products={products}
          initialProduct={restockProduct}
          language={language}
          onClose={() => {
            setIsRestockOpen(false);
            setRestockProduct(null);
          }}
          onSave={handleSaveMovement}
        />
      )}

      {/* Camera & Barcode Scanner Modal */}
      {isScannerOpen && (
        <BarcodeScannerModal
          products={products}
          language={language}
          onClose={() => setIsScannerOpen(false)}
          onSelectProduct={(prd) => {
            setIsScannerOpen(false);
            setRestockProduct(prd);
            setIsRestockOpen(true);
          }}
        />
      )}

      {/* SQL Schema Inspector Modal */}
      {isSchemaOpen && (
        <SchemaViewerModal
          language={language}
          onClose={() => setIsSchemaOpen(false)}
        />
      )}

      {/* Printable Invoice Modal */}
      {activeInvoice && shop && (
        <InvoiceModal
          sale={activeInvoice}
          shop={shop}
          language={language}
          onClose={() => setActiveInvoice(null)}
        />
      )}

    </div>
  );
}
