# Full-Stack Development Environment Setup

This project demonstrates a complete full-stack development environment setup with **authentication system**, **GraphQL API**, **database integration**, and **dedicated login page**.

## 🛠️ Tools & Technologies

- **Node.js** v22.15.1 with Express.js
- **React** with TypeScript (Frontend)
- **npm** v11.3.0 / **Yarn** v1.22.22
- **Git** v2.48.1
- **VS Code** (IDE)
- **JWT Authentication** with bcrypt
- **GraphQL** with Apollo Server v4
- **WebSocket** for real-time features
- **Database Support**: MongoDB, PostgreSQL, MySQL
- **Thunder Client** for API testing

## 🎯 Key Features

✅ **Dedicated Login Page** - Beautiful glassmorphic design  
✅ **JWT Authentication** - Secure token-based auth with role-based access  
✅ **User Registration** - Complete signup flow  
✅ **Protected Routes** - Role-based access control  
✅ **GraphQL API** - Alternative to REST with subscriptions  
✅ **Real-time Updates** - WebSocket support  
✅ **Database Integration** - Support for multiple databases  
✅ **API Testing** - Thunder Client collection included  
✅ **Performance Monitoring** - Built-in performance tracking  
✅ **Responsive Design** - Works on all devices  

### 🔗 **Quick Access URLs:**
- **Main App**: http://localhost:3001
- **Login Page**: http://localhost:3001/login  
- **Dashboard**: http://localhost:3001/dashboard (requires auth)
- **Backend API**: http://localhost:3000
- **GraphQL Playground**: http://localhost:3000/graphql/playground
- **Health Check**: http://localhost:3000/api/health

## 🚀 Quick Start

### Prerequisites
- Node.js v16+ installed
- Git installed
- VS Code (recommended)

### Installation & Setup:

#### Using npm:
```bash
# Clone and install dependencies
git clone <repository-url>
cd fullstack-dev-setup
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..

# Start the application
npm start
```

#### Using Yarn:
```bash
# Clone and install dependencies
git clone <repository-url>
cd fullstack-dev-setup
yarn install

# Install frontend dependencies
cd frontend
yarn install
cd ..

# Start the application
yarn start
```

### Alternative Quick Start Commands:
```bash
# Backend only
node index.js

# Frontend only (separate terminal)
cd frontend
npm start  # or yarn start
```

## 🗄️ Database Setup

The application supports multiple database options:

### MongoDB (Recommended)
```bash
# Install MongoDB Community Server
# Windows: Download from https://www.mongodb.com/try/download/community

# Start MongoDB service
net start MongoDB

# Test connection
mongosh  # or mongo for older versions
```

### PostgreSQL
```bash
# Install PostgreSQL
# Windows: Download from https://www.postgresql.org/download/windows/

# Create database
createdb fullstack_dev

# Connect
psql -U postgres -d fullstack_dev
```

### MySQL
```bash
# Install MySQL
# Windows: Download from https://dev.mysql.com/downloads/mysql/

# Create database
mysql -u root -p
CREATE DATABASE fullstack_dev;
```

### Environment Configuration
Create a `.env` file in the root directory:
```bash
# Database Configuration
DATABASE_TYPE=mongodb  # or postgresql, mysql
MONGODB_URI=mongodb://localhost:27017/fullstack_dev
POSTGRES_URI=postgresql://username:password@localhost:5432/fullstack_dev
MYSQL_URI=mysql://username:password@localhost:3306/fullstack_dev

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=7d

# Server Configuration
PORT=3000
NODE_ENV=development
```

