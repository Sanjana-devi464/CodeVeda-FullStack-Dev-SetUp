import React, { useState, useCallback, useMemo } from 'react';
import { Product, ToastType } from '../../types';
import { ApiService } from '../../services/apiService';
import { useRealTimeProducts } from '../../hooks/useRealTimeData';
import RealTimeDataDisplay from '../RealTimeDataDisplay/RealTimeDataDisplay';
import ProductForm from './ProductForm';
import './ProductsTabOptimized.css';

interface ProductsTabOptimizedProps {
  showToast: (message: string, type: ToastType) => void;
  showConfirm: (message: string, callback: () => void) => void;
}

interface ProductStats {
  totalProducts: number;
  totalValue: number;
  lowStockItems: number;
  categories: string[];
  averagePrice: number;
}

const ProductsTabOptimized: React.FC<ProductsTabOptimizedProps> = ({ showToast, showConfirm }) => {
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'stock'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | undefined>(undefined);

  // Use our optimized real-time data hook
  const { 
    data: products, 
    loading, 
    error, 
    refresh, 
    lastUpdated 
  } = useRealTimeProducts({
    onDataUpdate: (updatedProducts) => {
      showToast(`Products updated: ${updatedProducts.length} items`, 'info');
    },
    onError: (errorMessage) => {
      showToast(errorMessage, 'error');
    }
  });

  // Memoized statistics calculation
  const stats = useMemo((): ProductStats => {
    if (products.length === 0) {
      return {
        totalProducts: 0,
        totalValue: 0,
        lowStockItems: 0,
        categories: [],
        averagePrice: 0
      };
    }

    const totalProducts = products.length;
    const totalValue = products.reduce((sum, product) => sum + (product.price * (product.stock || 1)), 0);
    const lowStockItems = products.filter(product => (product.stock || 0) < 10).length;
    const categories = Array.from(new Set(
      products
        .map(product => product.category)
        .filter((category): category is string => Boolean(category))
    ));
    const averagePrice = products.reduce((sum, product) => sum + product.price, 0) / totalProducts;

    return {
      totalProducts,
      totalValue,
      lowStockItems,
      categories,
      averagePrice
    };
  }, [products]);

  // Memoized filtered and sorted products
  const filteredAndSortedProducts = useMemo(() => {
    let filtered = products.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (product.description?.toLowerCase().includes(searchTerm.toLowerCase()) || false);
      const matchesCategory = filterCategory === 'all' || product.category === filterCategory;
      return matchesSearch && matchesCategory;
    });

    return filtered.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'price':
          comparison = a.price - b.price;
          break;
        case 'stock':
          comparison = (a.stock || 0) - (b.stock || 0);
          break;
        default:
          comparison = a.name.localeCompare(b.name);
      }
      return sortOrder === 'desc' ? -comparison : comparison;
    });
  }, [products, searchTerm, filterCategory, sortBy, sortOrder]);

  const handleDeleteProduct = useCallback((product: Product) => {
    if (!product.id) {
      showToast('Cannot delete product: Invalid product ID', 'error');
      return;
    }

    showConfirm(
      `Are you sure you want to delete "${product.name}"?`,
      async () => {
        try {
          const response = await ApiService.deleteProduct(product.id!);
          if (response.success) {
            showToast('Product deleted successfully', 'success');
            refresh(); // Refresh data
          } else {
            throw new Error(response.message || 'Failed to delete product');
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Failed to delete product';
          showToast(message, 'error');
        }
      }
    );
  }, [showConfirm, showToast, refresh]);

  const handleEditProduct = useCallback((product: Product) => {
    setEditingProduct(product);
    setShowProductForm(true);
  }, []);

  const handleCloseForm = useCallback(() => {
    setShowProductForm(false);
    setEditingProduct(undefined);
  }, []);

  const handleFormSubmit = useCallback(async (productData: Omit<Product, 'id'>) => {
    try {
      let response;
      if (editingProduct && editingProduct.id) {
        // Update existing product
        response = await ApiService.updateProduct(editingProduct.id, productData);
      } else {
        // Create new product
        response = await ApiService.createProduct(productData);
      }

      if (response.success) {
        setShowProductForm(false);
        setEditingProduct(undefined);
        showToast(
          editingProduct ? 'Product updated successfully' : 'Product created successfully', 
          'success'
        );
        await refresh(); // Refresh data after form submission
      } else {
        throw new Error(response.message || 'Failed to save product');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save product';
      showToast(message, 'error');
    }
  }, [editingProduct, refresh, showToast]);

  const toggleSort = useCallback((field: 'name' | 'price' | 'stock') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  }, [sortBy, sortOrder]);

  // Render statistics
  const renderStats = useCallback((data: Product[]) => (
    <div className="product-stats">
      <div className="stat-card">
        <div className="stat-icon">
          <i className="fas fa-box"></i>
        </div>
        <div className="stat-content">
          <div className="stat-value">{stats.totalProducts.toLocaleString()}</div>
          <div className="stat-label">Total Products</div>
        </div>
      </div>
      
      <div className="stat-card">
        <div className="stat-icon">
          <i className="fas fa-dollar-sign"></i>
        </div>
        <div className="stat-content">
          <div className="stat-value">${stats.totalValue.toLocaleString()}</div>
          <div className="stat-label">Total Value</div>
        </div>
      </div>
      
      <div className="stat-card">
        <div className="stat-icon">
          <i className="fas fa-exclamation-triangle"></i>
        </div>
        <div className="stat-content">
          <div className="stat-value">{stats.lowStockItems}</div>
          <div className="stat-label">Low Stock</div>
        </div>
      </div>
      
      <div className="stat-card">
        <div className="stat-icon">
          <i className="fas fa-tags"></i>
        </div>
        <div className="stat-content">
          <div className="stat-value">{stats.categories.length}</div>
          <div className="stat-label">Categories</div>
        </div>
      </div>
      
      <div className="stat-card">
        <div className="stat-icon">
          <i className="fas fa-chart-line"></i>
        </div>
        <div className="stat-content">
          <div className="stat-value">${stats.averagePrice.toFixed(2)}</div>
          <div className="stat-label">Avg Price</div>
        </div>
      </div>
    </div>
  ), [stats]);

  // Render individual product item
  const renderProductItem = useCallback((product: Product, index: number) => (
    <div className={`product-item ${viewMode}`}>
      <div className="product-header">
        <h4 className="product-name">{product.name}</h4>
        <div className="product-actions">
          <button
            className="action-button edit"
            onClick={() => handleEditProduct(product)}
            title="Edit product"
          >
            <i className="fas fa-edit"></i>
          </button>
          <button
            className="action-button delete"
            onClick={() => handleDeleteProduct(product)}
            title="Delete product"
          >
            <i className="fas fa-trash"></i>
          </button>
        </div>
      </div>
      
      <div className="product-details">
        <div className="product-field">
          <span className="field-label">Price:</span>
          <span className="field-value price">${product.price.toFixed(2)}</span>
        </div>
        
        <div className="product-field">
          <span className="field-label">Stock:</span>
          <span className={`field-value stock ${(product.stock || 0) < 10 ? 'low' : ''}`}>
            {product.stock || 0}
          </span>
        </div>
        
        {product.category && (
          <div className="product-field">
            <span className="field-label">Category:</span>
            <span className="field-value category">{product.category}</span>
          </div>
        )}
        
        {product.description && (
          <div className="product-field description">
            <span className="field-label">Description:</span>
            <span className="field-value">{product.description}</span>
          </div>
        )}
      </div>
    </div>
  ), [viewMode, handleEditProduct, handleDeleteProduct]);

  // Render empty state
  const renderEmpty = useCallback(() => (
    <div className="empty-products">
      <i className="fas fa-box-open"></i>
      <h3>No Products Found</h3>
      <p>Start by adding your first product to the inventory.</p>
      <button 
        className="add-product-button"
        onClick={() => setShowProductForm(true)}
      >
        <i className="fas fa-plus"></i>
        Add Product
      </button>
    </div>
  ), []);

  return (
    <div className="products-tab-optimized">
      {/* Controls */}
      <div className="products-controls">
        <div className="controls-left">
          <button
            className="add-button"
            onClick={() => setShowProductForm(true)}
          >
            <i className="fas fa-plus"></i>
            Add Product
          </button>
          
          <div className="search-box">
            <i className="fas fa-search"></i>
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        <div className="controls-right">
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="filter-select"
            title="Filter products by category"
          >
            <option value="all">All Categories</option>
            {stats.categories.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          
          <div className="sort-controls">
            <button
              className={`sort-button ${sortBy === 'name' ? 'active' : ''}`}
              onClick={() => toggleSort('name')}
            >
              Name {sortBy === 'name' && (
                <i className={`fas fa-sort-${sortOrder === 'asc' ? 'up' : 'down'}`}></i>
              )}
            </button>
            <button
              className={`sort-button ${sortBy === 'price' ? 'active' : ''}`}
              onClick={() => toggleSort('price')}
            >
              Price {sortBy === 'price' && (
                <i className={`fas fa-sort-${sortOrder === 'asc' ? 'up' : 'down'}`}></i>
              )}
            </button>
            <button
              className={`sort-button ${sortBy === 'stock' ? 'active' : ''}`}
              onClick={() => toggleSort('stock')}
            >
              Stock {sortBy === 'stock' && (
                <i className={`fas fa-sort-${sortOrder === 'asc' ? 'up' : 'down'}`}></i>
              )}
            </button>
          </div>
          
          <div className="view-toggle">
            <button
              className={`view-button ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              title="Grid view"
            >
              <i className="fas fa-th"></i>
            </button>
            <button
              className={`view-button ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              title="Table view"
            >
              <i className="fas fa-list"></i>
            </button>
          </div>
        </div>
      </div>

      {/* Real-time Data Display */}
      <RealTimeDataDisplay
        title="Products"
        dataType="products"
        endpoint={ApiService.getProducts}
        renderItem={renderProductItem}
        renderEmpty={renderEmpty}
        renderStats={renderStats}
        showToast={showToast}
        className="products-display"
        itemsPerPage={12}
      />

      {/* Product Form Modal */}
      {showProductForm && (
        <ProductForm
          isOpen={showProductForm}
          product={editingProduct}
          onClose={handleCloseForm}
          onSubmit={handleFormSubmit}
          showToast={showToast}
        />
      )}
    </div>
  );
};

export default ProductsTabOptimized;
