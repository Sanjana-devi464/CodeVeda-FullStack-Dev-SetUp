// Initialize demo users with proper authentication
const { hashPassword } = require('../middleware/auth');
const { users, User } = require('./index');

const initializeDemoUsers = async () => {
  try {
    console.log('🔄 Initializing demo users with authentication...');
    
    // Clear existing users
    users.length = 0;
    
    // Demo users data with passwords
    const demoUsersData = [
      {
        name: 'Admin User',
        email: 'admin@example.com',
        password: 'admin123',
        age: 30,
        role: 'admin'
      },
      {
        name: 'Regular User',
        email: 'user@example.com',
        password: 'user123',
        age: 25,
        role: 'user'
      },
      {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
        age: 30,
        role: 'admin'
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
        role: 'moderator'
      }
    ];
    
    // Create users with hashed passwords
    for (const userData of demoUsersData) {
      const hashedPassword = await hashPassword(userData.password);
      const user = new User(userData.name, userData.email, userData.age, userData.role, hashedPassword);
      users.push(user);
    }
    
    console.log(`✅ Created ${users.length} demo users:`);
    users.forEach(user => {
      console.log(`   - ${user.name} (${user.email}) - Role: ${user.role}`);
    });
    
    console.log('\n🔐 Demo Login Credentials:');
    console.log('┌─────────────────────────────────────────────────────────────┐');
    console.log('│ Admin: admin@example.com / admin123                        │');
    console.log('│ User:  user@example.com / user123                          │');
    console.log('└─────────────────────────────────────────────────────────────┘\n');
    
    return true;
  } catch (error) {
    console.error('❌ Failed to initialize demo users:', error.message);
    return false;
  }
};

module.exports = {
  initializeDemoUsers
};
