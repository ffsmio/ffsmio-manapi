import { Http, HttpMethod, HttpQuery } from "./http";
import { ApiResponse } from "./types";

/**
 * Supported request features that can be used to configure API endpoints.
 * These features define what parameters each endpoint accepts.
 * 
 * @typedef {string} RequestFeature
 * @property {"body"} body - Request body for POST/PUT/PATCH requests
 * @property {"params"} params - URL path parameters for parameter interpolation
 * @property {"query"} query - URL query string parameters
 * @property {"headers"} headers - HTTP headers
 * @property {"signal"} signal - AbortSignal for request cancellation
 */
export type RequestFeature = "body" | "params" | "query" | "headers" | "signal";

/**
 * Type helper that extracts body argument from request features.
 * Returns a tuple with body parameter if "body" feature is present, empty tuple otherwise.
 * 
 * @template T - Array of request features
 * @internal
 */
type BodyArg<T extends readonly RequestFeature[]> = "body" extends T[number] ? [body: unknown] : [];

/**
 * Type helper that extracts params argument from request features.
 * Returns a tuple with params parameter if "params" feature is present, empty tuple otherwise.
 * 
 * @template T - Array of request features
 * @internal
 */
type ParamsArg<T extends readonly RequestFeature[]> = "params" extends T[number] ? [params: Record<string, unknown>] : [];

/**
 * Type helper that extracts query argument from request features.
 * Returns a tuple with query parameter if "query" feature is present, empty tuple otherwise.
 * 
 * @template T - Array of request features
 * @internal
 */
type QueryArg<T extends readonly RequestFeature[]> = "query" extends T[number] ? [query: HttpQuery] : [];

/**
 * Type helper that extracts headers argument from request features.
 * Returns a tuple with headers parameter if "headers" feature is present, empty tuple otherwise.
 * 
 * @template T - Array of request features
 * @internal
 */
type HeadersArg<T extends readonly RequestFeature[]> = "headers" extends T[number] ? [headers: Record<string, string>] : [];

/**
 * Type helper that extracts signal argument from request features.
 * Returns a tuple with signal parameter if "signal" feature is present, empty tuple otherwise.
 * 
 * @template T - Array of request features
 * @internal
 */
type SignalArg<T extends readonly RequestFeature[]> = "signal" extends T[number] ? [signal: AbortSignal] : [];

/**
 * Constructs the argument tuple for API request functions based on enabled features.
 * The order of arguments follows the pattern: body, params, query, headers, signal.
 * Only arguments for enabled features are included in the final tuple.
 * 
 * @template T - Array of request features that are enabled for this endpoint
 * 
 * @example
 * ```typescript
 * // For features ["headers", "body"]
 * type Args = RequestArgs<["headers", "body"]>; // [body: unknown, headers: Record<string, string>]
 * 
 * // For features ["query", "signal"] 
 * type Args = RequestArgs<["query", "signal"]>; // [query: HttpQuery, signal: AbortSignal]
 * ```
 */
export type RequestArgs<T extends readonly RequestFeature[]> = [
  ...BodyArg<T>,
  ...ParamsArg<T>,
  ...QueryArg<T>,
  ...HeadersArg<T>,
  ...SignalArg<T>
];

/**
 * Defines the structure of an API endpoint configuration.
 * An endpoint consists of a URL path, HTTP method, and optional request features.
 * 
 * @template Args - Array of request features supported by this endpoint
 * 
 * @example
 * ```typescript
 * // Simple GET endpoint with headers
 * type GetUser = EndpointItem<["headers"]>; // [string, HttpMethod, "headers"]
 * 
 * // POST endpoint with body and headers
 * type CreateUser = EndpointItem<["body", "headers"]>; // [string, HttpMethod, "body", "headers"]
 * ```
 */
export type EndpointItem<Args extends readonly RequestFeature[] = []> = [string, HttpMethod, ...Args];

/**
 * Creates an entity configuration object for use with makeRequests.
 * An entity groups related API endpoints together and can optionally
 * specify a custom HTTP instance or base URL.
 * 
 * @template T - Record of action names to endpoint configurations
 * @param {T} target - Object mapping action names to endpoint configurations
 * @param {string | Http} [http] - Optional HTTP instance or base URL for this entity
 * @returns {object} Entity configuration object with target actions and optional HTTP instance
 * 
 * @example
 * ```typescript
 * // Basic entity with default HTTP settings
 * const users = entity({
 *   getAll: ["users", HttpMethod.GET, "headers"],
 *   create: ["users", HttpMethod.POST, "headers", "body"]
 * });
 * 
 * // Entity with custom base URL
 * const posts = entity({
 *   getAll: ["posts", HttpMethod.GET, "headers"],
 *   create: ["posts", HttpMethod.POST, "headers", "body"]
 * }, "https://api.posts.com");
 * 
 * // Entity with custom Http instance
 * const customHttp = new Http("https://api.custom.com");
 * const comments = entity({
 *   getAll: ["comments", HttpMethod.GET, "headers"]
 * }, customHttp);
 * ```
 * 
 * @since 1.0.0
 */
