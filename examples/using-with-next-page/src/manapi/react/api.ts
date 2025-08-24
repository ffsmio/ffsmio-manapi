import { useCallback, useEffect, useRef, useState } from "react";
import { PayloadAction } from "../create-slice";
import { ApiResponse } from "../types";
import { createProvider } from "./provider";
import { isEqual } from "../is-equal";
import { logger } from "../logger";
import { ApiRequest, Endpoints, MakeApiRequestResult, RequestFeature } from "../make-requests";

/**
 * Internal global state for managing API slices and logging.
 * 
 * Maintains a registry of created API slices and provides
 * environment-aware warning functionality for development debugging.
 */
interface GlobalAPI {
  /** Registry of all created API slices by entity name */
  current: MakeApiRequestResult<Endpoints>;
}

/**
 * Global API slice registry and utility functions.
 * 
 * Manages all created API slices and provides environment-aware logging.
 * Warnings are only shown in development mode or when API_DEBUG is enabled.
 */
const globalAPIRequests: GlobalAPI = {
  current: {},
};



/**
 * Represents a cached API item with request arguments, response, and loading state.
 * 
 * Stores the complete state of an API request including the arguments used,
 * the response received, and whether the request is currently in progress.
 * 
 * @template T - The expected response data type
 * @template Args - The argument types used for the request
 * 
 * @example
 * ```typescript
 * interface User {
 *   id: string;
 *   name: string;
 *   email: string;
 * }
 * 
 * // Cached item for a user list request
 * const userListItem: ApiItem<User[]> = {
 *   args: [{ page: 1, limit: 10 }], // query parameters used
 *   res: {
 *     success: true,
 *     data: [{ id: '1', name: 'John', email: 'john@example.com' }],
 *     status: 200,
 *     headers: {}
 *   },
 *   fetching: false
 * };
 * 
 * // Cached item for a user by ID request
 * const userItem: ApiItem<User, [{ id: string }]> = {
 *   args: [{ id: '123' }], // params used
 *   res: {
 *     success: true,
 *     data: { id: '123', name: 'John', email: 'john@example.com' },
 *     status: 200,
 *     headers: {}
 *   },
 *   fetching: false
 * };
 * ```
 */
export interface ApiItem<T, Args extends unknown[] = unknown[]> {
  /** Arguments used for the request (for cache comparison) */
  args?: Args;
  
  /** The API response, null if not yet loaded */
  res: ApiResponse<T> | null;
  
  /** Whether the request is currently in progress */
  fetching: boolean;
}

/**
 * Global state shape for API management.
 * 
 * Maintains a registry of all API requests and their cached responses,
 * organized by request key for efficient lookup and caching.
 * 
 * @example
 * ```typescript
 * const state: ApiState = {
 *   fetched: {
 *     'users.list': {
 *       args: [{ page: 1 }],
 *       res: { success: true, data: [...], status: 200, headers: {} },
 *       fetching: false
 *     },
 *     'users.getById': {
 *       args: [{ id: '123' }],
 *       res: { success: true, data: {...}, status: 200, headers: {} },
 *       fetching: false
 *     },
 *     'posts.create': {
 *       args: [{ title: 'New Post' }],
 *       res: null,
 *       fetching: true
 *     }
 *   }
 * };
 * ```
 */
export interface ApiState {
  /** Registry of cached API responses by request key */
  fetched: Record<string, ApiItem<unknown>>;
}

/**
 * Initial state for the API management provider.
 * 
 * Starts with an empty registry of fetched API responses.
 */
const initialState: ApiState = {
  fetched: {},
};

/**
 * Internal storage to prevent duplicate concurrent requests.
 * 
 * Tracks which API requests are currently in progress to avoid
 * multiple simultaneous requests to the same endpoint with same parameters.
 */
const storage: Record<string, boolean> = {};

