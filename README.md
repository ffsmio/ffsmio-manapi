# @ffsm/manapi

TypeScript utility library for API management and state manipulation.

## Installation

```bash
npm install @ffsm/manapi
```

## Features

- **cloneDeep**: Deep clone objects and arrays
- **createSlice**: Redux-style state management
- **Http**: Full-featured HTTP client with authentication and parameter interpolation
- **makeRequests**: Type-safe API client generation with flexible endpoint configuration
- **flatten**: Flatten nested objects
- **interpolate**: String template interpolation
- **logger**: Colored console logging with environment-based control
- **React integration**: Hooks and providers

## Quick Start

### cloneDeep

```typescript
import { cloneDeep } from '@ffsm/manapi';

const original = { user: { name: "John", hobbies: ["reading"] } };
const cloned = cloneDeep(original);
cloned.user.name = "Jane"; // original is unchanged
```

### createSlice

```typescript
import { createSlice } from '@ffsm/manapi';

const userSlice = createSlice({
  name: 'user',
  initialState: { name: '', age: 0 },
  reducers: {
    setName: (state, action) => { state.name = action.payload; },
    setAge: (state, action) => { state.age = action.payload; }
  }
});

const { setName, setAge } = userSlice.actions;
```

### Http

```typescript
import { Http, HttpMethod } from '@ffsm/manapi';

// Default initialization (uses API_BASE_URL environment variable or "/")
const http = new Http();

// With custom base URL
const http = new Http("https://api.example.com");

// Basic requests
const users = await http.get<User[]>('/users');
const newUser = await http.post<User>('/users', {
  name: 'John Doe',
  email: 'john@example.com'
});

// With URL parameters
const user = await http.get<User>('/users/{id}', null, {
  params: { id: 123 }
});

// With query parameters
const filteredUsers = await http.get<User[]>('/users', {
  page: 1,
  limit: 10,
  role: 'admin'
});

// With custom headers
const data = await http.get<ApiData>('/protected-data', null, {
  headers: { 'X-Custom-Header': 'value' }
});

// Request cancellation
const controller = new AbortController();
const request = http.get('/long-running-endpoint', null, {
  headers: { 'X-Custom': 'value' }
});

// Cancel after 5 seconds
setTimeout(() => controller.abort(), 5000);

try {
  const response = await http.request({
    method: HttpMethod.GET,
    url: '/long-running-endpoint',
    signal: controller.signal
  });
} catch (error) {
  if (error.name === 'AbortError') {
    console.log('Request was cancelled');
  }
}

// Add default headers for all requests
http.addHeaders({
  'X-Client-Version': '1.2.3',
  'X-API-Key': 'my-secret-key'
});

// Custom storage for authentication tokens
http.setStorage(customStorageImplementation);
```

### makeRequests

Type-safe API client generation with flexible endpoint configuration:

```typescript
import { makeRequests, entity, HttpMethod } from '@ffsm/manapi';

// Define API endpoints
const api = makeRequests({
  endpoints: {
    Users: entity({
      // GET request with headers
      getAll: ["users", HttpMethod.GET, "headers"],
      // GET request with params and headers  
      getById: ["users/{id}", HttpMethod.GET, "params", "headers"],
      // POST request with body and headers
      create: ["users", HttpMethod.POST, "body", "headers"],
      // GET request with query, headers, and cancellation support
      search: ["users/search", HttpMethod.GET, "query", "headers", "signal"]
    }),
    Posts: entity({
      getAll: ["posts", HttpMethod.GET, "headers"],
      create: ["posts", HttpMethod.POST, "body", "headers"]
    }, "https://api.posts.com") // Custom base URL for Posts entity
  }
});

// Usage with type safety

// Simple GET with headers
const users = await api.Users.getAll.fn({
  Authorization: "Bearer token"
});

// GET with path parameters and headers
const user = await api.Users.getById.fn(
  { id: "123" },                        // params
  { Authorization: "Bearer token" }     // headers
);

// POST with body and headers
const newUser = await api.Users.create.fn(
  { name: "John", email: "john@example.com" },  // body
  { Authorization: "Bearer token" }             // headers
);

// GET with query, headers, and cancellation
const controller = new AbortController();
const searchResults = await api.Users.search.fn(
  { q: "john", limit: "10" },           // query
  { Authorization: "Bearer token" },    // headers
  controller.signal                     // signal
);

// Cancel the request if needed
controller.abort();
```

### flatten

```typescript
import { flatten } from '@ffsm/manapi';

const nested = {
  user: { profile: { name: "John", age: 30 } },
  settings: { theme: "dark" }
};

const flat = flatten(nested);
// Result: { "user.profile.name": "John", "user.profile.age": 30, "settings.theme": "dark" }
```

### interpolate

