# @ffsm/manapi

A comprehensive TypeScript utility library for API management and data manipulation, providing type-safe utilities for modern web applications.

## Installation

```bash
npm install @ffsm/manapi
# or
yarn add @ffsm/manapi
# or
pnpm add @ffsm/manapi
```

## Features

- 🔧 **Deep Cloning**: Type-safe deep cloning for complex data structures
- ⚡ **State Management**: Redux-style slice creation with React Context integration
- 🌐 **API Management**: Simplified API request handling with TypeScript inference
- 📊 **Data Utilities**: Flatten objects, transform strings, and equality checking
- 🎯 **Type Safety**: Full TypeScript support with strict type checking
- 📦 **Tree Shakeable**: Import only what you need

## API Reference

### cloneDeep

Creates a deep clone of a value, recursively copying all nested objects and arrays.

#### Import

```typescript
import { cloneDeep } from '@ffsm/manapi/clone-deep';
```

#### Syntax

```typescript
function cloneDeep<T>(value: T): T
```

#### Parameters

- `value` - The value to be deeply cloned (any type)

#### Returns

A deep clone of the input value with the same type.

#### Supported Types

- **Primitive values**: strings, numbers, booleans, null, undefined
- **Arrays**: recursively cloned with all nested elements
- **Plain objects**: recursively cloned with all nested properties  
- **Date objects**: creates new Date instance preserving the original value
- **RegExp objects**: creates new RegExp with same pattern and flags
- **Map objects**: recursively clones both keys and values
- **Set objects**: recursively clones all values
- **Other object types**: returned as-is without cloning

#### Examples

```typescript
// Clone primitive values
const str = cloneDeep("hello"); // "hello"
const num = cloneDeep(42); // 42
const bool = cloneDeep(true); // true

// Clone arrays
const originalArray = [1, [2, 3], { a: 4 }];
const clonedArray = cloneDeep(originalArray);
// clonedArray is a completely separate instance

// Clone objects
const originalObj = { 
  name: "John", 
  nested: { age: 30 },
  hobbies: ["reading", "coding"]
};
const clonedObj = cloneDeep(originalObj);
// All nested objects and arrays are also cloned

// Clone Date objects
const originalDate = new Date("2023-01-01");
const clonedDate = cloneDeep(originalDate);
// clonedDate is a new Date instance with the same value

// Clone RegExp objects
const originalRegex = /hello/gi;
const clonedRegex = cloneDeep(originalRegex);
// clonedRegex is a new RegExp with same pattern and flags

// Clone Map objects
const originalMap = new Map([
  ["key1", { value: 1 }],
  ["key2", { value: 2 }]
]);
const clonedMap = cloneDeep(originalMap);
// Both keys and values are recursively cloned

// Clone Set objects
const originalSet = new Set([
  { id: 1, name: "Item 1" },
  { id: 2, name: "Item 2" }
]);
const clonedSet = cloneDeep(originalSet);
// All values in the Set are recursively cloned
```

#### Use Cases

- **State Management**: Clone state objects before mutations in reducers
- **Form Handling**: Create independent copies of form data
- **Undo/Redo**: Store snapshots of application state
- **API Responses**: Clone API data before processing
- **Testing**: Create isolated test data copies

#### Performance Notes

- The function uses recursive traversal, so performance scales with object depth
- For very large or deeply nested objects, consider using shallow cloning when deep cloning isn't necessary
- Primitive values are returned directly without cloning overhead

#### TypeScript Support

```typescript
interface User {
  id: number;
  name: string;
  preferences: {
    theme: string;
    notifications: boolean;
  };
  tags: string[];
}

const user: User = {
  id: 1,
  name: "John",
  preferences: { theme: "dark", notifications: true },
  tags: ["admin", "user"]
};

// TypeScript infers the return type as User
const clonedUser = cloneDeep(user);
```

### createSlice

Creates a Redux-style slice with actions and reducer, similar to Redux Toolkit's createSlice but optimized for React Context usage.

#### Import

```typescript
import { createSlice } from '@ffsm/manapi/create-slice';
import type { PayloadAction } from '@ffsm/manapi/create-slice';
```

#### Syntax

```typescript
function createSlice<State, Reducers, Name>(
  options: CreateSliceOptions<State, Reducers, Name>
): Slice<State, Reducers, Name>
```

#### Parameters

- `options.name` - Unique name for the slice (used as action type prefix)
- `options.initialState` - Initial state value or function that returns initial state
- `options.reducers` - Object containing reducer functions for each action

#### Returns

An object containing:
- `name` - The slice name
- `actions` - Auto-generated action creators
- `reducer` - Combined reducer function

#### Key Features

- **Immutable Updates**: Uses `cloneDeep` internally, allowing direct state mutations in reducers
- **Performance Optimized**: Only triggers re-renders when state actually changes (using `isEqual`)
- **Type Safety**: Full TypeScript support with action payload inference
- **Redux Compatible**: Actions follow Redux Standard Action format
- **Auto Action Creators**: Automatically generates action creators from reducer names

#### Basic Example

```typescript
// Simple counter slice
const counterSlice = createSlice({
  name: 'counter',
  initialState: { value: 0 },
  reducers: {
    increment: (state) => {
      state.value += 1; // Direct mutation is safe
    },
    decrement: (state) => {
      state.value -= 1;
    },
    incrementByAmount: (state, action: PayloadAction<number>) => {
      state.value += action.payload;
    },
    reset: (state) => {
      state.value = 0;
    }
  }
});

// Extract action creators
const { increment, decrement, incrementByAmount, reset } = counterSlice.actions;

// Generated actions
console.log(increment()); 
// { type: 'counter/increment' }

console.log(incrementByAmount(5)); 
// { type: 'counter/incrementByAmount', payload: 5 }

// Use reducer
const initialState = { value: 0 };
const newState = counterSlice.reducer(initialState, increment());
console.log(newState); // { value: 1 }
```

#### Advanced Example - Todo List

```typescript
interface Todo {
  id: string;
  text: string;
  completed: boolean;
  createdAt: Date;
}

interface TodoState {
  todos: Todo[];
  filter: 'all' | 'active' | 'completed';
  searchTerm: string;
}

const todoSlice = createSlice({
  name: 'todos',
  initialState: (): TodoState => ({
    todos: [],
    filter: 'all',
    searchTerm: ''
  }),
  reducers: {
    addTodo: (state, action: PayloadAction<{ text: string }>) => {
      const newTodo: Todo = {
        id: `todo_${Date.now()}`,
        text: action.payload.text,
        completed: false,
        createdAt: new Date()
      };
      state.todos.push(newTodo);
    },
    
    toggleTodo: (state, action: PayloadAction<string>) => {
      const todo = state.todos.find(t => t.id === action.payload);
      if (todo) {
        todo.completed = !todo.completed;
      }
    },
    
    deleteTodo: (state, action: PayloadAction<string>) => {
      state.todos = state.todos.filter(t => t.id !== action.payload);
    },
    
    editTodo: (state, action: PayloadAction<{ id: string; text: string }>) => {
      const todo = state.todos.find(t => t.id === action.payload.id);
      if (todo) {
        todo.text = action.payload.text;
      }
    },
    
    setFilter: (state, action: PayloadAction<TodoState['filter']>) => {
      state.filter = action.payload;
    },
    
    setSearchTerm: (state, action: PayloadAction<string>) => {
      state.searchTerm = action.payload;
    },
    
    clearCompleted: (state) => {
      state.todos = state.todos.filter(todo => !todo.completed);
    },
    
    toggleAllTodos: (state) => {
      const allCompleted = state.todos.every(todo => todo.completed);
      state.todos.forEach(todo => {
        todo.completed = !allCompleted;
      });
    }
  }
});

// Extract actions
const {
  addTodo,
  toggleTodo,
  deleteTodo,
  editTodo,
  setFilter,
  setSearchTerm,
  clearCompleted,
  toggleAllTodos
} = todoSlice.actions;
```

#### React Context Integration

```typescript
import { createProvider } from '@ffsm/manapi/react';

// Create a provider using the slice
const TodoProvider = createProvider({
  name: 'TodoProvider',
  initialState: todoSlice.initialState,
  reducers: {
    // Use slice actions directly
    addTodo: todoSlice.actions.addTodo,
    toggleTodo: todoSlice.actions.toggleTodo,
    // ... other actions
  }
});

// In your React app
function App() {
  return (
    <TodoProvider.Provider>
      <TodoList />
    </TodoProvider.Provider>
  );
}

function TodoList() {
  const { todos, addTodo, toggleTodo } = TodoProvider.useProvider();
  
  const handleAddTodo = (text: string) => {
    addTodo({ text });
  };
  
  return (
    <div>
      {todos.map(todo => (
        <div key={todo.id} onClick={() => toggleTodo(todo.id)}>
          {todo.text}
        </div>
      ))}
    </div>
  );
}
```

#### Async Operations

```typescript
interface UserState {
  data: User | null;
  loading: boolean;
  error: string | null;
}

const userSlice = createSlice({
  name: 'user',
  initialState: (): UserState => ({
    data: null,
    loading: false,
    error: null
  }),
  reducers: {
    fetchUserStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    
    fetchUserSuccess: (state, action: PayloadAction<User>) => {
      state.loading = false;
      state.data = action.payload;
      state.error = null;
    },
    
    fetchUserFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },
    
    clearUser: (state) => {
      state.data = null;
      state.error = null;
    }
  }
});

// Async action creator (thunk-like)
const fetchUser = (userId: string) => async (dispatch: Dispatch) => {
  dispatch(userSlice.actions.fetchUserStart());
  
  try {
    const user = await api.getUser(userId);
    dispatch(userSlice.actions.fetchUserSuccess(user));
  } catch (error) {
    dispatch(userSlice.actions.fetchUserFailure(error.message));
  }
};
```

#### Performance Features

- **Smart Re-rendering**: Only triggers re-renders when state actually changes
- **Deep Equality Check**: Uses efficient deep equality comparison
- **Immutable Updates**: Clones state only when mutations occur
- **Type-safe Actions**: Full TypeScript inference for action payloads

#### Best Practices

1. **Keep slice names unique** across your application
2. **Use TypeScript interfaces** for complex state shapes
3. **Normalize nested data** for better performance
4. **Group related state** in the same slice
5. **Use function initialState** for complex initial values
6. **Keep reducers pure** - no side effects

---

## CreateSlice Types

The createSlice module exports several TypeScript types that provide type safety and better development experience when working with Redux-style state management.

### `PayloadAction<Payload, Type, Meta, Error>`

A flexible action type that follows the Flux Standard Action (FSA) format with optional payload, metadata, and error properties.

```typescript
type PayloadAction<
  Payload = never,
  Type = string,
  Meta = never,
  Error = never
> = {
  type: Type;
} & (conditional payload/meta/error properties)
```

#### Type Parameters

- **`Payload`** - Type of the action payload (use `never` for no payload)
- **`Type`** - Type of the action type identifier (defaults to `string`)
- **`Meta`** - Type of the metadata (use `never` for no metadata)
- **`Error`** - Type of the error information (use `never` for no error)

#### Usage Examples

```typescript
import { PayloadAction } from '@ffsm/manapi';

// Simple action without payload
type ResetAction = PayloadAction<never, 'RESET'>;
// Result: { type: 'RESET' }

// Action with payload
type SetValueAction = PayloadAction<number, 'SET_VALUE'>;
// Result: { type: 'SET_VALUE', payload: number }

// Action with payload and metadata
type UpdateAction = PayloadAction<
  { name: string; email: string },
  'UPDATE_USER',
  { timestamp: number; userId: string }
>;
// Result: { type: 'UPDATE_USER', payload: {...}, meta: {...} }

// Action with all properties
type ErrorAction = PayloadAction<
  string,
  'API_ERROR',
  { requestId: string },
  { code: number; message: string }
>;
// Result: { type: 'API_ERROR', payload: string, meta: {...}, err: {...} }
```

#### Practical Examples

