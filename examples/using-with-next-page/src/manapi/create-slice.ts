import { cloneDeep } from "./clone-deep";
import { isEqual } from "./is-equal";

/**
 * Type definition for Redux-style actions with optional payload, meta, and error properties.
 * 
 * This type provides a flexible action structure that follows the Flux Standard Action (FSA) format,
 * supporting optional payload data, metadata, and error information. The type uses conditional types
 * to ensure only the necessary properties are included based on the generic parameters.
 * 
 * @template Payload - Type of the action payload (never = no payload)
 * @template T - Type of the action type identifier (defaults to string)
 * @template Meta - Type of the metadata (never = no metadata)
 * @template Err - Type of the error information (never = no error)
 * 
 * @example
 * ```typescript
 * // Simple action without payload
 * type ResetAction = PayloadAction<never, 'RESET'>;
 * // Result: { type: 'RESET' }
 * 
 * // Action with payload
 * type SetValueAction = PayloadAction<number, 'SET_VALUE'>;
 * // Result: { type: 'SET_VALUE', payload: number }
 * 
 * // Action with payload and meta
 * type UpdateAction = PayloadAction<string, 'UPDATE', { timestamp: number }>;
 * // Result: { type: 'UPDATE', payload: string, meta: { timestamp: number } }
 * 
 * // Action with payload, meta, and error
 * type FailureAction = PayloadAction<string, 'FAILURE', { retries: number }, Error>;
 * // Result: { type: 'FAILURE', payload: string, meta: { retries: number }, err: Error }
 * ```
 * 
 * @example
 * ```typescript
 * // Usage in reducer functions
 * const reducer = (state: State, action: PayloadAction<number, string>) => {
 *   switch (action.type) {
 *     case 'INCREMENT':
 *       return { ...state, count: state.count + action.payload };
 *     default:
 *       return state;
 *   }
 * };
 * 
 * // Creating actions
 * const incrementAction: PayloadAction<number, 'INCREMENT'> = {
 *   type: 'INCREMENT',
 *   payload: 5
 * };
 * ```
 * 
 * @since 1.0.0
 */
export type PayloadAction<
  Payload = never,
  T = string,
  Meta = never,
  Err = never,
> = {
  type: T;
} & ([Err] extends [never]
  ? [Meta] extends [never]
    ? [Payload] extends [never]
      ? {}
      : { payload: Payload }
    : {
        payload: Payload;
        meta: Meta;
      }
  : {
      payload: Payload;
      meta: Meta;
      err: Err;
    });

/**
 * Type definition for initial state that can be either a direct value or a function returning the state.
 * 
 * @template State - The type of the state
 * @private
 */
type InitialState<State> = () => State;

/**
 * Type definition for a slice reducer function that operates on state without an action.
 * 
 * @template State - The type of the state
 * @private
 */
type SliceReducerVoid<State> = (state: State) => State | void;

/**
 * Type definition for slice reducer functions that handle state updates.
 * 
 * A slice reducer can either:
 * - Take only state (for simple actions without payload)
 * - Take state and action (for actions with payload/meta/error)
 * 
 * Reducers can either return a new state or modify the draft state in place (void return).
 * When returning void, the modified draft state is used as the next state.
 * 
 * @template State - The type of the state being managed
 * @template Action - The type of action the reducer handles (defaults to PayloadAction)
 * 
 * @example
 * ```typescript
 * // Reducer without action (simple increment)
 * const increment: SliceReducer<CounterState> = (state) => {
 *   state.value += 1; // Mutate draft state
 * };
 * 
 * // Reducer with action payload
 * const incrementByAmount: SliceReducer<CounterState, PayloadAction<number>> = 
 *   (state, action) => {
 *     state.value += action.payload;
 *   };
 * 
 * // Reducer returning new state
 * const reset: SliceReducer<CounterState> = (state) => {
 *   return { value: 0 }; // Return new state
 * };
 * ```
 * 
 * @since 1.0.0
 */
export type SliceReducer<
  State,
  Action = PayloadAction<unknown, string, unknown, unknown>,
> = [Action] extends [never]
  ? SliceReducerVoid<State>
  : (state: State, action: Action) => State | void;

