// Field resolvers for computed properties and relationships

const User = {
  // Computed fields for User type
  async fullProfile(parent, args, context) {
    const user = parent;
    const activities = await context.dataLoaders.userActivityLoader.load(user.id);
    
    return {
      user,
      totalLogins: activities.filter(a => a.action === 'login').length,
      lastLogin: activities.find(a => a.action === 'login')?.timestamp || null,
      preferences: {
        theme: 'light',
        notifications: true,
        language: 'en'
      },
      stats: await context.dataLoaders.userStatsLoader.load('stats')
    };
  },

  async recentActivity(parent, args, context) {
    const activities = await context.dataLoaders.userActivityLoader.load(parent.id);
    return activities.slice(0, 5); // Return last 5 activities
  }
};

const Product = {
  // Computed fields for Product type
  formattedPrice(parent) {
    return `$${parent.price.toFixed(2)}`;
  },

  stockStatus(parent) {
    if (parent.stock === 0) return 'OUT_OF_STOCK';
    if (parent.stock < 10) return 'LOW_STOCK';
    return 'IN_STOCK';
  },

  async relatedProducts(parent, args, context) {
    return context.dataLoaders.relatedProductsLoader.load(parent.id);
  }
};

const UserProfile = {
  // Resolve nested fields in UserProfile
  user(parent) {
    return parent.user;
  },

  stats(parent) {
    return parent.stats;
  }
};

const ProductConnection = {
  // Resolve pagination info
  pagination(parent) {
    return parent.pagination;
  },

  products(parent) {
    return parent.products;
  },

  totalCount(parent) {
    return parent.totalCount;
  }
};

const UserConnection = {
  // Resolve pagination info
  pagination(parent) {
    return parent.pagination;
  },

  users(parent) {
    return parent.users;
  },

  totalCount(parent) {
    return parent.totalCount;
  }
};

const DashboardData = {
  userStats(parent) {
    return parent.userStats;
  },

  productStats(parent) {
    return parent.productStats;
  },

  recentActivity(parent) {
    return parent.recentActivity;
  },

  systemHealth(parent) {
    return parent.systemHealth;
  },

  alerts(parent) {
    return parent.alerts;
  }
};

const AnalyticsReport = {
  dateRange(parent) {
    return parent.dateRange;
  },

  userMetrics(parent) {
    return parent.userMetrics;
  },

  productMetrics(parent) {
    return parent.productMetrics;
  },

  performanceMetrics(parent) {
    return parent.performanceMetrics;
  }
};

const Activity = {
  // Format timestamp for activity
  timestamp(parent) {
    return new Date(parent.timestamp).toISOString();
  }
};

const Alert = {
  // Format timestamp for alerts
  timestamp(parent) {
    return new Date(parent.timestamp).toISOString();
  }
};

module.exports = {
  User,
  Product,
  UserProfile,
  ProductConnection,
  UserConnection,
  DashboardData,
  AnalyticsReport,
  Activity,
  Alert
};