```typescript
// Counter actions
type CounterActions = 
  | PayloadAction<never, 'INCREMENT'>
  | PayloadAction<never, 'DECREMENT'>
  | PayloadAction<number, 'INCREMENT_BY_AMOUNT'>
  | PayloadAction<never, 'RESET'>;

// User management actions
type UserActions =
  | PayloadAction<{ email: string; password: string }, 'LOGIN_REQUEST'>
  | PayloadAction<User, 'LOGIN_SUCCESS'>
  | PayloadAction<string, 'LOGIN_FAILURE'>
  | PayloadAction<never, 'LOGOUT'>;

// Async operation with metadata
type AsyncAction = PayloadAction<
  ApiData,
  'FETCH_SUCCESS',
  { requestId: string; timestamp: number; duration: number }
>;
```

### `SliceReducer<State, Action>`

Type definition for reducer functions that handle state updates in a slice.

```typescript
type SliceReducer<
  State,
  Action = PayloadAction<unknown, string, unknown, unknown>
> = [Action] extends [never]
  ? (state: State) => State | void
  : (state: State, action: Action) => State | void
```

#### Usage Examples

```typescript
interface CounterState {
  value: number;
  lastUpdated: Date;
}

// Reducer without action (simple state update)
const increment: SliceReducer<CounterState> = (state) => {
  state.value += 1;
  state.lastUpdated = new Date();
  // No return needed - draft state is used
};

// Reducer with payload action
const incrementByAmount: SliceReducer<CounterState, PayloadAction<number>> = 
  (state, action) => {
    state.value += action.payload;
    state.lastUpdated = new Date();
  };

// Reducer returning new state
const reset: SliceReducer<CounterState> = (state) => {
  return { value: 0, lastUpdated: new Date() };
};

// Async state update
const setLoading: SliceReducer<LoadingState, PayloadAction<boolean>> = 
  (state, action) => {
    state.isLoading = action.payload;
    state.lastCheck = new Date();
  };
```

### `SliceReducers<State, Action>`

Type for a collection of reducer functions mapped by action names.

```typescript
type SliceReducers<
  State,
  Action = PayloadAction<unknown, string, unknown, unknown>
> = {
  [actionName: string]: SliceReducer<State, Action>;
}
```

#### Usage Examples

```typescript
interface TodoState {
  todos: Todo[];
  filter: 'all' | 'active' | 'completed';
  loading: boolean;
}

const todoReducers: SliceReducers<TodoState> = {
  // No payload actions
  clearCompleted: (state) => {
    state.todos = state.todos.filter(todo => !todo.completed);
  },
  
  setLoading: (state, action: PayloadAction<boolean>) => {
    state.loading = action.payload;
  },

  // Payload actions
  addTodo: (state, action: PayloadAction<{ text: string }>) => {
    state.todos.push({
      id: Date.now().toString(),
      text: action.payload.text,
      completed: false
    });
  },

  toggleTodo: (state, action: PayloadAction<string>) => {
    const todo = state.todos.find(t => t.id === action.payload);
    if (todo) {
      todo.completed = !todo.completed;
    }
  },

  setFilter: (state, action: PayloadAction<TodoState['filter']>) => {
    state.filter = action.payload;
  },

  // Complex payload with metadata
  updateTodo: (
    state, 
    action: PayloadAction<
      { id: string; updates: Partial<Todo> },
      string,
      { timestamp: number }
    >
  ) => {
    const todo = state.todos.find(t => t.id === action.payload.id);
    if (todo) {
      Object.assign(todo, action.payload.updates);
    }
  }
};
```

### `CreateSliceOptions<State, Reducers, Name>`

Configuration interface for the createSlice function.

```typescript
interface CreateSliceOptions<State, Reducers, Name extends string> {
  name: Name;
  initialState: State | (() => State);
  reducers: Reducers;
}
```

#### Properties

- **`name`** - Unique identifier for the slice (used as action type prefix)
- **`initialState`** - Initial state value or factory function
- **`reducers`** - Object containing reducer functions

#### Usage Examples

```typescript
// Basic options
const counterOptions: CreateSliceOptions<CounterState, typeof counterReducers, 'counter'> = {
  name: 'counter',
  initialState: { value: 0 },
  reducers: {
    increment: (state) => { state.value += 1; },
    decrement: (state) => { state.value -= 1; }
  }
};

// With factory function for initial state
const userOptions: CreateSliceOptions<UserState, typeof userReducers, 'user'> = {
  name: 'user',
  initialState: () => ({
    data: null,
    loading: false,
    error: null,
    lastFetch: new Date()
  }),
  reducers: {
    fetchStart: (state) => { state.loading = true; },
    fetchSuccess: (state, action: PayloadAction<User>) => {
      state.loading = false;
      state.data = action.payload;
      state.error = null;
    }
  }
};

// Complex state with validation
const formOptions: CreateSliceOptions<FormState, typeof formReducers, 'form'> = {
  name: 'form',
  initialState: {
    fields: {},
    errors: {},
    touched: {},
    isValid: false,
    isSubmitting: false
  },
  reducers: {
    setField: (state, action: PayloadAction<{ name: string; value: any }>) => {
      state.fields[action.payload.name] = action.payload.value;
      state.touched[action.payload.name] = true;
    },
    setError: (state, action: PayloadAction<{ field: string; error: string }>) => {
      state.errors[action.payload.field] = action.payload.error;
    }
  }
};
```

### `SliceActions<State, Reducers>`

Type for automatically generated action creators from reducer functions.

```typescript
type SliceActions<State, Reducers extends SliceReducers<State>> = {
  [K in keyof Reducers]: (generated action creator function)
}
```

This type transforms reducer functions into corresponding action creator functions with proper type inference.

#### Usage Examples

```typescript
const counterReducers = {
  increment: (state: CounterState) => { state.value += 1; },
  incrementByAmount: (state: CounterState, action: PayloadAction<number>) => {
    state.value += action.payload;
  },
  reset: (state: CounterState) => ({ value: 0 })
};

// Generated action creators type
type CounterActions = SliceActions<CounterState, typeof counterReducers>;
// Results in:
// {
//   increment: () => PayloadAction<never, string, never, never>;
//   incrementByAmount: (payload: number) => PayloadAction<number, string, never, never>;
//   reset: () => PayloadAction<never, string, never, never>;
// }

// Usage
const slice = createSlice({
  name: 'counter',
  initialState: { value: 0 },
  reducers: counterReducers
});

// Type-safe action creators
const incrementAction = slice.actions.increment();
// { type: 'counter/increment' }

const incrementByFiveAction = slice.actions.incrementByAmount(5);
// { type: 'counter/incrementByAmount', payload: 5 }

// TypeScript enforces correct payload types
slice.actions.incrementByAmount('invalid'); // ❌ Type error
slice.actions.incrementByAmount(10); // ✅ Valid
```

### `Slice<State, Reducers, Name>`

The complete slice object returned by createSlice.

```typescript
interface Slice<State, Reducers, Name extends string> {
  name: Name;
  actions: SliceActions<State, Reducers>;
  reducer: Reducer<State, PayloadAction<any, string, any, any>>;
}
```

#### Properties

- **`name`** - The slice identifier
- **`actions`** - Object containing auto-generated action creators
- **`reducer`** - Combined reducer function that handles all slice actions

#### Usage Examples

```typescript
// Creating and using a slice
const todoSlice: Slice<TodoState, typeof todoReducers, 'todos'> = createSlice({
  name: 'todos',
  initialState: { todos: [], filter: 'all' },
  reducers: {
    addTodo: (state, action: PayloadAction<{ text: string }>) => {
      state.todos.push({
        id: Date.now().toString(),
        text: action.payload.text,
        completed: false
      });
    },
    toggleTodo: (state, action: PayloadAction<string>) => {
      const todo = state.todos.find(t => t.id === action.payload);
      if (todo) todo.completed = !todo.completed;
    }
  }
});

// Using slice properties
console.log(todoSlice.name); // 'todos'

// Creating actions
const addAction = todoSlice.actions.addTodo({ text: 'Learn TypeScript' });
const toggleAction = todoSlice.actions.toggleTodo('todo-id-123');

// Using reducer
const newState = todoSlice.reducer(currentState, addAction);

// React integration
function TodoApp() {
  const [state, dispatch] = useReducer(todoSlice.reducer, todoSlice.initialState);

  const handleAddTodo = (text: string) => {
    dispatch(todoSlice.actions.addTodo({ text }));
  };

  const handleToggleTodo = (id: string) => {
    dispatch(todoSlice.actions.toggleTodo(id));
  };

  return (
    <div>
      {state.todos.map(todo => (
        <div key={todo.id} onClick={() => handleToggleTodo(todo.id)}>
          {todo.text}
        </div>
      ))}
    </div>
  );
}
```

### Type Combinations and Advanced Patterns

#### Generic Slice Pattern

```typescript
// Generic async slice pattern
interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

function createAsyncSlice<T>(name: string) {
  return createSlice({
    name,
    initialState: (): AsyncState<T> => ({
      data: null,
      loading: false,
      error: null
    }),
    reducers: {
      fetchStart: (state) => {
        state.loading = true;
        state.error = null;
      },
      fetchSuccess: (state, action: PayloadAction<T>) => {
        state.loading = false;
        state.data = action.payload;
      },
      fetchFailure: (state, action: PayloadAction<string>) => {
        state.loading = false;
        state.error = action.payload;
      },
      reset: (state) => {
        state.data = null;
        state.loading = false;
        state.error = null;
      }
    }
  });
}

// Usage
const userSlice = createAsyncSlice<User>('user');
const postsSlice = createAsyncSlice<Post[]>('posts');
```

#### Middleware Integration

```typescript
// Custom middleware for slice actions
const sliceMiddleware = (slice: Slice<any, any, any>) => (store: any) => (next: any) => (action: any) => {
  if (action.type.startsWith(`${slice.name}/`)) {
    console.log(`Handling ${slice.name} action:`, action);
  }
  return next(action);
};

// Type-safe action filtering
function isSliceAction<T extends Slice<any, any, any>>(
  slice: T,
  action: any
): action is ReturnType<T['actions'][keyof T['actions']]> {
  return action.type.startsWith(`${slice.name}/`);
}
```

### Import Examples

```typescript
// Import specific types
import { 
  createSlice,
  PayloadAction,
  SliceReducer,
  SliceReducers,
  CreateSliceOptions,
  SliceActions,
  Slice
} from '@ffsm/manapi';

// Import all createSlice types
import type * as SliceTypes from '@ffsm/manapi/create-slice';

// Use imported types
const options: SliceTypes.CreateSliceOptions<State, Reducers, 'mySlice'> = {
  name: 'mySlice',
  initialState: { value: 0 },
  reducers: {
    action: (state, action: SliceTypes.PayloadAction<number>) => {
      state.value = action.payload;
    }
  }
};
```

---

## React Integration

The React module provides state management and API integration utilities designed specifically for React applications. It includes Redux-style state management with Context API integration and comprehensive API handling with caching and loading states.

### Installation & Setup

```bash
npm install @ffsm/manapi
# or
yarn add @ffsm/manapi
```

```typescript
import { 
  createProvider, 
  sliceApi, 
  useApi, 
  useApiMutation, 
  useApiQuery,
  ApiManageProvider 
} from '@ffsm/manapi/react';
```

---

### createProvider

Creates a React Context provider with Redux-style state management using createSlice under the hood. Provides type-safe action creators and state management without the complexity of Redux setup.

#### Import

```typescript
import { createProvider } from '@ffsm/manapi/react';
```

#### Basic Usage

```typescript
interface CounterState {
  value: number;
  step: number;
}

const { Provider: CounterProvider, useProvider: useCounter } = createProvider({
  name: 'counter',
  initialState: { value: 0, step: 1 },
  reducers: {
    increment: (state) => {
      state.value += state.step;
    },
    decrement: (state) => {
      state.value -= state.step;
    },
    setStep: (state, action: PayloadAction<number>) => {
      state.step = action.payload;
    },
    reset: () => ({ value: 0, step: 1 })
  }
});

// App with provider
function App() {
  return (
    <CounterProvider>
      <Counter />
    </CounterProvider>
  );
}

// Component using the provider
function Counter() {
  const { value, step, increment, decrement, setStep, reset } = useCounter();

  return (
    <div>
      <p>Value: {value}</p>
      <p>Step: {step}</p>
      <button onClick={increment}>+</button>
      <button onClick={decrement}>-</button>
      <button onClick={() => setStep(5)}>Set Step to 5</button>
      <button onClick={reset}>Reset</button>
    </div>
  );
}
```

