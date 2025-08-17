const { DateTime, JSON, Query } = require('./queries');
const { Mutations } = require('./mutations');
const { Subscription } = require('./subscriptions');
const fieldResolvers = require('./fields');

// Combine all resolvers
const resolvers = {
  // Scalar type resolvers
  DateTime,
  JSON,

  // Root type resolvers
  Query,
  Mutations,
  Subscription,

  // Field resolvers for computed properties
  ...fieldResolvers
};

module.exports = resolvers;
