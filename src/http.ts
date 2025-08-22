import { ApiResponse, IStorage } from "./types";
import { flatten } from "./flatten";
import { interpolate } from "./interpolate";
import { getEnv } from "./env";

/**
 * HTTP method enumeration for type-safe request method specification.
 * 
 * @enum {string}
 */
export enum HttpMethod {
  GET = "GET",
  POST = "POST",
  PUT = "PUT",
  PATCH = "PATCH",
  DELETE = "DELETE",
}

/**
 * Type definition for HTTP query parameters. Supports multiple formats
 * for flexible parameter passing.
 * 
 * @typedef {string | Record<string, string> | string[][] | URLSearchParams} HttpQuery
 */
export type HttpQuery =
  | string
  | Record<string, string>
  | string[][]
  | URLSearchParams;

/**
 * Interface defining the structure of an HTTP request configuration.
 * 
 * @interface HttpRequest
 * @property {HttpMethod} method - The HTTP method to use
 * @property {string} url - The endpoint URL (can be relative or absolute)
 * @property {Record<string, string>} [headers] - Optional custom headers
 * @property {unknown} [body] - Request body for POST/PUT/PATCH requests
 * @property {Record<string, unknown>} [params] - URL path parameters for interpolation
 * @property {HttpQuery} [query] - URL query parameters
 * @property {AbortSignal} [signal] - Optional abort signal for request cancellation
 */
export interface HttpRequest {
  method: HttpMethod;
  url: string;
  headers?: Record<string, string>;
  body?: unknown;
  params?: Record<string, unknown>;
  query?: string | Record<string, string> | string[][] | URLSearchParams;
  signal?: AbortSignal;
}

/**
 * A comprehensive HTTP client class that provides a simplified interface for making
 * HTTP requests with built-in authentication, parameter interpolation, and flexible
 * configuration options.
 * 
 * This class offers:
 * - Automatic authentication token handling from various storage sources
 * - URL parameter interpolation using template syntax
 * - Flexible query parameter handling
 * - FormData and JSON request body support
 * - Environment-based configuration
 * - Type-safe request/response handling with TypeScript generics
 * - Consistent error handling and response formatting
 * 
 * The Http class is designed to work across different JavaScript environments
 * (browser, Node.js) and integrates seamlessly with various authentication
 * strategies and storage mechanisms.
 * 
 * @class Http
 * 
 * @example
 * ```typescript
 * // Basic usage
 * const http = new Http();
 * 
 * // GET request with query parameters
 * const users = await http.get<User[]>('/users', { page: 1, limit: 10 });
 * 
 * // POST request with JSON body
 * const newUser = await http.post<User>('/users', {
 *   name: 'John Doe',
 *   email: 'john@example.com'
 * });
 * 
 * // Request with URL parameters
 * const user = await http.get<User>('/users/{id}', null, {
 *   params: { id: 123 }
 * });
 * ```
 * 
 * @example
 * ```typescript
 * // Advanced configuration
 * const http = new Http();
 * 
 * // Add custom headers
 * http.addHeaders({
 *   'X-Client-Version': '1.0.0',
 *   'X-API-Key': 'my-api-key'
 * });
 * 
 * // Set custom storage for authentication
 * http.setStorage(customStorageImplementation);
 * 
 * // Upload file with FormData
 * const formData = new FormData();
 * formData.append('file', fileBlob);
 * formData.append('name', 'document.pdf');
 * 
 * const uploadResponse = await http.post<UploadResult>('/upload', formData);
 * ```
 * 
 * @example
 * ```typescript
 * // Error handling
 * const response = await http.get<ApiData>('/api/data');
 * 
 * if (response.success) {
 *   console.log('Data:', response.data);
 * } else {
 *   console.error('Error:', response.error);
 *   console.log('Status:', response.status);
 * }
 * ```
 * 
 * @example
 * ```typescript
 * // Request cancellation
 * const controller = new AbortController();
 * 
 * const request = http.get('/long-running-endpoint', null, {
 *   headers: { 'X-Custom': 'value' }
 * });
 * 
 * // Cancel after 5 seconds
 * setTimeout(() => controller.abort(), 5000);
 * 
 * try {
 *   const response = await http.request({
 *     method: HttpMethod.GET,
 *     url: '/long-running-endpoint',
 *     signal: controller.signal
 *   });
 * } catch (error) {
 *   if (error.name === 'AbortError') {
 *     console.log('Request was cancelled');
 *   }
 * }
 * ```
 * 
 * @since 1.0.0
 */
