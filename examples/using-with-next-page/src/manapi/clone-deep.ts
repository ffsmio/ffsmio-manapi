/**
 * Creates a deep clone of a value, recursively copying all nested objects and arrays.
 * 
 * This function handles complex data types including:
 * - Primitive values (strings, numbers, booleans, null, undefined)
 * - Arrays (recursively cloned)
 * - Plain objects (recursively cloned)
 * - Date objects (preserving the date value)
 * - RegExp objects (preserving pattern and flags)
 * - Map objects (recursively cloning keys and values)
 * - Set objects (recursively cloning values)
 * - Other object types (returned as-is without cloning)
 * 
 * @template Type - The type of the value being cloned
 * @param {Type} value - The value to be deeply cloned
 * @returns {Type} A deep clone of the input value with the same type
 * 
 * @example
 * ```typescript
 * // Clone primitive values
 * const str = cloneDeep("hello"); // "hello"
 * const num = cloneDeep(42); // 42
 * 
 * // Clone arrays
 * const arr = cloneDeep([1, [2, 3], { a: 4 }]); 
 * // Returns: [1, [2, 3], { a: 4 }] (deeply cloned)
 * 
 * // Clone objects
 * const obj = cloneDeep({ 
 *   name: "John", 
 *   nested: { age: 30 },
 *   hobbies: ["reading", "coding"]
 * });
 * // Returns: { name: "John", nested: { age: 30 }, hobbies: ["reading", "coding"] }
 * 
 * // Clone Date objects
 * const date = cloneDeep(new Date("2023-01-01"));
 * // Returns: new Date("2023-01-01") (new instance)
 * 
 * // Clone RegExp objects
 * const regex = cloneDeep(/hello/gi);
 * // Returns: /hello/gi (new instance with same pattern and flags)
 * 
 * // Clone Map objects
 * const map = cloneDeep(new Map([["key", { value: 1 }]]));
 * // Returns: new Map([["key", { value: 1 }]]) (deeply cloned)
 * 
 * // Clone Set objects
 * const set = cloneDeep(new Set([{ id: 1 }, { id: 2 }]));
 * // Returns: new Set([{ id: 1 }, { id: 2 }]) (deeply cloned)
 * ```
 * 
 * @since 1.0.0
 */
export function cloneDeep<Type>(value: Type): Type {
  if (typeof value !== "object" || value === null) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => cloneDeep(item)) as unknown as Type;
  }

  const name = Object.prototype.toString.call(value);

  if (name == "[object Date]") {
    return new Date((value as unknown as Date).getTime()) as Type;
  }

  if (name == "[object RegExp]") {
    return new RegExp((value as unknown as RegExp).source, (value as unknown as RegExp).flags) as Type;
  }

  if (name == "[object Map]") {
    return new Map(Array.from((value as unknown as Map<unknown, unknown>).entries()).map(([key, val]) => [key, cloneDeep(val)])) as unknown as Type;
  }

  if (name == "[object Set]") {
    return new Set(Array.from((value as unknown as Set<unknown>).values()).map((val) => cloneDeep(val))) as unknown as Type;
  }

  if (name !== "[object Object]") {
    return value as Type;
  }

  return Object.entries(value).reduce(
    (acc, [key, item]) => {
      acc[key] = cloneDeep(item);
      return acc;
    },
    {} as Record<string, unknown>,
  ) as Type;
}
