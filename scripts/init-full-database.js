// Complete database initialization script with authentication
// This script sets up the database with users, products, and authentication data

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Define schemas
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  age: { type: Number, min: 13, max: 120 },
  role: { type: String, enum: ['user', 'admin', 'moderator'], default: 'user' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  category: { type: String, required: true },
  inStock: { type: Boolean, default: true },
  quantity: { type: Number, default: 0, min: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Product = mongoose.model('Product', productSchema);

// Sample data
const sampleUsers = [
  {
    name: 'Admin User',
    email: 'admin@codeveda.com',
    password: 'admin123',
    age: 30,
    role: 'admin'
  },
  {
    name: 'John Doe',
    email: 'john@example.com',
    password: 'password123',
    age: 28,
    role: 'moderator'
  },
  {
    name: 'Jane Smith',
    email: 'jane@example.com',
    password: 'password123',
    age: 25,
    role: 'user'
  },
  {
    name: 'Bob Johnson',
    email: 'bob@example.com',
    password: 'password123',
    age: 35,
    role: 'user'
  },
  {
    name: 'Alice Williams',
    email: 'alice@example.com',
    password: 'password123',
    age: 27,
    role: 'user'
  }
];

const sampleProducts = [
  {
    name: 'Laptop Pro',
    description: 'High-performance laptop for professionals',
    price: 1299.99,
    category: 'Electronics',
    inStock: true,
    quantity: 15
  },
  {
    name: 'Wireless Headphones',
    description: 'Premium noise-cancelling wireless headphones',
    price: 199.99,
    category: 'Electronics',
    inStock: true,
    quantity: 25
  },
  {
    name: 'Office Chair',
    description: 'Ergonomic office chair with lumbar support',
    price: 299.99,
    category: 'Furniture',
    inStock: true,
    quantity: 8
  },
  {
    name: 'Coffee Maker',
    description: 'Automatic drip coffee maker with timer',
    price: 89.99,
    category: 'Appliances',
    inStock: true,
    quantity: 12
  },
  {
    name: 'Smartphone',
    description: 'Latest model smartphone with advanced features',
    price: 799.99,
    category: 'Electronics',
    inStock: false,
    quantity: 0
  },
  {
    name: 'Desk Lamp',
    description: 'LED desk lamp with adjustable brightness',
    price: 49.99,
    category: 'Office Supplies',
    inStock: true,
    quantity: 20
  },
  {
    name: 'Water Bottle',
    description: 'Insulated stainless steel water bottle',
    price: 24.99,
    category: 'Sports',
    inStock: true,
    quantity: 30
  },
  {
    name: 'Gaming Mouse',
    description: 'High-precision gaming mouse with RGB lighting',
    price: 79.99,
    category: 'Electronics',
    inStock: true,
    quantity: 18
  }
];

const connectDatabase = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/fullstack-dev-setup';
    await mongoose.connect(mongoURI);
    console.log('✅ MongoDB connected successfully');
    return true;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    return false;
  }
};

const hashPassword = async (password) => {
  const saltRounds = 12;
  return await bcrypt.hash(password, saltRounds);
};

const initializeDatabase = async () => {
  console.log('🚀 Starting full database initialization...\n');

  // Connect to database
  const connected = await connectDatabase();
  if (!connected) {
    console.log('❌ Failed to connect to database. Exiting...');
    process.exit(1);
  }

  try {
    // Clear existing data
    console.log('🧹 Clearing existing data...');
    await User.deleteMany({});
    await Product.deleteMany({});
    console.log('✅ Existing data cleared\n');

    // Create users with hashed passwords
    console.log('👥 Creating sample users...');
    const hashedUsers = await Promise.all(
      sampleUsers.map(async (user) => ({
        ...user,
        password: await hashPassword(user.password)
      }))
    );

    const createdUsers = await User.insertMany(hashedUsers);
    console.log(`✅ Created ${createdUsers.length} users:`);
    createdUsers.forEach(user => {
      console.log(`   - ${user.name} (${user.email}) - Role: ${user.role}`);
    });
    console.log('');

    // Create products
    console.log('📦 Creating sample products...');
    const createdProducts = await Product.insertMany(sampleProducts);
    console.log(`✅ Created ${createdProducts.length} products:`);
    createdProducts.forEach(product => {
      console.log(`   - ${product.name} - $${product.price} (${product.category})`);
    });
    console.log('');

    // Display login credentials
    console.log('🔐 Login Credentials:');
    console.log('┌─────────────────────────────────────────────────────────────┐');
    console.log('│                    TEST USER ACCOUNTS                       │');
    console.log('├─────────────────────────────────────────────────────────────┤');
    console.log('│ Admin User:                                                 │');
    console.log('│   Email: admin@codeveda.com                                 │');
    console.log('│   Password: admin123                                        │');
    console.log('│   Role: admin                                               │');
    console.log('├─────────────────────────────────────────────────────────────┤');
    console.log('│ Moderator User:                                             │');
    console.log('│   Email: john@example.com                                   │');
    console.log('│   Password: password123                                     │');
    console.log('│   Role: moderator                                           │');
    console.log('├─────────────────────────────────────────────────────────────┤');
    console.log('│ Regular User:                                               │');
    console.log('│   Email: jane@example.com                                   │');
    console.log('│   Password: password123                                     │');
    console.log('│   Role: user                                                │');
    console.log('└─────────────────────────────────────────────────────────────┘');
    console.log('');

    console.log('🎉 Database initialization completed successfully!');
    console.log('');
    console.log('📋 Summary:');
    console.log(`   - ${createdUsers.length} users created with authentication`);
    console.log(`   - ${createdProducts.length} products created`);
    console.log('   - All passwords are hashed with bcrypt');
    console.log('   - JWT authentication is configured');
    console.log('   - Frontend is ready to connect');
    console.log('');
    console.log('🚀 You can now start the application:');
    console.log('   Backend: npm start');
    console.log('   Frontend: cd frontend && npm start');

  } catch (error) {
    console.error('❌ Error during initialization:', error.message);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
    process.exit(0);
  }
};

// Handle process termination
process.on('SIGINT', async () => {
  console.log('\n⚠️  Process interrupted. Closing database connection...');
  await mongoose.connection.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n⚠️  Process terminated. Closing database connection...');
  await mongoose.connection.close();
  process.exit(0);
});

// Start initialization
initializeDatabase();
