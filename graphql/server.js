const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@as-integrations/express4');
const { ApolloServerPluginDrainHttpServer } = require('@apollo/server/plugin/drainHttpServer');
const { makeExecutableSchema } = require('@graphql-tools/schema');
const { useServer } = require('graphql-ws/use/ws');
const { WebSocketServer } = require('ws');
const depthLimit = require('graphql-depth-limit');
const costAnalysis = require('graphql-query-complexity');

const typeDefs = require('./schemas');
const resolvers = require('./resolvers');
const { createDataLoaders } = require('./dataloaders');
const { verifyToken } = require('../middleware/auth');

// Create executable schema
const schema = makeExecutableSchema({
  typeDefs,
  resolvers,
});

// GraphQL context function
const createContext = ({ req, res, io, user }) => {
  return {
    req,
    res,
    io,
    user,
    dataLoaders: createDataLoaders(),
  };
};

// Authentication function for GraphQL
const getUser = async (token) => {
  try {
    if (!token) return null;
    
    // Remove 'Bearer ' prefix if present
    const cleanToken = token.replace('Bearer ', '');
    const decoded = verifyToken(cleanToken);
    
    return {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
      name: decoded.name
    };
  } catch (error) {
    console.warn('GraphQL authentication failed:', error.message);
    return null;
  }
};

// Create Apollo Server factory function
const createApolloServer = async (httpServer, io) => {
  // Create WebSocket server for subscriptions
  const wsServer = new WebSocketServer({
    server: httpServer,
    path: '/graphql/subscriptions',
  });

  // Setup WebSocket subscription server
  const serverCleanup = useServer({
    schema,
    context: async (ctx, msg, args) => {
      // Get token from connection params
      const token = ctx.connectionParams?.authorization || ctx.connectionParams?.token;
      const user = await getUser(token);
      
      return createContext({ 
        req: ctx.extra.request, 
        res: null, 
        io, 
        user 
      });
    },
    onConnect: async (ctx) => {
      console.log('🔌 GraphQL WebSocket client connected');
    },
    onDisconnect: async (ctx) => {
      console.log('🔌 GraphQL WebSocket client disconnected');
    },
  }, wsServer);

  // Create Apollo Server
  const server = new ApolloServer({
    schema,
    plugins: [
      // Proper shutdown for the HTTP server
      ApolloServerPluginDrainHttpServer({ httpServer }),
      
      // Proper shutdown for the WebSocket server
      {
        async serverWillStart() {
          return {
            async drainServer() {
              await serverCleanup.dispose();
            },
          };
        },
      },
      
      // Security plugins
      {
        requestDidStart() {
          return {
            async didResolveOperation({ request, document }) {
              // Query complexity analysis
              try {
                const complexity = costAnalysis.getComplexity({
                  estimators: [
                    costAnalysis.fieldExtensionsEstimator(),
                    costAnalysis.simpleEstimator({ maximumCost: 1000 }),
                  ],
                  schema,
                  query: document,
                  variables: request.variables,
                });

                if (complexity > 1000) {
                  throw new Error(
                    `Query complexity ${complexity} exceeds maximum allowed complexity of 1000`
                  );
                }
              } catch (error) {
                console.warn('Query complexity analysis failed:', error.message);
              }
            },
          };
        },
      },
    ],
    
    // Security validations
    validationRules: [
      depthLimit(10), // Limit query depth to 10 levels
    ],
    
    // Development settings
    introspection: process.env.NODE_ENV !== 'production',
    
    // Error formatting
    formatError: (error) => {
      console.error('GraphQL Error:', error);
      
      // Don't expose internal errors in production
      if (process.env.NODE_ENV === 'production') {
        return new Error('Internal server error');
      }
      
      return error;
    },
  });

  return server;
};

// Express middleware factory
const createGraphQLMiddleware = (apolloServer, io) => {
  return expressMiddleware(apolloServer, {
    context: async ({ req, res }) => {
      // Get token from headers
      const token = req.headers.authorization || req.headers.Authorization;
      const user = await getUser(token);
      
      return createContext({ req, res, io, user });
    },
  });
};

module.exports = {
  createApolloServer,
  createGraphQLMiddleware,
  createContext,
  getUser,
  schema
};