#### Advanced Usage with Complex State

```typescript
interface Todo {
  id: string;
  text: string;
  completed: boolean;
}

interface TodoState {
  todos: Todo[];
  filter: 'all' | 'active' | 'completed';
  loading: boolean;
}

const { Provider: TodoProvider, useProvider: useTodos } = createProvider({
  name: 'todos',
  initialState: (): TodoState => ({
    todos: [],
    filter: 'all',
    loading: false
  }),
  reducers: {
    addTodo: (state, action: PayloadAction<{ text: string }>) => {
      state.todos.push({
        id: Date.now().toString(),
        text: action.payload.text,
        completed: false
      });
    },
    toggleTodo: (state, action: PayloadAction<string>) => {
      const todo = state.todos.find(t => t.id === action.payload);
      if (todo) {
        todo.completed = !todo.completed;
      }
    },
    deleteTodo: (state, action: PayloadAction<string>) => {
      state.todos = state.todos.filter(t => t.id !== action.payload);
    },
    setFilter: (state, action: PayloadAction<TodoState['filter']>) => {
      state.filter = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    clearCompleted: (state) => {
      state.todos = state.todos.filter(t => !t.completed);
    }
  }
});

function TodoApp() {
  return (
    <TodoProvider loading={true}>
      <TodoList />
    </TodoProvider>
  );
}

function TodoList() {
  const { 
    todos, 
    filter, 
    loading, 
    addTodo, 
    toggleTodo, 
    deleteTodo, 
    setFilter,
    clearCompleted 
  } = useTodos();

  const filteredTodos = todos.filter(todo => {
    if (filter === 'active') return !todo.completed;
    if (filter === 'completed') return todo.completed;
    return true;
  });

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <button onClick={() => addTodo({ text: 'New todo' })}>
        Add Todo
      </button>
      <button onClick={() => setFilter('all')}>All</button>
      <button onClick={() => setFilter('active')}>Active</button>
      <button onClick={() => setFilter('completed')}>Completed</button>
      <button onClick={clearCompleted}>Clear Completed</button>
      
      {filteredTodos.map(todo => (
        <div key={todo.id}>
          <input
            type="checkbox"
            checked={todo.completed}
            onChange={() => toggleTodo(todo.id)}
          />
          <span>{todo.text}</span>
          <button onClick={() => deleteTodo(todo.id)}>Delete</button>
        </div>
      ))}
    </div>
  );
}
```

---

### sliceApi

Creates a typed API slice from endpoint configuration, providing type-safe API request functions with automatic parameter binding and HTTP client integration.

#### Import

```typescript
import { sliceApi } from '@ffsm/manapi/react';
```

#### Basic Usage

```typescript
import { HttpMethod } from '@ffsm/manapi/http';

const endpoints = {
  users: {
    list: '/users',
    create: '/users',
    getById: '/users/:id',
    update: '/users/:id',
    delete: '/users/:id'
  }
};

const userApi = sliceApi({
  endpoints,
  entity: 'users',
  target: {
    list: [HttpMethod.GET, "query"],
    create: [HttpMethod.POST, "body"],
    getById: [HttpMethod.GET, "params"],
    update: [HttpMethod.PUT, "body", "params"],
    delete: [HttpMethod.DELETE, "params"]
  }
});

// Usage
const listResponse = await userApi.list.fn({ page: 1, limit: 10 });
const createResponse = await userApi.create.fn({ 
  name: 'John', 
  email: 'john@example.com' 
});
const getResponse = await userApi.getById.fn({ id: '123' });
const updateResponse = await userApi.update.fn(
  { name: 'John Updated' }, 
  { id: '123' }
);
```

#### Advanced Configuration

```typescript
import { Http } from '@ffsm/manapi/http';

const customHttp = new Http({
  baseURL: 'https://api.example.com',
  defaultHeaders: { 'Authorization': 'Bearer token' }
});

const postApi = sliceApi({
  endpoints: {
    posts: {
      list: '/posts',
      create: '/posts',
      getByUser: '/users/:userId/posts',
      update: '/posts/:id'
    }
  },
  entity: 'posts',
  http: customHttp,
  target: {
    list: [HttpMethod.GET, "query"],
    create: [HttpMethod.POST, "body", "headers"],
    getByUser: [HttpMethod.GET, "params", "query"],
    update: [HttpMethod.PUT, "body", "params", "headers"]
  }
});

// Usage with all features
await postApi.list.fn({ page: 1, limit: 10 }); // query
await postApi.create.fn(
  { title: 'New Post', content: 'Content...' }, // body
  { 'Content-Type': 'application/json' } // headers
);
await postApi.getByUser.fn(
  { userId: '123' }, // params
  { status: 'published' } // query
);
```

---

### useApi

Hook for managing API requests with automatic caching, loading states, and request deduplication. Provides intelligent caching and debounced fetch capabilities.

#### Import

```typescript
import { useApi } from '@ffsm/manapi/react';
```

#### Basic Usage

```typescript
function UserList() {
  const [item, fetch] = useApi(userApi.list);
  
  // Load users on component mount
  useEffect(() => {
    fetch({ page: 1, limit: 10 });
  }, [fetch]);
  
  // Handle loading state
  if (item?.fetching) {
    return <div>Loading users...</div>;
  }
  
  // Handle error state
  if (item?.res && !item.res.success) {
    return <div>Error: {item.res.error}</div>;
  }
  
  // Render data
  const users = item?.res?.success ? item.res.data : [];
  return (
    <div>
      {users.map(user => (
        <div key={user.id}>{user.name}</div>
      ))}
      <button onClick={() => fetch({ page: 1, limit: 10 }, true)}>
        Refresh (force)
      </button>
    </div>
  );
}
```

#### Advanced Usage with Debounced Search

```typescript
function UserSearch() {
  const [searchTerm, setSearchTerm] = useState('');
  const [item, fetch] = useApi(searchApi.search);
  
  // Debounced search function
  const debouncedSearch = fetch.debounce(300);
  
  useEffect(() => {
    if (searchTerm.length > 2) {
      debouncedSearch({ q: searchTerm });
    }
  }, [searchTerm, debouncedSearch]);
  
  return (
    <div>
      <input
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="Search users..."
      />
      {item?.fetching && <div>Searching...</div>}
      {item?.res?.success && (
        <ul>
          {item.res.data.map(user => (
            <li key={user.id}>{user.name}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

---

### useApiMutation

Hook for handling API mutations (create, update, delete operations) with loading and error state management. Designed for one-time operations that modify server state.

#### Import

```typescript
import { useApiMutation } from '@ffsm/manapi/react';
```

#### Basic Usage

```typescript
function CreateUserForm() {
  const [createUser, { loading, error }] = useApiMutation<User, [CreateUserData]>('users.create');
  const [formData, setFormData] = useState({ name: '', email: '' });
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await createUser(formData);
      if (response.success) {
        console.log('User created:', response.data);
        setFormData({ name: '', email: '' });
      }
    } catch (error) {
      console.error('Failed to create user:', error);
    }
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        placeholder="Name"
      />
      <input
        value={formData.email}
        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        placeholder="Email"
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Creating...' : 'Create User'}
      </button>
      {error && <div>Error: {error}</div>}
    </form>
  );
}
```

#### Update Operation

```typescript
function EditUserForm({ userId }: { userId: string }) {
  const [updateUser, { loading, error }] = useApiMutation<User, [UpdateUserData, { id: string }]>('users.update');
  const [formData, setFormData] = useState({ name: '', email: '' });
  
  const handleUpdate = async () => {
    try {
      const response = await updateUser(formData, { id: userId });
      if (response.success) {
        console.log('User updated:', response.data);
      }
    } catch (error) {
      console.error('Update failed:', error);
    }
  };
  
  return (
    <div>
      <input
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
      />
      <button onClick={handleUpdate} disabled={loading}>
        {loading ? 'Updating...' : 'Update User'}
      </button>
      {error && <div>Error: {error}</div>}
    </div>
  );
}
```

---

### useApiQuery

Simplified hook for API queries with extracted data, loading, and error states. Provides a cleaner interface for read-only API operations.

#### Import

```typescript
import { useApiQuery } from '@ffsm/manapi/react';
```

#### Basic Usage

```typescript
function UserList() {
  const [{ data: users, loading, error }, fetchUsers] = useApiQuery(userApi.list);
  
  // Load users on mount
  useEffect(() => {
    fetchUsers({ page: 1, limit: 10 });
  }, [fetchUsers]);
  
  // Handle states
  if (loading) return <div>Loading users...</div>;
  if (error) return <div>Error: {error.message}</div>;
  if (!users) return <div>No users found</div>;
  
  return (
    <div>
      <h2>Users</h2>
      {users.map(user => (
        <div key={user.id}>
          <h3>{user.name}</h3>
          <p>{user.email}</p>
        </div>
      ))}
      <button onClick={() => fetchUsers({ page: 1, limit: 10 }, true)}>
        Refresh
      </button>
    </div>
  );
}
```

#### Search with Debouncing

```typescript
function UserSearch() {
  const [searchTerm, setSearchTerm] = useState('');
  const [{ data: users, loading, error, response }, searchUsers] = useApiQuery(userSearchApi.search);
  
  // Debounced search
  const debouncedSearch = searchUsers.debounce(300);
  
  useEffect(() => {
    if (searchTerm.length > 2) {
      debouncedSearch({ q: searchTerm, limit: 20 });
    }
  }, [searchTerm, debouncedSearch]);
  
  return (
    <div>
      <input
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="Search users..."
      />
      
      {loading && <div>Searching...</div>}
      
      {error && (
        <div>
          Search failed: {error.message}
          <button onClick={() => searchUsers({ q: searchTerm })}>
            Retry
          </button>
        </div>
      )}
      
      {users && (
        <div>
          <p>Found {users.length} users</p>
          {users.map(user => (
            <div key={user.id}>{user.name}</div>
          ))}
        </div>
      )}
      
      {response && (
        <div>
          Status: {response.status} | 
          Success: {response.success ? 'Yes' : 'No'}
        </div>
      )}
    </div>
  );
}
```

---

### ApiManageProvider

Provider component for API state management. Wrap your application with this provider to enable API caching and state management across all child components.

#### Import

```typescript
import { ApiManageProvider } from '@ffsm/manapi/react';
```

#### Usage

```typescript
import { ApiManageProvider } from '@ffsm/manapi/react';

function App() {
  return (
    <ApiManageProvider>
      <Router>
        <Routes>
          <Route path="/users" element={<UserList />} />
          <Route path="/posts" element={<PostList />} />
          <Route path="/profile" element={<UserProfile />} />
        </Routes>
      </Router>
    </ApiManageProvider>
  );
}
```

---

### React Types

#### EntityFeature

Defines the types of features that can be included in an API endpoint configuration.

```typescript
type EntityFeature = "body" | "params" | "query" | "headers";
```

#### ApiRequest<Data, Args>

Interface for API request configuration with type safety for arguments and response.

```typescript
interface ApiRequest<Data, Args extends readonly EntityFeature[] = readonly []> {
  key: string;
  fn: (...args: ApiArgs<Args>) => Promise<ApiResponse<Data>>;
}
```

#### ProviderActions<Reducers>

Type that infers action creator functions from reducer definitions with proper type safety.

```typescript
type ProviderActions<Reducers extends SliceReducers<any, PayloadAction<any, string, any, any>>> = {
  [K in keyof Reducers]: // Complex conditional type for action creators
};
```

#### ProviderContext<State, Reducers>

Context value type that includes both state and action creators.

```typescript
type ProviderContext<State, Reducers> = ProviderActions<Reducers> & {
  state: State;
};
```

#### ProviderValue<State, Reducers>

Flattened provider value type that merges state properties with action creators.

```typescript
type ProviderValue<State, Reducers> = ProviderActions<Reducers> & State;
```

#### ApiItem<T, Args>

Represents a cached API item with request arguments, response, and loading state.

```typescript
interface ApiItem<T, Args extends unknown[] = unknown[]> {
  args?: Args;
  res: ApiResponse<T> | null;
  fetching: boolean;
}
```

---

### Complete Example: Todo App with API

```typescript
import React, { useEffect, useState } from 'react';
import { 
  createProvider, 
  sliceApi, 
  useApi, 
  useApiMutation, 
  ApiManageProvider 
} from '@ffsm/manapi/react';
import { HttpMethod } from '@ffsm/manapi/http';
import { PayloadAction } from '@ffsm/manapi';

