# 🗄️ Database Installation Guide

## Overview
Your development environment now supports three popular databases:
- **MongoDB** (NoSQL Document Database)
- **PostgreSQL** (Advanced SQL Database)
- **MySQL** (Popular SQL Database)

## 📦 Choose and Install Your Database

### Option 1: MongoDB Installation

#### Windows:
1. **Download MongoDB Community Server**:
   ```bash
   # Visit: https://www.mongodb.com/try/download/community
   # Download Windows MSI installer
   ```

2. **Install using Chocolatey** (if you have it):
   ```bash
   choco install mongodb
   ```

3. **Start MongoDB**:
   ```bash
   # Method 1: As Windows Service (automatic)
   net start MongoDB
   
   # Method 2: Manual start
   mongod --dbpath "C:\data\db"
   ```

4. **Test Connection**:
   ```bash
   # Connect to MongoDB shell
   mongosh
   # or older versions:
   mongo
   ```

#### Enable MongoDB in your project:
```javascript
// In index.js, uncomment these lines:
const { connectMongoDB, mongoOperations } = require('./database/mongodb');

// In the initializeDatabase function:
await connectMongoDB();

// In API routes, uncomment:
const users = await mongoOperations.getAllUsers();
```

### Option 2: PostgreSQL Installation

#### Windows:
1. **Download PostgreSQL**:
   ```bash
   # Visit: https://www.postgresql.org/download/windows/
   # Download and run the installer
   ```

2. **Install using Chocolatey**:
   ```bash
   choco install postgresql
   ```

3. **Start PostgreSQL Service**:
   ```bash
   net start postgresql-x64-13  # Version may vary
   ```

4. **Create Database**:
   ```bash
   # Connect as postgres user
   psql -U postgres
   
   # Create your database
   CREATE DATABASE fullstack_dev_setup;
   
   # Create a user (optional)
   CREATE USER myuser WITH PASSWORD 'mypassword';
   GRANT ALL PRIVILEGES ON DATABASE fullstack_dev_setup TO myuser;
   ```

#### Enable PostgreSQL in your project:
```javascript
// In index.js, uncomment these lines:
const { connectPostgreSQL, pgOperations } = require('./database/postgresql');

// In the initializeDatabase function:
await connectPostgreSQL();

// In API routes, uncomment:
const users = await pgOperations.getAllUsers();
```

### Option 3: MySQL Installation

#### Windows:
1. **Download MySQL**:
   ```bash
   # Visit: https://dev.mysql.com/downloads/installer/
   # Download MySQL Installer for Windows
   ```

2. **Install using Chocolatey**:
   ```bash
   choco install mysql
   ```

3. **Start MySQL Service**:
   ```bash
   net start mysql80  # Version may vary
   ```

4. **Secure Installation and Create Database**:
   ```bash
   # Connect to MySQL
   mysql -u root -p
   
   # Create database
   CREATE DATABASE fullstack_dev_setup;
   
   # Create user (optional)
   CREATE USER 'myuser'@'localhost' IDENTIFIED BY 'mypassword';
   GRANT ALL PRIVILEGES ON fullstack_dev_setup.* TO 'myuser'@'localhost';
   FLUSH PRIVILEGES;
   ```

#### Enable MySQL in your project:
```javascript
// In index.js, uncomment these lines:
const { connectMySQL, mysqlOperations } = require('./database/mysql');

// In the initializeDatabase function:
await connectMySQL();

// In API routes, uncomment:
const users = await mysqlOperations.getAllUsers();
```

## 🚀 Quick Database Setup Commands

### For MongoDB (Local):
```bash
# Create data directory
mkdir C:\data\db

# Start MongoDB
mongod --dbpath "C:\data\db"

# In another terminal, connect
mongosh
```

### For PostgreSQL:
```bash
# Connect to PostgreSQL
psql -U postgres -d fullstack_dev_setup

# Test your connection
\dt  # List tables
```

### For MySQL:
```bash
# Connect to MySQL
mysql -u root -p -D fullstack_dev_setup

# Test your connection
SHOW TABLES;
```

## 🐳 Alternative: Docker Setup (Recommended for Development)

If you prefer Docker, you can run databases in containers:

### MongoDB with Docker:
```bash
docker run -d --name mongodb -p 27017:27017 mongo:latest
```

### PostgreSQL with Docker:
```bash
docker run -d --name postgres -e POSTGRES_PASSWORD=password -e POSTGRES_DB=fullstack_dev_setup -p 5432:5432 postgres:latest
```

### MySQL with Docker:
```bash
docker run -d --name mysql -e MYSQL_ROOT_PASSWORD=password -e MYSQL_DATABASE=fullstack_dev_setup -p 3306:3306 mysql:latest
```

## 🔧 Environment Configuration

After installing your chosen database, update the `.env` file with your connection details:

```env
# For MongoDB
MONGODB_URI=mongodb://localhost:27017/fullstack-dev-setup

# For PostgreSQL
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=fullstack_dev_setup
PG_USER=your_username
PG_PASSWORD=your_password

# For MySQL
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_DATABASE=fullstack_dev_setup
MYSQL_USER=your_username
MYSQL_PASSWORD=your_password
```

## 🧪 Testing Your Database Connection

1. **Start your chosen database server**
2. **Update the `.env` file** with correct credentials
3. **Uncomment the database code** in `index.js`
4. **Restart your server**:
   ```bash
   node index.js
   ```
5. **Test the API endpoints**:
   ```bash
   # Get all users
   curl http://localhost:3000/api/users
   
   # Create a user
   curl -X POST http://localhost:3000/api/users \
     -H "Content-Type: application/json" \
     -d '{"name":"John Doe","email":"john@example.com","age":30}'
   ```

## 📚 Database Management Tools

### GUI Tools for easier database management:

#### MongoDB:
- MongoDB Compass (Official GUI)
- Robo 3T (Free)

#### PostgreSQL:
- pgAdmin (Free, web-based)
- DBeaver (Free, cross-platform)

#### MySQL:
- MySQL Workbench (Official GUI)
- phpMyAdmin (Web-based)
- DBeaver (Free, cross-platform)

## 🎯 Next Steps

1. Choose one database to start with
2. Install and configure it
3. Update your `.env` file
4. Uncomment the relevant code in `index.js`
5. Test your API endpoints
6. Build your first full-stack application!

Remember: You can always add more databases later as your project grows!
