import React, { useState, useEffect, useCallback } from 'react';
import { Product, ToastType } from '../../types';
import { ApiService } from '../../services/apiService';
import ProductForm from './ProductForm';
import './ProductsTab.css';

interface ProductsTabProps {
  showToast: (message: string, type: ToastType) => void;
  showConfirm: (message: string, callback: () => void) => void;
}

interface ProductStats {
  totalProducts: number;
  totalValue: number;
  lowStockItems: number;
  categories: string[];
}

const ProductsTab: React.FC<ProductsTabProps> = ({ showToast, showConfirm }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'stock'>('name');
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | undefined>(undefined);
  const [stats, setStats] = useState<ProductStats>({
    totalProducts: 0,
    totalValue: 0,
    lowStockItems: 0,
    categories: []
  });

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await ApiService.getProducts();
      if (response.success && response.data) {
        setProducts(response.data);
        showToast('Products loaded successfully', 'success');
      } else {
        throw new Error(response.message || 'Failed to load products');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load products';
      showToast(message, 'error');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const calculateStats = useCallback(() => {
    const totalProducts = products.length;
    const totalValue = products.reduce((sum, product) => sum + (product.price * (product.stock || 1)), 0);
    const lowStockItems = products.filter(product => (product.stock || 0) < 10).length;
    const categories = Array.from(new Set(
      products
        .map(product => product.category)
        .filter((category): category is string => Boolean(category))
    ));
    
    setStats({
      totalProducts,
      totalValue,
      lowStockItems,
      categories
    });
  }, [products]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    calculateStats();
  }, [calculateStats]);

  const filteredAndSortedProducts = () => {
    let filtered = products.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (product.description?.toLowerCase().includes(searchTerm.toLowerCase()) || false);
      const matchesCategory = filterCategory === 'all' || product.category === filterCategory;
      return matchesSearch && matchesCategory;
    });

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'price':
          return b.price - a.price;
        case 'stock':
          return (b.stock || 0) - (a.stock || 0);
        default:
          return a.name.localeCompare(b.name);
      }
    });
  };

  const handleDeleteProduct = (product: Product) => {
    const productId = product._id || product.id;
    if (!productId) return;

    showConfirm(
      `Are you sure you want to delete product "${product.name}"?`,
      async () => {
        try {
          const response = await ApiService.deleteProduct(productId);
          if (response.success) {
            showToast('Product deleted successfully', 'success');
            loadProducts();
          } else {
            throw new Error(response.message || 'Failed to delete product');
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Failed to delete product';
          showToast(message, 'error');
        }
      }
    );
  };

  const handleAddProduct = () => {
    setEditingProduct(undefined);
    setShowProductForm(true);
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setShowProductForm(true);
  };

  const handleProductSubmit = async (productData: Omit<Product, 'id'>) => {
    try {
      if (editingProduct) {
        // Update existing product
        const productId = editingProduct._id || editingProduct.id;
        if (!productId) throw new Error('Product ID not found');
        
        const response = await ApiService.updateProduct(productId, productData);
        if (response.success) {
          showToast('Product updated successfully', 'success');
          loadProducts();
        } else {
          throw new Error(response.message || 'Failed to update product');
        }
      } else {
        // Create new product
        const response = await ApiService.createProduct(productData);
        if (response.success) {
          showToast('Product added successfully', 'success');
          loadProducts();
        } else {
          throw new Error(response.message || 'Failed to add product');
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save product';
      showToast(message, 'error');
    }
  };

  const handleCloseProductForm = () => {
    setShowProductForm(false);
    setEditingProduct(undefined);
  };

  const getStockStatusClass = (stock: number | undefined): string => {
    if (!stock || stock === 0) return 'stock-out';
    if (stock < 10) return 'stock-low';
    if (stock < 50) return 'stock-medium';
    return 'stock-high';
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getCategoryIcon = (category: string | undefined): string => {
    const categoryIcons: { [key: string]: string } = {
      'electronics': 'fas fa-laptop',
      'clothing': 'fas fa-tshirt',
      'books': 'fas fa-book',
      'food': 'fas fa-utensils',
      'toys': 'fas fa-gamepad',
      'sports': 'fas fa-dumbbell',
      'beauty': 'fas fa-spa',
      'home': 'fas fa-home',
      'automotive': 'fas fa-car',
      'health': 'fas fa-heartbeat'
    };
    return categoryIcons[category?.toLowerCase() || ''] || 'fas fa-box';
  };

  if (loading) {
    return (
      <div className="loading">
        <i className="fas fa-spinner fa-spin"></i> Loading products...
      </div>
    );
  }

  const displayProducts = filteredAndSortedProducts();

  return (
    <div className="products-tab">
      {/* Stats Dashboard */}
      <div className="products-stats">
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-boxes"></i>
          </div>
          <div className="stat-info">
            <h3>{stats.totalProducts}</h3>
            <p>Total Products</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-dollar-sign"></i>
          </div>
          <div className="stat-info">
            <h3>{formatCurrency(stats.totalValue)}</h3>
            <p>Total Value</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-exclamation-triangle"></i>
          </div>
          <div className="stat-info">
            <h3>{stats.lowStockItems}</h3>
            <p>Low Stock Items</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-tags"></i>
          </div>
          <div className="stat-info">
            <h3>{stats.categories.length}</h3>
            <p>Categories</p>
          </div>
        </div>
      </div>

      {/* Header with Controls */}
      <div className="section-header">
        <h2><i className="fas fa-box"></i> Product Management</h2>
        <div className="header-actions">
          <button 
            className="btn-secondary" 
            onClick={loadProducts}
            disabled={loading}
          >
            <i className={`fas fa-sync-alt ${loading ? 'spinning' : ''}`}></i> Refresh
          </button>
          <button 
            className="btn-primary" 
            onClick={handleAddProduct}
          >
            <i className="fas fa-plus"></i> Add Product
          </button>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="products-controls">
        <div className="search-container">
          <i className="fas fa-search"></i>
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        
        <div className="filter-container">
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="filter-select"
            title="Filter by category"
            aria-label="Filter products by category"
          >
            <option value="all">All Categories</option>
            {stats.categories.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>

        <div className="sort-container">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'name' | 'price' | 'stock')}
            className="sort-select"
            title="Sort products"
            aria-label="Sort products by criteria"
          >
            <option value="name">Sort by Name</option>
            <option value="price">Sort by Price</option>
            <option value="stock">Sort by Stock</option>
          </select>
        </div>

        <div className="view-toggle">
          <button
            className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
            title="Grid View"
          >
            <i className="fas fa-th"></i>
          </button>
          <button
            className={`view-btn ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => setViewMode('table')}
            title="Table View"
          >
            <i className="fas fa-list"></i>
          </button>
        </div>
      </div>

      {/* Products Display */}
      {displayProducts.length === 0 ? (
        <div className="empty-state">
          <i className="fas fa-box-open large-icon"></i>
          <h3>No products found</h3>
          <p>
            {searchTerm || filterCategory !== 'all' 
              ? 'Try adjusting your search or filter criteria.' 
              : 'Start by adding your first product to the system.'}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="products-container">
          <div className="products-grid">
            {displayProducts.map((product) => (
              <div key={product._id || product.id} className="product-card">
                <div className="product-header">
                  <div className="product-category">
                    <i className={getCategoryIcon(product.category)}></i>
                    <span>{product.category || 'Uncategorized'}</span>
                  </div>
                  <div className={`stock-indicator ${getStockStatusClass(product.stock)}`}>
                    <i className="fas fa-circle"></i>
                    <span>{product.stock || 0}</span>
                  </div>
                </div>
                
                <div className="product-image">
                  <div className="image-placeholder">
                    <i className={getCategoryIcon(product.category)}></i>
                    <div className="image-overlay">
                      <span className="category-label">{product.category || 'Product'}</span>
                    </div>
                  </div>
                </div>
                
                <div className="product-info">
                  <h4 className="product-name">{product.name}</h4>
                  <p className="product-price">{formatCurrency(product.price)}</p>
                  {product.description && (
                    <p className="product-description">{product.description}</p>
                  )}
                  
                  <div className="product-details">
                    <div className="detail-item">
                      <i className="fas fa-warehouse"></i>
                      <span>Stock: {product.stock || 0} units</span>
                    </div>
                    {product.createdAt && (
                      <div className="detail-item">
                        <i className="fas fa-calendar"></i>
                        <span>Added: {new Date(product.createdAt).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="product-actions">
                  <button
                    className="btn-action btn-view"
                    onClick={() => showToast('View product details functionality coming soon', 'info')}
                    title="View details"
                  >
                    <i className="fas fa-eye"></i>
                  </button>
                  <button
                    className="btn-action btn-edit"
                    onClick={() => handleEditProduct(product)}
                    title="Edit product"
                  >
                    <i className="fas fa-edit"></i>
                  </button>
                  <button
                    className="btn-action btn-delete"
                    onClick={() => handleDeleteProduct(product)}
                    title="Delete product"
                  >
                    <i className="fas fa-trash"></i>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="products-table-container">
          <table className="products-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {displayProducts.map((product) => (
                <tr key={product._id || product.id}>
                  <td>
                    <div className="table-product-info">
                      <strong>{product.name}</strong>
                      {product.description && (
                        <small>{product.description}</small>
                      )}
                    </div>
                  </td>
                  <td>
                    <span className="category-tag">
                      <i className={getCategoryIcon(product.category)}></i>
                      {product.category || 'Uncategorized'}
                    </span>
                  </td>
                  <td className="price-cell">{formatCurrency(product.price)}</td>
                  <td className="stock-cell">{product.stock || 0}</td>
                  <td>
                    <span className={`status-badge ${getStockStatusClass(product.stock)}`}>
                      {(product.stock || 0) === 0 ? 'Out of Stock' :
                       (product.stock || 0) < 10 ? 'Low Stock' :
                       (product.stock || 0) < 50 ? 'In Stock' : 'Well Stocked'}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="btn-action btn-view"
                        onClick={() => showToast('View product details functionality coming soon', 'info')}
                        title="View details"
                      >
                        <i className="fas fa-eye"></i>
                      </button>
                      <button
                        className="btn-action btn-edit"
                        onClick={() => handleEditProduct(product)}
                        title="Edit product"
                      >
                        <i className="fas fa-edit"></i>
                      </button>
                      <button
                        className="btn-action btn-delete"
                        onClick={() => handleDeleteProduct(product)}
                        title="Delete product"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Product Form Modal */}
      <ProductForm
        isOpen={showProductForm}
        onClose={handleCloseProductForm}
        onSubmit={handleProductSubmit}
        product={editingProduct}
        showToast={showToast}
      />
    </div>
  );
};

export default ProductsTab;
