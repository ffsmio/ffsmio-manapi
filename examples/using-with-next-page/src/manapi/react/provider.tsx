import React, { createContext, PropsWithChildren, useContext, useReducer } from "react";
import { createSlice, CreateSliceOptions, getInitialState, PayloadAction, SliceReducers } from "../create-slice";

/**
 * Infers action creator functions from reducer definitions with proper type safety.
 * 
 * Transforms reducer functions into corresponding action creators that match their
 * parameter requirements. Handles reducers with no payload, single payload, 
 * payload with metadata, and payload with metadata and error.
 * 
 * @template Reducers - Object containing reducer functions
 * 
 * @example
 * ```typescript
 * const reducers = {
 *   increment: (state: CounterState) => { state.value += 1; },
 *   incrementByAmount: (state: CounterState, action: PayloadAction<number>) => {
 *     state.value += action.payload;
 *   },
 *   setWithMeta: (state: CounterState, action: PayloadAction<number, string, string>) => {
 *     state.value = action.payload;
 *     state.lastUpdated = action.meta;
 *   }
 * };
 * 
 * // Generated action types:
 * type Actions = ProviderActions<typeof reducers>;
 * // {
 * //   increment: () => void;
 * //   incrementByAmount: (payload: number) => void;
 * //   setWithMeta: (payload: number, meta: string) => void;
 * // }
 * ```
 */
export type ProviderActions<
  Reducers extends SliceReducers<any, PayloadAction<any, string, any, any>>,
> = {
  [K in keyof Reducers]: Reducers[K] extends (state: any) => any
    ? () => void
    : Reducers[K] extends (
          state: any,
          action: PayloadAction<infer P, string, infer M, infer E>,
        ) => any
      ? [P] extends [never]
        ? () => void
        : [M] extends [never]
          ? (payload: P) => void
          : [E] extends [never]
            ? (payload: P, meta: M) => void
            : (payload: P, meta: M, err: E) => void
      : never;
};

/**
 * Context value type that includes both state and action creators.
 * 
 * Combines the current state with all available action creators,
 * providing a complete interface for components that need both
 * state access and the ability to dispatch actions.
 * 
 * @template State - The state type managed by the provider
 * @template Reducers - Object containing reducer functions
 * 
 * @example
 * ```typescript
 * interface CounterState {
 *   value: number;
 *   lastUpdated: Date;
 * }
 * 
 * const reducers = {
 *   increment: (state: CounterState) => { state.value += 1; },
 *   reset: (state: CounterState) => ({ value: 0, lastUpdated: new Date() })
 * };
 * 
 * type Context = ProviderContext<CounterState, typeof reducers>;
 * // {
 * //   state: CounterState;
 * //   increment: () => void;
 * //   reset: () => void;
 * // }
 * ```
 */
export type ProviderContext<
  State,
  Reducers extends SliceReducers<State, PayloadAction<any, string, any, any>>,
> = ProviderActions<Reducers> & {
  state: State;
};

/**
 * Flattened provider value type that merges state properties with action creators.
 * 
 * Instead of having a nested `state` object, this type spreads all state properties
 * at the top level alongside action creators. This provides a more convenient
 * interface for consuming components.
 * 
 * @template State - The state type managed by the provider
 * @template Reducers - Object containing reducer functions
 * 
 * @example
 * ```typescript
 * interface CounterState {
 *   value: number;
 *   lastUpdated: Date;
 * }
 * 
 * const reducers = {
 *   increment: (state: CounterState) => { state.value += 1; },
 *   reset: (state: CounterState) => ({ value: 0, lastUpdated: new Date() })
 * };
 * 
 * type Value = ProviderValue<CounterState, typeof reducers>;
 * // {
 * //   value: number;           // from state
 * //   lastUpdated: Date;       // from state
 * //   increment: () => void;   // action creator
 * //   reset: () => void;       // action creator
 * // }
 * 
 * // Usage in component:
 * const { value, lastUpdated, increment, reset } = useProvider();
 * ```
 */
export type ProviderValue<
  State,
  Reducers extends SliceReducers<State, PayloadAction<any, string, any, any>>,
> = ProviderActions<Reducers> & State;

