const { PubSub, withFilter } = require('graphql-subscriptions');

// Create a PubSub instance for handling subscriptions
const pubsub = new PubSub();

// Subscription event names
const EVENTS = {
  USER_UPDATED: 'USER_UPDATED',
  PRODUCT_UPDATED: 'PRODUCT_UPDATED',
  ACTIVITY_ADDED: 'ACTIVITY_ADDED',
  STATS_UPDATED: 'STATS_UPDATED',
  SYSTEM_NOTIFICATION: 'SYSTEM_NOTIFICATION'
};

const Subscription = {
  // Subscribe to user updates
  userUpdated: {
    subscribe: withFilter(
      () => pubsub.asyncIterator([EVENTS.USER_UPDATED]),
      (payload, variables, context) => {
        // Optional filtering based on user role or other criteria
        return true; // For now, send all updates to all subscribers
      }
    )
  },

  // Subscribe to product updates
  productUpdated: {
    subscribe: withFilter(
      () => pubsub.asyncIterator([EVENTS.PRODUCT_UPDATED]),
      (payload, variables, context) => {
        // Optional filtering based on product category or other criteria
        return true;
      }
    )
  },

  // Subscribe to new activities
  activityAdded: {
    subscribe: withFilter(
      () => pubsub.asyncIterator([EVENTS.ACTIVITY_ADDED]),
      (payload, variables, context) => {
        // Could filter by userId if needed
        return true;
      }
    )
  },

  // Subscribe to stats updates
  statsUpdated: {
    subscribe: () => pubsub.asyncIterator([EVENTS.STATS_UPDATED])
  },

  // Subscribe to system notifications
  systemNotification: {
    subscribe: withFilter(
      () => pubsub.asyncIterator([EVENTS.SYSTEM_NOTIFICATION]),
      (payload, variables, context) => {
        // Could filter by user role or notification type
        return true;
      }
    )
  }
};

// Helper functions to publish events
const publishUserUpdate = (type, action, user, updatedBy = 'System') => {
  const update = {
    type: 'USER',
    action: action.toUpperCase(),
    entity: user,
    timestamp: new Date().toISOString(),
    updatedBy
  };

  pubsub.publish(EVENTS.USER_UPDATED, { userUpdated: update });
  
  // Also publish stats update when users change
  publishStatsUpdate('users', { userCount: require('../../models').users.length });
};

const publishProductUpdate = (type, action, product, updatedBy = 'System') => {
  const update = {
    type: 'PRODUCT',
    action: action.toUpperCase(),
    entity: product,
    timestamp: new Date().toISOString(),
    updatedBy
  };

  pubsub.publish(EVENTS.PRODUCT_UPDATED, { productUpdated: update });
  
  // Also publish stats update when products change
  publishStatsUpdate('products', { productCount: require('../../models').products.length });
};

const publishActivity = (activity) => {
  pubsub.publish(EVENTS.ACTIVITY_ADDED, { activityAdded: activity });
};

const publishStatsUpdate = (type, stats) => {
  const update = {
    type,
    timestamp: new Date().toISOString(),
    data: stats
  };

  pubsub.publish(EVENTS.STATS_UPDATED, { statsUpdated: update });
};

const publishSystemNotification = (notification) => {
  const systemNotification = {
    ...notification,
    timestamp: new Date().toISOString()
  };

  pubsub.publish(EVENTS.SYSTEM_NOTIFICATION, { systemNotification });
};

// Real-time data publishing service
class RealTimeService {
  constructor() {
    this.pubsub = pubsub;
  }

  // User events
  userCreated(user, updatedBy) {
    publishUserUpdate('user', 'create', user, updatedBy);
    
    // Create activity
    const activity = {
      id: `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: user.id,
      action: 'user_created',
      entity: 'user',
      entityId: user.id,
      metadata: { userRole: user.role },
      timestamp: new Date().toISOString()
    };
    publishActivity(activity);
  }

  userUpdated(user, updatedBy) {
    publishUserUpdate('user', 'update', user, updatedBy);
    
    const activity = {
      id: `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: user.id,
      action: 'user_updated',
      entity: 'user',
      entityId: user.id,
      metadata: { updatedBy },
      timestamp: new Date().toISOString()
    };
    publishActivity(activity);
  }

