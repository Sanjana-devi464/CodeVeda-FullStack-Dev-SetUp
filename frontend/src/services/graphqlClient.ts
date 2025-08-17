// GraphQL Client Service for efficient data fetching
export interface GraphQLResponse<T = any> {
  data?: T;
  errors?: Array<{
    message: string;
    locations?: Array<{
      line: number;
      column: number;
    }>;
    path?: string[];
    extensions?: any;
  }>;
  extensions?: any;
}

export interface GraphQLVariables {
  [key: string]: any;
}

export interface GraphQLRequestOptions {
  query: string;
  variables?: GraphQLVariables;
  operationName?: string;
}

export interface GraphQLClientConfig {
  endpoint: string;
  subscriptionEndpoint?: string;
  headers?: Record<string, string>;
  timeout?: number;
}

class GraphQLClient {
  private endpoint: string;
  private subscriptionEndpoint: string;
  private headers: Record<string, string>;
  private timeout: number;
  private subscriptions: Map<string, WebSocket> = new Map();

  constructor(config: GraphQLClientConfig) {
    this.endpoint = config.endpoint;
    this.subscriptionEndpoint = config.subscriptionEndpoint || config.endpoint.replace('http', 'ws') + '/subscriptions';
    this.headers = config.headers || {};
    this.timeout = config.timeout || 10000;
  }

  // Set authentication token
  setAuthToken(token: string) {
    this.headers['Authorization'] = `Bearer ${token}`;
  }

  // Remove authentication token
  clearAuthToken() {
    delete this.headers['Authorization'];
  }

  // Execute GraphQL query/mutation
  async request<T = any>(options: GraphQLRequestOptions): Promise<GraphQLResponse<T>> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.headers,
        },
        body: JSON.stringify(options),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
      }

      const result: GraphQLResponse<T> = await response.json();

      if (result.errors && result.errors.length > 0) {
        console.error('GraphQL Errors:', result.errors);
      }

      return result;
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Request timeout');
      }
      
      throw error;
    }
  }

  // Subscribe to GraphQL subscription
  subscribe(options: GraphQLRequestOptions, callbacks: {
    next: (data: any) => void;
    error?: (error: Error) => void;
    complete?: () => void;
  }): () => void {
    const subscriptionId = Math.random().toString(36).substring(7);
    
    try {
      const ws = new WebSocket(this.subscriptionEndpoint, 'graphql-ws');
      this.subscriptions.set(subscriptionId, ws);

      // WebSocket GraphQL subscription protocol
      ws.onopen = () => {
        // Connection init
        ws.send(JSON.stringify({
          type: 'connection_init',
          payload: {
            authorization: this.headers['Authorization'],
          },
        }));
      };

      ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        
        switch (message.type) {
          case 'connection_ack':
            // Start subscription
            ws.send(JSON.stringify({
              id: subscriptionId,
              type: 'start',
              payload: options,
            }));
            break;
            
          case 'data':
            if (message.id === subscriptionId) {
              callbacks.next(message.payload);
            }
            break;
            
          case 'error':
            if (message.id === subscriptionId) {
              callbacks.error?.(new Error(message.payload?.message || 'Subscription error'));
            }
            break;
            
          case 'complete':
            if (message.id === subscriptionId) {
              callbacks.complete?.();
              this.subscriptions.delete(subscriptionId);
              ws.close();
            }
            break;
        }
      };

      ws.onerror = (error) => {
        callbacks.error?.(new Error('WebSocket error'));
      };

      ws.onclose = () => {
        callbacks.complete?.();
        this.subscriptions.delete(subscriptionId);
      };

      // Return unsubscribe function
      return () => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            id: subscriptionId,
            type: 'stop',
          }));
        }
        this.subscriptions.delete(subscriptionId);
        ws.close();
      };
    } catch (error) {
      callbacks.error?.(error instanceof Error ? error : new Error('Unknown error'));
      return () => {};
    }
  }

  // Close all subscriptions
  closeAllSubscriptions() {
    this.subscriptions.forEach((ws) => {
      ws.close();
    });
    this.subscriptions.clear();
  }
}