/**
 * Internal provider for managing API state across the application.
 * 
 * Uses createProvider to manage API cache state with actions for:
 * - Setting completed API responses with arguments
 * - Marking requests as in-progress (fetching)
 */
const provider = createProvider({
  name: "@ffsm/manapi/api",
  initialState,
  reducers: {
    setApi(state, action: PayloadAction<ApiResponse<unknown>, string, string, unknown[]>) {
      state.fetched[action.meta] = {
        args: action.err as unknown[],
        fetching: false,
        res: action.payload,
      };
    },
    fetching(state, action: PayloadAction<string>) {
      const item = state.fetched[action.payload];
      if (item) {
        item.fetching = true;
      } else {
        state.fetched[action.payload] = {
          args: [],
          fetching: true,
          res: null,
        } as ApiItem<unknown>;
      }
    }
  },
});

/**
 * Provider component for API state management.
 * 
 * Wrap your application or component tree with this provider to enable
 * API caching and state management across all child components.
 * 
 * @example
 * ```typescript
 * function App() {
 *   return (
 *     <ApiManageProvider>
 *       <UserList />
 *       <PostList />
 *     </ApiManageProvider>
 *   );
 * }
 * ```
 */
export const ApiManageProvider = provider.Provider;

/**
 * Hook for managing API requests with automatic caching and loading states.
 * 
 * Provides intelligent caching, loading state management, and request deduplication.
 * Automatically compares arguments to determine if a new request is needed,
 * and provides both immediate and debounced fetch capabilities.
 * 
 * @template DataType - The expected response data type
 * @template Args - Array of EntityFeature types that determine function arguments
 * 
 * @param request - The ApiRequest configuration object
 * 
 * @returns Tuple containing:
 *   - [0] Current cached item state (args, response, fetching status)
 *   - [1] Fetch function with debounce capability
 * 
 * @example
 * Basic usage with user list API:
 * ```typescript
 * const userListApi = sliceApi({
 *   endpoints: { users: { list: '/users' } },
 *   entity: 'users',
 *   target: { list: [HttpMethod.GET, "query"] }
 * });
 * 
 * function UserList() {
 *   const [item, fetch] = useApi(userListApi.list);
 *   
 *   // Load users on component mount
 *   useEffect(() => {
 *     fetch({ page: 1, limit: 10 });
 *   }, [fetch]);
 *   
 *   // Handle loading state
 *   if (item?.fetching) {
 *     return <div>Loading users...</div>;
 *   }
 *   
 *   // Handle error state
 *   if (item?.res && !item.res.success) {
 *     return <div>Error: {item.res.error}</div>;
 *   }
 *   
 *   // Render data
 *   const users = item?.res?.success ? item.res.data : [];
 *   return (
 *     <div>
 *       {users.map(user => (
 *         <div key={user.id}>{user.name}</div>
 *       ))}
 *       <button onClick={() => fetch({ page: 1, limit: 10 }, true)}>
 *         Refresh (force)
 *       </button>
 *     </div>
 *   );
 * }
 * ```
 * 
 * @example
 * Advanced usage with debounced search:
 * ```typescript
 * const searchApi = sliceApi({
 *   endpoints: { users: { search: '/users/search' } },
 *   entity: 'users',
 *   target: { search: [HttpMethod.GET, "query"] }
 * });
 * 
 * function UserSearch() {
 *   const [searchTerm, setSearchTerm] = useState('');
 *   const [item, fetch] = useApi(searchApi.search);
 *   
 *   // Debounced search function
 *   const debouncedSearch = fetch.debounce(300);
 *   
 *   useEffect(() => {
 *     if (searchTerm.length > 2) {
 *       debouncedSearch({ q: searchTerm });
 *     }
 *   }, [searchTerm, debouncedSearch]);
 *   
 *   return (
 *     <div>
 *       <input
 *         value={searchTerm}
 *         onChange={(e) => setSearchTerm(e.target.value)}
 *         placeholder="Search users..."
 *       />
 *       {item?.fetching && <div>Searching...</div>}
 *       {item?.res?.success && (
 *         <ul>
 *           {item.res.data.map(user => (
 *             <li key={user.id}>{user.name}</li>
 *           ))}
 *         </ul>
 *       )}
 *     </div>
 *   );
 * }
 * ```
 * 
 * @example
 * Force refresh and error handling:
 * ```typescript
 * function DataComponent() {
 *   const [item, fetch] = useApi(myApiRequest);
 *   
 *   const handleRefresh = async () => {
 *     try {
 *       // Force refresh bypasses cache
 *       const result = await fetch(...args, true);
 *       console.log('Fresh data:', result);
 *     } catch (error) {
 *       console.error('Refresh failed:', error);
 *     }
 *   };
 *   
 *   const handleRetry = () => {
 *     // Normal fetch respects cache
 *     fetch(...args);
 *   };
 *   
 *   return (
 *     <div>
 *       {item?.res?.success ? (
 *         <div>Data: {JSON.stringify(item.res.data)}</div>
 *       ) : (
 *         <div>
 *           <p>No data or error occurred</p>
 *           <button onClick={handleRetry}>Retry</button>
 *           <button onClick={handleRefresh}>Force Refresh</button>
 *         </div>
 *       )}
 *     </div>
 *   );
 * }
 * ```
 */
