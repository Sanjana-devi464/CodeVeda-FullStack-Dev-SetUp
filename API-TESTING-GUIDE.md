# 🚀 REST API Testing Guide

## 🌐 API Endpoints Overview

Your REST API is now running at: **http://localhost:3000**

### 📚 Documentation
- **API Docs**: http://localhost:3000
- **Health Check**: http://localhost:3000/api/health

## 👥 Users API (CRUD Operations)

### 1. Get All Users
```bash
# PowerShell
Invoke-RestMethod -Uri "http://localhost:3000/api/users" -Method GET

# With pagination and filters
Invoke-RestMethod -Uri "http://localhost:3000/api/users?page=1&limit=5&role=user&search=john" -Method GET
```

### 2. Get User by ID
```bash
# PowerShell
Invoke-RestMethod -Uri "http://localhost:3000/api/users/1" -Method GET
```

### 3. Create New User
```bash
# PowerShell
$newUser = @{
    name = "Bob Wilson"
    email = "bob@example.com"
    age = 35
    role = "user"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/users" -Method POST -Body $newUser -ContentType "application/json"
```

### 4. Update User
```bash
# PowerShell
$updateUser = @{
    name = "Bob Wilson Updated"
    age = 36
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/users/1" -Method PUT -Body $updateUser -ContentType "application/json"
```

### 5. Delete User
```bash
# PowerShell
Invoke-RestMethod -Uri "http://localhost:3000/api/users/1" -Method DELETE
```

## 📦 Products API (CRUD Operations)

### 1. Get All Products
```bash
# PowerShell
Invoke-RestMethod -Uri "http://localhost:3000/api/products" -Method GET

# With filters
Invoke-RestMethod -Uri "http://localhost:3000/api/products?category=Electronics&minPrice=100&maxPrice=1000&search=laptop" -Method GET
```

### 2. Get Product by ID
```bash
# PowerShell
Invoke-RestMethod -Uri "http://localhost:3000/api/products/1" -Method GET
```

### 3. Create New Product
```bash
# PowerShell
$newProduct = @{
    name = "Wireless Mouse"
    description = "Ergonomic wireless mouse for productivity"
    price = 29.99
    category = "Electronics"
    stock = 75
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/products" -Method POST -Body $newProduct -ContentType "application/json"
```

### 4. Update Product
```bash
# PowerShell
$updateProduct = @{
    price = 24.99
    stock = 100
    isActive = $true
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/products/1" -Method PUT -Body $updateProduct -ContentType "application/json"
```

### 5. Delete Product
```bash
# PowerShell
Invoke-RestMethod -Uri "http://localhost:3000/api/products/1" -Method DELETE
```

## 🧪 Complete Test Scenarios

### Test Scenario 1: User Management Workflow
```bash
# 1. Get all users
$users = Invoke-RestMethod -Uri "http://localhost:3000/api/users" -Method GET
Write-Host "Total Users: $($users.pagination.totalUsers)"

# 2. Create a new user
$newUser = @{
    name = "Test User"
    email = "test@example.com"
    age = 25
    role = "user"
} | ConvertTo-Json

$createdUser = Invoke-RestMethod -Uri "http://localhost:3000/api/users" -Method POST -Body $newUser -ContentType "application/json"
Write-Host "Created User ID: $($createdUser.data.id)"

# 3. Update the user
$updateData = @{
    name = "Updated Test User"
    age = 26
} | ConvertTo-Json

$updatedUser = Invoke-RestMethod -Uri "http://localhost:3000/api/users/$($createdUser.data.id)" -Method PUT -Body $updateData -ContentType "application/json"
Write-Host "Updated User: $($updatedUser.data.name)"

# 4. Get the specific user
$specificUser = Invoke-RestMethod -Uri "http://localhost:3000/api/users/$($createdUser.data.id)" -Method GET
Write-Host "Retrieved User: $($specificUser.data.name)"

# 5. Delete the user
$deletedUser = Invoke-RestMethod -Uri "http://localhost:3000/api/users/$($createdUser.data.id)" -Method DELETE
Write-Host "Deleted User: $($deletedUser.data.name)"
```