// GraphQL Queries
export const QUERIES = {
  // User queries
  GET_USERS: `
    query GetUsers($filter: UserFilter, $sort: SortInput, $pagination: PaginationInput) {
      users(filter: $filter, sort: $sort, pagination: $pagination) {
        users {
          id
          name
          email
          role
          age
          isActive
          createdAt
          updatedAt
        }
        pagination {
          currentPage
          totalPages
          totalItems
          hasNext
          hasPrev
          limit
        }
        totalCount
      }
    }
  `,

  GET_USER: `
    query GetUser($id: ID!) {
      user(id: $id) {
        id
        name
        email
        role
        age
        isActive
        createdAt
        updatedAt
        fullProfile {
          totalLogins
          lastLogin
          preferences
        }
        recentActivity {
          id
          action
          entity
          timestamp
        }
      }
    }
  `,

  GET_USER_STATS: `
    query GetUserStats {
      userStats {
        totalUsers
        activeUsers
        averageAge
        newUsersThisMonth
        roleDistribution
      }
    }
  `,

  // Product queries
  GET_PRODUCTS: `
    query GetProducts($filter: ProductFilter, $sort: SortInput, $pagination: PaginationInput) {
      products(filter: $filter, sort: $sort, pagination: $pagination) {
        products {
          id
          name
          description
          price
          formattedPrice
          category
          stock
          stockStatus
          isActive
          imageUrl
          tags
          createdAt
          updatedAt
        }
        pagination {
          currentPage
          totalPages
          totalItems
          hasNext
          hasPrev
          limit
        }
        totalCount
      }
    }
  `,

  GET_PRODUCT: `
    query GetProduct($id: ID!) {
      product(id: $id) {
        id
        name
        description
        price
        formattedPrice
        category
        stock
        stockStatus
        isActive
        imageUrl
        tags
        createdAt
        updatedAt
        relatedProducts {
          id
          name
          price
          formattedPrice
          category
        }
      }
    }
  `,

  GET_PRODUCT_STATS: `
    query GetProductStats {
      productStats {
        totalProducts
        activeProducts
        totalInventoryValue
        averagePrice
        lowStockAlerts
        categoryDistribution
        topCategories {
          name
          count
          totalValue
        }
      }
    }
  `,

  GET_PRODUCT_CATEGORIES: `
    query GetProductCategories {
      productCategories
    }
  `,

  SEARCH_PRODUCTS: `
    query SearchProducts($query: String!, $limit: Int) {
      searchProducts(query: $query, limit: $limit) {
        id
        name
        description
        price
        formattedPrice
        category
        stock
        stockStatus
      }
    }
  `,

  // Dashboard queries
  GET_DASHBOARD: `
    query GetDashboard {
      dashboard {
        userStats {
          totalUsers
          activeUsers
          averageAge
          roleDistribution
        }
        productStats {
          totalProducts
          activeProducts
          totalInventoryValue
          averagePrice
          lowStockAlerts
        }
        recentActivity {
          id
          userId
          action
          entity
          timestamp
        }
        systemHealth
        alerts {
          id
          type
          title
          message
          severity
          timestamp
        }
      }
    }
  `,

  GET_ANALYTICS_REPORT: `
    query GetAnalyticsReport($dateRange: DateRangeInput!) {
      analyticsReport(dateRange: $dateRange) {
        dateRange {
          start
          end
        }
        userMetrics {
          totalUsers
          newUsers
          activeUsers
          userGrowthRate
        }
        productMetrics {
          totalProducts
          newProducts
          totalSales
          topProducts {
            id
            name
            price
            category
          }
        }
        performanceMetrics {
          avgResponseTime
          totalRequests
          errorRate
          uptime
        }
      }
    }
  `,

  // Real-time queries
  GET_LIVE_COUNTS: `
    query GetLiveCounts {
      liveUserCount
      liveProductCount
      systemHealth
    }
  `,
};