```typescript
import { interpolate } from '@ffsm/manapi';

const template = "Hello {user.name}, you have {count} messages";
const result = interpolate(template, {
  user: { name: "John" },
  count: 5
});
// Result: "Hello John, you have 5 messages"
```

### logger

Colored console logging with automatic environment-based control:

```typescript
import { logger } from '@ffsm/manapi';

// Basic logging with colored prefixes
logger.info('User authentication successful');        // Green prefix
logger.warn('API rate limit approaching');           // Yellow prefix  
logger.error('Failed to connect to database');       // Red prefix
logger.debug('Request payload:', requestData);       // Blue prefix
logger.log('General information message');           // Cyan prefix

// Multiple parameters
logger.error('HTTP request failed', { 
  status: 500, 
  url: '/api/users',
  error: errorObject 
});

// Environment-based behavior:
// - Development: Shows colored output with [@ffsm/manapi] prefix
// - Production: No output (automatically disabled)
// - DEBUG=false: No output (explicitly disabled)

// Usage in different scenarios
logger.info('Server started on port:', port);
logger.warn('Deprecated function used:', functionName);
logger.debug('Cache hit for key:', cacheKey);
logger.error('Validation failed:', { field: 'email', value: 'invalid' });
```

### getEnv

Cross-framework environment variable access with automatic prefix detection:

```typescript
import { getEnv } from '@ffsm/manapi';

// Basic usage
const nodeEnv = getEnv('NODE_ENV', 'development');
const apiUrl = getEnv('API_URL', 'http://localhost:3000');
const apiKey = getEnv('API_KEY'); // Returns string | undefined

// Automatically checks framework-specific prefixes:
// API_KEY, REACT_API_KEY, REACT_APP_API_KEY, NEXT_PUBLIC_API_KEY, 
// VITE_API_KEY, PUBLIC_API_KEY, NUXT_PUBLIC_API_KEY, etc.

// Configuration object
const config = {
  apiUrl: getEnv('API_URL', 'http://localhost:3000'),
  debugMode: getEnv('DEBUG', 'false') === 'true',
  port: parseInt(getEnv('PORT', '3000'))
};
```

### isEqual

Deep equality comparison for any data types:

```typescript
import { isEqual } from '@ffsm/manapi';

// Primitive values
console.log(isEqual(42, 42)); // true
console.log(isEqual("hello", "world")); // false

// Objects (order doesn't matter)
const obj1 = { name: "John", age: 30 };
const obj2 = { age: 30, name: "John" };
console.log(isEqual(obj1, obj2)); // true

// Arrays
const arr1 = [1, 2, { id: 3 }];
const arr2 = [1, 2, { id: 3 }];
console.log(isEqual(arr1, arr2)); // true

// Nested structures
const nested1 = { user: { profile: { name: "Alice" } } };
const nested2 = { user: { profile: { name: "Alice" } } };
console.log(isEqual(nested1, nested2)); // true

// Date objects
const date1 = new Date("2023-01-01");
const date2 = new Date("2023-01-01");
console.log(isEqual(date1, date2)); // true

// Common use cases
const hasChanges = !isEqual(formData, originalData);
const shouldUpdate = !isEqual(prevState, nextState);
```

## React Integration

### Authentication Provider

Complete authentication system with automatic token management and refresh:

```typescript
import { createAuthProvider } from '@ffsm/manapi/react';

// Create auth provider with configuration
const {
  Provider: AuthProvider,
  useAuth,
  useRefreshToken,
  useLogin
} = createAuthProvider({
  keys: {
    accessToken: 'access_token',
    refreshToken: 'refresh_token', 
    expiresIn: 'expires_in',
    user: 'user'
  },
  storage: 'localStorage', // or 'sessionStorage', 'cookie'
  apiManageKeys: {
    refresh: 'auth.refresh',
    getMe: 'auth.getMe', 
    login: 'auth.login'
  }
});

// App setup
function App() {
  return (
    <AuthProvider>
      <AuthHandler />
      <Dashboard />
    </AuthProvider>
  );
}

// Auto token refresh and user loading
function AuthHandler() {
  useRefreshToken({
    refresh: async (refreshToken) => {
      const response = await fetch('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: refreshToken })
      });
      return response.json();
    },
    getMe: async (accessToken) => {
      const response = await fetch('/auth/me', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return response.json();
    },
    refreshBeforeExpiry: 5, // Refresh 5 minutes before expiry
    onAutoLogin: (user) => console.log('Auto logged in:', user.name)
  });
  
  return null;
}

// Login component
function LoginForm() {
  const auth = useAuth();
  const { login, logout } = useLogin(async (credentials) => {
    const response = await fetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
    return response.json();
  });
  
  const handleLogin = async () => {
    const result = await login({ email: 'user@example.com', password: 'password' });
    if (result.success) {
      console.log('Login successful');
    }
  };
  
  if (auth.user) {
    return (
      <div>
        <p>Welcome, {auth.user.name}!</p>
        <button onClick={logout}>Logout</button>
      </div>
    );
  }
  
  return <button onClick={handleLogin}>Login</button>;
}

// Protected route
function Dashboard() {
  const auth = useAuth();
  
  if (!auth.initialized) return <div>Loading...</div>;
  if (!auth.user) return <div>Please login</div>;
  
  return (
    <div>
      <h1>Dashboard</h1>
      <p>Token Valid: {!auth.isTokenExpired()}</p>
    </div>
  );
}

// For API requests with auth, use useApiMutation from ApiManageProvider
// import { useApiMutation } from '@ffsm/manapi/react';
```