/**
 * Creates a React Context provider with state management using createSlice.
 * 
 * This function generates a complete state management solution that includes:
 * - A Context Provider component with reducer-based state management
 * - A custom hook for consuming the context with both state and actions
 * - Type-safe action creators automatically generated from reducer definitions
 * - Support for partial initial state override
 * 
 * The generated provider integrates seamlessly with React's Context API and
 * useReducer hook, providing Redux-like state management with full TypeScript support.
 * 
 * @template State - The state type managed by the provider
 * @template Reducers - Object containing reducer functions that define state transitions
 * @template Name - String literal type for the slice name (used for action type prefixes)
 * 
 * @param options - Configuration object for creating the slice and provider
 * @param options.name - Unique identifier for the slice (used as action type prefix)
 * @param options.initialState - Initial state value or factory function
 * @param options.reducers - Object containing reducer functions
 * 
 * @returns Object containing Provider component, Consumer, and useProvider hook
 * 
 * @example
 * Basic counter provider:
 * ```typescript
 * interface CounterState {
 *   value: number;
 *   step: number;
 * }
 * 
 * const { Provider: CounterProvider, useProvider: useCounter } = createProvider({
 *   name: 'counter',
 *   initialState: { value: 0, step: 1 },
 *   reducers: {
 *     increment: (state) => {
 *       state.value += state.step;
 *     },
 *     decrement: (state) => {
 *       state.value -= state.step;
 *     },
 *     setStep: (state, action: PayloadAction<number>) => {
 *       state.step = action.payload;
 *     },
 *     reset: () => ({ value: 0, step: 1 })
 *   }
 * });
 * 
 * // App component with provider
 * function App() {
 *   return (
 *     <CounterProvider>
 *       <Counter />
 *     </CounterProvider>
 *   );
 * }
 * 
 * // Component using the provider
 * function Counter() {
 *   const { value, step, increment, decrement, setStep, reset } = useCounter();
 * 
 *   return (
 *     <div>
 *       <p>Value: {value}</p>
 *       <p>Step: {step}</p>
 *       <button onClick={increment}>+</button>
 *       <button onClick={decrement}>-</button>
 *       <button onClick={() => setStep(5)}>Set Step to 5</button>
 *       <button onClick={reset}>Reset</button>
 *     </div>
 *   );
 * }
 * ```
 * 
 * @example
 * Todo list provider with complex state:
 * ```typescript
 * interface Todo {
 *   id: string;
 *   text: string;
 *   completed: boolean;
 * }
 * 
 * interface TodoState {
 *   todos: Todo[];
 *   filter: 'all' | 'active' | 'completed';
 *   loading: boolean;
 * }
 * 
 * const { Provider: TodoProvider, useProvider: useTodos } = createProvider({
 *   name: 'todos',
 *   initialState: (): TodoState => ({
 *     todos: [],
 *     filter: 'all',
 *     loading: false
 *   }),
 *   reducers: {
 *     addTodo: (state, action: PayloadAction<{ text: string }>) => {
 *       state.todos.push({
 *         id: Date.now().toString(),
 *         text: action.payload.text,
 *         completed: false
 *       });
 *     },
 *     toggleTodo: (state, action: PayloadAction<string>) => {
 *       const todo = state.todos.find(t => t.id === action.payload);
 *       if (todo) {
 *         todo.completed = !todo.completed;
 *       }
 *     },
 *     deleteTodo: (state, action: PayloadAction<string>) => {
 *       state.todos = state.todos.filter(t => t.id !== action.payload);
 *     },
 *     setFilter: (state, action: PayloadAction<TodoState['filter']>) => {
 *       state.filter = action.payload;
 *     },
 *     setLoading: (state, action: PayloadAction<boolean>) => {
 *       state.loading = action.payload;
 *     },
 *     clearCompleted: (state) => {
 *       state.todos = state.todos.filter(t => !t.completed);
 *     }
 *   }
 * });
 * 
 * // Provider with partial initial state override
 * function TodoApp() {
 *   return (
 *     <TodoProvider loading={true}>
 *       <TodoList />
 *     </TodoProvider>
 *   );
 * }
 * 
 * function TodoList() {
 *   const { 
 *     todos, 
 *     filter, 
 *     loading, 
 *     addTodo, 
 *     toggleTodo, 
 *     deleteTodo, 
 *     setFilter,
 *     clearCompleted 
 *   } = useTodos();
 * 
 *   const filteredTodos = todos.filter(todo => {
 *     if (filter === 'active') return !todo.completed;
 *     if (filter === 'completed') return todo.completed;
 *     return true;
 *   });
 * 
 *   if (loading) return <div>Loading...</div>;
 * 
 *   return (
 *     <div>
 *       <button onClick={() => addTodo({ text: 'New todo' })}>
 *         Add Todo
 *       </button>
 *       <button onClick={() => setFilter('all')}>All</button>
 *       <button onClick={() => setFilter('active')}>Active</button>
 *       <button onClick={() => setFilter('completed')}>Completed</button>
 *       <button onClick={clearCompleted}>Clear Completed</button>
 *       
 *       {filteredTodos.map(todo => (
 *         <div key={todo.id}>
 *           <input
 *             type="checkbox"
 *             checked={todo.completed}
 *             onChange={() => toggleTodo(todo.id)}
 *           />
 *           <span>{todo.text}</span>
 *           <button onClick={() => deleteTodo(todo.id)}>Delete</button>
 *         </div>
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 * 
 * @example
 * Form provider with validation:
 * ```typescript
 * interface FormState {
 *   fields: Record<string, any>;
 *   errors: Record<string, string>;
 *   touched: Record<string, boolean>;
 *   isSubmitting: boolean;
 * }
 * 
 * const { Provider: FormProvider, useProvider: useForm } = createProvider({
 *   name: 'form',
 *   initialState: {
 *     fields: {},
 *     errors: {},
 *     touched: {},
 *     isSubmitting: false
 *   },
 *   reducers: {
 *     setField: (state, action: PayloadAction<{ name: string; value: any }>) => {
 *       const { name, value } = action.payload;
 *       state.fields[name] = value;
 *       state.touched[name] = true;
 *       // Clear error when field is updated
 *       delete state.errors[name];
 *     },
 *     setError: (state, action: PayloadAction<{ field: string; error: string }>) => {
 *       const { field, error } = action.payload;
 *       state.errors[field] = error;
 *     },
 *     setSubmitting: (state, action: PayloadAction<boolean>) => {
 *       state.isSubmitting = action.payload;
 *     },
 *     reset: (state) => {
 *       state.fields = {};
 *       state.errors = {};
 *       state.touched = {};
 *       state.isSubmitting = false;
 *     }
 *   }
 * });
 * ```
 */