  userDeleted(userId, userName, updatedBy) {
    publishUserUpdate('user', 'delete', { id: userId, name: userName }, updatedBy);
    
    const activity = {
      id: `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      action: 'user_deleted',
      entity: 'user',
      entityId: userId,
      metadata: { deletedBy: updatedBy },
      timestamp: new Date().toISOString()
    };
    publishActivity(activity);
  }

  // Product events
  productCreated(product, updatedBy) {
    publishProductUpdate('product', 'create', product, updatedBy);
    
    const activity = {
      id: `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: 'system',
      action: 'product_created',
      entity: 'product',
      entityId: product.id,
      metadata: { productName: product.name, category: product.category },
      timestamp: new Date().toISOString()
    };
    publishActivity(activity);

    // Check for low stock alert
    if (product.stock < 10) {
      this.lowStockAlert(product);
    }
  }

  productUpdated(product, updatedBy) {
    publishProductUpdate('product', 'update', product, updatedBy);
    
    const activity = {
      id: `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: 'system',
      action: 'product_updated',
      entity: 'product',
      entityId: product.id,
      metadata: { productName: product.name, updatedBy },
      timestamp: new Date().toISOString()
    };
    publishActivity(activity);

    // Check for low stock alert
    if (product.stock < 10) {
      this.lowStockAlert(product);
    }
  }

  productDeleted(productId, productName, updatedBy) {
    publishProductUpdate('product', 'delete', { id: productId, name: productName }, updatedBy);
    
    const activity = {
      id: `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: 'system',
      action: 'product_deleted',
      entity: 'product',
      entityId: productId,
      metadata: { productName, deletedBy: updatedBy },
      timestamp: new Date().toISOString()
    };
    publishActivity(activity);
  }

  stockUpdated(product, oldStock, updatedBy) {
    const stockChange = product.stock - oldStock;
    
    publishProductUpdate('product', 'stock_update', {
      ...product,
      oldStock,
      stockChange
    }, updatedBy);
    
    const activity = {
      id: `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: 'system',
      action: 'stock_updated',
      entity: 'product',
      entityId: product.id,
      metadata: { 
        productName: product.name,
        oldStock,
        newStock: product.stock,
        stockChange,
        updatedBy
      },
      timestamp: new Date().toISOString()
    };
    publishActivity(activity);

    // Check for low stock alert
    if (product.stock < 10) {
      this.lowStockAlert(product);
    }
  }

  // System notifications
  lowStockAlert(product) {
    const notification = {
      type: 'LOW_STOCK_ALERT',
      title: 'Low Stock Alert',
      message: `Product "${product.name}" is running low on stock (${product.stock} remaining)`,
      severity: product.stock < 5 ? 'HIGH' : 'MEDIUM',
      productId: product.id,
      productName: product.name,
      currentStock: product.stock
    };
    
    publishSystemNotification(notification);
  }

  systemAlert(type, title, message, severity = 'MEDIUM', metadata = {}) {
    const notification = {
      type: type.toUpperCase(),
      title,
      message,
      severity: severity.toUpperCase(),
      metadata
    };
    
    publishSystemNotification(notification);
  }

  bulkDataUpdate(type, action, count, updatedBy) {
    const notification = {
      type: 'BULK_DATA_UPDATE',
      title: 'Bulk Data Update',
      message: `${count} ${type}s were ${action}d by ${updatedBy}`,
      severity: 'INFO',
      metadata: { type, action, count, updatedBy }
    };
    
    publishSystemNotification(notification);
    
    // Update stats
    const { users, products } = require('../../models');
    publishStatsUpdate('bulk_update', {
      userCount: users.length,
      productCount: products.length,
      lastUpdate: new Date().toISOString()
    });
  }

  dataReset(updatedBy) {
    const notification = {
      type: 'DATA_RESET',
      title: 'Data Reset',
      message: `All data has been reset by ${updatedBy}`,
      severity: 'HIGH',
      metadata: { resetBy: updatedBy }
    };
    
    publishSystemNotification(notification);
    
    // Update stats
    publishStatsUpdate('reset', {
      userCount: 0,
      productCount: 0,
      lastUpdate: new Date().toISOString()
    });
  }

  demoDataInitialized(userCount, productCount, updatedBy) {
    const notification = {
      type: 'DEMO_DATA_INIT',
      title: 'Demo Data Initialized',
      message: `Demo data has been initialized with ${userCount} users and ${productCount} products`,
      severity: 'INFO',
      metadata: { userCount, productCount, initializedBy: updatedBy }
    };
    
    publishSystemNotification(notification);
    
    // Update stats
    publishStatsUpdate('demo_init', {
      userCount,
      productCount,
      lastUpdate: new Date().toISOString()
    });
  }
}

// Create a singleton instance
const realTimeService = new RealTimeService();

module.exports = {
  Subscription,
  pubsub,
  realTimeService,
  EVENTS
};
