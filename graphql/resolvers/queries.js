const { GraphQLScalarType, GraphQLError } = require('graphql');
const { Kind } = require('graphql/language');
const { users, products, User, Product } = require('../../models');

// Custom scalar resolvers
const DateTime = new GraphQLScalarType({
  name: 'DateTime',
  description: 'A valid date-time string in ISO 8601 format',
  serialize: (value) => {
    if (value instanceof Date) {
      return value.toISOString();
    }
    if (typeof value === 'string') {
      return new Date(value).toISOString();
    }
    throw new GraphQLError(`Value is not a valid DateTime: ${value}`);
  },
  parseValue: (value) => {
    if (typeof value === 'string') {
      const date = new Date(value);
      if (isNaN(date.getTime())) {
        throw new GraphQLError(`Value is not a valid DateTime: ${value}`);
      }
      return date;
    }
    throw new GraphQLError(`Value is not a valid DateTime: ${value}`);
  },
  parseLiteral: (ast) => {
    if (ast.kind === Kind.STRING) {
      const date = new Date(ast.value);
      if (isNaN(date.getTime())) {
        throw new GraphQLError(`Value is not a valid DateTime: ${ast.value}`);
      }
      return date;
    }
    throw new GraphQLError(`Can only parse strings to dates but got a: ${ast.kind}`);
  },
});

const JSON = new GraphQLScalarType({
  name: 'JSON',
  description: 'A JSON scalar type',
  serialize: (value) => value,
  parseValue: (value) => value,
  parseLiteral: (ast) => {
    if (ast.kind === Kind.STRING) {
      try {
        return JSON.parse(ast.value);
      } catch {
        throw new GraphQLError(`Invalid JSON: ${ast.value}`);
      }
    }
    return null;
  },
});