export function createProvider<
  State,
  Reducers extends SliceReducers<State, PayloadAction<any, string, any, any>>,
  Name extends string = string,
>(options: CreateSliceOptions<State, Reducers, Name>) {
  const initialState = getInitialState(options.initialState);
  const slice = createSlice({
    ...options,
    initialState,
  });

  const defaultActions = Object.keys(options.reducers)
    .map((key) => ({
      [key]: () => {},
    }))
    .reduce(
      (acc, item) => ({ ...acc, ...item }),
      {} as ProviderActions<Reducers>,
    );

  const Context = createContext({
    state: initialState,
    ...defaultActions,
  });

  function useProviderReducer(provideState?: Partial<State>) {
    const [state, dispatch] = useReducer(slice.reducer, initialState, () =>
      Object.assign({}, initialState, provideState),
    );

    const actions = Object.entries(slice.actions)
      .map(([key, action]) => ({
        [key]: (payload: any, meta: any, err: any) =>
          dispatch(action(payload, meta, err)),
      }))
      .reduce(
        (acc, item) => ({ ...acc, ...item }),
        {} as ProviderActions<Reducers>,
      );

    return {
      state,
      ...actions,
    } as ProviderContext<State, Reducers>;
  }

  function Provider(props: PropsWithChildren<Partial<State>>) {
    const { children, ...provide } = props;
    const value = useProviderReducer(provide as Partial<State>);

    return <Context.Provider value={value}>{children}</Context.Provider>;
  }

  function useProvider() {
    const context = useContext(Context);

    if (!context) {
      throw new Error("useProvider must be used within a Provider");
    }

    const { state, ...methods } = context;

    return { ...state, ...methods } as ProviderValue<State, Reducers>;
  }

  return {
    Provider,
    Consumer: Context.Consumer,
    useProvider,
  };
}
