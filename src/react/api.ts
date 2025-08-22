import { useCallback, useEffect, useRef, useState } from "react";
import { PayloadAction } from "../create-slice";
import { Http, HttpMethod, HttpQuery } from "../http";
import { ApiResponse } from "../types";
import { createProvider } from "./provider";
import { isEqual } from "../is-equal";
import { getEnv } from "../env";

/**
 * Defines the types of features that can be included in an API endpoint configuration.
 * 
 * These features determine what parameters are required when calling an API endpoint:
 * - `"body"` - Request requires a body payload
 * - `"params"` - Request requires URL path parameters for interpolation
 * - `"query"` - Request requires query string parameters
 * - `"headers"` - Request requires custom headers
 * 
 * @example
 * ```typescript
 * // API endpoint that accepts body and query parameters
 * type UserCreateFeatures = ["body", "query"];
 * 
 * // API endpoint that only accepts path parameters
 * type UserGetFeatures = ["params"];
 * 
 * // API endpoint with no additional parameters
 * type UserListFeatures = [];
 * ```
 */
export type EntityFeature = "body" | "params" | "query" | "headers";

/**
 * Conditional type that adds body argument if "body" is included in features array.
 * 
 * @template T - Array of EntityFeature types
 * @returns Tuple with body argument if "body" feature is present, empty tuple otherwise
 */
type BodyArg<T extends readonly EntityFeature[]> = "body" extends T[number] ? [body: unknown] : [];

/**
 * Conditional type that adds params argument if "params" is included in features array.
 * 
 * @template T - Array of EntityFeature types
 * @returns Tuple with params argument if "params" feature is present, empty tuple otherwise
 */
type ParamsArg<T extends readonly EntityFeature[]> = "params" extends T[number] ? [params: Record<string, unknown>] : [];

/**
 * Conditional type that adds query argument if "query" is included in features array.
 * 
 * @template T - Array of EntityFeature types
 * @returns Tuple with query argument if "query" feature is present, empty tuple otherwise
 */
type QueryArg<T extends readonly EntityFeature[]> = "query" extends T[number] ? [query: HttpQuery] : [];

/**
 * Conditional type that adds headers argument if "headers" is included in features array.
 * 
 * @template T - Array of EntityFeature types
 * @returns Tuple with headers argument if "headers" feature is present, empty tuple otherwise
 */
type HeadersArg<T extends readonly EntityFeature[]> = "headers" extends T[number] ? [headers: Record<string, string>] : [];

/**
 * Combines all possible API arguments based on the features array.
 * 
 * Creates a tuple type that includes arguments in a specific order:
 * body, params, query, headers - only if their corresponding features are enabled.
 * 
 * @template T - Array of EntityFeature types that determine which arguments are required
 * 
 * @example
 * ```typescript
 * // For features ["body", "query"]
 * type Args1 = ApiArgs<["body", "query"]>;
 * // Result: [body: unknown, query: HttpQuery]
 * 
 * // For features ["params"]
 * type Args2 = ApiArgs<["params"]>;
 * // Result: [params: Record<string, unknown>]
 * 
 * // For features []
 * type Args3 = ApiArgs<[]>;
 * // Result: []
 * ```
 */
type ApiArgs<T extends readonly EntityFeature[]> = [
  ...BodyArg<T>,
  ...ParamsArg<T>, 
  ...QueryArg<T>,
  ...HeadersArg<T>
];

/**
 * Represents an API request configuration with type safety for arguments and response.
 * 
 * Encapsulates both the unique identifier and the function that performs the HTTP request.
 * The function signature is automatically typed based on the features array to ensure
 * correct argument types are passed.
 * 
 * @template Data - The expected response data type
 * @template Args - Array of EntityFeature types that determine function arguments
 * 
 * @example
 * ```typescript
 * // API request for user creation with body and query parameters
 * const createUserRequest: ApiRequest<User, ["body", "query"]> = {
 *   key: 'users.create',
 *   fn: async (body: CreateUserData, query: { notify?: boolean }) => {
 *     return http.request({
 *       method: 'POST',
 *       url: '/users',
 *       body,
 *       query
 *     });
 *   }
 * };
 * 
 * // API request for user by ID with path parameters
 * const getUserRequest: ApiRequest<User, ["params"]> = {
 *   key: 'users.getById',
 *   fn: async (params: { id: string }) => {
 *     return http.request({
 *       method: 'GET',
 *       url: '/users/:id',
 *       params
 *     });
 *   }
 * };
 * 
 * // Simple API request with no parameters
 * const listUsersRequest: ApiRequest<User[]> = {
 *   key: 'users.list',
 *   fn: async () => {
 *     return http.request({
 *       method: 'GET',
 *       url: '/users'
 *     });
 *   }
 * };
 * ```
 */