export function useApi<DataType, Args extends readonly RequestFeature[] = readonly []>(request: ApiRequest<DataType, Args>) {
  const { fetched, setApi } = provider.useProvider();
  const item = (fetched[request.key] ?? null) as unknown as ApiItem<DataType, unknown[]> | null;
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, []);

  type FetchArgs = Args | [...Args, true];

  const fetch = useCallback(async (...args: FetchArgs) => {
    let actualArgs = args;
    let force = false;
    
    if (args.length > 0 && args[args.length - 1] === true) {
      const lastArg = args[args.length - 1];
      if (typeof lastArg === 'boolean' && lastArg === true) {
        force = true;
        actualArgs = args.slice(0, -1) as unknown as Args;
      }
    }

    let shouldFetch = force;

    if (!shouldFetch && (!item || !isEqual(item.args, actualArgs))) {
      shouldFetch = true;
    }

    if (!shouldFetch || storage[request.key]) {
      return item;
    }

    storage[request.key] = true;
    const handler = request.fn as unknown as ((...args: Args) => Promise<ApiResponse<DataType>>);
    const res = await handler(...actualArgs as Args);

    storage[request.key] = false;
    setApi(res, request.key, actualArgs as unknown[]);

    return { args: actualArgs, res };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced version of fetch
  const debouncedFetch = useCallback((timeout: number) => {
    return (...args: Args) => {
      // Clear existing timeout
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }

      // Set new timeout
      debounceTimeoutRef.current = setTimeout(() => {
        fetch(...args);
      }, timeout);
    };
  }, [fetch]);

  // Add debounce method to fetch function
  const fetchWithDebounce = Object.assign(fetch, {
    debounce: debouncedFetch
  });

  type FetchWithDebounce = typeof fetch & {
    debounce: (timeout: number) => (...args: Args) => void;
  };

  return [item, fetchWithDebounce as FetchWithDebounce] as const;
}

/**
 * Type guard to check if an object conforms to the ApiRequest interface.
 * 
 * @param obj - Object to check
 * @returns True if object is a valid ApiRequest
 */
function isApiRequest(obj: unknown): obj is ApiRequest<unknown> {
  return (
    obj !== null && 
    typeof obj === 'object' && 
    'key' in obj && 
    'fn' in obj
  );
}