// API Configuration
const endpoints = {
  todos: {
    list: '/todos',
    create: '/todos',
    update: '/todos/:id',
    delete: '/todos/:id'
  }
};

const todoApi = sliceApi({
  endpoints,
  entity: 'todos',
  target: {
    list: [HttpMethod.GET, "query"],
    create: [HttpMethod.POST, "body"],
    update: [HttpMethod.PUT, "body", "params"],
    delete: [HttpMethod.DELETE, "params"]
  }
});

// State Management
interface Todo {
  id: string;
  text: string;
  completed: boolean;
}

interface AppState {
  filter: 'all' | 'active' | 'completed';
  newTodoText: string;
}

const { Provider: AppProvider, useProvider: useApp } = createProvider({
  name: 'app',
  initialState: {
    filter: 'all' as const,
    newTodoText: ''
  },
  reducers: {
    setFilter: (state, action: PayloadAction<AppState['filter']>) => {
      state.filter = action.payload;
    },
    setNewTodoText: (state, action: PayloadAction<string>) => {
      state.newTodoText = action.payload;
    },
    clearNewTodoText: (state) => {
      state.newTodoText = '';
    }
  }
});

// Components
function TodoList() {
  const { filter } = useApp();
  const [item, fetchTodos] = useApi(todoApi.list);
  const [deleteTodo] = useApiMutation<void, [{ id: string }]>('todos.delete');

  useEffect(() => {
    fetchTodos({ filter });
  }, [filter, fetchTodos]);

  const todos = item?.res?.success ? item.res.data : [];

  const handleDelete = async (id: string) => {
    try {
      await deleteTodo({ id });
      fetchTodos({ filter }, true); // Refresh list
    } catch (error) {
      console.error('Delete failed:', error);
    }
  };

  if (item?.fetching) return <div>Loading todos...</div>;

  return (
    <div>
      {todos.map(todo => (
        <div key={todo.id}>
          <input
            type="checkbox"
            checked={todo.completed}
            onChange={() => {/* Handle toggle */}}
          />
          <span>{todo.text}</span>
          <button onClick={() => handleDelete(todo.id)}>Delete</button>
        </div>
      ))}
    </div>
  );
}

function CreateTodoForm() {
  const { newTodoText, setNewTodoText, clearNewTodoText } = useApp();
  const [createTodo, { loading }] = useApiMutation<Todo, [{ text: string }]>('todos.create');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodoText.trim()) return;

    try {
      const response = await createTodo({ text: newTodoText });
      if (response.success) {
        clearNewTodoText();
        // Trigger refresh of todo list
      }
    } catch (error) {
      console.error('Create failed:', error);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        value={newTodoText}
        onChange={(e) => setNewTodoText(e.target.value)}
        placeholder="Add new todo..."
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Adding...' : 'Add Todo'}
      </button>
    </form>
  );
}

function FilterTabs() {
  const { filter, setFilter } = useApp();

  return (
    <div>
      <button 
        onClick={() => setFilter('all')}
        style={{ fontWeight: filter === 'all' ? 'bold' : 'normal' }}
      >
        All
      </button>
      <button 
        onClick={() => setFilter('active')}
        style={{ fontWeight: filter === 'active' ? 'bold' : 'normal' }}
      >
        Active
      </button>
      <button 
        onClick={() => setFilter('completed')}
        style={{ fontWeight: filter === 'completed' ? 'bold' : 'normal' }}
      >
        Completed
      </button>
    </div>
  );
}

function TodoApp() {
  return (
    <ApiManageProvider>
      <AppProvider>
        <div>
          <h1>Todo App</h1>
          <CreateTodoForm />
          <FilterTabs />
          <TodoList />
        </div>
      </AppProvider>
    </ApiManageProvider>
  );
}

export default TodoApp;
```

---

### flatten

Flattens nested objects and arrays into a single-level object with dot-notation keys, making complex data structures easier to work with.

#### Import

```typescript
import { flatten } from '@ffsm/manapi/flatten';
```

#### Syntax

```typescript
function flatten(data: Record<string, unknown> | Array<unknown>): Record<string, Primitive>
```

#### Parameters

- `data` - The nested object or array to flatten

#### Returns

A flat object with dot-notation keys and primitive values.

#### Basic Examples

```typescript
// Flatten nested objects
const nestedObj = {
  user: {
    name: "John",
    address: {
      street: "123 Main St", 
      city: "New York"
    }
  },
  active: true
};

const flattened = flatten(nestedObj);
console.log(flattened);
// {
//   "user.name": "John",
//   "user.address.street": "123 Main St",
//   "user.address.city": "New York", 
//   "active": true
// }

// Flatten arrays
const nestedArray = [
  "item1",
  { name: "item2", value: 42 },
  ["nested", "array"]
];

const flatArray = flatten(nestedArray);
console.log(flatArray);
// {
//   "0": "item1",
//   "1.name": "item2",
//   "1.value": 42,
//   "2.0": "nested",
//   "2.1": "array"
// }
```

#### Complex Data Structures

```typescript
// Mixed objects and arrays
const complexData = {
  metadata: {
    version: "1.0",
    tags: ["prod", "api", "v1"]
  },
  users: [
    { id: 1, name: "Alice", roles: ["admin", "user"] },
    { id: 2, name: "Bob", roles: ["user"] }
  ],
  config: {
    database: {
      host: "localhost",
      ports: [5432, 5433]
    }
  }
};

const flattened = flatten(complexData);
console.log(flattened);
// {
//   "metadata.version": "1.0",
//   "metadata.tags.0": "prod",
//   "metadata.tags.1": "api",
//   "metadata.tags.2": "v1",
//   "users.0.id": 1,
//   "users.0.name": "Alice",
//   "users.0.roles.0": "admin", 
//   "users.0.roles.1": "user",
//   "users.1.id": 2,
//   "users.1.name": "Bob",
//   "users.1.roles.0": "user",
//   "config.database.host": "localhost",
//   "config.database.ports.0": 5432,
//   "config.database.ports.1": 5433
// }
```

#### Use Cases

##### Form Data Processing
```typescript
const formData = {
  personal: {
    firstName: "John",
    lastName: "Doe",
    contacts: {
      emails: ["john@work.com", "john@personal.com"],
      phone: {
        mobile: "+1234567890",
        home: "+0987654321"
      }
    }
  },
  preferences: {
    newsletter: true,
    notifications: ["email", "sms"]
  }
};

const flatForm = flatten(formData);
// Easy to validate individual fields:
// flatForm["personal.firstName"] -> "John"
// flatForm["personal.contacts.emails.0"] -> "john@work.com"
// flatForm["preferences.notifications.1"] -> "sms"

// Convert to form field names for validation
Object.keys(flatForm).forEach(path => {
  if (!flatForm[path]) {
    console.error(`Field ${path} is required`);
  }
});
```

##### Configuration Management
```typescript
const appConfig = {
  server: {
    port: 3000,
    middleware: ["cors", "helmet"],
    ssl: {
      enabled: true,
      certificates: {
        key: "/path/to/key.pem",
        cert: "/path/to/cert.pem"
      }
    }
  },
  database: {
    connection: {
      host: "localhost",
      credentials: {
        username: "admin",
        password: "secret"
      }
    },
    options: {
      pool: { min: 2, max: 10 },
      timeout: 30000
    }
  }
};

const flatConfig = flatten(appConfig);

// Easy to override with environment variables
const envOverrides = {
  "server.port": process.env.PORT,
  "database.connection.host": process.env.DB_HOST,
  "database.connection.credentials.username": process.env.DB_USER
};

// Merge configurations
const finalConfig = { ...flatConfig, ...envOverrides };
```

##### API Response Processing
```typescript
const apiResponse = {
  data: {
    user: {
      id: 123,
      profile: {
        name: "John Doe",
        avatar: "https://example.com/avatar.jpg",
        social: {
          twitter: "@johndoe",
          linkedin: "johndoe"
        }
      },
      settings: {
        privacy: {
          profile: "public",
          email: "private"
        },
        notifications: {
          email: true,
          push: false,
          sms: true
        }
      }
    },
    permissions: ["read", "write", "admin"]
  },
  meta: {
    timestamp: "2023-01-01T00:00:00Z",
    version: "v1"
  }
};

const flatResponse = flatten(apiResponse);

// Easy to extract specific values
const userName = flatResponse["data.user.profile.name"];
const emailNotifs = flatResponse["data.user.settings.notifications.email"];
const permissions = [
  flatResponse["data.permissions.0"],
  flatResponse["data.permissions.1"], 
  flatResponse["data.permissions.2"]
].filter(Boolean);

// Easy to map to component props
const userProps = {
  id: flatResponse["data.user.id"],
  name: flatResponse["data.user.profile.name"],
  avatar: flatResponse["data.user.profile.avatar"],
  twitterHandle: flatResponse["data.user.profile.social.twitter"]
};
```

##### Search and Filtering
```typescript
const products = [
  {
    id: 1,
    name: "Laptop",
    specs: {
      cpu: "Intel i7",
      memory: { ram: "16GB", storage: "512GB SSD" },
      display: { size: "15.6", resolution: "1920x1080" }
    },
    price: 1299.99,
    tags: ["electronics", "computers", "portable"]
  },
  {
    id: 2,
    name: "Smartphone", 
    specs: {
      cpu: "Snapdragon 888",
      memory: { ram: "8GB", storage: "128GB" },
      display: { size: "6.2", resolution: "2400x1080" }
    },
    price: 799.99,
    tags: ["electronics", "mobile", "communication"]
  }
];

// Flatten each product for easy searching
const flatProducts = products.map(product => ({
  ...flatten(product),
  originalId: product.id
}));

// Search across all flattened fields
function searchProducts(query: string) {
  return flatProducts.filter(product => 
    Object.values(product).some(value => 
      String(value).toLowerCase().includes(query.toLowerCase())
    )
  );
}

// Search for "intel" will find the laptop
const results = searchProducts("intel");
// Results include products where any flattened field contains "intel"
```

##### Database Operations
```typescript
// Convert nested objects to database-friendly format
const user = {
  profile: {
    firstName: "John",
    lastName: "Doe",
    address: {
      street: "123 Main St",
      city: "New York",
      coordinates: { lat: 40.7128, lng: -74.0060 }
    }
  },
  preferences: {
    theme: "dark",
    notifications: {
      email: true,
      push: false
    }
  }
};

const flatUser = flatten(user);

// Easy to create SQL INSERT statements
const columns = Object.keys(flatUser).map(key => `"${key}"`).join(', ');
const values = Object.values(flatUser).map(val => `'${val}'`).join(', ');
const sql = `INSERT INTO users_flat (${columns}) VALUES (${values})`;

// Or create key-value pairs for NoSQL databases
const documentData = flatUser;
// Can be directly stored in MongoDB, DynamoDB, etc.
```

#### Performance Notes

- Efficient recursive traversal with minimal overhead
- Output object keys are generated once during traversal
- Primitive values are preserved without cloning
- Suitable for moderate-sized objects (< 10MB recommended)

#### TypeScript Support

```typescript
import type { Primitive } from '@ffsm/manapi/types';

interface NestedConfig {
  server: {
    port: number;
    ssl: {
      enabled: boolean;
      cert: string;
    };
  };
  features: string[];
}