export function entity<T extends Record<string, readonly [string, HttpMethod, ...RequestFeature[]]>>(
  target: T,
  http?: string | Http
) {
  return { target, http };
}

/**
 * Type definition for the endpoints configuration object.
 * Maps entity names to their corresponding entity configurations.
 * Each entity contains a target object with action definitions and an optional HTTP instance.
 * 
 * @example
 * ```typescript
 * const endpoints: Endpoints = {
 *   Users: {
 *     target: {
 *       getAll: ["users", HttpMethod.GET, "headers"],
 *       create: ["users", HttpMethod.POST, "headers", "body"]
 *     }
 *   },
 *   Posts: {
 *     http: "https://api.posts.com",
 *     target: {
 *       getAll: ["posts", HttpMethod.GET, "headers"]
 *     }
 *   }
 * };
 * ```
 */
export type Endpoints = {
  [entityName: string]: {
    http?: string | Http;
    target: {
      [actionName: string]: readonly [string, HttpMethod, ...RequestFeature[]];
    }
  };
}

/**
 * Represents a single API request function with its metadata.
 * Each API request has a unique key for identification and a function
 * that accepts type-safe arguments based on the endpoint's features.
 * 
 * @template Data - The expected response data type
 * @template Args - Array of request features that determine function arguments
 * 
 * @property {string} key - Unique identifier for this API request (format: "EntityName.actionName")
 * @property {Function} fn - Type-safe function that makes the actual HTTP request
 * 
 * @example
 * ```typescript
 * // For an endpoint with "headers" and "body" features
 * const createUser: ApiRequest<User, ["headers", "body"]> = {
 *   key: "Users.create",
 *   fn: (body: unknown, headers: Record<string, string>) => Promise<ApiResponse<User>>
 * };
 * 
 * // Usage
 * const response = await createUser.fn(
 *   { name: "John", email: "john@example.com" },
 *   { Authorization: "Bearer token" }
 * );
 * ```
 */
export interface ApiRequest<Data = any, Args extends readonly RequestFeature[] = readonly []> {
  key: string;
  fn: (...args: RequestArgs<Args>) => Promise<ApiResponse<Data>>;
}

/**
 * Configuration options for the makeRequests function.
 * 
 * @template RE - The endpoints configuration type
 * @internal
 */
interface MakeApiRequestOptions<
  RE extends Endpoints
> {
  endpoints: RE;
}

/**
 * Result type returned by makeRequests function.
 * Maps each entity to its corresponding API request functions with proper type inference.
 * The type system ensures that each function has the correct argument signature
 * based on the endpoint's configured features.
 * 
 * @template Endpoint - The endpoints configuration type
 * 
 * @example
 * ```typescript
 * const api = makeRequests({
 *   endpoints: {
 *     Users: entity({
 *       getAll: ["users", HttpMethod.GET, "headers"],
 *       create: ["users", HttpMethod.POST, "headers", "body"]
 *     })
 *   }
 * });
 * 
 * // api.Users.getAll.fn requires 1 argument (headers)
 * api.Users.getAll.fn({ Authorization: "Bearer token" });
 * 
 * // api.Users.create.fn requires 2 arguments (body, headers)
 * api.Users.create.fn(
 *   { name: "John" },
 *   { Authorization: "Bearer token" }
 * );
 * ```
 */
export type MakeApiRequestResult<Endpoint extends Endpoints> = {
  [K in keyof Endpoint]: {
    [A in keyof Endpoint[K]["target"]]: Endpoint[K]["target"][A] extends readonly [string, HttpMethod, ...infer Args]
      ? Args extends readonly RequestFeature[]
        ? ApiRequest<unknown, Args>
        : ApiRequest<unknown, []>
      : ApiRequest<unknown, []>;
  };
}

/**
 * Processes function arguments and maps them to HTTP request parameters
 * based on the endpoint's configured features. Arguments are processed
 * in a specific order: body, params, query, headers, signal.
 * 
 * @param {unknown[]} data - Array of arguments passed to the API function
 * @param {RequestFeature[]} features - Array of features enabled for this endpoint
 * @returns {object} Object containing mapped parameters for HTTP request
 * 
 * @internal
 * 
 * @example
 * ```typescript
 * // For endpoint with features ["headers", "body"]
 * const params = getParams(
 *   [{ name: "John" }, { Authorization: "Bearer token" }],
 *   ["headers", "body"]
 * );
 * // Returns: { body: { name: "John" }, headers: { Authorization: "Bearer token" } }
 * ```
 */
function getParams(data: unknown[], features: RequestFeature[]) {
  let argIndex = 0;
  const params: Record<string, unknown> = {};

  ["body", "params", "query", "headers", "signal"].forEach((feature) => {
    if (features.includes(feature as RequestFeature)) {
      params[feature] = data[argIndex++];
    }
  });

  return params as {
    body: unknown | undefined;
    params: Record<string, unknown> | undefined;
    query: HttpQuery | undefined;
    headers: Record<string, string> | undefined;
    signal: AbortSignal | undefined;
  };
}