// Query resolvers
const Query = {
  // User queries
  async users(parent, { filter = {}, sort = { field: 'name', order: 'ASC' }, pagination = { page: 1, limit: 10 } }, context) {
    let filteredUsers = [...users];

    // Apply filters
    if (filter.role) {
      filteredUsers = filteredUsers.filter(user => user.role === filter.role);
    }
    if (filter.isActive !== undefined) {
      filteredUsers = filteredUsers.filter(user => user.isActive === filter.isActive);
    }
    if (filter.search) {
      const searchTerm = filter.search.toLowerCase();
      filteredUsers = filteredUsers.filter(user => 
        user.name.toLowerCase().includes(searchTerm) ||
        user.email.toLowerCase().includes(searchTerm)
      );
    }
    if (filter.ageMin) {
      filteredUsers = filteredUsers.filter(user => (user.age || 0) >= filter.ageMin);
    }
    if (filter.ageMax) {
      filteredUsers = filteredUsers.filter(user => (user.age || 0) <= filter.ageMax);
    }

    // Apply sorting
    filteredUsers.sort((a, b) => {
      const aValue = a[sort.field] || '';
      const bValue = b[sort.field] || '';
      
      if (sort.order === 'DESC') {
        return bValue > aValue ? 1 : -1;
      }
      return aValue > bValue ? 1 : -1;
    });

    // Apply pagination
    const totalCount = filteredUsers.length;
    const startIndex = (pagination.page - 1) * pagination.limit;
    const endIndex = startIndex + pagination.limit;
    const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

    const totalPages = Math.ceil(totalCount / pagination.limit);

    return {
      users: paginatedUsers,
      pagination: {
        currentPage: pagination.page,
        totalPages,
        totalItems: totalCount,
        hasNext: pagination.page < totalPages,
        hasPrev: pagination.page > 1,
        limit: pagination.limit
      },
      totalCount
    };
  },

  async user(parent, { id }, context) {
    return context.dataLoaders.userLoader.load(id);
  },

  async userStats(parent, args, context) {
    return context.dataLoaders.userStatsLoader.load('stats');
  },

  async userActivity(parent, { userId, limit = 10 }, context) {
    const activities = await context.dataLoaders.userActivityLoader.load(userId);
    return activities.slice(0, limit);
  },

  // Product queries
  async products(parent, { filter = {}, sort = { field: 'name', order: 'ASC' }, pagination = { page: 1, limit: 10 } }, context) {
    let filteredProducts = [...products];

    // Apply filters
    if (filter.category) {
      filteredProducts = filteredProducts.filter(product => product.category === filter.category);
    }
    if (filter.isActive !== undefined) {
      filteredProducts = filteredProducts.filter(product => product.isActive === filter.isActive);
    }
    if (filter.search) {
      const searchTerm = filter.search.toLowerCase();
      filteredProducts = filteredProducts.filter(product => 
        product.name.toLowerCase().includes(searchTerm) ||
        product.description.toLowerCase().includes(searchTerm) ||
        product.category.toLowerCase().includes(searchTerm)
      );
    }
    if (filter.priceMin !== undefined) {
      filteredProducts = filteredProducts.filter(product => product.price >= filter.priceMin);
    }
    if (filter.priceMax !== undefined) {
      filteredProducts = filteredProducts.filter(product => product.price <= filter.priceMax);
    }
    if (filter.stockMin !== undefined) {
      filteredProducts = filteredProducts.filter(product => product.stock >= filter.stockMin);
    }
    if (filter.stockMax !== undefined) {
      filteredProducts = filteredProducts.filter(product => product.stock <= filter.stockMax);
    }
    if (filter.tags && filter.tags.length > 0) {
      filteredProducts = filteredProducts.filter(product => 
        filter.tags.some(tag => (product.tags || []).includes(tag))
      );
    }

    // Apply sorting
    filteredProducts.sort((a, b) => {
      let aValue = a[sort.field];
      let bValue = b[sort.field];
      
      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }
      
      if (sort.order === 'DESC') {
        return bValue > aValue ? 1 : -1;
      }
      return aValue > bValue ? 1 : -1;
    });

    // Apply pagination
    const totalCount = filteredProducts.length;
    const startIndex = (pagination.page - 1) * pagination.limit;
    const endIndex = startIndex + pagination.limit;
    const paginatedProducts = filteredProducts.slice(startIndex, endIndex);

    const totalPages = Math.ceil(totalCount / pagination.limit);

    return {
      products: paginatedProducts,
      pagination: {
        currentPage: pagination.page,
        totalPages,
        totalItems: totalCount,
        hasNext: pagination.page < totalPages,
        hasPrev: pagination.page > 1,
        limit: pagination.limit
      },
      totalCount
    };
  },

  async product(parent, { id }, context) {
    return context.dataLoaders.productLoader.load(id);
  },

  async productStats(parent, args, context) {
    return context.dataLoaders.productStatsLoader.load('stats');
  },

  async productCategories() {
    return [...new Set(products.map(product => product.category))];
  },

  async searchProducts(parent, { query, limit = 10 }) {
    const searchTerm = query.toLowerCase();
    return products
      .filter(product => 
        product.name.toLowerCase().includes(searchTerm) ||
        product.description.toLowerCase().includes(searchTerm) ||
        product.category.toLowerCase().includes(searchTerm) ||
        (product.tags || []).some(tag => tag.toLowerCase().includes(searchTerm))
      )
      .slice(0, limit);
  },

  // Real-time data
  liveUserCount() {
    return users.filter(user => user.isActive).length;
  },

  liveProductCount() {
    return products.filter(product => product.isActive).length;
  },

  systemHealth() {
    return {
      status: 'healthy',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      version: process.version,
      timestamp: new Date().toISOString()
    };
  },

  // Advanced queries
  async dashboard(parent, args, context) {
    const [userStats, productStats] = await Promise.all([
      context.dataLoaders.userStatsLoader.load('stats'),
      context.dataLoaders.productStatsLoader.load('stats')
    ]);

    // Get recent activity (mock data)
    const recentActivity = [
      {
        id: 'activity_1',
        userId: 'user_1',
        action: 'login',
        entity: 'user',
        entityId: 'user_1',
        metadata: { ip: '192.168.1.1' },
        timestamp: new Date().toISOString()
      }
    ];

    const alerts = products
      .filter(p => p.stock < 10)
      .map(p => ({
        id: `alert_${p.id}`,
        type: 'LOW_STOCK',
        title: 'Low Stock Alert',
        message: `Product "${p.name}" is running low on stock (${p.stock} remaining)`,
        severity: p.stock < 5 ? 'HIGH' : 'MEDIUM',
        timestamp: new Date().toISOString()
      }));

    return {
      userStats,
      productStats,
      recentActivity,
      systemHealth: {
        status: 'healthy',
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        version: process.version,
        timestamp: new Date().toISOString()
      },
      alerts
    };
  },

  async analyticsReport(parent, { dateRange }) {
    // Mock analytics data - in a real app, this would come from a database
    const startDate = new Date(dateRange.start);
    const endDate = new Date(dateRange.end);
    
    return {
      dateRange: {
        start: startDate.toISOString(),
        end: endDate.toISOString()
      },
      userMetrics: {
        totalUsers: users.length,
        newUsers: Math.floor(Math.random() * 20) + 5,
        activeUsers: users.filter(u => u.isActive).length,
        userGrowthRate: Math.random() * 15 + 5
      },
      productMetrics: {
        totalProducts: products.length,
        newProducts: Math.floor(Math.random() * 10) + 2,
        totalSales: Math.random() * 50000 + 10000,
        topProducts: products.slice(0, 5)
      },
      performanceMetrics: {
        avgResponseTime: Math.random() * 200 + 50,
        totalRequests: Math.floor(Math.random() * 10000) + 1000,
        errorRate: Math.random() * 2,
        uptime: 99.5 + Math.random() * 0.5
      }
    };
  }
};

module.exports = {
  DateTime,
  JSON,
  Query
};