### API Management with Provider

```typescript
import { ApiManageProvider, useApi, useApiMutation, useApiQuery } from '@ffsm/manapi/react';
import { sliceApi, HttpMethod } from '@ffsm/manapi/react';

// Define API endpoints
const userApi = sliceApi({
  endpoints: {
    users: {
      list: '/users',
      create: '/users',
      getById: '/users/:id',
      update: '/users/:id'
    }
  },
  entity: 'users',
  target: {
    list: [HttpMethod.GET, "query"],
    create: [HttpMethod.POST, "body"],
    getById: [HttpMethod.GET, "params"],
    update: [HttpMethod.PUT, "body", "params"]
  }
});

// App with API Provider
function App() {
  return (
    <ApiManageProvider>
      <UserList />
      <CreateUserForm />
    </ApiManageProvider>
  );
}

// Using useApiQuery for data fetching
function UserList() {
  const [{ data: users, loading, error }, fetchUsers] = useApiQuery(userApi.list);
  
  useEffect(() => {
    fetchUsers({ page: 1, limit: 10 });
  }, [fetchUsers]);
  
  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  
  return (
    <div>
      {users?.map(user => (
        <div key={user.id}>{user.name}</div>
      ))}
    </div>
  );
}

// Using useApiMutation for data modifications
function CreateUserForm() {
  const [createUser, { loading, error }] = useApiMutation('users.create');
  const [formData, setFormData] = useState({ name: '', email: '' });
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    const response = await createUser(formData);
    if (response.success) {
      setFormData({ name: '', email: '' });
    }
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input
        value={formData.name}
        onChange={(e) => setFormData({...formData, name: e.target.value})}
        placeholder="Name"
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Creating...' : 'Create User'}
      </button>
      {error && <div>Error: {error}</div>}
    </form>
  );
}
```

### State Management with Provider

```typescript
import { createProvider } from '@ffsm/manapi/react';

const { Provider: CounterProvider, useProvider: useCounter } = createProvider({
  name: 'counter',
  initialState: { value: 0, step: 1 },
  reducers: {
    increment: (state) => { state.value += state.step; },
    decrement: (state) => { state.value -= state.step; },
    setStep: (state, action) => { state.step = action.payload; }
  }
});

function CounterApp() {
  return (
    <CounterProvider>
      <Counter />
    </CounterProvider>
  );
}

function Counter() {
  const { value, step, increment, decrement, setStep } = useCounter();
  
  return (
    <div>
      <p>Value: {value}, Step: {step}</p>
      <button onClick={increment}>+</button>
      <button onClick={decrement}>-</button>
      <button onClick={() => setStep(5)}>Set Step to 5</button>
    </div>
  );
}
```

### Storage Utility

Unified storage interface for localStorage, sessionStorage, and cookies:

```typescript
import { storage } from '@ffsm/manapi';

// Create storage instances
const localStore = storage.from("localStorage");    // Persistent across sessions
const sessionStore = storage.from("sessionStorage"); // Cleared when tab closes  
const cookieStore = storage.from("cookie");          // Sent with HTTP requests

// All instances have the same interface
localStore.setItem("userToken", "abc123");
sessionStore.setItem("formDraft", JSON.stringify(formData));
cookieStore.setItem("theme", "dark");

// Retrieve data
const token = localStore.getItem("userToken");
const draft = sessionStore.getItem("formDraft");
const theme = cookieStore.getItem("theme");

// Remove data
localStore.removeItem("userToken");
sessionStore.removeItem("formDraft");
cookieStore.removeItem("theme");

// Authentication example
const authStorage = storage.from("localStorage");

function saveAuthTokens(accessToken: string, refreshToken: string) {
  authStorage.setItem("accessToken", accessToken);
  authStorage.setItem("refreshToken", refreshToken);
}

function clearAuthTokens() {
  authStorage.removeItem("accessToken");
  authStorage.removeItem("refreshToken");
}
```

## TypeScript Support

Full TypeScript support with comprehensive type definitions.

## License

MIT

## Contributing

Contributions welcome! Please submit issues and pull requests on GitHub.