const config: NestedConfig = {
  server: {
    port: 3000,
    ssl: { enabled: true, cert: "/path/cert.pem" }
  },
  features: ["auth", "logging"]
};

// TypeScript infers the return type
const flatConfig: Record<string, Primitive> = flatten(config);
// flatConfig["server.port"] is type Primitive (string | number | boolean | null | undefined)
```

#### Best Practices

1. **Use for data transformation** before processing or storage
2. **Ideal for form validation** and error message mapping
3. **Great for configuration merging** from multiple sources
4. **Perfect for search implementations** across nested data
5. **Consider memory usage** for very large nested objects
6. **Combine with unflatten utilities** for round-trip operations

### interpolate

Interpolates variables in string templates using curly brace placeholders, perfect for URL construction, i18n, and dynamic message generation.

#### Import

```typescript
import { interpolate } from '@ffsm/manapi/interpolate';
```

#### Syntax

```typescript
function interpolate(pattern: string, params?: Record<string, unknown>): string
```

#### Parameters

- `pattern` - The template string containing placeholders in `{variable}` format
- `params` - Object containing values to replace placeholders (optional, defaults to empty object)

#### Returns

The interpolated string with placeholders replaced by parameter values.

#### Basic Examples

```typescript
// Simple string interpolation
const greeting = interpolate("Hello {name}!", { name: "John" });
console.log(greeting); // "Hello John!"

const message = interpolate("You have {count} new messages", { count: 5 });
console.log(message); // "You have 5 new messages"

// Multiple placeholders
const template = "Welcome {firstName} {lastName}, your role is {role}";
const result = interpolate(template, {
  firstName: "John",
  lastName: "Doe", 
  role: "Administrator"
});
console.log(result); // "Welcome John Doe, your role is Administrator"
```

#### URL Construction

```typescript
// API endpoint construction
const apiUrl = interpolate("/api/users/{userId}/posts/{postId}", {
  userId: 123,
  postId: 456
});
console.log(apiUrl); // "/api/users/123/posts/456"

// Resource paths
const imagePath = interpolate("/assets/{category}/{size}/{filename}", {
  category: "avatars",
  size: "large", 
  filename: "user-123.jpg"
});
console.log(imagePath); // "/assets/avatars/large/user-123.jpg"

// Dynamic routing
const routePath = interpolate("/dashboard/{section}/{subsection}/{id}", {
  section: "analytics",
  subsection: "reports",
  id: "monthly-2023"
});
console.log(routePath); // "/dashboard/analytics/reports/monthly-2023"
```

#### Nested Object Support

```typescript
// Dot notation for nested properties
const template = "Welcome {user.name} from {user.address.city}!";
const params = {
  user: {
    name: "Alice",
    address: {
      city: "New York",
      country: "USA"
    }
  }
};

const result = interpolate(template, params);
console.log(result); // "Welcome Alice from New York!"

// Deep nesting
const complexTemplate = "Order {order.id} for {customer.details.name} total: ${order.summary.total}";
const complexParams = {
  order: {
    id: "ORD-001",
    summary: { total: 299.99 }
  },
  customer: {
    details: { name: "John Smith" }
  }
};

const complexResult = interpolate(complexTemplate, complexParams);
console.log(complexResult); // "Order ORD-001 for John Smith total: $299.99"
```

#### Array Support

```typescript
// Array indexing (via flatten utility)
const template = "First: {items.0}, Second: {items.1}, Last: {items.2}";
const params = {
  items: ["apple", "banana", "cherry"]
};

const result = interpolate(template, params);
console.log(result); // "First: apple, Second: banana, Last: cherry"

// Complex nested arrays
const userTemplate = "{users.0.name} works at {users.0.companies.0.name}";
const userParams = {
  users: [
    {
      name: "Alice",
      companies: [
        { name: "TechCorp", role: "Developer" },
        { name: "StartupXYZ", role: "Consultant" }
      ]
    }
  ]
};

const userResult = interpolate(userTemplate, userParams);
console.log(userResult); // "Alice works at TechCorp"
```

#### Internationalization (i18n)

```typescript
// Multi-language support
const translations = {
  en: {
    welcome: "Welcome {user.name}! You have {notifications.count} notifications.",
    error: "Error {error.code}: {error.message}",
    order: "Order #{order.id} for ${order.total} is {order.status}"
  },
  es: {
    welcome: "¡Bienvenido {user.name}! Tienes {notifications.count} notificaciones.",
    error: "Error {error.code}: {error.message}",
    order: "Pedido #{order.id} por ${order.total} está {order.status}"
  },
  fr: {
    welcome: "Bienvenue {user.name}! Vous avez {notifications.count} notifications.",
    error: "Erreur {error.code}: {error.message}",
    order: "Commande #{order.id} pour ${order.total} est {order.status}"
  }
};

const userData = {
  user: { name: "Marie" },
  notifications: { count: 3 },
  order: { id: "12345", total: 89.99, status: "processing" }
};

const english = interpolate(translations.en.welcome, userData);
const spanish = interpolate(translations.es.order, userData);
const french = interpolate(translations.fr.error, { 
  error: { code: 404, message: "Not found" }
});

console.log(english); // "Welcome Marie! You have 3 notifications."
console.log(spanish); // "Pedido #12345 por $89.99 está processing"
console.log(french);  // "Erreur 404: Not found"

// i18n helper function
function t(key: string, params: any = {}, locale: string = 'en') {
  return interpolate(translations[locale][key] || key, params);
}

const message = t('welcome', userData, 'es');
console.log(message); // "¡Bienvenido Marie! Tienes 3 notificaciones."
```

#### Email Template System

```typescript
// Email template engine
const emailTemplates = {
  welcome: `
    Welcome to {app.name}, {user.firstName}!
    
    Your account has been created successfully.
    Login at: {app.baseUrl}/login
    
    Need help? Contact us at {support.email}
  `,
  
  passwordReset: `
    Hi {user.firstName},
    
    Reset your {app.name} password here: {resetUrl}
    This link expires in {expiry.hours} hours.
    
    If you didn't request this, ignore this email.
  `,
  
  orderConfirmation: `
    Order Confirmation #{order.id}
    
    Thank you {customer.name}!
    
    Items ordered:
    {order.items.0.name} x{order.items.0.quantity} - ${order.items.0.price}
    {order.items.1.name} x{order.items.1.quantity} - ${order.items.1.price}
    
    Total: ${order.total}
    Delivery to: {shipping.address.street}, {shipping.address.city}
    
    Track your order: {app.baseUrl}/orders/{order.id}
  `
};

function createEmail(type: keyof typeof emailTemplates, data: any) {
  return interpolate(emailTemplates[type], data);
}

// Usage
const welcomeEmail = createEmail('welcome', {
  app: { name: "MyApp", baseUrl: "https://myapp.com" },
  user: { firstName: "Sarah" },
  support: { email: "help@myapp.com" }
});

const orderEmail = createEmail('orderConfirmation', {
  order: {
    id: "12345",
    total: 149.98,
    items: [
      { name: "Wireless Mouse", quantity: 1, price: 29.99 },
      { name: "Keyboard", quantity: 1, price: 119.99 }
    ]
  },
  customer: { name: "John Doe" },
  shipping: {
    address: { street: "123 Main St", city: "Boston" }
  },
  app: { baseUrl: "https://myapp.com" }
});
```

#### Configuration Templates

```typescript
// Dynamic configuration generation
const configTemplate = `
server:
  host: {server.host}
  port: {server.port}
  ssl: {server.ssl.enabled}

database:
  url: {database.protocol}://{database.user}:{database.password}@{database.host}:{database.port}/{database.name}
  pool:
    min: {database.pool.min}
    max: {database.pool.max}

redis:
  url: redis://{redis.host}:{redis.port}/{redis.db}

external:
  api_key: {external.services.api.key}
  webhook_url: {external.webhooks.base_url}/api/hooks/{external.webhooks.secret}
`;

const envConfig = {
  server: {
    host: "0.0.0.0",
    port: 3000,
    ssl: { enabled: true }
  },
  database: {
    protocol: "postgresql",
    host: "localhost",
    port: 5432,
    name: "myapp",
    user: "admin",
    password: "secret123",
    pool: { min: 2, max: 10 }
  },
  redis: {
    host: "localhost",
    port: 6379,
    db: 0
  },
  external: {
    services: { api: { key: "sk-123abc" } },
    webhooks: { 
      base_url: "https://myapp.com",
      secret: "webhook-secret-456"
    }
  }
};

const finalConfig = interpolate(configTemplate, envConfig);
console.log(finalConfig);
// Generates complete YAML configuration with all variables replaced
```

#### Error Handling

```typescript
// Missing parameters return empty strings
const template = "Hello {name}, your score is {score}";
const params = { name: "Alice" }; // missing 'score'

const result = interpolate(template, params);
console.log(result); // "Hello Alice, your score is "

// Safe defaults using logical OR
const safeTemplate = "Welcome {name}, status: {status}";
const safeParams = {
  name: "Bob",
  status: undefined
};

const safeResult = interpolate(safeTemplate, safeParams);
console.log(safeResult); // "Welcome Bob, status: "

// Pre-process params to handle undefined values
function safeInterpolate(template: string, params: any, defaults: any = {}) {
  const processedParams = { ...defaults, ...params };
  
  // Convert undefined/null to empty string or defaults
  Object.keys(processedParams).forEach(key => {
    if (processedParams[key] == null) {
      processedParams[key] = defaults[key] || '';
    }
  });
  
  return interpolate(template, processedParams);
}

const robustResult = safeInterpolate(
  "Hello {name}, your level is {level}",
  { name: "Charlie", level: null },
  { level: "beginner" }
);
console.log(robustResult); // "Hello Charlie, your level is beginner"
```

#### Performance Notes

- Uses efficient regex matching for placeholder detection
- Leverages the `flatten` utility for nested object access
- Single-pass string replacement for optimal performance
- Minimal memory overhead for parameter processing

#### TypeScript Support

```typescript
interface UserData {
  user: {
    name: string;
    email: string;
    profile: {
      avatar: string;
      bio: string;
    };
  };
  stats: {
    posts: number;
    followers: number;
  };
}

const template = "User {user.name} ({user.email}) has {stats.posts} posts";
const userData: UserData = {
  user: {
    name: "John Doe",
    email: "john@example.com",
    profile: {
      avatar: "avatar.jpg",
      bio: "Developer"
    }
  },
  stats: {
    posts: 42,
    followers: 1337
  }
};

// TypeScript ensures type safety for params
const result: string = interpolate(template, userData);
console.log(result); // "User John Doe (john@example.com) has 42 posts"
```

#### Use Cases

- **URL Construction**: Dynamic API endpoints and routing paths
- **Internationalization**: Multi-language template strings
- **Email Templates**: Dynamic email content generation  
- **Configuration**: Environment-specific config file generation
- **Logging**: Structured log message formatting
- **Documentation**: Dynamic documentation generation
- **SQL Queries**: Safe parameter interpolation (with proper escaping)
- **File Paths**: Dynamic file and directory path construction

#### Best Practices

1. **Use consistent naming** for template variables across your application
2. **Provide defaults** for optional parameters to avoid empty strings
3. **Validate templates** during development to catch typos early
4. **Consider security** when interpolating user input (escape when necessary)
5. **Cache compiled templates** for high-frequency usage
6. **Use TypeScript interfaces** to ensure parameter compatibility
7. **Document template variables** for team collaboration

### getEnv

Retrieves environment variables with support for multiple framework-specific prefixes, providing a unified way to access configuration across different JavaScript frameworks.

#### Import

```typescript
import { getEnv } from '@ffsm/manapi/env';
```

#### Syntax

```typescript
function getEnv<T>(key: string, defaultValue?: T): T | undefined
```

#### Parameters

- `key` - The base name of the environment variable to retrieve
- `defaultValue` - Optional default value to return if the environment variable is not found

#### Returns

The environment variable value (as string) cast to type T, or the default value if not found.

#### Framework Support

The function automatically searches for environment variables with common framework prefixes in this order:

1. `key` - Direct key lookup
2. `REACT_${key}` - React-specific prefix  
3. `REACT_APP_${key}` - Create React App prefix
4. `NEXT_PUBLIC_${key}` - Next.js public prefix
5. `VITE_${key}` - Vite build tool prefix
6. `PUBLIC_${key}` - SvelteKit public prefix
7. `NUXT_PUBLIC_${key}` - Nuxt.js public prefix
8. `GATSBY_${key}` - Gatsby prefix
9. `SNOWPACK_PUBLIC_${key}` - Snowpack public prefix

#### Basic Examples

```typescript
// Basic usage
const nodeEnv = getEnv('NODE_ENV');
console.log(nodeEnv); // "development" | "production" | "test" | undefined

