import { useState, useEffect, useCallback, useRef } from 'react';
import { graphqlClient, GraphQLResponse, GraphQLVariables } from '../services/graphqlClient';

interface UseGraphQLQueryOptions {
  skip?: boolean;
  pollInterval?: number;
  errorPolicy?: 'none' | 'ignore' | 'all';
  fetchPolicy?: 'cache-first' | 'cache-and-network' | 'network-only' | 'cache-only' | 'no-cache';
  onCompleted?: (data: any) => void;
  onError?: (error: Error) => void;
}

interface UseGraphQLQueryResult<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
  refetch: (variables?: GraphQLVariables) => Promise<void>;
  networkStatus: 'loading' | 'error' | 'ready' | 'refetch' | 'poll';
}

interface UseGraphQLMutationOptions {
  onCompleted?: (data: any) => void;
  onError?: (error: Error) => void;
  refetchQueries?: string[];
}

interface UseGraphQLMutationResult<T> {
  mutate: (variables?: GraphQLVariables) => Promise<T>;
  data: T | null;
  loading: boolean;
  error: Error | null;
  reset: () => void;
}

interface UseGraphQLSubscriptionOptions {
  skip?: boolean;
  onSubscriptionData?: (data: any) => void;
  onSubscriptionComplete?: () => void;
  shouldResubscribe?: boolean;
}

interface UseGraphQLSubscriptionResult<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
}

// Simple in-memory cache
class QueryCache {
  private cache = new Map<string, { data: any; timestamp: number; ttl: number }>();
  private defaultTTL = 5 * 60 * 1000; // 5 minutes

  set(key: string, data: any, ttl = this.defaultTTL) {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
    });
  }

  get(key: string): any | null {
    const item = this.cache.get(key);
    if (!item) return null;

    if (Date.now() - item.timestamp > item.ttl) {
      this.cache.delete(key);
      return null;
    }

    return item.data;
  }

  invalidate(pattern?: string) {
    if (pattern) {
      const keysToDelete: string[] = [];
      this.cache.forEach((_, key) => {
        if (key.includes(pattern)) {
          keysToDelete.push(key);
        }
      });
      keysToDelete.forEach(key => this.cache.delete(key));
    } else {
      this.cache.clear();
    }
  }

  clear() {
    this.cache.clear();
  }
}

const queryCache = new QueryCache();

// Create cache key from query and variables
const createCacheKey = (query: string, variables?: GraphQLVariables): string => {
  return `${query}${variables ? JSON.stringify(variables) : ''}`;
};

// GraphQL Query Hook
export function useGraphQLQuery<T = any>(
  query: string,
  variables?: GraphQLVariables,
  options: UseGraphQLQueryOptions = {}
): UseGraphQLQueryResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(!options.skip);
  const [error, setError] = useState<Error | null>(null);
  const [networkStatus, setNetworkStatus] = useState<'loading' | 'error' | 'ready' | 'refetch' | 'poll'>('loading');
  
  const mountedRef = useRef(true);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const cacheKey = createCacheKey(query, variables);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, []);

  const executeQuery = useCallback(async (isRefetch = false) => {
    if (options.skip || !mountedRef.current) return;

    const fromCache = !isRefetch && options.fetchPolicy !== 'network-only' && options.fetchPolicy !== 'no-cache';
    
    // Try cache first
    if (fromCache) {
      const cachedData = queryCache.get(cacheKey);
      if (cachedData && options.fetchPolicy === 'cache-first') {
        setData(cachedData);
        setError(null);
        setNetworkStatus('ready');
        setLoading(false);
        options.onCompleted?.(cachedData);
        return;
      }
    }

    try {
      setNetworkStatus(isRefetch ? 'refetch' : 'loading');
      if (!isRefetch) setLoading(true);
      setError(null);

      const response: GraphQLResponse<T> = await graphqlClient.request({
        query,
        variables,
      });

      if (!mountedRef.current) return;

      if (response.errors && response.errors.length > 0) {
        const error = new Error(response.errors[0].message);
        setError(error);
        setNetworkStatus('error');
        options.onError?.(error);
        
        if (options.errorPolicy === 'none') {
          return;
        }
      }

      if (response.data) {
        setData(response.data);
        setNetworkStatus('ready');
        
        // Cache the result
        if (options.fetchPolicy !== 'no-cache') {
          queryCache.set(cacheKey, response.data);
        }
        
        options.onCompleted?.(response.data);
      }
    } catch (err) {
      if (!mountedRef.current) return;
      
      const error = err instanceof Error ? err : new Error('Unknown GraphQL error');
      setError(error);
      setNetworkStatus('error');
      options.onError?.(error);
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [query, variables, options, cacheKey]);

  const refetch = useCallback(async (newVariables?: GraphQLVariables) => {
    if (newVariables) {
      // Update variables and refetch
      await executeQuery(true);
    } else {
      await executeQuery(true);
    }
  }, [executeQuery]);

  // Initial query execution
  useEffect(() => {
    if (!options.skip) {
      executeQuery();
    }
  }, [executeQuery, options.skip]);

  // Polling
  useEffect(() => {
    if (options.pollInterval && options.pollInterval > 0 && !options.skip) {
      pollIntervalRef.current = setInterval(() => {
        setNetworkStatus('poll');
        executeQuery(true);
      }, options.pollInterval);

      return () => {
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
        }
      };
    }
  }, [options.pollInterval, options.skip, executeQuery]);

  return {
    data,
    loading,
    error,
    refetch,
    networkStatus,
  };
}