export interface ApiRequest<Data, Args extends readonly EntityFeature[] = readonly []> {
  /**
   * Unique identifier for the API request, typically in format "entity.action"
   * Used for caching, debugging, and request tracking
   */
  key: string;
  
  /**
   * Function that performs the actual HTTP request
   * Arguments are automatically typed based on the Args template parameter
   */
  fn: (...args: ApiArgs<Args>) => Promise<ApiResponse<Data>>;
}

/**
 * Type definition for API endpoints configuration.
 * 
 * Represents a nested structure where the first level defines entities
 * and the second level defines actions/endpoints for each entity.
 * 
 * @example
 * ```typescript
 * const endpoints: Endpoints = {
 *   users: {
 *     list: '/users',
 *     create: '/users',
 *     getById: '/users/:id',
 *     update: '/users/:id',
 *     delete: '/users/:id'
 *   },
 *   posts: {
 *     list: '/posts',
 *     getByUser: '/users/:userId/posts',
 *     create: '/posts',
 *     getById: '/posts/:id'
 *   }
 * };
 * ```
 */
export type Endpoints = {
  [x: string]: {
    [y: string]: string;
  }
}

/**
 * Extracts an entity's endpoint configuration from the Endpoints type.
 * 
 * @template Endpoint - The Endpoints configuration type
 * @returns The endpoint configuration for a specific entity
 */
type EndpointItem<Endpoint extends Endpoints> = Endpoint[keyof Endpoint];

/**
 * Extracts all possible endpoint keys (action names) from an endpoint configuration.
 * 
 * @template Endpoint - The Endpoints configuration type
 * @returns Union type of all endpoint action names
 * 
 * @example
 * ```typescript
 * type UserEndpoints = {
 *   list: '/users';
 *   create: '/users';
 *   getById: '/users/:id';
 * };
 * 
 * type UserActions = EndpointKey<{ users: UserEndpoints }>;
 * // Result: "list" | "create" | "getById"
 * ```
 */
export type EndpointKey<Endpoint extends Endpoints> = keyof EndpointItem<Endpoint>;

/**
 * Represents a route configuration tuple with HTTP method and features.
 * 
 * The first element is always the HTTP method, followed by optional
 * EntityFeature elements that determine what arguments the endpoint accepts.
 * 
 * @template Args - Array of EntityFeature types
 * 
 * @example
 * ```typescript
 * // GET request with no additional parameters
 * type ListRoute = RouteItem<[]>;
 * // Result: readonly [HttpMethod]
 * 
 * // POST request with body and query parameters
 * type CreateRoute = RouteItem<["body", "query"]>;
 * // Result: readonly [HttpMethod, "body", "query"]
 * 
 * // PUT request with body and path parameters
 * type UpdateRoute = RouteItem<["body", "params"]>;
 * // Result: readonly [HttpMethod, "body", "params"]
 * ```
 */
type RouteItem<Args extends readonly EntityFeature[]> = readonly [HttpMethod, ...Args];

/**
 * Configuration object for creating a slice API with typed endpoints.
 * 
 * Defines the endpoints, entity selection, HTTP client, and route configurations
 * that determine how API requests are made and what parameters they accept.
 * 
 * @template Endpoint - The endpoints configuration type
 * @template Args - Array of EntityFeature types supported by this API
 * 
 * @example
 * ```typescript
 * const apiConfig: SliceApiConfigs<typeof endpoints, ["body", "params", "query"]> = {
 *   endpoints: {
 *     users: {
 *       list: '/users',
 *       create: '/users',
 *       getById: '/users/:id',
 *       update: '/users/:id'
 *     }
 *   },
 *   entity: 'users',
 *   http: new Http(),
 *   target: {
 *     list: [HttpMethod.GET],
 *     create: [HttpMethod.POST, "body"],
 *     getById: [HttpMethod.GET, "params"],
 *     update: [HttpMethod.PUT, "body", "params"]
 *   }
 * };
 * ```
 */
export type SliceApiConfigs<Endpoint extends Endpoints, Args extends Array<EntityFeature>> = {
  /** The complete endpoints configuration */
  endpoints: Endpoint;
  
  /** The entity key to use from the endpoints configuration */
  entity: keyof Endpoint;
  
  /** Optional HTTP client instance (defaults to new Http()) */
  http?: Http;
  
  /** 
   * Route configurations mapping endpoint actions to HTTP methods and features
   * Each key corresponds to an endpoint action, each value defines the HTTP method
   * and what parameters the endpoint accepts
   */
  target: {
    [x in EndpointKey<Endpoint>]?: RouteItem<Args>;
  };
};