// With default value
const apiUrl = getEnv('API_URL', 'http://localhost:3000');
console.log(apiUrl); // Returns env value or 'http://localhost:3000'

// Type-safe defaults
const port = getEnv('PORT', 3000);           // Returns string | 3000
const debugMode = getEnv('DEBUG', false);    // Returns string | false
const timeout = getEnv('TIMEOUT', 5000);     // Returns string | 5000
```

#### Framework-Specific Usage

```typescript
// React (Create React App)
// .env file: REACT_APP_API_URL=https://api.example.com
const reactApiUrl = getEnv('API_URL'); // Finds REACT_APP_API_URL

// Next.js
// .env.local file: NEXT_PUBLIC_ANALYTICS_ID=GA-123456  
const analyticsId = getEnv('ANALYTICS_ID'); // Finds NEXT_PUBLIC_ANALYTICS_ID

// Vite
// .env file: VITE_API_ENDPOINT=https://api.example.com
const viteApiUrl = getEnv('API_ENDPOINT'); // Finds VITE_API_ENDPOINT

// SvelteKit
// .env file: PUBLIC_SUPABASE_URL=https://project.supabase.co
const supabaseUrl = getEnv('SUPABASE_URL'); // Finds PUBLIC_SUPABASE_URL

// Nuxt.js
// .env file: NUXT_PUBLIC_GTM_ID=GTM-XXXXXX
const gtmId = getEnv('GTM_ID'); // Finds NUXT_PUBLIC_GTM_ID

// Gatsby
// .env.development file: GATSBY_CONTENTFUL_SPACE_ID=abc123
const contentfulSpaceId = getEnv('CONTENTFUL_SPACE_ID'); // Finds GATSBY_CONTENTFUL_SPACE_ID

// Snowpack
// .env file: SNOWPACK_PUBLIC_API_KEY=sk-123456
const snowpackApiKey = getEnv('API_KEY'); // Finds SNOWPACK_PUBLIC_API_KEY

// Node.js/Express
// .env file: PORT=8080
const serverPort = getEnv('PORT', '3000'); // Finds PORT directly

// All frameworks can use the same code!
const config = {
  apiUrl: getEnv('API_URL', 'http://localhost:3000'),
  apiKey: getEnv('API_KEY'),
  debugMode: getEnv('DEBUG', 'false') === 'true'
};
```

#### Configuration Patterns

```typescript
// Application configuration
function createAppConfig() {
  return {
    // Environment
    nodeEnv: getEnv('NODE_ENV', 'development'),
    isDevelopment: getEnv('NODE_ENV') === 'development',
    isProduction: getEnv('NODE_ENV') === 'production',
    
    // API Configuration  
    apiUrl: getEnv('API_URL', 'http://localhost:3000'),
    apiKey: getEnv('API_KEY'),
    apiTimeout: parseInt(getEnv('API_TIMEOUT', '5000')),
    
    // Database
    databaseUrl: getEnv('DATABASE_URL'),
    databaseHost: getEnv('DB_HOST', 'localhost'),
    databasePort: parseInt(getEnv('DB_PORT', '5432')),
    databaseName: getEnv('DB_NAME', 'myapp'),
    
    // Features flags
    enableAnalytics: getEnv('FEATURE_ANALYTICS', 'true') === 'true',
    enableNewUI: getEnv('FEATURE_NEW_UI', 'false') === 'true',
    maxUploadSize: parseInt(getEnv('MAX_UPLOAD_SIZE', '10485760')), // 10MB
    
    // External services
    stripePublicKey: getEnv('STRIPE_PUBLIC_KEY'),
    googleAnalyticsId: getEnv('GA_TRACKING_ID'),
    sentryDsn: getEnv('SENTRY_DSN'),
  };
}

const config = createAppConfig();
```

#### Environment-Specific Configurations

```typescript
// Multi-environment setup
function createDatabaseConfig() {
  const env = getEnv('NODE_ENV', 'development');
  
  const baseConfig = {
    host: getEnv('DB_HOST', 'localhost'),
    port: parseInt(getEnv('DB_PORT', '5432')),
    username: getEnv('DB_USER', 'postgres'),
    password: getEnv('DB_PASSWORD'),
    database: getEnv('DB_NAME', `myapp_${env}`),
  };
  
  // Environment-specific overrides
  switch (env) {
    case 'production':
      return {
        ...baseConfig,
        ssl: true,
        connectionLimit: parseInt(getEnv('DB_CONNECTION_LIMIT', '20')),
        acquireTimeout: parseInt(getEnv('DB_ACQUIRE_TIMEOUT', '60000')),
      };
      
    case 'test':
      return {
        ...baseConfig,
        database: getEnv('TEST_DB_NAME', 'myapp_test'),
        logging: false,
      };
      
    default: // development
      return {
        ...baseConfig,
        logging: getEnv('DB_LOGGING', 'true') === 'true',
      };
  }
}
```

#### React/Next.js Integration

```typescript
// React component using environment variables
function ApiProvider({ children }: { children: React.ReactNode }) {
  const config = useMemo(() => ({
    baseURL: getEnv('API_URL', 'http://localhost:3000'),
    apiKey: getEnv('API_KEY'),
    timeout: parseInt(getEnv('API_TIMEOUT', '5000')),
    retries: parseInt(getEnv('API_RETRIES', '3')),
  }), []);
  
  return (
    <ApiContext.Provider value={config}>
      {children}
    </ApiContext.Provider>
  );
}

// Next.js configuration
// next.config.js
module.exports = {
  env: {
    // These will be available as NEXT_PUBLIC_ prefixed variables
    CUSTOM_KEY: getEnv('CUSTOM_KEY', 'default-value'),
    API_URL: getEnv('API_URL', 'http://localhost:3000'),
  },
  
  // Server-side only
  serverRuntimeConfig: {
    secretKey: getEnv('SECRET_KEY'),
    databaseUrl: getEnv('DATABASE_URL'),
  },
  
  // Available on both server and client
  publicRuntimeConfig: {
    staticFolder: '/static',
    apiUrl: getEnv('API_URL', 'http://localhost:3000'),
  },
};
```

#### TypeScript Usage

```typescript
// Type-safe environment configuration
interface AppConfig {
  nodeEnv: 'development' | 'production' | 'test';
  apiUrl: string;
  apiKey?: string;
  features: {
    analytics: boolean;
    newUI: boolean;
  };
}

function createConfig(): AppConfig {
  const nodeEnv = getEnv('NODE_ENV', 'development') as AppConfig['nodeEnv'];
  
  return {
    nodeEnv,
    apiUrl: getEnv('API_URL', 'http://localhost:3000'),
    apiKey: getEnv('API_KEY'), // string | undefined
    features: {
      analytics: getEnv('FEATURE_ANALYTICS', 'true') === 'true',
      newUI: getEnv('FEATURE_NEW_UI', 'false') === 'true',
    },
  };
}

// Ensure required environment variables are present
function validateConfig() {
  const requiredVars = ['API_URL', 'API_KEY'];
  const missing = requiredVars.filter(key => !getEnv(key));
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}
```

#### Use Cases

- **Cross-framework compatibility**: Same code works in React, Next.js, Vite, SvelteKit, Nuxt.js, Gatsby, Snowpack, Node.js
- **Configuration management**: Centralized environment variable access
- **Feature flags**: Enable/disable features based on environment
- **API configuration**: Set different API endpoints for different environments  
- **Database configuration**: Different database settings per environment
- **Build-time configuration**: Framework-specific build optimizations

#### Best Practices

1. **Provide sensible defaults** for non-critical configuration
2. **Validate required variables** at application startup
3. **Use consistent naming** across environments
4. **Document environment variables** in your README
5. **Keep sensitive data secure** - never commit .env files
6. **Use type assertions** for known value types

---

## `isEqual`

The `isEqual` function performs deep equality comparison between two values of any type, providing a more thorough comparison than the standard `===` operator or `JSON.stringify` approach.

### Features

- **Deep Comparison**: Recursively compares nested objects and arrays
- **Type Safety**: Different types are never considered equal
- **Special Object Handling**: Proper comparison for Date objects using timestamps
- **Performance Optimized**: Early returns for obvious non-matches
- **Comprehensive**: Handles all JavaScript data types including primitives, objects, arrays, and special objects

### API

```typescript
function isEqual(a: unknown, b: unknown): boolean
```

### Parameters

- `a` - The first value to compare
- `b` - The second value to compare

### Returns

`boolean` - True if the values are deeply equal, false otherwise

### Examples

#### Primitive Values

```typescript
import { isEqual } from '@ffsm/manapi';

// Basic comparisons
console.log(isEqual(42, 42)); // true
console.log(isEqual("hello", "hello")); // true
console.log(isEqual(true, false)); // false
console.log(isEqual(null, null)); // true
console.log(isEqual(undefined, undefined)); // true

// Type safety - different types are never equal
console.log(isEqual(42, "42")); // false
console.log(isEqual(0, false)); // false
console.log(isEqual(null, undefined)); // false
```

#### Object Comparison

```typescript
const user1 = { name: "John", age: 30, role: "admin" };
const user2 = { name: "John", age: 30, role: "admin" };
const user3 = { age: 30, role: "admin", name: "John" }; // different order
const user4 = { name: "John", age: 31, role: "admin" }; // different value

console.log(isEqual(user1, user2)); // true
console.log(isEqual(user1, user3)); // true (property order doesn't matter)
console.log(isEqual(user1, user4)); // false
console.log(isEqual({}, {})); // true (empty objects)
```

#### Array Comparison

```typescript
const numbers1 = [1, 2, 3, 4, 5];
const numbers2 = [1, 2, 3, 4, 5];
const numbers3 = [1, 2, 3, 4, 5, 6]; // different length
const numbers4 = [5, 4, 3, 2, 1]; // different order

console.log(isEqual(numbers1, numbers2)); // true
console.log(isEqual(numbers1, numbers3)); // false
console.log(isEqual(numbers1, numbers4)); // false
console.log(isEqual([], [])); // true (empty arrays)
```

#### Nested Structures

```typescript
const complexObject1 = {
  user: {
    profile: {
      name: "Alice",
      contacts: {
        emails: ["alice@work.com", "alice@personal.com"],
        phone: { mobile: "123-456-7890", work: "098-765-4321" }
      }
    },
    preferences: {
      theme: "dark",
      notifications: {
        email: true,
        push: false,
        sms: true
      }
    }
  },
  metadata: {
    created: "2023-01-01",
    tags: ["vip", "premium"],
    scores: [85, 92, 78]
  }
};

const complexObject2 = {
  user: {
    profile: {
      name: "Alice",
      contacts: {
        emails: ["alice@work.com", "alice@personal.com"],
        phone: { mobile: "123-456-7890", work: "098-765-4321" }
      }
    },
    preferences: {
      theme: "dark",
      notifications: {
        email: true,
        push: false,
        sms: true
      }
    }
  },
  metadata: {
    created: "2023-01-01",
    tags: ["vip", "premium"],
    scores: [85, 92, 78]
  }
};

console.log(isEqual(complexObject1, complexObject2)); // true
```

#### Date Objects

```typescript
const date1 = new Date("2023-01-01T10:00:00Z");
const date2 = new Date("2023-01-01T10:00:00Z");
const date3 = new Date("2023-01-01T11:00:00Z"); // different time

console.log(isEqual(date1, date2)); // true (same timestamp)
console.log(isEqual(date1, date3)); // false (different timestamp)