export class Http {
  /**
   * Base URL for all HTTP requests. Retrieved from API_BASE_URL environment variable.
   * @private
   */
  private baseURL: string;

  /**
   * Custom storage implementation for token persistence.
   * @private
   */
  private storage!: IStorage;

  /**
   * HTTP method enumeration for convenient access.
   * @readonly
   */
  readonly method = HttpMethod;

  /**
   * Default key name for authentication token storage.
   * Can be overridden via API_TOKEN_KEY environment variable.
   * @static
   */
  static authTokenKey = "access_token";
  
  /**
   * Default header name for authentication.
   * Can be overridden via API_HEADER_KEY environment variable.
   * @static
   */
  static authHeaderKey = "Authorization";
  
  /**
   * Default authentication header type/prefix.
   * Can be overridden via API_HEADER_TYPE environment variable.
   * @static
   */
  static authHeaderType = "Bearer";

  /**
   * List of storage locations to search for authentication tokens.
   * @static
   */
  static authDetectToken = [
    "localStorage",
    "sessionStorage",
    "cookie"
  ];

  /**
   * Extra headers to be added to the next request only. Auto-cleared after use.
   * @static
   */
  static extraHeader: Record<string, string> | null = null;

  /**
   * Default headers applied to all requests.
   * @private
   */
  private defaultHeaders: Record<string, string> = {
    Accept: "application/json",
  };

  /**
   * Creates a new Http client instance.
   * 
   * Initializes the base URL from the API_BASE_URL environment variable,
   * defaulting to "/" if not specified.
   * 
   * @constructor
   * @example
   * ```typescript
   * // Default initialization
   * const http = new Http();
   * 
   * // Will use API_BASE_URL from environment or default to "/"
   * ```
   */
  constructor() {
    this.baseURL = getEnv("API_BASE_URL", "/");
  }

  /**
   * Sets a custom storage implementation for authentication token persistence.
   * 
   * The storage object must implement the IStorage interface with getItem and setItem methods.
   * This allows for custom token storage strategies beyond the default browser storage options.
   * 
   * @param {IStorage} storage - Storage implementation for token persistence
   * @returns {Http} The Http instance for method chaining
   * 
   * @example
   * ```typescript
   * const customStorage = {
   *   getItem: (key: string) => myCustomGet(key),
   *   setItem: (key: string, value: string) => myCustomSet(key, value)
   * };
   * 
   * const http = new Http().setStorage(customStorage);
   * ```
   */
  setStorage(storage: IStorage) {
    this.storage = storage;
    return this;
  }

  /**
   * Type guard to validate if a value can be used as HTTP query parameters.
   * 
   * @param {unknown} query - Value to validate
   * @returns {boolean} True if the value is a valid HttpQuery type
   * 
   * @private
   */
  validQuery(query: unknown): query is HttpQuery {
    if (typeof query === "string" || query instanceof URLSearchParams) {
      return true;
    }

    return false;
  }

  /**
   * Converts request options to a URL query string.
   * 
   * For GET requests, if no explicit query is provided, the request body
   * will be used as query parameters instead.
   * 
   * @param {HttpRequest} options - Request configuration
   * @returns {string} URL-encoded query string
   * 
   * @private
   */
  getQuery(options: HttpRequest) {
    const { method, body, query } = options;
    let queryString = new URLSearchParams(query).toString();

    if (method === this.method.GET && this.validQuery(body)) {
      queryString = new URLSearchParams(body).toString();
    }

    return queryString;
  }

  /**
   * Type guard to check if the request body is FormData.
   * 
   * FormData requires special handling for Content-Type headers
   * and should not be JSON-stringified.
   * 
   * @param {unknown} body - Request body to check
   * @returns {boolean} True if body is FormData
   * 
   * @private
   */
  isFormData(body: unknown): body is FormData {
    return body instanceof FormData;
  }

  /**
   * Adds custom headers to the default headers object.
   * 
   * These headers will be included in all subsequent requests.
   * Headers added here will merge with and potentially override existing default headers.
   * 
   * @param {Record<string, string>} headers - Headers to add to defaults
   * 
   * @example
   * ```typescript
   * const http = new Http();
   * 
   * http.addHeaders({
   *   'X-Client-Version': '1.2.3',
   *   'X-API-Key': 'my-secret-key',
   *   'Accept-Language': 'en-US'
   * });
   * 
   * // These headers will now be included in all requests
   * ```
   */
  addHeaders(headers: Record<string, string>) {
    this.defaultHeaders = {
      ...this.defaultHeaders,
      ...headers,
    };
  }