## 📂 Project Structure
```
fullstack-dev-setup/
├── 📁 Root Configuration
│   ├── package.json                    # Project dependencies & scripts
│   ├── index.js                        # Main Express server
│   ├── .env                           # Environment variables
│   └── README.md                      # This comprehensive guide
│
├── 📁 frontend/                       # React TypeScript Frontend
│   ├── package.json                  # Frontend dependencies
│   ├── tsconfig.json                 # TypeScript configuration
│   ├── src/
│   │   ├── 📁 pages/
│   │   │   ├── LoginPage.tsx          # 🚪 Dedicated login page
│   │   │   ├── LoginPage.css          # Login page styles
│   │   │   ├── DashboardPage.tsx      # 📊 Main dashboard
│   │   │   └── DashboardPage.css      # Dashboard styles
│   │   ├── 📁 components/             # 🧩 Reusable UI components
│   │   │   ├── Auth/                  # Authentication components
│   │   │   ├── Users/                 # User management
│   │   │   ├── Products/              # Product management
│   │   │   ├── Navigation/            # Navigation components
│   │   │   └── Toast/                 # Notification system
│   │   ├── 📁 context/                # 🔄 React Context
│   │   │   ├── AuthContext.tsx        # Authentication state
│   │   │   ├── AppContext.tsx         # Application state
│   │   │   └── WebSocketContext.tsx   # Real-time connections
│   │   ├── 📁 services/               # 🌐 API services
│   │   │   ├── apiService.ts          # REST API client
│   │   │   ├── graphqlClient.ts       # GraphQL client
│   │   │   └── webSocketService.ts    # WebSocket client
│   │   ├── 📁 hooks/                  # 🎣 Custom React hooks
│   │   │   ├── useGraphQL.ts          # GraphQL operations
│   │   │   ├── useRealTimeData.ts     # Real-time data sync
│   │   │   └── usePerformanceMonitor.ts # Performance tracking
│   │   └── App.tsx                    # Main app with routing
│   └── build/                         # Production build output
│
├── 📁 routes/                         # 🛣️ Express API routes
│   ├── auth.js                        # 🔐 Authentication endpoints
│   ├── users.js                       # 👥 User CRUD operations
│   └── products.js                    # 📦 Product CRUD operations
│
├── 📁 middleware/                     # 🛡️ Express middleware
│   ├── auth.js                        # JWT authentication
│   ├── advancedAuth.js               # Role-based authorization
│   ├── validation.js                 # Input validation
│   ├── errorHandler.js               # Error handling
│   └── performance.js                # Performance monitoring
│
├── 📁 models/                         # 🗄️ Database models
│   ├── database.js                   # Database abstraction layer
│   ├── index.js                      # Model exports
│   └── initDemoUsers.js              # Demo data initialization
│
├── 📁 database/                       # 💾 Database configurations
│   ├── mongodb.js                    # MongoDB connection
│   └── optional/
│       ├── mysql.js                  # MySQL connection
│       ├── postgresql.js             # PostgreSQL connection
│       └── README.md                 # Database setup guide
│
├── 📁 graphql/                        # 🚀 GraphQL implementation
│   ├── server.js                     # Apollo Server setup
│   ├── schemas/                      # GraphQL schemas
│   ├── resolvers/                    # Query/Mutation resolvers
│   └── dataloaders/                  # Performance optimization
│
├── 📁 scripts/                        # 🔧 Utility scripts
│   ├── init-database.js              # Database initialization
│   └── init-full-database.js         # Full demo data setup
│
├── 📁 public/                         # 🌐 Static files
│   ├── index.html                    # Landing page
│   ├── styles.css                    # Global styles
│   └── script.js                     # Client-side scripts
│
└── 📁 Testing & Documentation
    ├── thunder-client-collection.json # 🌩️ API test collection
    └── .vscode/                      # VS Code configuration
```

## 🌐 API Endpoints

### 🖥️ **Frontend Routes**
- `http://localhost:3001/` - Main application (redirects based on auth status)
- `http://localhost:3001/login` - 🚪 **Dedicated Login Page**
- `http://localhost:3001/dashboard` - 📊 **Protected Dashboard** (requires authentication)

### 🔧 **Backend Health & Info**
- `GET http://localhost:3000/` - Welcome message with environment info
- `GET http://localhost:3000/api/health` - Health check endpoint

### 🔐 **Authentication API**
```bash
# Register new user
POST http://localhost:3000/api/auth/register
Content-Type: application/json
{
  "name": "Sanjana Devi",
  "email": "sanjanadevi@example.com",
  "password": "password123",
  "age": 21
}

# Login user
POST http://localhost:3000/api/auth/login
Content-Type: application/json
{
  "email": "sanjanadevi@example.com",
  "password": "password123"
}

# Get current user (requires authentication)
GET http://localhost:3000/api/auth/me
Authorization: Bearer <jwt-token>

# Change password
PUT http://localhost:3000/api/auth/change-password
Authorization: Bearer <jwt-token>
Content-Type: application/json
{
  "oldPassword": "password123",
  "newPassword": "newpassword456"
}
```

### 👥 **Users API** (CRUD Operations)
```bash
# Get all users (with pagination & filtering)
GET http://localhost:3000/api/users?page=1&limit=10&role=user&search=john

# Get user by ID
GET http://localhost:3000/api/users/:id

# Create new user
POST http://localhost:3000/api/users
Content-Type: application/json
{
  "name": "Sanjana Devi",
  "email": "sanjana@example.com",
  "age": 21,
  "role": "user"
}

# Update user
PUT http://localhost:3000/api/users/:id
Content-Type: application/json
{
  "name": "Sanjana Updated",
  "age": 21
}

# Delete user
DELETE http://localhost:3000/api/users/:id
```