/**
 * Helper function to resolve API path from string notation.
 * 
 * Navigates through the global API slice registry to find the
 * corresponding ApiRequest based on a dot-notation path.
 * 
 * @param path - String path in format "entity.action" or "@entity/action"
 * @returns The resolved ApiRequest or null if not found
 * 
 * @example
 * ```typescript
 * // Assuming you have created API slices:
 * const userApi = sliceApi({ entity: 'users', ... });
 * const postApi = sliceApi({ entity: 'posts', ... });
 * 
 * // These paths would resolve to the corresponding ApiRequest:
 * const userListRequest = resolveApiPath('users.list');
 * const userCreateRequest = resolveApiPath('users.create');
 * const postListRequest = resolveApiPath('@posts/list');
 * ```
 */
function resolveApiPath(path: string): ApiRequest<unknown> | null {
  const cleanPath = path.replace(/[@/]/g, '.');
  const parts = cleanPath.split('.');

  let current: Record<string, unknown> = globalAPIRequests.current;

  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      const next = current[part];
      if (next && typeof next === 'object') {
        current = next as Record<string, unknown>;
      } else {
        logger.warn(`API path "${path}" not found`);
        return null;
      }
    } else {
      logger.warn(`API path "${path}" not found`);
      return null;
    }
  }
  
  // Check if final result is an ApiRequest
  if (isApiRequest(current)) {
    return current;
  }

  logger.warn(`API path "${path}" does not resolve to a valid API request`);
  return null;
}

/**
 * Hook for handling API mutations (create, update, delete operations).
 * 
 * Provides a way to execute mutations with loading and error state management.
 * Unlike useApi, this hook doesn't cache responses and is designed for
 * one-time operations that modify server state.
 * 
 * @template DataType - The expected response data type
 * @template Args - Array of argument types for the mutation
 * 
 * @param apiPath - String path to the API endpoint (e.g., "users.create")
 * 
 * @returns Tuple containing:
 *   - [0] Execute function that performs the mutation
 *   - [1] Object with loading and error states
 * 
 * @example
 * Basic mutation usage:
 * ```typescript
 * const userApi = sliceApi({
 *   endpoints: { users: { create: '/users', update: '/users/:id' } },
 *   entity: 'users',
 *   target: {
 *     create: [HttpMethod.POST, "body"],
 *     update: [HttpMethod.PUT, "body", "params"]
 *   }
 * });
 * 
 * function CreateUserForm() {
 *   const [createUser, { loading, error }] = useApiMutation<User, [CreateUserData]>('users.create');
 *   const [formData, setFormData] = useState({ name: '', email: '' });
 *   
 *   const handleSubmit = async (e) => {
 *     e.preventDefault();
 *     try {
 *       const response = await createUser(formData);
 *       if (response.success) {
 *         console.log('User created:', response.data);
 *         setFormData({ name: '', email: '' });
 *       }
 *     } catch (error) {
 *       console.error('Failed to create user:', error);
 *     }
 *   };
 *   
 *   return (
 *     <form onSubmit={handleSubmit}>
 *       <input
 *         value={formData.name}
 *         onChange={(e) => setFormData({ ...formData, name: e.target.value })}
 *         placeholder="Name"
 *       />
 *       <input
 *         value={formData.email}
 *         onChange={(e) => setFormData({ ...formData, email: e.target.value })}
 *         placeholder="Email"
 *       />
 *       <button type="submit" disabled={loading}>
 *         {loading ? 'Creating...' : 'Create User'}
 *       </button>
 *       {error && <div>Error: {error}</div>}
 *     </form>
 *   );
 * }
 * ```
 * 
 * @example
 * Update operation with complex arguments:
 * ```typescript
 * function EditUserForm({ userId }: { userId: string }) {
 *   const [updateUser, { loading, error }] = useApiMutation<User, [UpdateUserData, { id: string }]>('users.update');
 *   const [formData, setFormData] = useState({ name: '', email: '' });
 *   
 *   const handleUpdate = async () => {
 *     try {
 *       const response = await updateUser(formData, { id: userId });
 *       if (response.success) {
 *         console.log('User updated:', response.data);
 *       }
 *     } catch (error) {
 *       console.error('Update failed:', error);
 *     }
 *   };
 *   
 *   return (
 *     <div>
 *       <input
 *         value={formData.name}
 *         onChange={(e) => setFormData({ ...formData, name: e.target.value })}
 *       />
 *       <button onClick={handleUpdate} disabled={loading}>
 *         {loading ? 'Updating...' : 'Update User'}
 *       </button>
 *       {error && <div>Error: {error}</div>}
 *     </div>
 *   );
 * }
 * ```
 * 
 * @example
 * Delete operation with confirmation:
 * ```typescript
 * function DeleteUserButton({ userId }: { userId: string }) {
 *   const [deleteUser, { loading, error }] = useApiMutation<void, [{ id: string }]>('users.delete');
 *   
 *   const handleDelete = async () => {
 *     if (confirm('Are you sure you want to delete this user?')) {
 *       try {
 *         const response = await deleteUser({ id: userId });
 *         if (response.success) {
 *           console.log('User deleted successfully');
 *         }
 *       } catch (error) {
 *         console.error('Delete failed:', error);
 *       }
 *     }
 *   };
 *   
 *   return (
 *     <button onClick={handleDelete} disabled={loading}>
 *       {loading ? 'Deleting...' : 'Delete User'}
 *       {error && <span>Error: {error}</span>}
 *     </button>
 *   );
 * }
 * ```
 */