// GraphQL Mutations
export const MUTATIONS = {
  // User mutations
  CREATE_USER: `
    mutation CreateUser($input: UserInput!) {
      createUser(input: $input) {
        id
        name
        email
        role
        age
        isActive
        createdAt
        updatedAt
      }
    }
  `,

  UPDATE_USER: `
    mutation UpdateUser($id: ID!, $input: UserUpdateInput!) {
      updateUser(id: $id, input: $input) {
        id
        name
        email
        role
        age
        isActive
        updatedAt
      }
    }
  `,

  DELETE_USER: `
    mutation DeleteUser($id: ID!) {
      deleteUser(id: $id) {
        success
        message
      }
    }
  `,

  BULK_CREATE_USERS: `
    mutation BulkCreateUsers($inputs: [UserInput!]!) {
      bulkCreateUsers(inputs: $inputs) {
        id
        name
        email
        role
        createdAt
      }
    }
  `,

  // Product mutations
  CREATE_PRODUCT: `
    mutation CreateProduct($input: ProductInput!) {
      createProduct(input: $input) {
        id
        name
        description
        price
        formattedPrice
        category
        stock
        stockStatus
        isActive
        tags
        createdAt
        updatedAt
      }
    }
  `,

  UPDATE_PRODUCT: `
    mutation UpdateProduct($id: ID!, $input: ProductUpdateInput!) {
      updateProduct(id: $id, input: $input) {
        id
        name
        description
        price
        formattedPrice
        category
        stock
        stockStatus
        isActive
        tags
        updatedAt
      }
    }
  `,

  DELETE_PRODUCT: `
    mutation DeleteProduct($id: ID!) {
      deleteProduct(id: $id) {
        success
        message
      }
    }
  `,

  UPDATE_PRODUCT_STOCK: `
    mutation UpdateProductStock($id: ID!, $stock: Int!) {
      updateProductStock(id: $id, stock: $stock) {
        id
        name
        stock
        stockStatus
        updatedAt
      }
    }
  `,

  // Utility mutations
  RESET_DATA: `
    mutation ResetData {
      resetData {
        success
        message
      }
    }
  `,

  INITIALIZE_DEMO_DATA: `
    mutation InitializeDemoData {
      initializeDemoData {
        success
        message
        data
      }
    }
  `,
};

// GraphQL Subscriptions
export const SUBSCRIPTIONS = {
  USER_UPDATED: `
    subscription UserUpdated {
      userUpdated {
        type
        action
        entity
        timestamp
        updatedBy
      }
    }
  `,

  PRODUCT_UPDATED: `
    subscription ProductUpdated {
      productUpdated {
        type
        action
        entity
        timestamp
        updatedBy
      }
    }
  `,

  ACTIVITY_ADDED: `
    subscription ActivityAdded {
      activityAdded {
        id
        userId
        action
        entity
        entityId
        timestamp
      }
    }
  `,

  STATS_UPDATED: `
    subscription StatsUpdated {
      statsUpdated
    }
  `,

  SYSTEM_NOTIFICATION: `
    subscription SystemNotification {
      systemNotification
    }
  `,
};

// Create GraphQL client instance
const createGraphQLClient = (config: GraphQLClientConfig) => new GraphQLClient(config);

// Default client configuration
const defaultConfig: GraphQLClientConfig = {
  endpoint: `${process.env.REACT_APP_SERVER_URL || 'http://localhost:3000'}/graphql`,
  subscriptionEndpoint: `${(process.env.REACT_APP_SERVER_URL || 'http://localhost:3000').replace('http', 'ws')}/graphql/subscriptions`,
  timeout: 10000,
};

// Export default client instance
export const graphqlClient = createGraphQLClient(defaultConfig);

export {
  GraphQLClient,
  createGraphQLClient,
  defaultConfig,
};

export default graphqlClient;