  /**
   * Retrieves the authentication token from available storage sources.
   * 
   * Searches for tokens in the following order of priority:
   * 1. Custom storage (if set via setStorage)
   * 2. localStorage (if enabled and available)
   * 3. sessionStorage (if enabled and available)  
   * 4. document.cookie (if enabled and available)
   * 
   * The token key, header key, and header type can be configured via environment variables:
   * - API_TOKEN_KEY: Storage key for the token (default: "access_token")
   * - API_HEADER_KEY: HTTP header name (default: "Authorization") 
   * - API_HEADER_TYPE: Header value prefix (default: "Bearer")
   * 
   * @returns {{headerKey: string, value: string}} Object containing the header key and formatted token value
   * 
   * @private
   * 
   * @example
   * ```typescript
   * // With default settings and token "abc123" in localStorage:
   * // Returns: { headerKey: "Authorization", value: "Bearer abc123" }
   * 
   * // With custom environment variables:
   * // API_HEADER_KEY=X-Auth-Token, API_HEADER_TYPE=Token
   * // Returns: { headerKey: "X-Auth-Token", value: "Token abc123" }
   * ```
   */
  getToken() {
    const authTokenKey = getEnv("API_TOKEN_KEY", Http.authTokenKey)?.trim();
    const headerKey = getEnv("API_HEADER_KEY", Http.authHeaderKey)?.trim();
    const headerType = getEnv("API_HEADER_TYPE", Http.authHeaderType)?.trim();

    if (!authTokenKey || !headerKey) {
      return {
        headerKey,
        value: "",
      }
    }

    let token = "";

    if (this.storage) {
      token = (this.storage.getItem(authTokenKey) as string) || "";
    }

    if (typeof window !== "undefined") {
      if (!token && Http.authDetectToken.includes("localStorage")) {
        token = window.localStorage.getItem(authTokenKey) || "";
      }

      if (!token && Http.authDetectToken.includes("sessionStorage")) {
        token = window.sessionStorage.getItem(authTokenKey) || "";
      }

      if (!token && Http.authDetectToken.includes("cookie")) {
        const cookie = document.cookie.split(";").find((c) => c.trim().startsWith(`${authTokenKey}=`));
        token = cookie ? cookie.split("=")[1] : "";
      }
    }

    const result = {
      headerKey,
      value: "",
    };

    if (token) {
      result.value = token;

      if (headerType) {
        result.value = `${headerType} ${token}`;
      }
    }

    return result;
  }

  /**
   * Constructs the complete headers object for an HTTP request.
   * 
   * Merges headers in the following order (later sources override earlier ones):
   * 1. Default headers (Accept: application/json, etc.)
   * 2. Authentication headers (from getToken())
   * 3. Custom headers passed to the method
   * 4. Static extra headers (Http.extraHeader)
   * 
   * Special handling:
   * - For FormData requests, Content-Type header is automatically removed to allow browser to set boundary
   * - For other requests, Content-Type defaults to "application/json"
   * - Authentication header is only added if not already present in custom headers
   * 
   * @param {Record<string, string>} [headers={}] - Custom headers for this request
   * @param {boolean} [isFormData] - Whether the request body is FormData
   * @returns {Record<string, string>} Complete headers object
   * 
   * @private
   */
  getHeaders(headers: Record<string, string> = {}, isFormData?: boolean) {
    const token = this.getToken();

    if (!(token.headerKey in headers) || !headers[token.headerKey]) {
      headers[token.headerKey] = token.value;
    }

    if (isFormData && "Content-Type" in headers) {
      delete headers["Content-Type"];
    } else {
      headers["Content-Type"] = headers["Content-Type"] || "application/json";
    }

    const result = {
      ...this.defaultHeaders,
      ...headers,
      ...Http.extraHeader,
    };

    Http.extraHeader = null;
    return result;
  }

