const express = require('express');
const { User, users } = require('../models');
const { 
  generateToken, 
  hashPassword, 
  comparePassword, 
  authenticate, 
  authorize,
  authRateLimit 
} = require('../middleware/auth');
const { AppError, ValidationError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post('/register', authRateLimit(5, 15 * 60 * 1000), asyncHandler(async (req, res) => {
  const { name, email, password, age, role } = req.body;

  // Validation
  if (!name || !email || !password) {
    throw new ValidationError('Name, email, and password are required');
  }

  if (password.length < 6) {
    throw new ValidationError('Password must be at least 6 characters long');
  }

  if (!email.includes('@')) {
    throw new ValidationError('Please provide a valid email address');
  }

  if (age && (age < 13 || age > 120)) {
    throw new ValidationError('Age must be between 13 and 120');
  }

  // Check if user already exists
  const existingUser = users.find(user => user.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    throw new ValidationError('User with this email already exists');
  }

  // Hash password
  const hashedPassword = await hashPassword(password);

  // Create new user (only admin can create admin users)
  const userRole = role === 'admin' ? 'user' : (role || 'user'); // Default to 'user', prevent self-admin creation
  const newUser = new User(name, email, age || null, userRole, hashedPassword);

  // Add to users array
  users.push(newUser);

  // Generate JWT token
  const token = generateToken(newUser.getJWTPayload());

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user: newUser.toJSON(),
      token,
      expiresIn: '7d'
    }
  });
}));

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post('/login', authRateLimit(5, 15 * 60 * 1000), asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Validation
  if (!email || !password) {
    throw new ValidationError('Email and password are required');
  }

  // Find user by email
  const user = users.find(user => user.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  // Check if user is active
  if (!user.isActive) {
    throw new AppError('Account is disabled. Please contact support.', 401);
  }

  // Check password
  const isPasswordValid = await comparePassword(password, user.password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  // Update last login
  user.lastLogin = new Date().toISOString();

  // Generate JWT token
  const token = generateToken(user.getJWTPayload());

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: user.toJSON(),
      token,
      expiresIn: '7d'
    }
  });
}));

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me', authenticate, asyncHandler(async (req, res) => {
  // Find current user
  const user = users.find(u => u.id === req.user.id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  res.json({
    success: true,
    message: 'User profile retrieved successfully',
    data: {
      user: user.toJSON()
    }
  });
}));

/**
 * @route   GET /api/auth/profile
 * @desc    Alias for /me to support legacy frontend calls
 * @access  Private
 */
router.get('/profile', authenticate, asyncHandler(async (req, res) => {
  const user = users.find(u => u.id === req.user.id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  res.json({
    success: true,
    message: 'User profile retrieved successfully',
    data: {
      user: user.toJSON()
    }
  });
}));

/**
 * @route   PUT /api/auth/profile
 * @desc    Update current user profile
 * @access  Private
 */
router.put('/profile', authenticate, asyncHandler(async (req, res) => {
  const { name, age } = req.body;

  // Find current user
  const user = users.find(u => u.id === req.user.id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Update user data (excluding sensitive fields)
  const updateData = {};
  if (name !== undefined) updateData.name = name;
  if (age !== undefined) {
    if (age < 13 || age > 120) {
      throw new ValidationError('Age must be between 13 and 120');
    }
    updateData.age = age;
  }

  user.update(updateData);

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: {
      user: user.toJSON()
    }
  });
}));

/**
 * @route   PUT /api/auth/change-password
 * @desc    Change user password
 * @access  Private
 */
router.put('/change-password', authenticate, asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  // Validation
  if (!currentPassword || !newPassword) {
    throw new ValidationError('Current password and new password are required');
  }

  if (newPassword.length < 6) {
    throw new ValidationError('New password must be at least 6 characters long');
  }

  // Find current user
  const user = users.find(u => u.id === req.user.id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Verify current password
  const isCurrentPasswordValid = await comparePassword(currentPassword, user.password);
  if (!isCurrentPasswordValid) {
    throw new AppError('Current password is incorrect', 400);
  }

  // Hash new password
  const hashedNewPassword = await hashPassword(newPassword);
  user.update({ password: hashedNewPassword });

  res.json({
    success: true,
    message: 'Password changed successfully'
  });
}));

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user (client-side token removal)
 * @access  Private
 */
router.post('/logout', authenticate, asyncHandler(async (req, res) => {
  // In a real implementation with a database, you might want to:
  // 1. Add token to a blacklist
  // 2. Set token expiry in database
  // For now, we'll just send a success response
  
  res.json({
    success: true,
    message: 'Logout successful. Please remove the token from client storage.'
  });
}));

/**
 * @route   GET /api/auth/users
 * @desc    Get all users (Admin only)
 * @access  Private (Admin)
 */
router.get('/users', authenticate, authorize('admin'), asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, role } = req.query;
  
  let filteredUsers = [...users];

  // Search by name or email
  if (search) {
    const searchTerm = search.toLowerCase();
    filteredUsers = filteredUsers.filter(user => 
      user.name.toLowerCase().includes(searchTerm) || 
      user.email.toLowerCase().includes(searchTerm)
    );
  }

  // Filter by role
  if (role) {
    filteredUsers = filteredUsers.filter(user => user.role === role);
  }

  // Pagination
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;
  const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

  res.json({
    success: true,
    message: 'Users retrieved successfully',
    data: {
      users: paginatedUsers.map(user => user.toJSON()),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: filteredUsers.length,
        pages: Math.ceil(filteredUsers.length / limit)
      }
    }
  });
}));

/**
 * @route   PUT /api/auth/users/:id/role
 * @desc    Update user role (Admin only)
 * @access  Private (Admin)
 */
router.put('/users/:id/role', authenticate, authorize('admin'), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  // Validation
  if (!role || !['user', 'admin'].includes(role)) {
    throw new ValidationError('Valid role is required (user or admin)');
  }

  // Find user
  const user = users.find(u => u.id === id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Prevent admin from demoting themselves
  if (user.id === req.user.id && role === 'user') {
    throw new AppError('You cannot demote yourself', 400);
  }

  // Update role
  user.update({ role });

  res.json({
    success: true,
    message: 'User role updated successfully',
    data: {
      user: user.toJSON()
    }
  });
}));

/**
 * @route   PUT /api/auth/users/:id/status
 * @desc    Enable/disable user account (Admin only)
 * @access  Private (Admin)
 */
router.put('/users/:id/status', authenticate, authorize('admin'), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;

  // Validation
  if (typeof isActive !== 'boolean') {
    throw new ValidationError('isActive must be a boolean value');
  }

  // Find user
  const user = users.find(u => u.id === id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Prevent admin from disabling themselves
  if (user.id === req.user.id && !isActive) {
    throw new AppError('You cannot disable your own account', 400);
  }

  // Update status
  user.update({ isActive });

  res.json({
    success: true,
    message: `User account ${isActive ? 'enabled' : 'disabled'} successfully`,
    data: {
      user: user.toJSON()
    }
  });
}));

module.exports = router;
