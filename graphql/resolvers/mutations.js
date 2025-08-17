const { GraphQLError } = require('graphql');
const { users, products, User, Product } = require('../../models');

// Helper functions
const generateId = () => Math.random().toString(36).substring(2, 15);

const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const findUserById = (id) => users.find(user => user.id === id);
const findProductById = (id) => products.find(product => product.id === id);

// Mutation resolvers
const Mutations = {
  // User mutations
  async createUser(parent, { input }, context) {
    // Validation
    if (!input.name || input.name.trim().length < 2) {
      throw new GraphQLError('Name must be at least 2 characters long');
    }
    
    if (!validateEmail(input.email)) {
      throw new GraphQLError('Please provide a valid email address');
    }
    
    // Check if email already exists
    const existingUser = users.find(user => user.email === input.email);
    if (existingUser) {
      throw new GraphQLError('A user with this email already exists');
    }

    // Create new user
    const newUser = new User({
      id: generateId(),
      name: input.name.trim(),
      email: input.email.toLowerCase(),
      role: input.role || 'USER',
      age: input.age,
      isActive: input.isActive !== undefined ? input.isActive : true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    users.push(newUser);

    // Clear relevant caches
    context.dataLoaders.invalidateUser(newUser.id);
    context.dataLoaders.primeUser(newUser);

    // Emit real-time update if WebSocket is available
    if (context.io) {
      context.io.emit('dataUpdated', {
        type: 'users',
        action: 'create',
        data: newUser,
        updatedBy: context.user?.name || 'System',
        timestamp: new Date().toISOString()
      });
    }

    return newUser;
  },

  async updateUser(parent, { id, input }, context) {
    const user = findUserById(id);
    if (!user) {
      throw new GraphQLError('User not found');
    }

    // Validation
    if (input.name && input.name.trim().length < 2) {
      throw new GraphQLError('Name must be at least 2 characters long');
    }
    
    if (input.email && !validateEmail(input.email)) {
      throw new GraphQLError('Please provide a valid email address');
    }

    // Check if email already exists (excluding current user)
    if (input.email) {
      const existingUser = users.find(u => u.email === input.email && u.id !== id);
      if (existingUser) {
        throw new GraphQLError('A user with this email already exists');
      }
    }

    // Update user
    if (input.name !== undefined) user.name = input.name.trim();
    if (input.email !== undefined) user.email = input.email.toLowerCase();
    if (input.role !== undefined) user.role = input.role;
    if (input.age !== undefined) user.age = input.age;
    if (input.isActive !== undefined) user.isActive = input.isActive;
    user.updatedAt = new Date().toISOString();

    // Clear relevant caches
    context.dataLoaders.invalidateUser(id);
    context.dataLoaders.primeUser(user);

    // Emit real-time update
    if (context.io) {
      context.io.emit('dataUpdated', {
        type: 'users',
        action: 'update',
        data: user,
        updatedBy: context.user?.name || 'System',
        timestamp: new Date().toISOString()
      });
    }

    return user;
  },

  async deleteUser(parent, { id }, context) {
    const userIndex = users.findIndex(user => user.id === id);
    if (userIndex === -1) {
      throw new GraphQLError('User not found');
    }

    const deletedUser = users[userIndex];
    users.splice(userIndex, 1);

    // Clear relevant caches
    context.dataLoaders.invalidateUser(id);

    // Emit real-time update
    if (context.io) {
      context.io.emit('dataUpdated', {
        type: 'users',
        action: 'delete',
        data: { id, name: deletedUser.name },
        updatedBy: context.user?.name || 'System',
        timestamp: new Date().toISOString()
      });
    }

    return {
      success: true,
      message: `User "${deletedUser.name}" has been deleted successfully`,
      data: { deletedId: id }
    };
  },

  async bulkCreateUsers(parent, { inputs }, context) {
    const createdUsers = [];
    const errors = [];

    for (let i = 0; i < inputs.length; i++) {
      try {
        const input = inputs[i];
        
        // Validation
        if (!input.name || input.name.trim().length < 2) {
          throw new Error(`User ${i + 1}: Name must be at least 2 characters long`);
        }
        
        if (!validateEmail(input.email)) {
          throw new Error(`User ${i + 1}: Please provide a valid email address`);
        }
        
        // Check if email already exists
        const existingUser = users.find(user => user.email === input.email) || 
                           createdUsers.find(user => user.email === input.email);
        if (existingUser) {
          throw new Error(`User ${i + 1}: A user with this email already exists`);
        }

        const newUser = new User({
          id: generateId(),
          name: input.name.trim(),
          email: input.email.toLowerCase(),
          role: input.role || 'USER',
          age: input.age,
          isActive: input.isActive !== undefined ? input.isActive : true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });

        createdUsers.push(newUser);
      } catch (error) {
        errors.push(error.message);
      }
    }

    if (errors.length > 0) {
      throw new GraphQLError(`Bulk creation failed: ${errors.join(', ')}`);
    }

    // Add all users to the array
    users.push(...createdUsers);

    // Clear caches and prime new users
    context.dataLoaders.clearCache();
    createdUsers.forEach(user => context.dataLoaders.primeUser(user));

    // Emit real-time update
    if (context.io) {
      context.io.emit('dataUpdated', {
        type: 'users',
        action: 'bulk_create',
        data: { count: createdUsers.length },
        updatedBy: context.user?.name || 'System',
        timestamp: new Date().toISOString()
      });
    }

    return createdUsers;
  },

  async bulkUpdateUsers(parent, { updates }, context) {
    const updatedUsers = [];
    const errors = [];

    for (const update of updates) {
      try {
        const user = findUserById(update.id);
        if (!user) {
          throw new Error(`User with ID ${update.id} not found`);
        }

        const input = update.input;

        // Validation
        if (input.name && input.name.trim().length < 2) {
          throw new Error(`User ${update.id}: Name must be at least 2 characters long`);
        }
        
        if (input.email && !validateEmail(input.email)) {
          throw new Error(`User ${update.id}: Please provide a valid email address`);
        }

        // Check if email already exists (excluding current user)
        if (input.email) {
          const existingUser = users.find(u => u.email === input.email && u.id !== update.id);
          if (existingUser) {
            throw new Error(`User ${update.id}: A user with this email already exists`);
          }
        }

        // Update user
        if (input.name !== undefined) user.name = input.name.trim();
        if (input.email !== undefined) user.email = input.email.toLowerCase();
        if (input.role !== undefined) user.role = input.role;
        if (input.age !== undefined) user.age = input.age;
        if (input.isActive !== undefined) user.isActive = input.isActive;
        user.updatedAt = new Date().toISOString();

        updatedUsers.push(user);
      } catch (error) {
        errors.push(error.message);
      }
    }

    if (errors.length > 0) {
      throw new GraphQLError(`Bulk update failed: ${errors.join(', ')}`);
    }

    // Clear caches and prime updated users
    context.dataLoaders.clearCache();
    updatedUsers.forEach(user => context.dataLoaders.primeUser(user));

    // Emit real-time update
    if (context.io) {
      context.io.emit('dataUpdated', {
        type: 'users',
        action: 'bulk_update',
        data: { count: updatedUsers.length },
        updatedBy: context.user?.name || 'System',
        timestamp: new Date().toISOString()
      });
    }

    return updatedUsers;
  },

  // Product mutations
  async createProduct(parent, { input }, context) {
    // Validation
    if (!input.name || input.name.trim().length < 2) {
      throw new GraphQLError('Product name must be at least 2 characters long');
    }
    
    if (input.price <= 0) {
      throw new GraphQLError('Product price must be greater than 0');
    }
    
    if (input.stock < 0) {
      throw new GraphQLError('Product stock cannot be negative');
    }

    // Check if product with same name already exists
    const existingProduct = products.find(product => 
      product.name.toLowerCase() === input.name.toLowerCase()
    );
    if (existingProduct) {
      throw new GraphQLError('A product with this name already exists');
    }

    // Create new product
    const newProduct = new Product({
      id: generateId(),
      name: input.name.trim(),
      description: input.description || '',
      price: Math.round(input.price * 100) / 100, // Round to 2 decimal places
      category: input.category,
      stock: input.stock,
      isActive: input.isActive !== undefined ? input.isActive : true,
      imageUrl: input.imageUrl || null,
      tags: input.tags || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    products.push(newProduct);

    // Clear relevant caches
    context.dataLoaders.invalidateProduct(newProduct.id);
    context.dataLoaders.primeProduct(newProduct);

    // Emit real-time update
    if (context.io) {
      context.io.emit('dataUpdated', {
        type: 'products',
        action: 'create',
        data: newProduct,
        updatedBy: context.user?.name || 'System',
        timestamp: new Date().toISOString()
      });
    }

    return newProduct;
  },

  async updateProduct(parent, { id, input }, context) {
    const product = findProductById(id);
    if (!product) {
      throw new GraphQLError('Product not found');
    }

    // Validation
    if (input.name && input.name.trim().length < 2) {
      throw new GraphQLError('Product name must be at least 2 characters long');
    }
    
    if (input.price !== undefined && input.price <= 0) {
      throw new GraphQLError('Product price must be greater than 0');
    }
    
    if (input.stock !== undefined && input.stock < 0) {
      throw new GraphQLError('Product stock cannot be negative');
    }

    // Check if product name already exists (excluding current product)
    if (input.name) {
      const existingProduct = products.find(p => 
        p.name.toLowerCase() === input.name.toLowerCase() && p.id !== id
      );
      if (existingProduct) {
        throw new GraphQLError('A product with this name already exists');
      }
    }

    // Update product
    if (input.name !== undefined) product.name = input.name.trim();
    if (input.description !== undefined) product.description = input.description;
    if (input.price !== undefined) product.price = Math.round(input.price * 100) / 100;
    if (input.category !== undefined) product.category = input.category;
    if (input.stock !== undefined) product.stock = input.stock;
    if (input.isActive !== undefined) product.isActive = input.isActive;
    if (input.imageUrl !== undefined) product.imageUrl = input.imageUrl;
    if (input.tags !== undefined) product.tags = input.tags;
    product.updatedAt = new Date().toISOString();

    // Clear relevant caches
    context.dataLoaders.invalidateProduct(id);
    context.dataLoaders.primeProduct(product);

    // Emit real-time update
    if (context.io) {
      context.io.emit('dataUpdated', {
        type: 'products',
        action: 'update',
        data: product,
        updatedBy: context.user?.name || 'System',
        timestamp: new Date().toISOString()
      });
    }

    return product;
  },

  async deleteProduct(parent, { id }, context) {
    const productIndex = products.findIndex(product => product.id === id);
    if (productIndex === -1) {
      throw new GraphQLError('Product not found');
    }

    const deletedProduct = products[productIndex];
    products.splice(productIndex, 1);

    // Clear relevant caches
    context.dataLoaders.invalidateProduct(id);

    // Emit real-time update
    if (context.io) {
      context.io.emit('dataUpdated', {
        type: 'products',
        action: 'delete',
        data: { id, name: deletedProduct.name },
        updatedBy: context.user?.name || 'System',
        timestamp: new Date().toISOString()
      });
    }

    return {
      success: true,
      message: `Product "${deletedProduct.name}" has been deleted successfully`,
      data: { deletedId: id }
    };
  },

  async bulkCreateProducts(parent, { inputs }, context) {
    const createdProducts = [];
    const errors = [];

    for (let i = 0; i < inputs.length; i++) {
      try {
        const input = inputs[i];
        
        // Validation
        if (!input.name || input.name.trim().length < 2) {
          throw new Error(`Product ${i + 1}: Name must be at least 2 characters long`);
        }
        
        if (input.price <= 0) {
          throw new Error(`Product ${i + 1}: Price must be greater than 0`);
        }
        
        if (input.stock < 0) {
          throw new Error(`Product ${i + 1}: Stock cannot be negative`);
        }

        // Check if product name already exists
        const existingProduct = products.find(p => 
          p.name.toLowerCase() === input.name.toLowerCase()
        ) || createdProducts.find(p => 
          p.name.toLowerCase() === input.name.toLowerCase()
        );
        if (existingProduct) {
          throw new Error(`Product ${i + 1}: A product with this name already exists`);
        }

        const newProduct = new Product({
          id: generateId(),
          name: input.name.trim(),
          description: input.description || '',
          price: Math.round(input.price * 100) / 100,
          category: input.category,
          stock: input.stock,
          isActive: input.isActive !== undefined ? input.isActive : true,
          imageUrl: input.imageUrl || null,
          tags: input.tags || [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });

        createdProducts.push(newProduct);
      } catch (error) {
        errors.push(error.message);
      }
    }

    if (errors.length > 0) {
      throw new GraphQLError(`Bulk creation failed: ${errors.join(', ')}`);
    }

    // Add all products to the array
    products.push(...createdProducts);

    // Clear caches and prime new products
    context.dataLoaders.clearCache();
    createdProducts.forEach(product => context.dataLoaders.primeProduct(product));

    // Emit real-time update
    if (context.io) {
      context.io.emit('dataUpdated', {
        type: 'products',
        action: 'bulk_create',
        data: { count: createdProducts.length },
        updatedBy: context.user?.name || 'System',
        timestamp: new Date().toISOString()
      });
    }

    return createdProducts;
  },

  async updateProductStock(parent, { id, stock }, context) {
    const product = findProductById(id);
    if (!product) {
      throw new GraphQLError('Product not found');
    }

    if (stock < 0) {
      throw new GraphQLError('Stock cannot be negative');
    }

    const oldStock = product.stock;
    product.stock = stock;
    product.updatedAt = new Date().toISOString();

    // Clear relevant caches
    context.dataLoaders.invalidateProduct(id);
    context.dataLoaders.primeProduct(product);

    // Emit real-time update
    if (context.io) {
      context.io.emit('dataUpdated', {
        type: 'products',
        action: 'stock_update',
        data: { 
          ...product, 
          oldStock, 
          newStock: stock,
          stockChange: stock - oldStock
        },
        updatedBy: context.user?.name || 'System',
        timestamp: new Date().toISOString()
      });
    }

    return product;
  },

  // Utility mutations
  async resetData(parent, args, context) {
    // Clear all data
    users.length = 0;
    products.length = 0;

    // Clear all caches
    context.dataLoaders.clearCache();

    // Emit real-time update
    if (context.io) {
      context.io.emit('dataUpdated', {
        type: 'system',
        action: 'reset',
        data: { message: 'All data has been reset' },
        updatedBy: context.user?.name || 'System',
        timestamp: new Date().toISOString()
      });
    }

    return {
      success: true,
      message: 'All data has been reset successfully',
      data: { usersCount: 0, productsCount: 0 }
    };
  },

  async initializeDemoData(parent, args, context) {
    try {
      // Initialize demo users if available
      const { initializeDemoUsers } = require('../../models/initDemoUsers');
      await initializeDemoUsers();

      // Clear all caches
      context.dataLoaders.clearCache();

      // Emit real-time update
      if (context.io) {
        context.io.emit('dataUpdated', {
          type: 'system',
          action: 'demo_init',
          data: { 
            message: 'Demo data initialized',
            usersCount: users.length,
            productsCount: products.length
          },
          updatedBy: context.user?.name || 'System',
          timestamp: new Date().toISOString()
        });
      }

      return {
        success: true,
        message: `Demo data initialized successfully. Created ${users.length} users and ${products.length} products.`,
        data: { 
          usersCount: users.length, 
          productsCount: products.length 
        }
      };
    } catch (error) {
      throw new GraphQLError(`Failed to initialize demo data: ${error.message}`);
    }
  }
};

module.exports = {
  Mutations
};
