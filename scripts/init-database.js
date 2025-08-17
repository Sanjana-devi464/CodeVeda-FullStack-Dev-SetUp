// Database initialization script
// This script initializes the database with sample data

const { connectMongoDB, mongoOperations } = require('../database/mongodb');

const sampleUsers = [
  {
    name: 'John Doe',
    email: 'john@example.com',
    age: 30,
    role: 'admin'
  },
  {
    name: 'Jane Smith',
    email: 'jane@example.com',
    age: 25,
    role: 'user'
  },
  {
    name: 'Bob Johnson',
    email: 'bob@example.com',
    age: 35,
    role: 'user'
  },
  {
    name: 'Alice Williams',
    email: 'alice@example.com',
    age: 28,
    role: 'user'
  },
  {
    name: 'Charlie Brown',
    email: 'charlie@example.com',
    age: 32,
    role: 'moderator'
  }
];

const initializeDatabase = async () => {
  try {
    console.log('🔄 Connecting to database...');
    await connectMongoDB();
    
    console.log('🔄 Checking for existing users...');
    const existingUsers = await mongoOperations.getAllUsers();
    
    if (existingUsers.length > 0) {
      console.log(`✅ Database already has ${existingUsers.length} users. Skipping initialization.`);
      process.exit(0);
    }
    
    console.log('🔄 Adding sample users...');
    for (const userData of sampleUsers) {
      try {
        const user = await mongoOperations.createUser(userData);
        console.log(`✅ Created user: ${user.name} (${user.email})`);
      } catch (error) {
        if (error.message.includes('already exists')) {
          console.log(`⚠️  User ${userData.email} already exists, skipping...`);
        } else {
          console.error(`❌ Error creating user ${userData.email}:`, error.message);
        }
      }
    }
    
    console.log('✅ Database initialization completed!');
    console.log('\n📊 Database Statistics:');
    const finalUsers = await mongoOperations.getAllUsers();
    console.log(`   Total users: ${finalUsers.length}`);
    
    // Show role distribution
    const roleStats = finalUsers.reduce((acc, user) => {
      acc[user.role] = (acc[user.role] || 0) + 1;
      return acc;
    }, {});
    
    console.log('   Role distribution:');
    Object.entries(roleStats).forEach(([role, count]) => {
      console.log(`     ${role}: ${count}`);
    });
    
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    process.exit(1);
  }
};

// Run initialization if this script is executed directly
if (require.main === module) {
  initializeDatabase();
}

module.exports = { initializeDatabase };
