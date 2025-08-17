const { gql } = require('graphql-tag');

const typeDefs = gql`
  # Custom Scalar Types
  scalar DateTime
  scalar JSON

  # Common Types
  type PaginationInfo {
    currentPage: Int!
    totalPages: Int!
    totalItems: Int!
    hasNext: Boolean!
    hasPrev: Boolean!
    limit: Int!
  }

  # User Types
  type User {
    id: ID!
    name: String!
    email: String!
    role: UserRole!
    age: Int
    isActive: Boolean!
    profileImage: String
    createdAt: DateTime!
    updatedAt: DateTime!
    # Computed fields
    fullProfile: UserProfile!
    recentActivity: [Activity!]!
  }

  type UserProfile {
    user: User!
    totalLogins: Int!
    lastLogin: DateTime
    preferences: JSON
    stats: UserStats!
  }

  type UserStats {
    totalUsers: Int!
    roleDistribution: JSON!
    averageAge: Float!
    activeUsers: Int!
    newUsersThisMonth: Int!
  }

  enum UserRole {
    ADMIN
    USER
    MANAGER
    GUEST
  }

  # Product Types
  type Product {
    id: ID!
    name: String!
    description: String!
    price: Float!
    category: String!
    stock: Int!
    isActive: Boolean!
    imageUrl: String
    tags: [String!]!
    createdAt: DateTime!
    updatedAt: DateTime!
    # Computed fields
    formattedPrice: String!
    stockStatus: StockStatus!
    relatedProducts: [Product!]!
  }

  type ProductStats {
    totalProducts: Int!
    activeProducts: Int!
    totalInventoryValue: Float!
    averagePrice: Float!
    categoryDistribution: JSON!
    lowStockAlerts: Int!
    topCategories: [CategoryInfo!]!
  }

  type CategoryInfo {
    name: String!
    count: Int!
    totalValue: Float!
  }

  enum StockStatus {
    IN_STOCK
    LOW_STOCK
    OUT_OF_STOCK
  }

  # Activity Types
  type Activity {
    id: ID!
    userId: ID!
    action: String!
    entity: String!
    entityId: ID
    metadata: JSON
    timestamp: DateTime!
  }

  # Real-time Update Types
  type DataUpdate {
    type: UpdateType!
    action: UpdateAction!
    entity: JSON!
    timestamp: DateTime!
    updatedBy: String!
  }

  enum UpdateType {
    USER
    PRODUCT
    ACTIVITY
  }

  enum UpdateAction {
    CREATE
    UPDATE
    DELETE
  }

  # Input Types for Mutations
  input UserInput {
    name: String!
    email: String!
    role: UserRole!
    age: Int
    isActive: Boolean = true
  }

  input UserUpdateInput {
    name: String
    email: String
    role: UserRole
    age: Int
    isActive: Boolean
  }

  input ProductInput {
    name: String!
    description: String!
    price: Float!
    category: String!
    stock: Int!
    isActive: Boolean = true
    imageUrl: String
    tags: [String!] = []
  }

  input ProductUpdateInput {
    name: String
    description: String
    price: Float
    category: String
    stock: Int
    isActive: Boolean
    imageUrl: String
    tags: [String!]
  }

  # Filter and Sort Inputs
  input UserFilter {
    role: UserRole
    isActive: Boolean
    search: String
    ageMin: Int
    ageMax: Int
  }

  input ProductFilter {
    category: String
    isActive: Boolean
    search: String
    priceMin: Float
    priceMax: Float
    stockMin: Int
    stockMax: Int
    tags: [String!]
  }

  input SortInput {
    field: String!
    order: SortOrder = ASC
  }

  enum SortOrder {
    ASC
    DESC
  }

  input PaginationInput {
    page: Int = 1
    limit: Int = 10
  }

  # Response Types
  type UserConnection {
    users: [User!]!
    pagination: PaginationInfo!
    totalCount: Int!
  }

  type ProductConnection {
    products: [Product!]!
    pagination: PaginationInfo!
    totalCount: Int!
  }

  type MutationResponse {
    success: Boolean!
    message: String!
    data: JSON
  }

  # Queries
  type Query {
    # User Queries
    users(
      filter: UserFilter
      sort: SortInput
      pagination: PaginationInput
    ): UserConnection!
    
    user(id: ID!): User
    
    userStats: UserStats!
    
    userActivity(userId: ID!, limit: Int = 10): [Activity!]!

    # Product Queries
    products(
      filter: ProductFilter
      sort: SortInput
      pagination: PaginationInput
    ): ProductConnection!
    
    product(id: ID!): Product
    
    productStats: ProductStats!
    
    productCategories: [String!]!
    
    searchProducts(query: String!, limit: Int = 10): [Product!]!

    # Real-time Data
    liveUserCount: Int!
    liveProductCount: Int!
    systemHealth: JSON!

    # Advanced Queries
    dashboard: DashboardData!
    analyticsReport(dateRange: DateRangeInput): AnalyticsReport!
  }

  # Mutations
  type Mutations {
    # User Mutations
    createUser(input: UserInput!): User!
    updateUser(id: ID!, input: UserUpdateInput!): User!
    deleteUser(id: ID!): MutationResponse!
    bulkCreateUsers(inputs: [UserInput!]!): [User!]!
    bulkUpdateUsers(updates: [BulkUserUpdate!]!): [User!]!

    # Product Mutations
    createProduct(input: ProductInput!): Product!
    updateProduct(id: ID!, input: ProductUpdateInput!): Product!
    deleteProduct(id: ID!): MutationResponse!
    bulkCreateProducts(inputs: [ProductInput!]!): [Product!]!
    updateProductStock(id: ID!, stock: Int!): Product!

    # Utility Mutations
    resetData: MutationResponse!
    initializeDemoData: MutationResponse!
  }

  # Subscriptions for Real-time Updates
  type Subscription {
    userUpdated: DataUpdate!
    productUpdated: DataUpdate!
    activityAdded: Activity!
    statsUpdated: JSON!
    systemNotification: JSON!
  }

  # Additional Types for Advanced Features
  type DashboardData {
    userStats: UserStats!
    productStats: ProductStats!
    recentActivity: [Activity!]!
    systemHealth: JSON!
    alerts: [Alert!]!
  }

  type Alert {
    id: ID!
    type: AlertType!
    title: String!
    message: String!
    severity: AlertSeverity!
    timestamp: DateTime!
  }

  enum AlertType {
    LOW_STOCK
    USER_ACTIVITY
    SYSTEM_ERROR
    PERFORMANCE
  }

  enum AlertSeverity {
    LOW
    MEDIUM
    HIGH
    CRITICAL
  }

  type AnalyticsReport {
    dateRange: DateRange!
    userMetrics: UserMetrics!
    productMetrics: ProductMetrics!
    performanceMetrics: PerformanceMetrics!
  }

  type DateRange {
    start: DateTime!
    end: DateTime!
  }

  input DateRangeInput {
    start: DateTime!
    end: DateTime!
  }

  type UserMetrics {
    totalUsers: Int!
    newUsers: Int!
    activeUsers: Int!
    userGrowthRate: Float!
  }

  type ProductMetrics {
    totalProducts: Int!
    newProducts: Int!
    totalSales: Float!
    topProducts: [Product!]!
  }

  type PerformanceMetrics {
    avgResponseTime: Float!
    totalRequests: Int!
    errorRate: Float!
    uptime: Float!
  }

  input BulkUserUpdate {
    id: ID!
    input: UserUpdateInput!
  }
`;

module.exports = typeDefs;