// Dates within objects
const event1 = { 
  name: "Meeting", 
  startTime: new Date("2023-01-01T10:00:00Z"),
  attendees: ["Alice", "Bob"]
};

const event2 = { 
  name: "Meeting", 
  startTime: new Date("2023-01-01T10:00:00Z"),
  attendees: ["Alice", "Bob"]
};

console.log(isEqual(event1, event2)); // true
```

### Common Use Cases

#### React/Redux State Management

```typescript
// Prevent unnecessary re-renders by checking if state actually changed
const StateProvider = ({ children, value }) => {
  const [state, setState] = useState(value);
  
  const updateState = (newState) => {
    if (!isEqual(state, newState)) {
      setState(newState); // Only update if state actually changed
    }
  };
  
  return (
    <StateContext.Provider value={{ state, updateState }}>
      {children}
    </StateContext.Provider>
  );
};
```

#### Form Change Detection

```typescript
const FormComponent = () => {
  const [formData, setFormData] = useState(initialData);
  const [originalData] = useState(initialData);
  
  const hasUnsavedChanges = !isEqual(formData, originalData);
  
  return (
    <form>
      {/* form fields */}
      {hasUnsavedChanges && (
        <button type="submit">Save Changes</button>
      )}
    </form>
  );
};
```

#### API Response Caching

```typescript
const apiCache = new Map();

async function fetchUserData(userId) {
  const cacheKey = `user-${userId}`;
  const cached = apiCache.get(cacheKey);
  
  const fresh = await api.getUser(userId);
  
  if (cached && isEqual(cached, fresh)) {
    console.log('Using cached data - no changes detected');
    return cached;
  }
  
  apiCache.set(cacheKey, fresh);
  return fresh;
}
```

#### Configuration Validation

```typescript
const defaultConfig = {
  server: { port: 3000, host: 'localhost' },
  database: { host: 'localhost', port: 5432 },
  features: { auth: true, cache: false }
};

function validateConfig(userConfig) {
  // Check if user provided the same as defaults
  if (isEqual(userConfig, defaultConfig)) {
    console.log('Using default configuration');
    return defaultConfig;
  }
  
  // Merge and validate custom config
  return { ...defaultConfig, ...userConfig };
}
```

#### Testing and Assertions

```typescript
// In test files
describe('API Response', () => {
  it('should return expected user data', async () => {
    const expected = {
      id: 1,
      name: 'John Doe',
      profile: {
        email: 'john@example.com',
        roles: ['user', 'admin']
      }
    };
    
    const actual = await getUserById(1);
    
    expect(isEqual(actual, expected)).toBe(true);
  });
});
```

#### Array/Object Difference Detection

```typescript
// Detect changes in lists for UI updates
const UserList = ({ users }) => {
  const [prevUsers, setPrevUsers] = useState(users);
  const [hasChanges, setHasChanges] = useState(false);
  
  useEffect(() => {
    const changed = !isEqual(users, prevUsers);
    setHasChanges(changed);
    
    if (changed) {
      setPrevUsers(users);
      // Trigger animations, notifications, etc.
    }
  }, [users, prevUsers]);
  
  return (
    <div className={hasChanges ? 'updated' : ''}>
      {users.map(user => <UserCard key={user.id} user={user} />)}
    </div>
  );
};
```

### Performance Considerations

1. **Early Returns**: The function returns false as soon as a difference is found
2. **Type Checking**: Different types are compared first for quick rejection
3. **Recursive Depth**: Be mindful of deeply nested structures in performance-critical code
4. **Object Size**: Large objects with many properties will take longer to compare

### TypeScript Integration

```typescript
interface User {
  id: number;
  name: string;
  profile: {
    email: string;
    preferences: {
      theme: 'light' | 'dark';
      notifications: boolean;
    };
  };
}

const user1: User = { /* ... */ };
const user2: User = { /* ... */ };

// Type-safe comparison
const areEqual: boolean = isEqual(user1, user2);
```

### Use Cases

- **State Management**: Prevent unnecessary component re-renders in React/Vue applications
- **Form Validation**: Detect unsaved changes in forms and configurations
- **API Caching**: Compare responses to determine if cached data is still valid
- **Testing**: Deep equality assertions in unit and integration tests
- **Configuration**: Compare configuration objects for changes
- **Data Synchronization**: Detect differences between local and remote data
- **Event Handling**: Prevent duplicate event processing for identical payloads
- **Memoization**: Cache function results based on deep parameter comparison

### Best Practices

1. **Performance**: For large objects, consider shallow comparison first
2. **Immutability**: Use with immutable data structures for better performance
3. **Debugging**: Use for comparing expected vs actual results in tests
4. **Optimization**: Cache comparison results for frequently compared objects
5. **Type Safety**: Combine with TypeScript for compile-time type checking

---

## `Http`

The `Http` class is a comprehensive HTTP client that provides a simplified interface for making HTTP requests with built-in authentication, parameter interpolation, and flexible configuration options.

### Features

- **Automatic Authentication**: Token handling from multiple storage sources (localStorage, sessionStorage, cookies, custom storage)
- **URL Parameter Interpolation**: Template-based URL construction with nested object support
- **Flexible Configuration**: Environment-based configuration with framework support
- **Type Safety**: Full TypeScript support with generic response types
- **Request Methods**: Support for GET, POST, PUT, PATCH, DELETE with method-specific optimizations
- **FormData Support**: Automatic handling for file uploads and multipart requests
- **Error Handling**: Consistent error formatting and response structure
- **Request Cancellation**: AbortSignal support for cancelling requests

### API

```typescript
class Http {
  constructor()
  setStorage(storage: IStorage): Http
  addHeaders(headers: Record<string, string>): void
  request<Data>(options: HttpRequest): Promise<ApiResponse<Data>>
  get<Data>(url: string, query?: HttpQuery, options?: RequestOptions): Promise<ApiResponse<Data>>
  post<Data>(url: string, body?: unknown, options?: RequestOptions): Promise<ApiResponse<Data>>
  put<Data>(url: string, body?: unknown, options?: RequestOptions): Promise<ApiResponse<Data>>
  patch<Data>(url: string, body?: unknown, options?: RequestOptions): Promise<ApiResponse<Data>>
  delete<Data>(url: string, options?: RequestOptions): Promise<ApiResponse<Data>>
}
```

### Configuration

The Http class can be configured through environment variables:

- `API_BASE_URL`: Base URL for all requests (default: "/")
- `API_TOKEN_KEY`: Storage key for authentication token (default: "access_token")
- `API_HEADER_KEY`: HTTP header name for authentication (default: "Authorization")
- `API_HEADER_TYPE`: Authentication header prefix (default: "Bearer")

### Examples

#### Basic Usage

```typescript
import { Http } from '@ffsm/manapi';

// Create HTTP client instance
const http = new Http();

// Simple GET request
const response = await http.get<User[]>('/users');

if (response.success) {
  console.log('Users:', response.data);
} else {
  console.error('Error:', response.error);
}
```

#### GET Requests

```typescript
// GET with query parameters
const users = await http.get<User[]>('/users', {
  page: 1,
  limit: 10,
  role: 'admin',
  active: true
});

// GET with URL parameters
const user = await http.get<User>('/users/{id}', null, {
  params: { id: 123 }
});

// GET with custom headers
const data = await http.get<ApiData>('/protected-data', null, {
  headers: {
    'X-Custom-Header': 'value',
    'Accept-Language': 'en-US'
  }
});
```

#### POST Requests

```typescript
// Create new resource
const newUser = await http.post<User>('/users', {
  name: 'John Doe',
  email: 'john@example.com',
  role: 'user'
});

// File upload with FormData
const formData = new FormData();
formData.append('file', fileBlob);
formData.append('description', 'Profile picture');
formData.append('category', 'avatar');

const uploadResult = await http.post<UploadResponse>('/upload', formData);

// POST with URL parameters
const comment = await http.post<Comment>('/posts/{postId}/comments', {
  content: 'Great post!',
  author: 'John Doe'
}, {
  params: { postId: 123 }
});
```

#### PUT and PATCH Requests

```typescript
// Full update with PUT
const updatedUser = await http.put<User>('/users/{id}', {
  name: 'John Smith',
  email: 'john.smith@example.com',
  role: 'admin',
  active: true
}, {
  params: { id: 123 }
});

// Partial update with PATCH
const partialUpdate = await http.patch<User>('/users/{id}', {
  email: 'new-email@example.com',
  lastModified: new Date().toISOString()
}, {
  params: { id: 123 }
});
```

#### DELETE Requests

```typescript
// Delete resource
const deleteResult = await http.delete<{success: boolean}>('/users/{id}', {
  params: { id: 123 }
});

// Delete with confirmation header
const confirmDelete = await http.delete('/documents/{id}', {
  params: { id: 'doc-456' },
  headers: { 'X-Confirm-Delete': 'true' }
});
```

#### Advanced Configuration

```typescript
// Custom storage for authentication tokens
const customStorage = {
  getItem: (key: string) => myCustomStorage.get(key),
  setItem: (key: string, value: string) => myCustomStorage.set(key, value)
};

const http = new Http()
  .setStorage(customStorage);

// Add default headers for all requests
http.addHeaders({
  'X-Client-Version': '1.2.3',
  'X-API-Key': 'my-secret-key',
  'Accept-Language': 'en-US'
});

// Complex URL with nested parameters
const response = await http.get<OrderDetails>('/users/{userId}/orders/{orderId}/details', null, {
  params: {
    userId: 123,
    orderId: 'ORD-456'
  }
});
```

#### Error Handling

```typescript
const response = await http.post<User>('/users', userData);

if (response.success) {
  // Success case
  console.log('User created:', response.data);
  console.log('Status:', response.status); // 200, 201, etc.
} else {
  // Error case
  console.error('Request failed:', response.error);
  console.log('Status code:', response.status); // 400, 500, etc.
  
  if (response.error?.type === 'response') {
    // Server returned an error response
    console.log('Server error:', response.error.message);
  } else if (response.error?.type === 'local') {
    // Network error, timeout, etc.
    console.log('Network error:', response.error.message);
  }
}
```

#### Request Cancellation

```typescript
// Create abort controller
const controller = new AbortController();

// Set timeout
setTimeout(() => controller.abort(), 5000);

try {
  const response = await http.request<ApiData>({
    method: HttpMethod.GET,
    url: '/slow-endpoint',
    signal: controller.signal
  });
  
  console.log('Response:', response.data);
} catch (error) {
  if (error.name === 'AbortError') {
    console.log('Request was cancelled');
  } else {
    console.error('Other error:', error);
  }
}
```

#### Authentication Token Handling

The Http class automatically handles authentication tokens from multiple sources:

```typescript
// Token will be automatically detected from:
// 1. Custom storage (if set)
// 2. localStorage.getItem('access_token')
// 3. sessionStorage.getItem('access_token') 
// 4. document.cookie (access_token=...)

// Manual token setting via localStorage
localStorage.setItem('access_token', 'your-jwt-token');

// Or via custom storage
const http = new Http().setStorage({
  getItem: (key) => myTokenStore.get(key),
  setItem: (key, value) => myTokenStore.set(key, value)
});

// Token is automatically added to Authorization header as "Bearer {token}"
const protectedData = await http.get<ProtectedData>('/protected-endpoint');
```

#### Framework Integration

```typescript
// React hook for HTTP client
function useHttp() {
  const http = useMemo(() => {
    const client = new Http();
    
    // Add React-specific headers
    client.addHeaders({
      'X-Requested-With': 'XMLHttpRequest',
      'X-Client-Framework': 'React'
    });
    
    return client;
  }, []);
  
  return http;
}

// Usage in component
function UserList() {
  const http = useHttp();
  const [users, setUsers] = useState<User[]>([]);
  
  useEffect(() => {
    async function fetchUsers() {
      const response = await http.get<User[]>('/users');
      if (response.success) {
        setUsers(response.data);
      }
    }
    
    fetchUsers();
  }, [http]);
  
  return (
    <div>
      {users.map(user => (
        <div key={user.id}>{user.name}</div>
      ))}
    </div>
  );
}
```

### Environment Variables Setup

Create a `.env` file in your project root:

```bash
# API Configuration
API_BASE_URL=https://api.example.com/v1
API_TOKEN_KEY=access_token
API_HEADER_KEY=Authorization
API_HEADER_TYPE=Bearer
```

### TypeScript Integration

```typescript
// Define your API response types
interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'user';
  profile: {
    avatar?: string;
    bio?: string;
  };
}

