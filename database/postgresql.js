const { Client, Pool } = require('pg');

// PostgreSQL Connection Configuration
const pgConfig = {
  user: process.env.PG_USER || 'postgres',
  host: process.env.PG_HOST || 'localhost',
  database: process.env.PG_DATABASE || 'fullstack_dev_setup',
  password: process.env.PG_PASSWORD || 'password',
  port: process.env.PG_PORT || 5432,
};

// Create connection pool for better performance
const pool = new Pool(pgConfig);

const connectPostgreSQL = async () => {
  try {
    const client = await pool.connect();
    console.log('✅ PostgreSQL connected successfully');
    
    // Create users table if it doesn't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        age INTEGER CHECK (age >= 0),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    client.release();
    return pool;
  } catch (error) {
    console.error('❌ PostgreSQL connection error:', error);
    process.exit(1);
  }
};

// Example CRUD operations
const pgOperations = {
  // Create a new user
  createUser: async (userData) => {
    const client = await pool.connect();
    try {
      const { name, email, age } = userData;
      const result = await client.query(
        'INSERT INTO users (name, email, age) VALUES ($1, $2, $3) RETURNING *',
        [name, email, age]
      );
      console.log('User created:', result.rows[0]);
      return result.rows[0];
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    } finally {
      client.release();
    }
  },

  // Get all users
  getAllUsers: async () => {
    const client = await pool.connect();
    try {
      const result = await client.query('SELECT * FROM users ORDER BY created_at DESC');
      console.log('All users:', result.rows);
      return result.rows;
    } catch (error) {
      console.error('Error fetching users:', error);
      throw error;
    } finally {
      client.release();
    }
  },

  // Get user by ID
  getUserById: async (id) => {
    const client = await pool.connect();
    try {
      const result = await client.query('SELECT * FROM users WHERE id = $1', [id]);
      console.log('User found:', result.rows[0]);
      return result.rows[0];
    } catch (error) {
      console.error('Error fetching user:', error);
      throw error;
    } finally {
      client.release();
    }
  },

  // Update user
  updateUser: async (id, updateData) => {
    const client = await pool.connect();
    try {
      const { name, email, age } = updateData;
      const result = await client.query(
        'UPDATE users SET name = $1, email = $2, age = $3 WHERE id = $4 RETURNING *',
        [name, email, age, id]
      );
      console.log('User updated:', result.rows[0]);
      return result.rows[0];
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    } finally {
      client.release();
    }
  },

  // Delete user
  deleteUser: async (id) => {
    const client = await pool.connect();
    try {
      await client.query('DELETE FROM users WHERE id = $1', [id]);
      console.log('User deleted successfully');
    } catch (error) {
      console.error('Error deleting user:', error);
      throw error;
    } finally {
      client.release();
    }
  }
};

module.exports = { connectPostgreSQL, pool, pgOperations };
