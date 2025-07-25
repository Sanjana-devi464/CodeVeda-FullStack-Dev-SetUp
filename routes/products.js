const express = require('express');
const router = express.Router();
const { Product, products } = require('../models');
const { productValidationRules, productUpdateValidationRules, validate } = require('../middleware/validation');

// Helper function to find product by ID
const findProductById = (id) => products.find(product => product.id === id);

// Helper function to find product by name
const findProductByName = (name) => products.find(product => product.name.toLowerCase() === name.toLowerCase());

// GET /api/products/categories - Get all categories (must be before /:id route)
router.get('/categories', (req, res) => {
  try {
    const categories = [...new Set(products.map(product => product.category))];
    
    res.json({
      success: true,
      message: 'Categories retrieved successfully',
      data: categories
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error retrieving categories',
      error: error.message
    });
  }
});

// GET /api/products/stats - Get product statistics (must be before /:id route)
router.get('/stats', (req, res) => {
  try {
    const totalProducts = products.length;
    const activeProducts = products.filter(p => p.isActive).length;
    const totalValue = products.reduce((sum, product) => sum + (product.price * product.stock), 0);
    const averagePrice = products.reduce((sum, product) => sum + product.price, 0) / totalProducts;
    
    const categoryStats = products.reduce((acc, product) => {
      acc[product.category] = (acc[product.category] || 0) + 1;
      return acc;
    }, {});

    const lowStockProducts = products.filter(p => p.stock < 10).length;

    res.json({
      success: true,
      message: 'Product statistics retrieved successfully',
      data: {
        totalProducts,
        activeProducts,
        totalInventoryValue: Math.round(totalValue * 100) / 100,
        averagePrice: Math.round(averagePrice * 100) / 100,
        categoryDistribution: categoryStats,
        lowStockAlerts: lowStockProducts
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error retrieving product statistics',
      error: error.message
    });
  }
});

// GET /api/products - Get all products
router.get('/', (req, res) => {
  try {
    const { page = 1, limit = 10, category, minPrice, maxPrice, search, sortBy = 'name', order = 'asc' } = req.query;
    let filteredProducts = [...products];

    // Filter by category
    if (category) {
      filteredProducts = filteredProducts.filter(product => 
        product.category.toLowerCase() === category.toLowerCase()
      );
    }

    // Filter by price range
    if (minPrice) {
      filteredProducts = filteredProducts.filter(product => product.price >= parseFloat(minPrice));
    }
    if (maxPrice) {
      filteredProducts = filteredProducts.filter(product => product.price <= parseFloat(maxPrice));
    }

    // Search functionality
    if (search) {
      const searchTerm = search.toLowerCase();
      filteredProducts = filteredProducts.filter(product => 
        product.name.toLowerCase().includes(searchTerm) ||
        product.description.toLowerCase().includes(searchTerm) ||
        product.category.toLowerCase().includes(searchTerm)
      );
    }

    // Sorting
    filteredProducts.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];
      
      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }
      
      if (order === 'desc') {
        return bValue > aValue ? 1 : -1;
      } else {
        return aValue > bValue ? 1 : -1;
      }
    });

    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const paginatedProducts = filteredProducts.slice(startIndex, endIndex);

    res.json({
      success: true,
      message: 'Products retrieved successfully',
      data: paginatedProducts,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(filteredProducts.length / limit),
        totalProducts: filteredProducts.length,
        hasNext: endIndex < filteredProducts.length,
        hasPrev: startIndex > 0
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error retrieving products',
      error: error.message
    });
  }
});

// GET /api/products/:id - Get product by ID
router.get('/:id', (req, res) => {
  try {
    const product = findProductById(req.params.id);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({
      success: true,
      message: 'Product retrieved successfully',
      data: product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error retrieving product',
      error: error.message
    });
  }
});

// POST /api/products - Create new product
router.post('/', productValidationRules(), validate, (req, res) => {
  try {
    const { name, description, price, category, stock } = req.body;

    // Check if product with same name already exists
    if (findProductByName(name)) {
      return res.status(409).json({
        success: false,
        message: 'Product with this name already exists'
      });
    }

    const newProduct = new Product(name, description, price, category, stock);
    products.push(newProduct);

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: newProduct
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating product',
      error: error.message
    });
  }
});

// PUT /api/products/:id - Update product
router.put('/:id', productUpdateValidationRules(), validate, (req, res) => {
  try {
    const product = findProductById(req.params.id);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Check if name is being changed and if it already exists
    if (req.body.name && req.body.name !== product.name) {
      const existingProduct = findProductByName(req.body.name);
      if (existingProduct) {
        return res.status(409).json({
          success: false,
          message: 'Product name already exists'
        });
      }
    }

    product.update(req.body);

    res.json({
      success: true,
      message: 'Product updated successfully',
      data: product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating product',
      error: error.message
    });
  }
});

// DELETE /api/products/:id - Delete product
router.delete('/:id', (req, res) => {
  try {
    const productIndex = products.findIndex(product => product.id === req.params.id);
    
    if (productIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const deletedProduct = products.splice(productIndex, 1)[0];

    res.json({
      success: true,
      message: 'Product deleted successfully',
      data: deletedProduct
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting product',
      error: error.message
    });
  }
});

module.exports = router;