### 📦 **Products API** (CRUD Operations)
```bash
# Get all products (with filtering)
GET http://localhost:3000/api/products?category=Electronics&minPrice=50&maxPrice=500

# Get product by ID
GET http://localhost:3000/api/products/:id

# Create new product
POST http://localhost:3000/api/products
Content-Type: application/json
{
  "name": "Wireless Mouse",
  "description": "Ergonomic wireless mouse",
  "price": 29.99,
  "category": "Electronics",
  "stock": 100
}

# Update product
PUT http://localhost:3000/api/products/:id
Content-Type: application/json
{
  "price": 24.99,
  "stock": 150
}

# Delete product
DELETE http://localhost:3000/api/products/:id
```

## 🚀 GraphQL API

### GraphQL Endpoint
```
POST http://localhost:3000/graphql
```

### Development Playground
```
GET http://localhost:3000/graphql/playground
```

### WebSocket Subscriptions
```
ws://localhost:3000/graphql/subscriptions
```

### Sample GraphQL Queries

#### Get Users with Filtering
```graphql
query GetUsers($filter: UserFilter, $page: Int, $limit: Int) {
  users(filter: $filter, page: $page, limit: $limit) {
    users {
      id
      name
      email
      role
      isActive
      createdAt
    }
    total
    page
    pages
  }
}
```

#### Create Product
```graphql
mutation CreateProduct($input: ProductInput!) {
  createProduct(input: $input) {
    id
    name
    description
    price
    category
    stock
    isActive
  }
}
```

#### Real-time User Updates
```graphql
subscription UserUpdates {
  userUpdated {
    id
    name
    email
    action  # CREATED, UPDATED, DELETED
  }
}
```

## 🧪 API Testing with Thunder Client

The project includes a comprehensive Thunder Client collection for API testing:

### Import Collection
1. Open Thunder Client in VS Code
2. Click Collections → Menu → Import
3. Select `thunder-client-collection.json` from project root

### Test Categories
- **Health Checks** - Server status verification
- **Authentication** - Login, register, password change
- **Users API** - Complete CRUD operations
- **Products API** - Complete CRUD operations
- **GraphQL** - Query and mutation examples

### PowerShell Testing Examples
```powershell
# Test user registration
$newUser = @{
    name = "Test User"
    email = "test@example.com"
    password = "password123"
    age = 25
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/auth/register" -Method POST -Body $newUser -ContentType "application/json"

# Test login
$credentials = @{
    email = "test@example.com"
    password = "password123"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" -Method POST -Body $credentials -ContentType "application/json"
$token = $response.token

# Test authenticated request
$headers = @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Uri "http://localhost:3000/api/auth/me" -Method GET -Headers $headers
```

## 🛡️ Security Features

### Authentication & Authorization
- **JWT Tokens** with 7-day expiration
- **Password Hashing** using bcrypt (12 rounds)
- **Role-based Access Control** (admin/user roles)
- **Rate Limiting** on authentication endpoints
- **Input Validation** and sanitization
- **Environment-based Secrets**

### Security Best Practices
- Secure HTTP headers
- CORS configuration
- Error handling without sensitive data leakage
- SQL injection prevention
- XSS protection

## ⚡ Performance Features

### Backend Optimizations
- **DataLoader** for GraphQL N+1 query prevention
- **Query Complexity Analysis** and depth limiting
- **Caching** for frequently accessed data
- **Connection Pooling** for database connections
- **Performance Monitoring** middleware

### Frontend Optimizations
- **React Performance Hooks** for monitoring
- **Intelligent Caching** for API responses
- **Lazy Loading** for components
- **WebSocket Connection Management**
- **Real-time Data Synchronization**

## 🔄 Real-time Features

### WebSocket Integration
- Real-time user updates
- Live product inventory changes
- Real-time notifications
- Performance metrics streaming

### GraphQL Subscriptions
- User creation/updates/deletion
- Product stock changes
- System notifications
- Custom event subscriptions

## � Development Workflow

### Starting the Application
```bash
# Option 1: Start both frontend and backend together
npm start

# Option 2: Start individually
# Terminal 1 (Backend)
node index.js

# Terminal 2 (Frontend)
cd frontend
npm start
```

### Development Commands
```bash
# Install new dependency
npm install <package-name>

# Install dev dependency
npm install -D <package-name>

# Update dependencies
npm update

# Run tests (if available)
npm test

# Build for production
npm run build
```