// GraphQL Mutation Hook
export function useGraphQLMutation<T = any>(
  mutation: string,
  options: UseGraphQLMutationOptions = {}
): UseGraphQLMutationResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  
  const mountedRef = useRef(true);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const mutate = useCallback(async (variables?: GraphQLVariables): Promise<T> => {
    if (!mountedRef.current) throw new Error('Component unmounted');

    try {
      setLoading(true);
      setError(null);

      const response: GraphQLResponse<T> = await graphqlClient.request({
        query: mutation,
        variables,
      });

      if (!mountedRef.current) throw new Error('Component unmounted');

      if (response.errors && response.errors.length > 0) {
        throw new Error(response.errors[0].message);
      }

      if (response.data) {
        setData(response.data);
        options.onCompleted?.(response.data);
        
        // Invalidate related cache entries
        if (options.refetchQueries) {
          options.refetchQueries.forEach(query => {
            queryCache.invalidate(query);
          });
        }
        
        return response.data;
      }

      throw new Error('No data returned from mutation');
    } catch (err) {
      if (!mountedRef.current) throw err;
      
      const error = err instanceof Error ? err : new Error('Unknown mutation error');
      setError(error);
      options.onError?.(error);
      throw error;
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [mutation, options]);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setLoading(false);
  }, []);

  return {
    mutate,
    data,
    loading,
    error,
    reset,
  };
}

// GraphQL Subscription Hook
export function useGraphQLSubscription<T = any>(
  subscription: string,
  variables?: GraphQLVariables,
  options: UseGraphQLSubscriptionOptions = {}
): UseGraphQLSubscriptionResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(!options.skip);
  const [error, setError] = useState<Error | null>(null);
  
  const mountedRef = useRef(true);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, []);

  useEffect(() => {
    if (options.skip || !mountedRef.current) return;

    setLoading(true);
    setError(null);

    const unsubscribe = graphqlClient.subscribe(
      {
        query: subscription,
        variables,
      },
      {
        next: (result) => {
          if (!mountedRef.current) return;
          
          if (result.errors && result.errors.length > 0) {
            const error = new Error(result.errors[0].message);
            setError(error);
            return;
          }

          if (result.data) {
            setData(result.data);
            setLoading(false);
            options.onSubscriptionData?.(result.data);
          }
        },
        error: (err) => {
          if (!mountedRef.current) return;
          setError(err);
          setLoading(false);
        },
        complete: () => {
          if (!mountedRef.current) return;
          setLoading(false);
          options.onSubscriptionComplete?.();
        },
      }
    );

    unsubscribeRef.current = unsubscribe;

    return () => {
      unsubscribe();
    };
  }, [subscription, variables, options.skip, options.shouldResubscribe]);

  return {
    data,
    loading,
    error,
  };
}

// Utility hooks
export function useGraphQLCache() {
  const invalidateCache = useCallback((pattern?: string) => {
    queryCache.invalidate(pattern);
  }, []);

  const clearCache = useCallback(() => {
    queryCache.clear();
  }, []);

  return {
    invalidateCache,
    clearCache,
  };
}

// Authentication hook for GraphQL
export function useGraphQLAuth() {
  const setAuthToken = useCallback((token: string) => {
    graphqlClient.setAuthToken(token);
  }, []);

  const clearAuthToken = useCallback(() => {
    graphqlClient.clearAuthToken();
    queryCache.clear(); // Clear cache when auth changes
  }, []);

  return {
    setAuthToken,
    clearAuthToken,
  };
}
