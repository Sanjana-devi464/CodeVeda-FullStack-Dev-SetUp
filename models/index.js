// In-memory data store for demonstration
// In production, this would be replaced with actual database operations

class User {
  constructor(name, email, age, role = 'user') {
    this.id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    this.name = name;
    this.email = email;
    this.age = age;
    this.role = role;
    this.createdAt = new Date().toISOString();
    this.updatedAt = new Date().toISOString();
  }

  update(data) {
    if (data.name !== undefined) this.name = data.name;
    if (data.email !== undefined) this.email = data.email;
    if (data.age !== undefined) this.age = data.age;
    if (data.role !== undefined) this.role = data.role;
    this.updatedAt = new Date().toISOString();
    return this;
  }
}

class Product {
  constructor(name, description, price, category, stock = 0) {
    this.id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    this.name = name;
    this.description = description;
    this.price = parseFloat(price);
    this.category = category;
    this.stock = parseInt(stock);
    this.isActive = true;
    this.createdAt = new Date().toISOString();
    this.updatedAt = new Date().toISOString();
  }

  update(data) {
    if (data.name !== undefined) this.name = data.name;
    if (data.description !== undefined) this.description = data.description;
    if (data.price !== undefined) this.price = parseFloat(data.price);
    if (data.category !== undefined) this.category = data.category;
    if (data.stock !== undefined) this.stock = parseInt(data.stock);
    if (data.isActive !== undefined) this.isActive = data.isActive;
    this.updatedAt = new Date().toISOString();
    return this;
  }
}

// In-memory storage (replace with database in production)
const users = [];
const products = [];

// Sample data
const sampleUsers = [
  new User('John Doe', 'john@example.com', 30, 'admin'),
  new User('Jane Smith', 'jane@example.com', 25, 'user'),
  new User('Bob Johnson', 'bob@example.com', 35, 'user')
];

const sampleProducts = [
  new Product('Laptop', 'High-performance laptop for development', 999.99, 'Electronics', 10),
  new Product('Coffee Mug', 'Developer-friendly coffee mug', 15.99, 'Accessories', 50),
  new Product('Mechanical Keyboard', 'RGB mechanical keyboard', 129.99, 'Electronics', 25),
  new Product('Programming Book', 'Learn full-stack development', 39.99, 'Books', 100)
];

// Initialize with sample data
users.push(...sampleUsers);
products.push(...sampleProducts);

module.exports = {
  User,
  Product,
  users,
  products
};