export function useApiMutation<DataType, Args extends Array<unknown> = unknown[]>(
  apiPath: string
) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const execute = useCallback(async (...args: Args): Promise<ApiResponse<DataType>> => {
    const request = resolveApiPath(apiPath);
    if (!request) {
      throw new Error(`Invalid API path: ${apiPath}`);
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const handler = request.fn as unknown as ((...args: Args) => Promise<ApiResponse<DataType>>);
      const res = await handler(...args);
      
      if (!res.success && res.error) {
        setError((res.error as Error)?.message || 'An error occurred');
      }
      
      return res;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [apiPath]);

  return [execute, { loading, error }] as const;
}

/**
 * Simplified hook for API queries with extracted data, loading, and error states.
 * 
 * Provides a cleaner interface for read-only API operations by automatically
 * extracting the data from the API response and providing convenient
 * loading and error states.
 * 
 * @template T - The expected data type from the API response
 * 
 * @param apiRequest - The ApiRequest configuration object
 * 
 * @returns Tuple containing:
 *   - [0] Object with data, loading, error, and raw response
 *   - [1] Fetch function to trigger the API call
 * 
 * @example
 * Basic query usage:
 * ```typescript
 * const userListApi = sliceApi({
 *   endpoints: { users: { list: '/users' } },
 *   entity: 'users',
 *   target: { list: [HttpMethod.GET, "query"] }
 * });
 * 
 * function UserList() {
 *   const [{ data: users, loading, error }, fetchUsers] = useApiQuery(userListApi.list);
 *   
 *   // Load users on mount
 *   useEffect(() => {
 *     fetchUsers({ page: 1, limit: 10 });
 *   }, [fetchUsers]);
 *   
 *   // Handle states
 *   if (loading) return <div>Loading users...</div>;
 *   if (error) return <div>Error: {error.message}</div>;
 *   if (!users) return <div>No users found</div>;
 *   
 *   return (
 *     <div>
 *       <h2>Users</h2>
 *       {users.map(user => (
 *         <div key={user.id}>
 *           <h3>{user.name}</h3>
 *           <p>{user.email}</p>
 *         </div>
 *       ))}
 *       <button onClick={() => fetchUsers({ page: 1, limit: 10 }, true)}>
 *         Refresh
 *       </button>
 *     </div>
 *   );
 * }
 * ```
 * 
 * @example
 * Query with parameters and search:
 * ```typescript
 * const userSearchApi = sliceApi({
 *   endpoints: { users: { search: '/users/search' } },
 *   entity: 'users',
 *   target: { search: [HttpMethod.GET, "query"] }
 * });
 * 
 * function UserSearch() {
 *   const [searchTerm, setSearchTerm] = useState('');
 *   const [{ data: users, loading, error, response }, searchUsers] = useApiQuery(userSearchApi.search);
 *   
 *   // Debounced search
 *   const debouncedSearch = searchUsers.debounce(300);
 *   
 *   useEffect(() => {
 *     if (searchTerm.length > 2) {
 *       debouncedSearch({ q: searchTerm, limit: 20 });
 *     }
 *   }, [searchTerm, debouncedSearch]);
 *   
 *   return (
 *     <div>
 *       <input
 *         value={searchTerm}
 *         onChange={(e) => setSearchTerm(e.target.value)}
 *         placeholder="Search users..."
 *       />
 *       
 *       {loading && <div>Searching...</div>}
 *       
 *       {error && (
 *         <div>
 *           Search failed: {error.message}
 *           <button onClick={() => searchUsers({ q: searchTerm })}>
 *             Retry
 *           </button>
 *         </div>
 *       )}
 *       
 *       {users && (
 *         <div>
 *           <p>Found {users.length} users</p>
 *           {users.map(user => (
 *             <div key={user.id}>{user.name}</div>
 *           ))}
 *         </div>
 *       )}
 *       
 *       {response && (
 *         <div>
 *           Status: {response.status} | 
 *           Success: {response.success ? 'Yes' : 'No'}
 *         </div>
 *       )}
 *     </div>
 *   );
 * }
 * ```
 * 
 * @example
 * Query with manual triggering:
 * ```typescript
 * function UserProfile({ userId }: { userId: string }) {
 *   const userByIdApi = sliceApi({
 *     endpoints: { users: { getById: '/users/:id' } },
 *     entity: 'users',
 *     target: { getById: [HttpMethod.GET, "params"] }
 *   });
 *   
 *   const [{ data: user, loading, error }, fetchUser] = useApiQuery(userByIdApi.getById);
 *   
 *   // Manual fetch when userId changes
 *   useEffect(() => {
 *     if (userId) {
 *       fetchUser({ id: userId });
 *     }
 *   }, [userId, fetchUser]);
 *   
 *   const handleRefresh = () => {
 *     fetchUser({ id: userId }, true); // Force refresh
 *   };
 *   
 *   return (
 *     <div>
 *       {loading && <div>Loading user profile...</div>}
 *       {error && <div>Failed to load user: {error.message}</div>}
 *       {user && (
 *         <div>
 *           <h1>{user.name}</h1>
 *           <p>{user.email}</p>
 *           <button onClick={handleRefresh}>Refresh Profile</button>
 *         </div>
 *       )}
 *     </div>
 *   );
 * }
 * ```
 */
export function useApiQuery<T, Args extends readonly RequestFeature[] = []>(apiRequest: ApiRequest<T, Args>) {
  const [apiState, fetch] = useApi(apiRequest);
  
  // Extract data from the API response
  const data = (apiState?.res?.success ? apiState.res.data : null) as T | null;
  const loading = apiState?.fetching || false;
  const error = apiState?.res?.success === false ? apiState.res.error : null;
  
  return [
    {
      data,
      loading,
      error,
      args: apiState?.args,
      response: apiState?.res,
    },
    fetch,
  ] as const;
}

/**
 * Registers API requests with the global API management system.
 * 
 * This function sets up the global registry of API requests that enables
 * string-based API path resolution for useApiMutation and other utilities.
 * It should be called once during application initialization with the
 * result from makeRequests.
 * 
 * The registered API requests become available for use with string paths
 * in hooks like useApiMutation, which can then resolve paths like
 * "users.create" or "posts.list" to their corresponding API functions.
 * 
 * @param {MakeApiRequestResult<Endpoints>} requests - The API requests object returned from makeRequests
 * 
 * @example
 * Basic setup:
 * ```typescript
 * import { makeRequests, entity, setApiRequest } from '@ffsm/manapi';
 * import { HttpMethod } from '@ffsm/manapi';
 * 
 * // Create API client
 * const api = makeRequests({
 *   endpoints: {
 *     Users: entity({
 *       list: ["users", HttpMethod.GET, "headers"],
 *       create: ["users", HttpMethod.POST, "body", "headers"],
 *       getById: ["users/{id}", HttpMethod.GET, "params", "headers"],
 *       update: ["users/{id}", HttpMethod.PUT, "body", "params", "headers"],
 *       delete: ["users/{id}", HttpMethod.DELETE, "params", "headers"]
 *     }),
 *     Posts: entity({
 *       list: ["posts", HttpMethod.GET, "headers"],
 *       create: ["posts", HttpMethod.POST, "body", "headers"]
 *     })
 *   }
 * });
 * 
 * // Register with global system
 * setApiRequest(api);
 * 
 * // Now string paths work in components
 * function CreateUserForm() {
 *   const [createUser, { loading, error }] = useApiMutation('Users.create');
 *   // ... rest of component
 * }
 * ```
 * 
 * @example
 * Application initialization:
 * ```typescript
 * // api/index.ts
 * import { makeRequests, entity, setApiRequest } from '@ffsm/manapi';
 * 
 * const apiClient = makeRequests({
 *   endpoints: {
 *     Users: entity({
 *       list: ["users", HttpMethod.GET, "query", "headers"],
 *       create: ["users", HttpMethod.POST, "body", "headers"]
 *     }),
 *     Posts: entity({
 *       list: ["posts", HttpMethod.GET, "query", "headers"],
 *       create: ["posts", HttpMethod.POST, "body", "headers"]
 *     }, "https://api.posts.com")
 *   }
 * });
 * 
 * // Register globally
 * setApiRequest(apiClient);
 * 
 * export { apiClient };
 * 
 * // App.tsx
 * import './api'; // Ensures registration happens
 * import { ApiManageProvider } from '@ffsm/manapi/react';
 * 
 * function App() {
 *   return (
 *     <ApiManageProvider>
 *       <Router>
 *         <Routes>
 *           <Route path="/users" component={UserList} />
 *           <Route path="/posts" component={PostList} />
 *         </Routes>
 *       </Router>
 *     </ApiManageProvider>
 *   );
 * }
 * ```
 * 
 * @example
 * Usage after registration:
 * ```typescript
 * // Any component can now use string paths
 * function UserManagement() {
 *   // These all work because setApiRequest was called
 *   const [createUser, { loading: creating }] = useApiMutation('Users.create');
 *   const [updateUser, { loading: updating }] = useApiMutation('Users.update');
 *   const [deleteUser, { loading: deleting }] = useApiMutation('Users.delete');
 *   
 *   const handleCreateUser = async (userData) => {
 *     const response = await createUser(userData, { Authorization: 'Bearer token' });
 *     if (response.success) {
 *       console.log('User created:', response.data);
 *     }
 *   };
 *   
 *   return (
 *     <div>
 *       <button onClick={() => handleCreateUser(newUserData)} disabled={creating}>
 *         {creating ? 'Creating...' : 'Create User'}
 *       </button>
 *     </div>
 *   );
 * }
 * ```
 * 
 * @note This function should only be called once during application initialization.
 *       Calling it multiple times will overwrite the previous registration.
 * 
 * @see {@link makeRequests} For creating the API requests object
 * @see {@link useApiMutation} For using registered APIs with string paths
 * @see {@link entity} For creating entity configurations
 * 
 * @since 1.0.0
 */
export function setApiRequests(requests: MakeApiRequestResult<Endpoints>) {
  globalAPIRequests.current = requests;
}