/**
 * Type definition for a collection of slice reducers mapped by action names.
 * 
 * This type represents an object where each key corresponds to an action name,
 * and each value is a reducer function that handles that specific action.
 * All reducers in the collection operate on the same state type.
 * 
 * @template State - The type of the state being managed by all reducers
 * @template Action - The type of action that reducers can handle (defaults to PayloadAction)
 * 
 * @example
 * ```typescript
 * interface CounterState {
 *   value: number;
 *   lastUpdated: Date;
 * }
 * 
 * const counterReducers: SliceReducers<CounterState> = {
 *   increment: (state) => {
 *     state.value += 1;
 *     state.lastUpdated = new Date();
 *   },
 *   decrement: (state) => {
 *     state.value -= 1;
 *     state.lastUpdated = new Date();
 *   },
 *   incrementByAmount: (state, action: PayloadAction<number>) => {
 *     state.value += action.payload;
 *     state.lastUpdated = new Date();
 *   },
 *   reset: (state) => {
 *     return { value: 0, lastUpdated: new Date() };
 *   }
 * };
 * ```
 * 
 * @since 1.0.0
 */
export type SliceReducers<
  State,
  Action = PayloadAction<unknown, string, unknown, unknown>,
> = {
  [x: string]: SliceReducer<State, Action>;
};

/**
 * Configuration options for creating a slice with createSlice function.
 * 
 * This interface defines the required configuration to create a Redux-style slice,
 * including the slice name, initial state, and reducer functions.
 * 
 * @template State - The type of the slice's state
 * @template Reducers - The type definition for the reducers object
 * @template Name - The string literal type for the slice name (defaults to string)
 * 
 * @example
 * ```typescript
 * interface TodoState {
 *   todos: Todo[];
 *   filter: 'all' | 'active' | 'completed';
 * }
 * 
 * const options: CreateSliceOptions<TodoState, typeof todoReducers, 'todos'> = {
 *   name: 'todos',
 *   initialState: { todos: [], filter: 'all' },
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
 *       if (todo) todo.completed = !todo.completed;
 *     }
 *   }
 * };
 * ```
 * 
 * @since 1.0.0
 */
export interface CreateSliceOptions<
  State,
  Reducers extends SliceReducers<
    State,
    PayloadAction<unknown, string, unknown, unknown>
  >,
  Name extends string = string,
> {
  name: Name;
  initialState: State | InitialState<State>;
  reducers: Reducers;
}

/**
 * Type definition for automatically generated action creators from slice reducers.
 * 
 * This type transforms a collection of reducer functions into corresponding action creator functions.
 * Each action creator generates a PayloadAction with the appropriate payload type inferred from
 * the reducer's action parameter.
 * 
 * Action creators are generated based on the reducer function signatures:
 * - Reducers with no action parameter → () => PayloadAction<never>
 * - Reducers with PayloadAction<P> → (payload: P) => PayloadAction<P>
 * - Reducers with PayloadAction<P, T, M> → (payload: P, meta: M) => PayloadAction<P, T, M>
 * - Reducers with PayloadAction<P, T, M, E> → (payload: P, meta: M, err: E) => PayloadAction<P, T, M, E>
 * 
 * @template State - The type of the state being managed
 * @template Reducers - The type definition for the reducers object
 * 
 * @example
 * ```typescript
 * interface CounterState { value: number }
 * 
 * const reducers = {
 *   increment: (state: CounterState) => { state.value += 1; },
 *   incrementByAmount: (state: CounterState, action: PayloadAction<number>) => {
 *     state.value += action.payload;
 *   },
 *   setCounter: (state: CounterState, action: PayloadAction<number, string, { timestamp: number }>) => {
 *     state.value = action.payload;
 *   }
 * };
 * 
 * // Generated action creators type:
 * type Actions = SliceActions<CounterState, typeof reducers>;
 * // {
 * //   increment: () => PayloadAction<never, string, never, never>;
 * //   incrementByAmount: (payload: number) => PayloadAction<number, string, never, never>;
 * //   setCounter: (payload: number, meta: { timestamp: number }) => PayloadAction<number, string, { timestamp: number }, never>;
 * // }
 * 
 * // Usage:
 * const actions: Actions = {
 *   increment: () => ({ type: 'counter/increment' }),
 *   incrementByAmount: (amount) => ({ type: 'counter/incrementByAmount', payload: amount }),
 *   setCounter: (value, meta) => ({ type: 'counter/setCounter', payload: value, meta })
 * };
 * ```
 * 
 * @since 1.0.0
 */
export type SliceActions<State, Reducers extends SliceReducers<State>> = {
  [K in keyof Reducers]: Reducers[K] extends SliceReducer<
    State,
    PayloadAction<infer P, string, infer M, infer E>
  >
    ? [P] extends [never]
      ? () => PayloadAction<never, string, never, never>
      : [M] extends [never]
        ? (payload: P) => PayloadAction<P, string, never, never>
        : [E] extends [never]
          ? (payload: P, meta: M) => PayloadAction<P, string, M, never>
          : (payload: P, meta: M, err: E) => PayloadAction<P, string, M, E>
    : never;
};