/**
 * Generates a typed API slice with auto-configured request functions.
 * 
 * Creates an object where each endpoint action becomes a typed ApiRequest
 * with the correct parameter signature based on the route configuration.
 * The type inference ensures that calling the API functions requires
 * the correct arguments in the right order.
 * 
 * @template Endpoint - The endpoints configuration type
 * @template Config - The slice API configuration type
 * 
 * @example
 * ```typescript
 * const endpoints = {
 *   users: {
 *     list: '/users',
 *     create: '/users',
 *     getById: '/users/:id'
 *   }
 * };
 * 
 * const config = {
 *   endpoints,
 *   entity: 'users' as const,
 *   target: {
 *     list: [HttpMethod.GET] as const,
 *     create: [HttpMethod.POST, "body"] as const,
 *     getById: [HttpMethod.GET, "params"] as const
 *   }
 * };
 * 
 * type UserApi = SliceApi<typeof endpoints, typeof config>;
 * // Result:
 * // {
 * //   list: ApiRequest<unknown, []>;
 * //   create: ApiRequest<unknown, ["body"]>;
 * //   getById: ApiRequest<unknown, ["params"]>;
 * // }
 * ```
 */
export type SliceApi<Endpoint extends Endpoints, Config extends SliceApiConfigs<Endpoint, EntityFeature[]>> = {
  [K in EndpointKey<Endpoint>]: Config["target"][K] extends RouteItem<infer Args>
    ? Args extends readonly EntityFeature[]
      ? ApiRequest<unknown, Args>
      : ApiRequest<unknown>
    : ApiRequest<unknown>;
}

/**
 * Internal global state for managing API slices and logging.
 * 
 * Maintains a registry of created API slices and provides
 * environment-aware warning functionality for development debugging.
 */
interface GlobalSlice {
  /** Registry of all created API slices by entity name */
  current: Record<string, SliceApi<Endpoints, SliceApiConfigs<Endpoints, any[]>>>;
  
  /** Environment-aware warning function for debugging */
  warn: typeof console.warn;
}

/**
 * Warning prefix for API-related log messages.
 * Uses ANSI color codes to display warnings in yellow for better visibility.
 */
const warnPrefix = "\x1b[33m[@ffsm/manapi]\x1b[0m";

/**
 * Global API slice registry and utility functions.
 * 
 * Manages all created API slices and provides environment-aware logging.
 * Warnings are only shown in development mode or when API_DEBUG is enabled.
 */
const globalAPISlice: GlobalSlice = {
  current: {},
  warn: (message?: any, ...optionalParams: any[]) => {
    const allowLog = getEnv("NODE_ENV") !== "production" || getEnv("API_DEBUG") === "true";
    allowLog && console.warn(`${warnPrefix} ${message}`, ...optionalParams);
  },
};

/**
 * Creates a typed API slice from endpoint configuration.
 * 
 * This function generates a collection of ApiRequest objects based on the provided
 * configuration. Each endpoint action is transformed into a typed request function
 * that automatically handles HTTP method, URL, and parameter binding.
 * 
 * The function performs validation to ensure endpoints exist and logs warnings
 * for missing or invalid configurations in development mode.
 * 
 * @template Endpoint - The endpoints configuration type
 * @template Config - The slice API configuration extending SliceApiConfigs
 * 
 * @param cog - Configuration object containing endpoints, entity, target routes, and optional HTTP client
 * @param cog.entity - The entity key to extract from endpoints
 * @param cog.target - Route configurations mapping actions to HTTP methods and features
 * @param cog.endpoints - Complete endpoints configuration object
 * @param cog.http - Optional HTTP client (defaults to new Http())
 * 
 * @returns Typed API slice with request functions for each configured endpoint
 * 
 * @example
 * Basic API slice creation:
 * ```typescript
 * const endpoints = {
 *   users: {
 *     list: '/users',
 *     create: '/users',
 *     getById: '/users/:id',
 *     update: '/users/:id',
 *     delete: '/users/:id'
 *   }
 * };
 * 
 * const userApi = sliceApi({
 *   endpoints,
 *   entity: 'users',
 *   target: {
 *     list: [HttpMethod.GET],
 *     create: [HttpMethod.POST, "body"],
 *     getById: [HttpMethod.GET, "params"],
 *     update: [HttpMethod.PUT, "body", "params"],
 *     delete: [HttpMethod.DELETE, "params"]
 *   }
 * });
 * 
 * // Usage:
 * const listResponse = await userApi.list.fn();
 * const createResponse = await userApi.create.fn({ name: 'John', email: 'john@example.com' });
 * const getResponse = await userApi.getById.fn({ id: '123' });
 * const updateResponse = await userApi.update.fn(
 *   { name: 'John Updated' }, 
 *   { id: '123' }
 * );
 * ```
 * 
 * @example
 * API slice with custom HTTP client and all features:
 * ```typescript
 * const endpoints = {
 *   posts: {
 *     list: '/posts',
 *     create: '/posts',
 *     getByUser: '/users/:userId/posts',
 *     update: '/posts/:id'
 *   }
 * };
 * 
 * const customHttp = new Http({
 *   baseURL: 'https://api.example.com',
 *   defaultHeaders: { 'Authorization': 'Bearer token' }
 * });
 * 
 * const postApi = sliceApi({
 *   endpoints,
 *   entity: 'posts',
 *   http: customHttp,
 *   target: {
 *     list: [HttpMethod.GET, "query"],
 *     create: [HttpMethod.POST, "body", "headers"],
 *     getByUser: [HttpMethod.GET, "params", "query"],
 *     update: [HttpMethod.PUT, "body", "params", "headers"]
 *   }
 * });
 * 
 * // Usage with all features:
 * await postApi.list.fn({ page: 1, limit: 10 }); // query
 * await postApi.create.fn(
 *   { title: 'New Post', content: 'Content...' }, // body
 *   { 'Content-Type': 'application/json' } // headers
 * );
 * await postApi.getByUser.fn(
 *   { userId: '123' }, // params
 *   { status: 'published' } // query
 * );
 * await postApi.update.fn(
 *   { title: 'Updated Post' }, // body
 *   { id: '456' }, // params
 *   { 'If-Match': 'etag123' } // headers
 * );
 * ```
 * 
 * @example
 * Error handling and validation:
 * ```typescript
 * const api = sliceApi({
 *   endpoints: {
 *     users: {
 *       list: '/users',
 *       // Missing 'create' endpoint
 *     }
 *   },
 *   entity: 'users',
 *   target: {
 *     list: [HttpMethod.GET],
 *     create: [HttpMethod.POST, "body"], // This will log a warning
 *     invalid: [HttpMethod.GET] // This will also log a warning
 *   }
 * });
 * 
 * // In development mode, warnings will be logged for:
 * // - Missing 'create' endpoint in users configuration
 * // - Invalid 'invalid' action not found in endpoints
 * ```
 */