interface ApiListResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

// Type-safe API calls
const http = new Http();

// Strongly typed response
const response = await http.get<ApiListResponse<User>>('/users', {
  page: 1,
  limit: 10
});

if (response.success) {
  // TypeScript knows the exact shape of response.data
  const users: User[] = response.data.data;
  const totalUsers: number = response.data.pagination.total;
}
```

### Use Cases

- **API Integration**: Centralized HTTP client for all API communications
- **Authentication**: Automatic token handling across the application
- **File Uploads**: FormData support for uploading files and images
- **Microservices**: Communication between different services
- **Real-time Updates**: RESTful API calls for data synchronization
- **Mobile Apps**: HTTP client for React Native or Ionic applications
- **Server-Side Rendering**: HTTP client for Next.js or other SSR frameworks
- **Testing**: Mock HTTP responses for unit and integration tests

### Best Practices

1. **Error Handling**: Always check `response.success` before accessing `response.data`
2. **Type Safety**: Use TypeScript generics to define expected response types
3. **Environment Configuration**: Use environment variables for different deployment environments
4. **Token Security**: Store tokens securely and handle token refresh
5. **Request Cancellation**: Use AbortSignal for long-running requests
6. **Caching**: Implement response caching for frequently accessed data
7. **Retry Logic**: Add retry mechanisms for failed requests
8. **Logging**: Log API calls for debugging and monitoring

---

## HTTP Types

The HTTP module exports several TypeScript types and interfaces to provide type safety and better development experience when working with HTTP requests and responses.

### `HttpMethod`

An enumeration of standard HTTP methods for type-safe request specification.

```typescript
enum HttpMethod {
  GET = "GET",
  POST = "POST", 
  PUT = "PUT",
  PATCH = "PATCH",
  DELETE = "DELETE"
}
```

#### Usage

```typescript
import { HttpMethod } from '@ffsm/manapi';

// Type-safe method specification
const request = {
  method: HttpMethod.POST,  // Type: "POST"
  url: '/users',
  body: userData
};

// Can be used in switch statements
switch (request.method) {
  case HttpMethod.GET:
    // Handle GET request
    break;
  case HttpMethod.POST:
    // Handle POST request
    break;
  // TypeScript ensures all cases are covered
}
```

### `HttpQuery`

A union type representing different formats for HTTP query parameters.

```typescript
type HttpQuery = 
  | string
  | Record<string, string>
  | string[][]
  | URLSearchParams;
```

#### Usage Examples

```typescript
import { HttpQuery } from '@ffsm/manapi';

// String format
const queryString: HttpQuery = "page=1&limit=10&sort=name";

// Object format (most common)
const queryObject: HttpQuery = {
  page: "1",
  limit: "10", 
  sort: "name",
  filter: "active"
};

// Array format
const queryArray: HttpQuery = [
  ["page", "1"],
  ["limit", "10"],
  ["tags", "javascript"],
  ["tags", "typescript"]  // Multiple values for same key
];

// URLSearchParams format
const queryParams: HttpQuery = new URLSearchParams({
  page: "1",
  limit: "10"
});

// Usage with HTTP client
const users = await http.get<User[]>('/users', queryObject);
```

### `HttpRequest`

Interface defining the complete structure of an HTTP request configuration.

```typescript
interface HttpRequest {
  method: HttpMethod;
  url: string;
  headers?: Record<string, string>;
  body?: unknown;
  params?: Record<string, unknown>;
  query?: HttpQuery;
  signal?: AbortSignal;
}
```

#### Properties

- **`method`** (required): HTTP method from `HttpMethod` enum
- **`url`** (required): Endpoint URL, supports parameter interpolation
- **`headers`** (optional): Custom headers as key-value pairs
- **`body`** (optional): Request body data (JSON object, FormData, etc.)
- **`params`** (optional): URL path parameters for template interpolation
- **`query`** (optional): URL query parameters in any supported format
- **`signal`** (optional): AbortSignal for request cancellation

#### Usage Examples

```typescript
import { HttpRequest, HttpMethod } from '@ffsm/manapi';

// Complete request configuration
const request: HttpRequest = {
  method: HttpMethod.POST,
  url: '/users/{id}/posts',
  headers: {
    'Content-Type': 'application/json',
    'X-Custom-Header': 'value'
  },
  body: {
    title: 'New Post',
    content: 'Post content...',
    tags: ['javascript', 'tutorial']
  },
  params: {
    id: 123
  },
  query: {
    publish: 'true',
    notify: 'false'
  }
};

// Use with HTTP client
const response = await http.request<Post>(request);

// With abort signal
const controller = new AbortController();
const requestWithAbort: HttpRequest = {
  method: HttpMethod.GET,
  url: '/slow-endpoint',
  signal: controller.signal
};

// Cancel after 5 seconds
setTimeout(() => controller.abort(), 5000);
```

### `ApiResponse<Data, Error>`

A discriminated union type representing the standardized response format from HTTP requests.

```typescript
type ApiResponse<Data, Error = unknown> = ApiError<Error> | ApiSuccess<Data>;

interface ApiSuccess<Data> {
  success: true;
  data: Data;
  status: number;
  error: null;
}

interface ApiError<Error = unknown> {
  success: false;
  data: null;
  status: number;
  error: Error;
}
```

#### Properties

**For successful responses (`ApiSuccess`):**
- **`success`**: Always `true`
- **`data`**: The response data of type `Data`
- **`status`**: HTTP status code (200, 201, etc.)
- **`error`**: Always `null`

**For error responses (`ApiError`):**
- **`success`**: Always `false`
- **`data`**: Always `null`
- **`status`**: HTTP status code (400, 500, etc.)
- **`error`**: Error information of type `Error`

#### Usage Examples

```typescript
import { ApiResponse } from '@ffsm/manapi';

// Define response data type
interface User {
  id: number;
  name: string;
  email: string;
}

// Type-safe response handling
const response: ApiResponse<User> = await http.get<User>('/users/123');

if (response.success) {
  // TypeScript knows this is ApiSuccess<User>
  console.log('User ID:', response.data.id);        // Type: number
  console.log('User Name:', response.data.name);    // Type: string
  console.log('Status:', response.status);          // Type: number
  // response.error is null (TypeScript knows this)
} else {
  // TypeScript knows this is ApiError
  console.error('Request failed:', response.error);  // Type: unknown
  console.log('Status code:', response.status);      // Type: number
  // response.data is null (TypeScript knows this)
}

// Custom error type
interface ApiErrorDetail {
  message: string;
  code: string;
  details?: Record<string, string>;
}

const response2: ApiResponse<User[], ApiErrorDetail> = await http.get<User[], ApiErrorDetail>('/users');

if (!response2.success) {
  // TypeScript knows error is ApiErrorDetail
  console.log('Error message:', response2.error.message);  // Type: string
  console.log('Error code:', response2.error.code);        // Type: string
}
```

### `IStorage`

Interface for custom storage implementations used by the HTTP client for token persistence.

```typescript
interface IStorage {
  setItem(key: string, value: unknown): void;
  getItem(key: string): string | null;
  removeItem(key: string): void;
}
```

#### Methods

- **`setItem(key, value)`**: Store a value with the given key
- **`getItem(key)`**: Retrieve a value by key (returns null if not found)
- **`removeItem(key)`**: Remove a value by key

#### Usage Examples

```typescript
import { IStorage } from '@ffsm/manapi';

// Custom storage implementation
class MemoryStorage implements IStorage {
  private storage = new Map<string, string>();

  setItem(key: string, value: unknown): void {
    this.storage.set(key, String(value));
  }

  getItem(key: string): string | null {
    return this.storage.get(key) || null;
  }

  removeItem(key: string): void {
    this.storage.delete(key);
  }
}

// Encrypted storage implementation
class EncryptedStorage implements IStorage {
  setItem(key: string, value: unknown): void {
    const encrypted = encrypt(String(value));
    localStorage.setItem(key, encrypted);
  }

  getItem(key: string): string | null {
    const encrypted = localStorage.getItem(key);
    return encrypted ? decrypt(encrypted) : null;
  }

  removeItem(key: string): void {
    localStorage.removeItem(key);
  }
}

// Use with HTTP client
const http = new Http().setStorage(new EncryptedStorage());

// Database storage implementation
class DatabaseStorage implements IStorage {
  constructor(private userId: string) {}

  async setItem(key: string, value: unknown): Promise<void> {
    await db.userSettings.upsert({
      userId: this.userId,
      key,
      value: String(value)
    });
  }

  async getItem(key: string): Promise<string | null> {
    const result = await db.userSettings.findUnique({
      where: { userId: this.userId, key }
    });
    return result?.value || null;
  }

  async removeItem(key: string): Promise<void> {
    await db.userSettings.delete({
      where: { userId: this.userId, key }
    });
  }
}
```

### Type Combinations and Advanced Usage

#### Generic HTTP Responses

```typescript
// Paginated response type
interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Type-safe paginated request
const response: ApiResponse<PaginatedResponse<User>> = await http.get<PaginatedResponse<User>>('/users', {
  page: 1,
  limit: 10
});

if (response.success) {
  const users = response.data.data;           // Type: User[]
  const total = response.data.pagination.total; // Type: number
}
```

#### Request Builder Pattern

```typescript
class RequestBuilder {
  private request: Partial<HttpRequest> = {};

  method(method: HttpMethod): this {
    this.request.method = method;
    return this;
  }

  url(url: string): this {
    this.request.url = url;
    return this;
  }

  headers(headers: Record<string, string>): this {
    this.request.headers = { ...this.request.headers, ...headers };
    return this;
  }

  body(body: unknown): this {
    this.request.body = body;
    return this;
  }

  params(params: Record<string, unknown>): this {
    this.request.params = { ...this.request.params, ...params };
    return this;
  }

  query(query: HttpQuery): this {
    this.request.query = query;
    return this;
  }

  build(): HttpRequest {
    if (!this.request.method || !this.request.url) {
      throw new Error('Method and URL are required');
    }
    return this.request as HttpRequest;
  }
}

// Usage
const request = new RequestBuilder()
  .method(HttpMethod.POST)
  .url('/users/{id}/posts')
  .headers({ 'Content-Type': 'application/json' })
  .params({ id: 123 })
  .body({ title: 'New Post' })
  .query({ publish: 'true' })
  .build();

const response = await http.request<Post>(request);
```

#### Type Guards

```typescript
// Type guard for successful responses
function isSuccessResponse<T>(response: ApiResponse<T>): response is ApiSuccess<T> {
  return response.success;
}

// Type guard for error responses
function isErrorResponse<T>(response: ApiResponse<T>): response is ApiError {
  return !response.success;
}

// Usage
const response = await http.get<User>('/users/123');

if (isSuccessResponse(response)) {
  // TypeScript knows this is ApiSuccess<User>
  console.log(response.data.name);
} else if (isErrorResponse(response)) {
  // TypeScript knows this is ApiError
  console.error(response.error);
}
```

### Import Examples

```typescript
// Import individual types
import { 
  Http, 
  HttpMethod, 
  HttpQuery, 
  HttpRequest,
  ApiResponse,
  IStorage 
} from '@ffsm/manapi';

// Import all HTTP-related types
import type * as HttpTypes from '@ffsm/manapi';

// Use imported types
const request: HttpTypes.HttpRequest = {
  method: HttpTypes.HttpMethod.GET,
  url: '/users'
};

const response: HttpTypes.ApiResponse<User[]> = await http.request(request);
```

---

## License

MIT License - see LICENSE file for details.

## Contributing

Contributions are welcome! Please read our contributing guidelines before submitting pull requests.

## Support

If you have questions or need help, please open an issue on GitHub.