## �📚 Essential Git Commands

```bash
# Check status
git status

# Add files to staging
git add .

# Commit changes
git commit -m "Your commit message"

# View commit history
git log --oneline

# Create new branch
git checkout -b feature-name

# Switch branches
git checkout main

# Push to remote repository
git push origin main

# Pull latest changes
git pull origin main

# Merge branch
git merge feature-name
```

## 🔧 Package Manager Commands

### npm commands:
```bash
npm install <package>      # Install package
npm install -g <package>   # Install globally
npm list                   # List installed packages
npm outdated              # Check for updates
npm audit                 # Security audit
npm audit fix             # Fix security issues
```

### Yarn commands:
```bash
yarn add <package>        # Install package
yarn global add <package> # Install globally
yarn list                 # List installed packages
yarn outdated            # Check for updates
yarn audit               # Security audit
```

## 🐛 Troubleshooting

### Common Issues & Solutions

#### Port Already in Use
```bash
# Find process using port 3000
netstat -ano | findstr :3000

# Kill process (Windows)
taskkill /PID <process-id> /F

# Or use different port
PORT=3001 npm start
```

#### Database Connection Issues
```bash
# Check if database service is running
# MongoDB
net start MongoDB

# PostgreSQL
net start postgresql-x64-13

# MySQL
net start MySQL80
```

#### Frontend Build Issues
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rmdir /s node_modules
del package-lock.json
npm install

# For frontend specifically
cd frontend
rmdir /s node_modules
del package-lock.json
npm install
```

#### Permission Issues
```bash
# Run as administrator or use
npm config set unsafe-perm true
```

### Environment Variables
Make sure your `.env` file is properly configured:
```bash
# Required environment variables
NODE_ENV=development
PORT=3000
JWT_SECRET=your-secret-key-here
DATABASE_TYPE=mongodb
MONGODB_URI=mongodb://localhost:27017/fullstack_dev
```

## 📊 Project Statistics

### Backend Features
- ✅ Express.js server with middleware
- ✅ JWT authentication system
- ✅ RESTful API endpoints
- ✅ GraphQL API with subscriptions
- ✅ WebSocket real-time features
- ✅ Database abstraction layer
- ✅ Performance monitoring
- ✅ Error handling
- ✅ Input validation
- ✅ Rate limiting

### Frontend Features
- ✅ React with TypeScript
- ✅ Context API for state management
- ✅ Custom hooks for API calls
- ✅ Responsive design
- ✅ Authentication flow
- ✅ Real-time updates
- ✅ Performance monitoring
- ✅ Toast notifications
- ✅ Form validation
- ✅ Router protection

### Development Tools
- ✅ VS Code configuration
- ✅ Thunder Client API testing
- ✅ Git version control
- ✅ Environment configuration
- ✅ Development scripts
- ✅ Database initialization
- ✅ Demo data setup

## 🎯 Next Steps

### Recommended Enhancements
1. **Add Unit Tests** - Jest and React Testing Library
2. **Implement CI/CD** - GitHub Actions or Azure DevOps
3. **Add Docker Support** - Containerization for deployment
4. **Enhance Security** - HTTPS, helmet.js, security headers
5. **Add Email Service** - Password reset, verification emails
6. **Implement File Upload** - Multer for image/document handling
7. **Add Logging** - Winston for structured logging
8. **Performance Optimization** - Redis caching, CDN
9. **Monitoring & Analytics** - Application insights, metrics
10. **Documentation** - API documentation with Swagger

### Learning Resources
- [Express.js Documentation](https://expressjs.com/)
- [React Documentation](https://reactjs.org/docs/)
- [GraphQL Documentation](https://graphql.org/learn/)
- [JWT.io](https://jwt.io/) - JWT token debugging
- [MongoDB University](https://university.mongodb.com/)
- [PostgreSQL Tutorial](https://www.postgresqltutorial.com/)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 👨‍💻 Author

**CodeVeda Full-Stack Development Environment**

A comprehensive development setup demonstrating modern full-stack web development best practices with React, Node.js, GraphQL, and authentication systems.

---

### 🎉 Congratulations!

You now have a fully functional full-stack development environment with:
- ✅ Complete authentication system
- ✅ RESTful and GraphQL APIs
- ✅ Real-time features
- ✅ Database integration
- ✅ Modern React frontend
- ✅ Comprehensive testing setup
- ✅ Development tools and configurations

**Made with ❤️ By Sanjana Devi 🚀**