export function sliceApi<
  Endpoint extends Endpoints,
  Config extends SliceApiConfigs<Endpoint, EntityFeature[]>
>(cog: Config): SliceApi<Endpoint, Config> {
  const { entity, target, endpoints, http = new Http() } = cog;
  const paths = endpoints[entity];

  if (!paths) {
    globalAPISlice.warn(`Entity "${String(entity)}" not found in endpoints`);
    return {} as SliceApi<Endpoint, Config>;
  }

  const slice: Record<string, ApiRequest<unknown>> = {};

  Object.entries(target).forEach(([key, data]) => {
    if (paths[key] === undefined || paths[key] === null) {
      globalAPISlice.warn(`Path "${key}" not found for entity "${String(entity)}"`);
      return;
    }
  
    slice[key] = {
      key: `${String(entity)}.${key}`,
      fn: (...args) => {
        const method = (data?.[0] || HttpMethod.GET) as HttpMethod;

        let argIndex = 0;
        let body: unknown = undefined,
          params: Record<string, unknown> | undefined = undefined,
          query: HttpQuery | undefined = undefined,
          headers: Record<string, string> = {};

        if (data?.includes("body")) {
          body = args[argIndex++];
        }

        if (data?.includes("params")) {
          params = args[argIndex++];
        }

        if (data?.includes("query")) {
          query = args[argIndex++];
        }

        if (data?.includes("headers")) {
          headers = args[argIndex++];
        }

        return http.request({
          method,
          url: paths[key],
          body,
          headers,
          params,
          query,
        });
      },
    };
  });

  globalAPISlice.current[entity as string] = slice;
  return slice as SliceApi<Endpoint, Config>;
}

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
export function useApi<DataType, Args extends readonly EntityFeature[] = readonly []>(request: ApiRequest<DataType, Args>) {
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

  let current: Record<string, unknown> = globalAPISlice.current;

  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      const next = current[part];
      if (next && typeof next === 'object') {
        current = next as Record<string, unknown>;
      } else {
        globalAPISlice.warn(`API path "${path}" not found`);
        return null;
      }
    } else {
      globalAPISlice.warn(`API path "${path}" not found`);
      return null;
    }
  }
  
  // Check if final result is an ApiRequest
  if (isApiRequest(current)) {
    return current;
  }
  
  globalAPISlice.warn(`API path "${path}" does not resolve to a valid API request`);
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
export function useApiQuery<T>(apiRequest: ApiRequest<T>) {
  const [apiState, fetch] = useApi(apiRequest);
  
  // Extract data from the API response
  const data = (apiState?.res?.success ? apiState.res.data : null) as T | null;
  const loading = apiState?.fetching || false;
  const error = apiState?.res?.success === false ? apiState.res.error : null;
  
  return [{
    data,
      loading,
      error,
      response: apiState?.res,
    },
    fetch,
  ] as const;
}

