// Database Models and Operations
// This file integrates database operations with the existing API structure

const { User: MongoUser, mongoOperations } = require('../database/mongodb');

// Database User Model (MongoDB)
class DatabaseUser {
  constructor(name, email, age, role = 'user', password = null) {
    this.name = name;
    this.email = email;
    this.age = age;
    this.role = role;
    this.password = password;
    this.isActive = true;
    this.lastLogin = null;
  }

  // Convert to MongoDB document format
  toMongoDoc() {
    return {
      name: this.name,
      email: this.email,
      age: this.age,
      role: this.role,
      password: this.password,
      isActive: this.isActive,
      lastLogin: this.lastLogin
    };
  }

  // Create user in database
  async save() {
    try {
      const mongoDoc = await mongoOperations.createUser(this.toMongoDoc());
      return DatabaseUser.fromMongoDoc(mongoDoc);
    } catch (error) {
      throw new Error(`Error creating user: ${error.message}`);
    }
  }

  // Static method to convert MongoDB document to user object
  static fromMongoDoc(mongoDoc) {
    if (!mongoDoc) return null;
    
    return {
      id: mongoDoc._id.toString(),
      name: mongoDoc.name,
      email: mongoDoc.email,
      age: mongoDoc.age,
      role: mongoDoc.role,
      password: mongoDoc.password,
      isActive: mongoDoc.isActive,
      lastLogin: mongoDoc.lastLogin,
      createdAt: mongoDoc.createdAt,
      updatedAt: mongoDoc.updatedAt || mongoDoc.createdAt
    };
  }

  // Get user data without password for API responses
  toJSON() {
    const { password, ...userWithoutPassword } = this;
    return userWithoutPassword;
  }
}

// Database Operations for Users
const userOperations = {
  // Get all users with pagination and filtering
  async getAllUsers(options = {}) {
    try {
      const { page = 1, limit = 10, role, search } = options;
      
      // Build query
      let query = {};
      if (role) query.role = role;
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ];
      }

      // Calculate pagination
      const skip = (page - 1) * limit;
      
      // Execute query with pagination
      const users = await MongoUser.find(query)
        .skip(skip)
        .limit(parseInt(limit))
        .sort({ createdAt: -1 });

      // Get total count for pagination info
      const totalUsers = await MongoUser.countDocuments(query);

      return {
        users: users.map(user => DatabaseUser.fromMongoDoc(user)),
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalUsers / limit),
          totalUsers,
          hasNext: skip + users.length < totalUsers,
          hasPrev: page > 1
        }
      };
    } catch (error) {
      throw new Error(`Error fetching users: ${error.message}`);
    }
  },

  // Get user by ID
  async getUserById(id) {
    try {
      const user = await mongoOperations.getUserById(id);
      return DatabaseUser.fromMongoDoc(user);
    } catch (error) {
      throw new Error(`Error fetching user: ${error.message}`);
    }
  },

  // Get user by email
  async getUserByEmail(email) {
    try {
      const user = await MongoUser.findOne({ email });
      return DatabaseUser.fromMongoDoc(user);
    } catch (error) {
      throw new Error(`Error fetching user by email: ${error.message}`);
    }
  },

  // Create new user
  async createUser(userData) {
    try {
      // Check if user with email already exists
      const existingUser = await this.getUserByEmail(userData.email);
      if (existingUser) {
        throw new Error('User with this email already exists');
      }

      const newUser = new DatabaseUser(
        userData.name,
        userData.email,
        userData.age,
        userData.role,
        userData.password
      );

      return await newUser.save();
    } catch (error) {
      throw new Error(`Error creating user: ${error.message}`);
    }
  },

  // Update user
  async updateUser(id, updateData) {
    try {
      // Remove undefined values
      const cleanUpdateData = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      const updatedUser = await mongoOperations.updateUser(id, cleanUpdateData);
      return DatabaseUser.fromMongoDoc(updatedUser);
    } catch (error) {
      throw new Error(`Error updating user: ${error.message}`);
    }
  },

  // Delete user
  async deleteUser(id) {
    try {
      await mongoOperations.deleteUser(id);
      return true;
    } catch (error) {
      throw new Error(`Error deleting user: ${error.message}`);
    }
  },

  // Get user statistics
  async getUserStats() {
    try {
      const totalUsers = await MongoUser.countDocuments();
      
      // Get role distribution
      const roleStats = await MongoUser.aggregate([
        { $group: { _id: '$role', count: { $sum: 1 } } }
      ]);

      // Get average age
      const ageStats = await MongoUser.aggregate([
        { $group: { _id: null, averageAge: { $avg: '$age' } } }
      ]);

      const roleDistribution = {};
      roleStats.forEach(stat => {
        roleDistribution[stat._id] = stat.count;
      });

      return {
        totalUsers,
        roleDistribution,
        averageAge: ageStats[0]?.averageAge || 0
      };
    } catch (error) {
      throw new Error(`Error fetching user statistics: ${error.message}`);
    }
  }
};

// For backward compatibility with existing code
const User = DatabaseUser;

// In-memory fallback (for development/testing)
const users = [];

module.exports = {
  User,
  DatabaseUser,
  userOperations,
  users // Keep for backward compatibility
};
