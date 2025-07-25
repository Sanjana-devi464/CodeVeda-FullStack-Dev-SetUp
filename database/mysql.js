const mysql = require('mysql2/promise');

// MySQL Connection Configuration
const mysqlConfig = {
  host: process.env.MYSQL_HOST || 'localhost',
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || 'password',
  database: process.env.MYSQL_DATABASE || 'fullstack_dev_setup',
  port: process.env.MYSQL_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Create connection pool
const pool = mysql.createPool(mysqlConfig);

const connectMySQL = async () => {
  try {
    const connection = await pool.getConnection();
    console.log('✅ MySQL connected successfully');
    
    // Create users table if it doesn't exist
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        age INT CHECK (age >= 0),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    connection.release();
    return pool;
  } catch (error) {
    console.error('❌ MySQL connection error:', error);
    process.exit(1);
  }
};

// Example CRUD operations
const mysqlOperations = {
  // Create a new user
  createUser: async (userData) => {
    try {
      const { name, email, age } = userData;
      const [result] = await pool.execute(
        'INSERT INTO users (name, email, age) VALUES (?, ?, ?)',
        [name, email, age]
      );
      
      // Get the created user
      const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [result.insertId]);
      console.log('User created:', rows[0]);
      return rows[0];
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  },

  // Get all users
  getAllUsers: async () => {
    try {
      const [rows] = await pool.execute('SELECT * FROM users ORDER BY created_at DESC');
      console.log('All users:', rows);
      return rows;
    } catch (error) {
      console.error('Error fetching users:', error);
      throw error;
    }
  },

  // Get user by ID
  getUserById: async (id) => {
    try {
      const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [id]);
      console.log('User found:', rows[0]);
      return rows[0];
    } catch (error) {
      console.error('Error fetching user:', error);
      throw error;
    }
  },

  // Update user
  updateUser: async (id, updateData) => {
    try {
      const { name, email, age } = updateData;
      await pool.execute(
        'UPDATE users SET name = ?, email = ?, age = ? WHERE id = ?',
        [name, email, age, id]
      );
      
      // Get the updated user
      const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [id]);
      console.log('User updated:', rows[0]);
      return rows[0];
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  },

  // Delete user
  deleteUser: async (id) => {
    try {
      await pool.execute('DELETE FROM users WHERE id = ?', [id]);
      console.log('User deleted successfully');
    } catch (error) {
      console.error('Error deleting user:', error);
      throw error;
    }
  }
};

module.exports = { connectMySQL, pool, mysqlOperations };