  /**
   * Constructs the complete URL for an HTTP request with parameter interpolation and query strings.
   * 
   * URL Construction Process:
   * 1. Determines if URL is absolute (starts with http:// or https://) or relative
   * 2. For relative URLs, prepends the configured base URL
   * 3. Appends query string parameters (from options.query or options.body for GET requests)
   * 4. Performs parameter interpolation using the flatten utility and interpolate function
   * 
   * Parameter interpolation supports nested object access:
   * - URL: "/users/{user.id}/posts/{post.id}"  
   * - Params: { user: { id: 123 }, post: { id: 456 } }
   * - Result: "/users/123/posts/456"
   * 
   * @param {HttpRequest} options - Request configuration containing URL, params, and query options
   * @returns {string} Complete interpolated URL with query parameters
   * 
   * @private
   * 
   * @example
   * ```typescript
   * // Relative URL with base URL "https://api.example.com"
   * const url = this.getURL({
   *   url: '/users/{id}',
   *   params: { id: 123 },
   *   query: { include: 'profile' }
   * });
   * // Result: "https://api.example.com/users/123?include=profile"
   * 
   * // Absolute URL
   * const url = this.getURL({
   *   url: 'https://other-api.com/data',
   *   query: { format: 'json' }
   * });
   * // Result: "https://other-api.com/data?format=json"
   * ```
   */
  getURL(options: HttpRequest) {
    const { url, params = {} } = options;
    const queryString = this.getQuery(options);

    let finalURL = url;

    if (url.match(/^https?:\/\//)) {
      finalURL = new URL(url).toString();
    } else {
      const baseURL = this.baseURL.replace(/\/+$/, "");
      const cleanUrl = url.replace(/^\/+/, "");
      finalURL = `${baseURL}/${cleanUrl}`;
    }

    if (queryString) {
      const sep = finalURL.includes("?") ? "&" : "?";
      finalURL += `${sep}${queryString}`;
    }

    return interpolate(finalURL, flatten(params));
  }

  /**
   * Prepares the request body based on HTTP method and content type.
   * 
   * Body Processing Rules:
   * - GET and DELETE requests: Returns undefined (no body allowed)
   * - FormData requests: Returns FormData as-is for proper multipart handling
   * - Other requests: JSON-stringifies the body object
   * - Null/undefined body: Returns undefined
   * 
   * @param {HttpRequest} options - Request configuration
   * @returns {string | FormData | undefined} Processed request body
   * 
   * @private
   * 
   * @example
   * ```typescript
   * // JSON body for POST request
   * const body = this.getBody({
   *   method: HttpMethod.POST,
   *   body: { name: 'John', age: 30 }
   * });
   * // Result: '{"name":"John","age":30}'
   * 
   * // FormData for file upload
   * const formData = new FormData();
   * formData.append('file', fileBlob);
   * const body = this.getBody({
   *   method: HttpMethod.POST,
   *   body: formData
   * });
   * // Result: FormData object (unchanged)
   * 
   * // GET request
   * const body = this.getBody({
   *   method: HttpMethod.GET,
   *   body: { query: 'data' }
   * });
   * // Result: undefined (body ignored for GET)
   * ```
   */
  getBody(options: HttpRequest) {
    const { body, method } = options;

    if (method === this.method.GET || method === this.method.DELETE) {
      return undefined;
    }

    if (
      (method === this.method.POST ||
        method === this.method.PUT ||
        method === this.method.PATCH) &&
      this.isFormData(body)
    ) {
      return body;
    }

    return body ? JSON.stringify(body) : undefined;
  }

  /**
   * Makes an HTTP request and returns a standardized API response.
   * 
   * This is the core method that handles:
   * - URL construction with parameter interpolation
   * - Header preparation including authentication
   * - Request body processing
   * - Error handling and response formatting
   * - Type-safe response structure
   * 
   * The response follows a consistent structure:
   * - success: boolean indicating if the request was successful (2xx status)
   * - data: The response data (null if error)
   * - status: HTTP status code
   * - error: Error information (null if successful)
   * 
   * Error types:
   * - "response": Server returned an error response (4xx, 5xx)
   * - "local": Network error, timeout, or other client-side issue
   * 
   * @template Data - Type of the expected response data
   * @param {HttpRequest} options - Complete request configuration
   * @returns {Promise<ApiResponse<Data>>} Standardized API response
   * 
   * @example
   * ```typescript
   * // Successful request
   * const response = await http.request<User>({
   *   method: HttpMethod.GET,
   *   url: '/users/{id}',
   *   params: { id: 123 }
   * });
   * 
   * if (response.success) {
   *   console.log('User:', response.data); // User object
   *   console.log('Status:', response.status); // 200
   * } else {
   *   console.log('Error:', response.error); // Error details
   *   console.log('Status:', response.status); // Error status code
   * }
   * ```
   * 
   * @example
   * ```typescript
   * // Request with abort signal
   * const controller = new AbortController();
   * setTimeout(() => controller.abort(), 5000);
   * 
   * try {
   *   const response = await http.request({
   *     method: HttpMethod.GET,
   *     url: '/slow-endpoint',
   *     signal: controller.signal
   *   });
   * } catch (error) {
   *   // Handle abort or other errors
   * }
   * ```
   */
  async request<Data>(options: HttpRequest): Promise<ApiResponse<Data>> {
    const { method, headers } = options;
    const url = this.getURL(options);

    let result: ApiResponse<Data> = {
      success: false,
      data: null,
      status: 504,
      error: "Interrupted request",
    };

    try {
      const response = await fetch(url, {
        method,
        headers: this.getHeaders(headers, this.isFormData(options.body)),
        body: this.getBody(options),
        signal: options.signal,
      });

      const json = await response.json();
      result.status = response.status;

      if (!response.ok) {
        result.error = {
          message: json?.message || "Unknown error",
          name: json?.name || "UnknownError",
          type: "response"
        };
      } else {
        result.data = json;
      }
    } catch (e) {
      const { message, name } = e as Error;
      result.status = 500;
      result.error = {
        message,
        name,
        type: "local"
      };
    }

    return result;
  }

  /**
   * Makes a GET request to the specified URL.
   * 
   * GET requests are typically used for data retrieval. Query parameters can be
   * provided either through the query parameter or the body parameter.
   * 
   * @template Data - Type of the expected response data
   * @param {string} url - The endpoint URL (supports parameter interpolation)
   * @param {HttpQuery} [query] - Query parameters to append to URL
   * @param {Pick<HttpRequest, "headers" | "params">} [options] - Additional request options
   * @returns {Promise<ApiResponse<Data>>} The API response
   * 
   * @example
   * ```typescript
   * // Simple GET request
   * const users = await http.get<User[]>('/users');
   * 
   * // GET with query parameters
   * const filteredUsers = await http.get<User[]>('/users', {
   *   page: 1,
   *   limit: 10,
   *   role: 'admin'
   * });
   * 
   * // GET with URL parameters
   * const user = await http.get<User>('/users/{id}', null, {
   *   params: { id: 123 }
   * });
   * 
   * // GET with custom headers
   * const data = await http.get<ApiData>('/protected-data', null, {
   *   headers: { 'X-Custom-Header': 'value' }
   * });
   * ```
   */
  get<Data>(
    url: string,
    query?: HttpQuery,
    options?: Pick<HttpRequest, "headers" | "params">,
  ) {
    return this.request<Data>({
      ...options,
      method: this.method.GET,
      url,
      query,
    });
  }

  /**
   * Makes a POST request to the specified URL.
   * 
   * POST requests are typically used for creating new resources or submitting data.
   * The request body can be a plain object (will be JSON-stringified) or FormData
   * for file uploads.
   * 
   * @template Data - Type of the expected response data
   * @param {string} url - The endpoint URL (supports parameter interpolation)
   * @param {unknown} [body] - Request body data (object or FormData)
   * @param {Pick<HttpRequest, "headers" | "params">} [options] - Additional request options
   * @returns {Promise<ApiResponse<Data>>} The API response
   * 
   * @example
   * ```typescript
   * // Create a new user
   * const newUser = await http.post<User>('/users', {
   *   name: 'John Doe',
   *   email: 'john@example.com',
   *   role: 'user'
   * });
   * 
   * // Upload a file
   * const formData = new FormData();
   * formData.append('file', fileBlob);
   * formData.append('description', 'Profile picture');
   * 
   * const uploadResult = await http.post<UploadResponse>('/upload', formData);
   * 
   * // POST with URL parameters
   * const comment = await http.post<Comment>('/posts/{postId}/comments', {
   *   content: 'Great post!',
   *   author: 'John'
   * }, {
   *   params: { postId: 123 }
   * });
   * 
   * // POST with custom headers
   * const result = await http.post<Result>('/api/data', data, {
   *   headers: { 'X-Idempotency-Key': 'unique-key-123' }
   * });
   * ```
   */
  post<Data>(
    url: string,
    body?: unknown,
    options?: Pick<HttpRequest, "headers" | "params">,
  ) {
    return this.request<Data>({
      ...options,
      method: this.method.POST,
      url,
      body,
    });
  }

  /**
   * Makes a PUT request to the specified URL.
   * 
   * PUT requests are typically used for updating existing resources or creating
   * resources with a specific identifier. PUT is idempotent, meaning multiple
   * identical requests should have the same effect.
   * 
   * @template Data - Type of the expected response data
   * @param {string} url - The endpoint URL (supports parameter interpolation)
   * @param {unknown} [body] - Request body data (object or FormData)
   * @param {Pick<HttpRequest, "headers" | "params">} [options] - Additional request options
   * @returns {Promise<ApiResponse<Data>>} The API response
   * 
   * @example
   * ```typescript
   * // Update a user completely
   * const updatedUser = await http.put<User>('/users/{id}', {
   *   name: 'John Smith',
   *   email: 'john.smith@example.com',
   *   role: 'admin',
   *   active: true
   * }, {
   *   params: { id: 123 }
   * });
   * 
   * // Replace document content
   * const document = await http.put<Document>('/documents/{id}', {
   *   title: 'Updated Title',
   *   content: 'New document content...',
   *   tags: ['important', 'updated']
   * }, {
   *   params: { id: 'doc-456' }
   * });
   * 
   * // PUT with custom headers
   * const result = await http.put<Result>('/resources/{id}', data, {
   *   params: { id: 789 },
   *   headers: { 'If-Match': 'etag-value' }
   * });
   * ```
   */
  put<Data>(
    url: string,
    body?: unknown,
    options?: Pick<HttpRequest, "headers" | "params">,
  ) {
    return this.request<Data>({
      ...options,
      method: this.method.PUT,
      url,
      body,
    });
  }

  /**
   * Makes a PATCH request to the specified URL.
   * 
   * PATCH requests are used for partial updates to existing resources.
   * Unlike PUT, PATCH only modifies the specified fields, leaving other
   * fields unchanged.
   * 
   * @template Data - Type of the expected response data
   * @param {string} url - The endpoint URL (supports parameter interpolation)
   * @param {unknown} [body] - Request body data with fields to update
   * @param {Pick<HttpRequest, "headers" | "params">} [options] - Additional request options
   * @returns {Promise<ApiResponse<Data>>} The API response
   * 
   * @example
   * ```typescript
   * // Partially update a user (only email)
   * const updatedUser = await http.patch<User>('/users/{id}', {
   *   email: 'new-email@example.com'
   * }, {
   *   params: { id: 123 }
   * });
   * 
   * // Update specific fields of a document
   * const document = await http.patch<Document>('/documents/{id}', {
   *   title: 'New Title',
   *   lastModified: new Date().toISOString()
   * }, {
   *   params: { id: 'doc-456' }
   * });
   * 
   * // Patch with conditional headers
   * const result = await http.patch<Result>('/resources/{id}', {
   *   status: 'published'
   * }, {
   *   params: { id: 789 },
   *   headers: { 'If-Unmodified-Since': lastModified }
   * });
   * ```
   */
  patch<Data>(
    url: string,
    body?: unknown,
    options?: Pick<HttpRequest, "headers" | "params">,
  ) {
    return this.request<Data>({
      ...options,
      method: this.method.PATCH,
      url,
      body,
    });
  }

  /**
   * Makes a DELETE request to the specified URL.
   * 
   * DELETE requests are used to remove existing resources. DELETE requests
   * typically don't include a request body, though some APIs may accept one.
   * 
   * @template Data - Type of the expected response data
   * @param {string} url - The endpoint URL (supports parameter interpolation)
   * @param {Pick<HttpRequest, "headers" | "params">} [options] - Additional request options
   * @returns {Promise<ApiResponse<Data>>} The API response
   * 
   * @example
   * ```typescript
   * // Delete a user by ID
   * const result = await http.delete<{success: boolean}>('/users/{id}', {
   *   params: { id: 123 }
   * });
   * 
   * if (result.success) {
   *   console.log('User deleted successfully');
   * }
   * 
   * // Delete with custom headers
   * const deleteResult = await http.delete('/documents/{id}', {
   *   params: { id: 'doc-456' },
   *   headers: { 'X-Confirm-Delete': 'true' }
   * });
   * 
   * // Bulk delete (if API supports it)
   * const bulkResult = await http.delete<{deleted: number}>('/users/bulk', {
   *   headers: { 'X-Delete-Criteria': 'inactive=true' }
   * });
   * ```
   */
  delete<Data>(url: string, options?: Pick<HttpRequest, "headers" | "params">) {
    return this.request<Data>({
      ...options,
      method: this.method.DELETE,
      url,
    });
  }
}
