const express = require('express');
const router = express.Router();
const { User, users, userOperations } = require('../models');
const { userValidationRules, userUpdateValidationRules, validate } = require('../middleware/validation');

// Helper function to find user by ID (for backward compatibility)
const findUserById = (id) => users.find(user => user.id === id);

// Helper function to find user by email (for backward compatibility)
const findUserByEmail = (email) => users.find(user => user.email === email);

// GET /api/users/stats - Get user statistics (must be before /:id route)
router.get('/stats', async (req, res) => {
  try {
    // Try database operations first, fall back to in-memory if needed
    let stats;
    try {
      stats = await userOperations.getUserStats();
    } catch (dbError) {
      console.warn('Database not available, using in-memory data:', dbError.message);
      // Fallback to in-memory calculation
      const totalUsers = users.length;
      const roleStats = users.reduce((acc, user) => {
        acc[user.role] = (acc[user.role] || 0) + 1;
        return acc;
      }, {});
      const averageAge = users.reduce((sum, user) => sum + user.age, 0) / totalUsers;
      
      stats = {
        totalUsers,
        roleDistribution: roleStats,
        averageAge: Math.round(averageAge * 100) / 100
      };
    }

    res.json({
      success: true,
      message: 'User statistics retrieved successfully',
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error retrieving user statistics',
      error: error.message
    });
  }
});

// GET /api/users - Get all users
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, role, search } = req.query;
    
    // Try database operations first, fall back to in-memory if needed
    try {
      const result = await userOperations.getAllUsers({ page, limit, role, search });
      
      res.json({
        success: true,
        message: 'Users retrieved successfully',
        data: result.users,
        pagination: result.pagination
      });
    } catch (dbError) {
      console.warn('Database not available, using in-memory data:', dbError.message);
      
      // Fallback to in-memory logic
      let filteredUsers = [...users];

      // Filter by role if provided
      if (role) {
        filteredUsers = filteredUsers.filter(user => user.role === role);
      }

      // Search functionality
      if (search) {
        const searchTerm = search.toLowerCase();
        filteredUsers = filteredUsers.filter(user => 
          user.name.toLowerCase().includes(searchTerm) ||
          user.email.toLowerCase().includes(searchTerm)
        );
      }

      // Pagination
      const startIndex = (page - 1) * limit;
      const endIndex = page * limit;
      const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

      res.json({
        success: true,
        message: 'Users retrieved successfully (in-memory)',
        data: paginatedUsers,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(filteredUsers.length / limit),
          totalUsers: filteredUsers.length,
          hasNext: endIndex < filteredUsers.length,
          hasPrev: startIndex > 0
        }
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error retrieving users',
      error: error.message
    });
  }
});

// GET /api/users/:id - Get user by ID
router.get('/:id', async (req, res) => {
  try {
    let user;
    
    // Try database operations first, fall back to in-memory if needed
    try {
      user = await userOperations.getUserById(req.params.id);
    } catch (dbError) {
      console.warn('Database not available, using in-memory data:', dbError.message);
      user = findUserById(req.params.id);
    }
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User retrieved successfully',
      data: user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error retrieving user',
      error: error.message
    });
  }
});

// POST /api/users - Create new user
router.post('/', userValidationRules(), validate, async (req, res) => {
  try {
    const { name, email, age, role } = req.body;

    // Try database operations first, fall back to in-memory if needed
    try {
      const newUser = await userOperations.createUser({ name, email, age, role });
      
      res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: newUser
      });
    } catch (dbError) {
      console.warn('Database not available, using in-memory data:', dbError.message);
      
      // Check for database-specific errors
      if (dbError.message.includes('already exists')) {
        return res.status(409).json({
          success: false,
          message: 'User with this email already exists'
        });
      }
      
      // Fallback to in-memory logic
      if (findUserByEmail(email)) {
        return res.status(409).json({
          success: false,
          message: 'User with this email already exists'
        });
      }

      const newUser = new User(name, email, age, role);
      users.push(newUser);

      res.status(201).json({
        success: true,
        message: 'User created successfully (in-memory)',
        data: newUser
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating user',
      error: error.message
    });
  }
});

// PUT /api/users/:id - Update user
router.put('/:id', userUpdateValidationRules(), validate, async (req, res) => {
  try {
    // Try database operations first, fall back to in-memory if needed
    try {
      const updatedUser = await userOperations.updateUser(req.params.id, req.body);
      
      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        message: 'User updated successfully',
        data: updatedUser
      });
    } catch (dbError) {
      console.warn('Database not available, using in-memory data:', dbError.message);
      
      // Fallback to in-memory logic
      const user = findUserById(req.params.id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Check if email is being changed and if it already exists
      if (req.body.email && req.body.email !== user.email) {
        const existingUser = findUserByEmail(req.body.email);
        if (existingUser) {
          return res.status(409).json({
            success: false,
            message: 'Email already exists'
          });
        }
      }

      user.update(req.body);

      res.json({
        success: true,
        message: 'User updated successfully (in-memory)',
        data: user
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating user',
      error: error.message
    });
  }
});

// DELETE /api/users/:id - Delete user
router.delete('/:id', async (req, res) => {
  try {
    // Try database operations first, fall back to in-memory if needed
    try {
      const success = await userOperations.deleteUser(req.params.id);
      
      if (!success) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        message: 'User deleted successfully'
      });
    } catch (dbError) {
      console.warn('Database not available, using in-memory data:', dbError.message);
      
      // Fallback to in-memory logic
      const userIndex = users.findIndex(user => user.id === req.params.id);
      
      if (userIndex === -1) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      const deletedUser = users.splice(userIndex, 1)[0];

      res.json({
        success: true,
        message: 'User deleted successfully (in-memory)',
        data: deletedUser
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting user',
      error: error.message
    });
  }
});

module.exports = router;
