const DataLoader = require('dataloader');
const { users, products } = require('../../models');

class DataLoaders {
  constructor() {
    // User DataLoaders
    this.userLoader = new DataLoader(this.batchUsers.bind(this));
    this.usersByRoleLoader = new DataLoader(this.batchUsersByRole.bind(this));
    this.userStatsLoader = new DataLoader(this.batchUserStats.bind(this));

    // Product DataLoaders  
    this.productLoader = new DataLoader(this.batchProducts.bind(this));
    this.productsByCategoryLoader = new DataLoader(this.batchProductsByCategory.bind(this));
    this.productStatsLoader = new DataLoader(this.batchProductStats.bind(this));
    this.relatedProductsLoader = new DataLoader(this.batchRelatedProducts.bind(this));

    // Activity DataLoaders
    this.userActivityLoader = new DataLoader(this.batchUserActivity.bind(this));
  }

  // User batch functions
  async batchUsers(ids) {
    const userMap = new Map();
    
    // Get users from in-memory store (fallback to database if available)
    users.forEach(user => {
      userMap.set(user.id, user);
    });

    return ids.map(id => userMap.get(id) || null);
  }

  async batchUsersByRole(roles) {
    return roles.map(role => {
      return users.filter(user => user.role === role);
    });
  }

  async batchUserStats(keys) {
    // Calculate user statistics
    const stats = {
      totalUsers: users.length,
      roleDistribution: users.reduce((acc, user) => {
        acc[user.role] = (acc[user.role] || 0) + 1;
        return acc;
      }, {}),
      averageAge: users.reduce((sum, user) => sum + (user.age || 0), 0) / users.length || 0,
      activeUsers: users.filter(user => user.isActive).length,
      newUsersThisMonth: users.filter(user => {
        const userDate = new Date(user.createdAt || Date.now());
        const currentDate = new Date();
        return userDate.getMonth() === currentDate.getMonth() && 
               userDate.getFullYear() === currentDate.getFullYear();
      }).length
    };

    return keys.map(() => stats);
  }

  // Product batch functions
  async batchProducts(ids) {
    const productMap = new Map();
    
    products.forEach(product => {
      productMap.set(product.id, product);
    });

    return ids.map(id => productMap.get(id) || null);
  }

  async batchProductsByCategory(categories) {
    return categories.map(category => {
      return products.filter(product => product.category === category);
    });
  }

  async batchProductStats(keys) {
    const totalProducts = products.length;
    const activeProducts = products.filter(p => p.isActive).length;
    const totalValue = products.reduce((sum, product) => sum + (product.price * product.stock), 0);
    const averagePrice = products.reduce((sum, product) => sum + product.price, 0) / totalProducts || 0;
    
    const categoryDistribution = products.reduce((acc, product) => {
      acc[product.category] = (acc[product.category] || 0) + 1;
      return acc;
    }, {});

    const lowStockAlerts = products.filter(p => p.stock < 10).length;

    const topCategories = Object.entries(categoryDistribution)
      .map(([name, count]) => ({
        name,
        count,
        totalValue: products
          .filter(p => p.category === name)
          .reduce((sum, p) => sum + (p.price * p.stock), 0)
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const stats = {
      totalProducts,
      activeProducts,
      totalInventoryValue: Math.round(totalValue * 100) / 100,
      averagePrice: Math.round(averagePrice * 100) / 100,
      categoryDistribution,
      lowStockAlerts,
      topCategories
    };

    return keys.map(() => stats);
  }

  async batchRelatedProducts(productIds) {
    return productIds.map(productId => {
      const product = products.find(p => p.id === productId);
      if (!product) return [];

      // Find products in the same category (excluding the current product)
      return products
        .filter(p => p.category === product.category && p.id !== productId && p.isActive)
        .slice(0, 5); // Limit to 5 related products
    });
  }

  // Activity batch functions
  async batchUserActivity(userIds) {
    // Mock activity data - in a real app, this would come from a database
    return userIds.map(userId => {
      const activities = [];
      const activityTypes = ['login', 'update_profile', 'view_product', 'create_product', 'delete_product'];
      
      // Generate some mock activities for each user
      for (let i = 0; i < Math.floor(Math.random() * 5) + 1; i++) {
        activities.push({
          id: `activity_${userId}_${i}`,
          userId,
          action: activityTypes[Math.floor(Math.random() * activityTypes.length)],
          entity: Math.random() > 0.5 ? 'user' : 'product',
          entityId: Math.random().toString(36).substring(7),
          metadata: { ip: '192.168.1.1', userAgent: 'Mozilla/5.0' },
          timestamp: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString()
        });
      }
      
      return activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    });
  }

  // Utility methods
  clearCache() {
    this.userLoader.clearAll();
    this.usersByRoleLoader.clearAll();
    this.userStatsLoader.clearAll();
    this.productLoader.clearAll();
    this.productsByCategoryLoader.clearAll();
    this.productStatsLoader.clearAll();
    this.relatedProductsLoader.clearAll();
    this.userActivityLoader.clearAll();
  }

  // Prime cache with known data
  primeUser(user) {
    this.userLoader.prime(user.id, user);
  }

  primeProduct(product) {
    this.productLoader.prime(product.id, product);
  }

  // Invalidate specific cache entries
  invalidateUser(userId) {
    this.userLoader.clear(userId);
    this.userStatsLoader.clearAll(); // Clear stats as they depend on user data
  }

  invalidateProduct(productId) {
    this.productLoader.clear(productId);
    this.productStatsLoader.clearAll(); // Clear stats as they depend on product data
    this.relatedProductsLoader.clearAll(); // Clear related products as they might change
  }
}

// Export a factory function to create new DataLoader instances
const createDataLoaders = () => new DataLoaders();

module.exports = {
  DataLoaders,
  createDataLoaders
};