### Test Scenario 2: Product Management Workflow
```bash
# 1. Get all products
$products = Invoke-RestMethod -Uri "http://localhost:3000/api/products" -Method GET
Write-Host "Total Products: $($products.pagination.totalProducts)"

# 2. Create a new product
$newProduct = @{
    name = "Test Product"
    description = "This is a test product for demonstration"
    price = 19.99
    category = "Test Category"
    stock = 50
} | ConvertTo-Json

$createdProduct = Invoke-RestMethod -Uri "http://localhost:3000/api/products" -Method POST -Body $newProduct -ContentType "application/json"
Write-Host "Created Product ID: $($createdProduct.data.id)"

# 3. Update the product
$updateData = @{
    price = 24.99
    stock = 75
} | ConvertTo-Json

$updatedProduct = Invoke-RestMethod -Uri "http://localhost:3000/api/products/$($createdProduct.data.id)" -Method PUT -Body $updateData -ContentType "application/json"
Write-Host "Updated Product Price: $($updatedProduct.data.price)"

# 4. Get the specific product
$specificProduct = Invoke-RestMethod -Uri "http://localhost:3000/api/products/$($createdProduct.data.id)" -Method GET
Write-Host "Retrieved Product: $($specificProduct.data.name)"

# 5. Delete the product
$deletedProduct = Invoke-RestMethod -Uri "http://localhost:3000/api/products/$($createdProduct.data.id)" -Method DELETE
Write-Host "Deleted Product: $($deletedProduct.data.name)"
```

## 🔍 Advanced Testing

### Search and Filter Testing
```bash
# Search users
Invoke-RestMethod -Uri "http://localhost:3000/api/users?search=john" -Method GET

# Filter users by role
Invoke-RestMethod -Uri "http://localhost:3000/api/users?role=admin" -Method GET

# Search products
Invoke-RestMethod -Uri "http://localhost:3000/api/products?search=laptop" -Method GET

# Filter products by category and price
Invoke-RestMethod -Uri "http://localhost:3000/api/products?category=Electronics&minPrice=50&maxPrice=500" -Method GET
```

### Pagination Testing
```bash
# Get first page with 2 users
Invoke-RestMethod -Uri "http://localhost:3000/api/users?page=1&limit=2" -Method GET

# Get second page
Invoke-RestMethod -Uri "http://localhost:3000/api/users?page=2&limit=2" -Method GET
```

### Validation Testing
```bash
# Try to create user with invalid data
$invalidUser = @{
    name = "A"  # Too short
    email = "invalid-email"  # Invalid format
    age = -5  # Invalid age
} | ConvertTo-Json

try {
    Invoke-RestMethod -Uri "http://localhost:3000/api/users" -Method POST -Body $invalidUser -ContentType "application/json"
} catch {
    Write-Host "Validation Error (Expected): $($_.Exception.Message)"
}
```

## 📊 Response Format

All API responses follow this consistent format:

### Success Response
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { /* response data */ },
  "pagination": { /* pagination info for list endpoints */ }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message",
  "errors": [ /* validation errors array */ ]
}
```

## 🛠️ API Features

✅ **Complete CRUD Operations** for Users and Products  
✅ **Data Validation** with detailed error messages  
✅ **Search and Filtering** capabilities  
✅ **Pagination** for large datasets  
✅ **Security Headers** with Helmet.js  
✅ **CORS Support** for cross-origin requests  
✅ **Request Logging** with Morgan  
✅ **Error Handling** with proper HTTP status codes  
✅ **Consistent Response Format** across all endpoints  

## 🚀 Next Steps

1. **Add Authentication**: Implement JWT-based authentication
2. **Database Integration**: Connect to MongoDB, PostgreSQL, or MySQL
3. **API Documentation**: Add Swagger/OpenAPI documentation
4. **Rate Limiting**: Add request rate limiting
5. **File Upload**: Add image/file upload capabilities
6. **Testing Suite**: Add comprehensive unit and integration tests
7. **Deployment**: Deploy to cloud platforms (Heroku, AWS, etc.)

Your REST API is production-ready and follows industry best practices! 🎉