/**
 * Creates or retrieves an Http instance for making requests.
 * If the input is already an Http instance, it's returned as-is.
 * If it's a string (base URL), a new Http instance is created.
 * If undefined, a new Http instance with default settings is created.
 * 
 * @param {string | Http | undefined} http - HTTP instance, base URL string, or undefined
 * @returns {Http} Http instance ready for making requests
 * 
 * @internal
 * 
 * @example
 * ```typescript
 * const http1 = getHttp("https://api.example.com"); // Creates new Http instance
 * const http2 = getHttp(existingHttpInstance);      // Returns existing instance
 * const http3 = getHttp(undefined);                 // Creates default Http instance
 * ```
 */
function getHttp(http: string | Http | undefined): Http {
  if (http instanceof Http) {
    return http;
  }

  return new Http(http);
}

/**
 * Creates a type-safe API client from endpoint configurations.
 * 
 * This function takes a configuration object defining API endpoints organized by entities
 * and returns a client object with type-safe request functions. Each endpoint can specify
 * which features it supports (body, params, query, headers, signal), and the resulting
 * functions will have the correct argument signatures enforced at compile-time.
 * 
 * Features are processed in a specific order: body → params → query → headers → signal.
 * Only the features specified in the endpoint configuration will be required as arguments.
 * 
 * @template RE - The endpoints configuration type
 * @param {MakeApiRequestOptions<RE>} options - Configuration object containing endpoint definitions
 * @param {RE} options.endpoints - Object mapping entity names to their endpoint configurations
 * @returns {MakeApiRequestResult<RE>} Type-safe API client with request functions
 * 
 * @example
 * ```typescript
 * // Define API endpoints
 * const api = makeRequests({
 *   endpoints: {
 *     Users: entity({
 *       // GET request with headers
 *       getAll: ["users", HttpMethod.GET, "headers"],
 *       // GET request with params and headers  
 *       getById: ["users/{id}", HttpMethod.GET, "params", "headers"],
 *       // POST request with body and headers
 *       create: ["users", HttpMethod.POST, "body", "headers"],
 *       // GET request with query, headers, and cancellation support
 *       search: ["users/search", HttpMethod.GET, "query", "headers", "signal"]
 *     }),
 *     Posts: entity({
 *       getAll: ["posts", HttpMethod.GET, "headers"],
 *       create: ["posts", HttpMethod.POST, "body", "headers"]
 *     }, "https://api.posts.com") // Custom base URL for Posts entity
 *   }
 * });
 * 
 * // Usage with type safety
 * 
 * // Simple GET with headers
 * const users = await api.Users.getAll.fn({
 *   Authorization: "Bearer token"
 * });
 * 
 * // GET with path parameters and headers
 * const user = await api.Users.getById.fn(
 *   { id: "123" },                        // params
 *   { Authorization: "Bearer token" }     // headers
 * );
 * 
 * // POST with body and headers
 * const newUser = await api.Users.create.fn(
 *   { name: "John", email: "john@example.com" },  // body
 *   { Authorization: "Bearer token" }             // headers
 * );
 * 
 * // GET with query, headers, and cancellation
 * const controller = new AbortController();
 * const searchResults = await api.Users.search.fn(
 *   { q: "john", limit: "10" },           // query
 *   { Authorization: "Bearer token" },    // headers
 *   controller.signal                     // signal
 * );
 * 
 * // Cancel the request if needed
 * controller.abort();
 * ```
 * 
 * @example
 * ```typescript
 * // Using with different HTTP instances per entity
 * const api = makeRequests({
 *   endpoints: {
 *     // Default HTTP settings
 *     Users: entity({
 *       getAll: ["users", HttpMethod.GET, "headers"]
 *     }),
 *     
 *     // Custom base URL
 *     Posts: entity({
 *       getAll: ["posts", HttpMethod.GET, "headers"]
 *     }, "https://api.posts.com"),
 *     
 *     // Custom Http instance with specific configuration
 *     Files: entity({
 *       upload: ["files", HttpMethod.POST, "body", "headers"]
 *     }, new Http("https://files.example.com"))
 *   }
 * });
 * ```
 * 
 * @see {@link entity} For creating entity configurations
 * @see {@link RequestFeature} For available endpoint features
 * @see {@link Http} For HTTP client configuration
 * 
 * @since 1.0.0
 */
export function makeRequests<RE extends Endpoints>({
  endpoints
}: MakeApiRequestOptions<RE>): MakeApiRequestResult<RE> {
  const result: Record<string, unknown> = {};

  Object.entries(endpoints).forEach(([entity, actions]) => {
    const instance = getHttp(actions.http);
    const list: Record<string, unknown> = {};

    Object.entries(actions.target).forEach(([actionName, params]) => {
      const key = `${entity}.${actionName}`;
      const [url, method, ...features] = params;
      list[actionName] = {
        key,
        fn: (...args: unknown[]) => {
          return instance.request({
            url,
            method,
            ...getParams(args, features),
          });
        },
      };
    });

    result[entity] = list;
  });

  return result as MakeApiRequestResult<RE>;
}