/**
 * Type definition for a reducer function that handles all actions for a slice.
 * 
 * This is the main reducer function that processes actions and updates state.
 * It takes the current state and an action, then returns the new state.
 * 
 * @template State - The type of the state being managed
 * @template Actions - The union type of all actions the reducer can handle
 * 
 * @example
 * ```typescript
 * interface CounterState {
 *   value: number;
 * }
 * 
 * type CounterActions = 
 *   | PayloadAction<never, 'increment'>
 *   | PayloadAction<number, 'incrementByAmount'>
 *   | PayloadAction<never, 'reset'>;
 * 
 * const counterReducer: Reducer<CounterState, CounterActions> = (state, action) => {
 *   switch (action.type) {
 *     case 'increment':
 *       return { ...state, value: state.value + 1 };
 *     case 'incrementByAmount':
 *       return { ...state, value: state.value + action.payload };
 *     case 'reset':
 *       return { value: 0 };
 *     default:
 *       return state;
 *   }
 * };
 * ```
 * 
 * @since 1.0.0
 */
export type Reducer<State, Actions> = (state: State, action: Actions) => State;

/**
 * The complete slice object returned by createSlice function.
 * 
 * A slice contains everything needed for Redux-style state management:
 * - name: The slice identifier
 * - actions: Auto-generated action creators
 * - reducer: The combined reducer function
 * 
 * @template State - The type of the slice's state
 * @template Reducers - The type definition for the reducers object
 * @template Name - The string literal type for the slice name
 * 
 * @example
 * ```typescript
 * interface CounterState {
 *   value: number;
 * }
 * 
 * const counterSlice: Slice<CounterState, typeof reducers, 'counter'> = createSlice({
 *   name: 'counter',
 *   initialState: { value: 0 },
 *   reducers: {
 *     increment: (state) => { state.value += 1; },
 *     decrement: (state) => { state.value -= 1; }
 *   }
 * });
 * 
 * // Usage:
 * console.log(counterSlice.name); // 'counter'
 * 
 * const incrementAction = counterSlice.actions.increment();
 * // { type: 'counter/increment' }
 * 
 * const newState = counterSlice.reducer(currentState, incrementAction);
 * // { value: currentState.value + 1 }
 * ```
 * 
 * @example
 * ```typescript
 * // Using with React Context
 * const [state, dispatch] = useReducer(counterSlice.reducer, counterSlice.initialState);
 * 
 * const handleIncrement = () => {
 *   dispatch(counterSlice.actions.increment());
 * };
 * 
 * const handleIncrementByAmount = (amount: number) => {
 *   dispatch(counterSlice.actions.incrementByAmount(amount));
 * };
 * ```
 * 
 * @since 1.0.0
 */
export interface Slice<
  State,
  Reducers extends SliceReducers<State, PayloadAction<any, string, any, any>>,
  Name extends string,
> {
  name: Name;
  actions: SliceActions<State, Reducers>;
  reducer: Reducer<State, PayloadAction<any, string, any, any>>;
}

/**
 * Utility function to get the initial state from either a value or function.
 * 
 * This function handles both direct state values and factory functions that return state.
 * It's used internally by createSlice to normalize the initialState parameter.
 * 
 * @template State - The type of the state
 * @param {State | InitialState<State>} init - Initial state value or factory function
 * @returns {State} The resolved initial state
 * 
 * @example
 * ```typescript
 * // Direct value
 * const state1 = getInitialState({ count: 0 });
 * // Returns: { count: 0 }
 * 
 * // Factory function
 * const state2 = getInitialState(() => ({ 
 *   count: 0, 
 *   timestamp: Date.now() 
 * }));
 * // Returns: { count: 0, timestamp: [current timestamp] }
 * ```
 * 
 * @since 1.0.0
 */
export function getInitialState<State>(init: State | InitialState<State>): State {
  if (typeof init === "function") {
    return (init as InitialState<State>)();
  }
  return init;
}

