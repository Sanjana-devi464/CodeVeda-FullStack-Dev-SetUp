const mongoose = require('mongoose');

// MongoDB Connection Configuration
const connectMongoDB = async () => {
  try {
    // Replace with your MongoDB connection string
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/fullstack-dev-setup';
    
    await mongoose.connect(mongoURI);
    console.log('✅ MongoDB connected successfully');
    
    return mongoose.connection;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

// Example MongoDB Schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  age: { type: Number, min: 0 },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

// Example CRUD operations
const mongoOperations = {
  // Create a new user
  createUser: async (userData) => {
    try {
      const user = new User(userData);
      await user.save();
      console.log('User created:', user);
      return user;
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  },

  // Get all users
  getAllUsers: async () => {
    try {
      const users = await User.find();
      console.log('All users:', users);
      return users;
    } catch (error) {
      console.error('Error fetching users:', error);
      throw error;
    }
  },

  // Get user by ID
  getUserById: async (id) => {
    try {
      const user = await User.findById(id);
      console.log('User found:', user);
      return user;
    } catch (error) {
      console.error('Error fetching user:', error);
      throw error;
    }
  },

  // Update user
  updateUser: async (id, updateData) => {
    try {
      const user = await User.findByIdAndUpdate(id, updateData, { new: true });
      console.log('User updated:', user);
      return user;
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  },

  // Delete user
  deleteUser: async (id) => {
    try {
      await User.findByIdAndDelete(id);
      console.log('User deleted successfully');
    } catch (error) {
      console.error('Error deleting user:', error);
      throw error;
    }
  }
};

module.exports = { connectMongoDB, User, mongoOperations };