/**
 * Creates a Redux-style slice with actions and reducer, similar to Redux Toolkit's createSlice.
 * 
 * This function provides a simplified way to create Redux-style state management by:
 * - Automatically generating action creators from reducer names
 * - Creating a combined reducer that handles all defined actions
 * - Supporting both immutable and mutable reducer patterns (like Immer)
 * - Providing type safety for actions and state updates
 * - Optimizing performance by avoiding unnecessary re-renders when state doesn't change
 * 
 * @template State - The type of the slice's state
 * @template Reducers - The type definition for the reducers object
 * @template Name - The string literal type for the slice name
 * 
 * @param {CreateSliceOptions<State, Reducers, Name>} options - Configuration object for the slice
 * @param {Name} options.name - Unique name for the slice (used as action type prefix)
 * @param {State | InitialState<State>} options.initialState - Initial state value or function that returns initial state
 * @param {Reducers} options.reducers - Object containing reducer functions for each action
 * 
 * @returns {Slice<State, Reducers, Name>} Object containing the slice name, action creators, and reducer
 * 
 * @example
 * ```typescript
 * // Basic counter slice
 * const counterSlice = createSlice({
 *   name: 'counter',
 *   initialState: { value: 0 },
 *   reducers: {
 *     increment: (state) => {
 *       state.value += 1; // Direct mutation is safe (cloned internally)
 *     },
 *     decrement: (state) => {
 *       state.value -= 1;
 *     },
 *     incrementByAmount: (state, action: PayloadAction<number>) => {
 *       state.value += action.payload;
 *     }
 *   }
 * });
 * 
 * // Generated action creators
 * const { increment, decrement, incrementByAmount } = counterSlice.actions;
 * 
 * // Usage
 * const incrementAction = increment(); // { type: 'counter/increment' }
 * const addFiveAction = incrementByAmount(5); // { type: 'counter/incrementByAmount', payload: 5 }
 * 
 * // Use reducer in state management
 * const newState = counterSlice.reducer(currentState, incrementAction);
 * ```
 * 
 * @example
 * ```typescript
 * // Todo list slice with complex state
 * interface Todo {
 *   id: string;
 *   text: string;
 *   completed: boolean;
 * }
 * 
 * interface TodoState {
 *   todos: Todo[];
 *   filter: 'all' | 'active' | 'completed';
 * }
 * 
 * const todoSlice = createSlice({
 *   name: 'todos',
 *   initialState: (): TodoState => ({
 *     todos: [],
 *     filter: 'all'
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
 *     setFilter: (state, action: PayloadAction<TodoState['filter']>) => {
 *       state.filter = action.payload;
 *     },
 *     clearCompleted: (state) => {
 *       state.todos = state.todos.filter(todo => !todo.completed);
 *     }
 *   }
 * });
 * 
 * // Usage with React Context or other state management
 * const { addTodo, toggleTodo, setFilter } = todoSlice.actions;
 * ```
 * 
 * @example
 * ```typescript
 * // Async action handling with meta and error
 * interface UserState {
 *   data: User | null;
 *   loading: boolean;
 *   error: string | null;
 * }
 * 
 * const userSlice = createSlice({
 *   name: 'user',
 *   initialState: (): UserState => ({
 *     data: null,
 *     loading: false,
 *     error: null
 *   }),
 *   reducers: {
 *     fetchUserStart: (state) => {
 *       state.loading = true;
 *       state.error = null;
 *     },
 *     fetchUserSuccess: (state, action: PayloadAction<User>) => {
 *       state.loading = false;
 *       state.data = action.payload;
 *     },
 *     fetchUserFailure: (state, action: PayloadAction<string>) => {
 *       state.loading = false;
 *       state.error = action.payload;
 *     }
 *   }
 * });
 * ```
 * 
 * @since 1.0.0
 */
export function createSlice<
  State,
  Reducers extends SliceReducers<State, PayloadAction<any, string, any, any>>,
  Name extends string,
>(
  options: CreateSliceOptions<State, Reducers, Name>,
): Slice<State, Reducers, Name> {
  const { name, initialState, reducers } = options;

  const init = getInitialState(initialState);
  const actions = {} as SliceActions<State, Reducers>;
  const mapping = {} as Record<string, string>;

  for (const key in reducers) {
    const type = `${name}/${key}`;
    actions[key] = ((payload: any, meta: any, err: any) => ({
      type,
      payload,
      meta,
      err,
    })) as SliceActions<State, Reducers>[keyof SliceActions<State, Reducers>];
    mapping[type] = key;
  }

  function reducer(
    state: State = init,
    action: PayloadAction<any, string, any, any>,
  ): State {
    const type = mapping[action.type] || "";
    const handler = reducers[type as keyof Reducers];

    if (type && handler) {
      const draftState = cloneDeep(state);
      const result = handler(draftState, cloneDeep(action));
      const nextState = (result ?? draftState) as State;
      return isEqual(nextState, state) ? state : nextState;
    }
    return state;
  }

  return {
    name,
    actions,
    reducer,
  };
}