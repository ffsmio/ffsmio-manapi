/**
 * Performs deep equality comparison between two values of any type.
 * 
 * This function recursively compares two values to determine if they are structurally
 * equivalent, checking all nested properties, array elements, and handling special
 * object types like Date objects. It provides a more thorough comparison than the
 * standard `===` operator or `JSON.stringify` approach.
 * 
 * Key features:
 * - Handles primitive types (string, number, boolean, null, undefined)
 * - Deep comparison for objects and arrays
 * - Special handling for Date objects (compares timestamps)
 * - Type-safe comparison (different types are never equal)
 * - Recursive traversal through nested structures
 * - Efficient early returns for obvious non-matches
 * 
 * @param {unknown} a - The first value to compare
 * @param {unknown} b - The second value to compare
 * 
 * @returns {boolean} True if the values are deeply equal, false otherwise
 * 
 * @example
 * ```typescript
 * // Primitive values
 * console.log(isEqual(42, 42)); // true
 * console.log(isEqual("hello", "hello")); // true
 * console.log(isEqual(true, false)); // false
 * console.log(isEqual(null, null)); // true
 * console.log(isEqual(undefined, undefined)); // true
 * 
 * // Different types
 * console.log(isEqual(42, "42")); // false
 * console.log(isEqual(0, false)); // false
 * console.log(isEqual(null, undefined)); // false
 * ```
 * 
 * @example
 * ```typescript
 * // Object comparison
 * const obj1 = { name: "John", age: 30 };
 * const obj2 = { name: "John", age: 30 };
 * const obj3 = { age: 30, name: "John" }; // different order
 * const obj4 = { name: "John", age: 31 };
 * 
 * console.log(isEqual(obj1, obj2)); // true
 * console.log(isEqual(obj1, obj3)); // true (order doesn't matter)
 * console.log(isEqual(obj1, obj4)); // false
 * console.log(isEqual({}, {})); // true (empty objects)
 * ```
 * 
 * @example
 * ```typescript
 * // Array comparison
 * const arr1 = [1, 2, 3];
 * const arr2 = [1, 2, 3];
 * const arr3 = [1, 2, 3, 4];
 * const arr4 = [3, 2, 1]; // different order
 * 
 * console.log(isEqual(arr1, arr2)); // true
 * console.log(isEqual(arr1, arr3)); // false (different length)
 * console.log(isEqual(arr1, arr4)); // false (different order)
 * console.log(isEqual([], [])); // true (empty arrays)
 * ```
 * 
 * @example
 * ```typescript
 * // Nested structures
 * const nested1 = {
 *   user: {
 *     name: "Alice",
 *     contacts: {
 *       emails: ["alice@work.com", "alice@personal.com"],
 *       phone: { mobile: "123-456-7890" }
 *     }
 *   },
 *   preferences: {
 *     theme: "dark",
 *     notifications: true
 *   }
 * };
 * 
 * const nested2 = {
 *   user: {
 *     name: "Alice",
 *     contacts: {
 *       emails: ["alice@work.com", "alice@personal.com"],
 *       phone: { mobile: "123-456-7890" }
 *     }
 *   },
 *   preferences: {
 *     theme: "dark",
 *     notifications: true
 *   }
 * };
 * 
 * const nested3 = {
 *   user: {
 *     name: "Alice",
 *     contacts: {
 *       emails: ["alice@work.com", "alice@personal.com"],
 *       phone: { mobile: "123-456-7890" }
 *     }
 *   },
 *   preferences: {
 *     theme: "light", // different value
 *     notifications: true
 *   }
 * };
 * 
 * console.log(isEqual(nested1, nested2)); // true
 * console.log(isEqual(nested1, nested3)); // false
 * ```
 * 
 * @example
 * ```typescript
 * // Date objects
 * const date1 = new Date("2023-01-01T00:00:00Z");
 * const date2 = new Date("2023-01-01T00:00:00Z");
 * const date3 = new Date("2023-01-02T00:00:00Z");
 * 
 * console.log(isEqual(date1, date2)); // true (same timestamp)
 * console.log(isEqual(date1, date3)); // false (different timestamp)
 * 
 * // Date in objects
 * const obj1 = { created: new Date("2023-01-01"), name: "Item" };
 * const obj2 = { created: new Date("2023-01-01"), name: "Item" };
 * console.log(isEqual(obj1, obj2)); // true
 * ```
 * 
 * @example
 * ```typescript
 * // Mixed arrays and objects
 * const complex1 = [
 *   { id: 1, meta: { tags: ["a", "b"] } },
 *   { id: 2, meta: { tags: ["c", "d"] } }
 * ];
 * 
 * const complex2 = [
 *   { id: 1, meta: { tags: ["a", "b"] } },
 *   { id: 2, meta: { tags: ["c", "d"] } }
 * ];
 * 
 * const complex3 = [
 *   { id: 1, meta: { tags: ["a", "b"] } },
 *   { id: 2, meta: { tags: ["c", "e"] } } // different tag
 * ];
 * 
 * console.log(isEqual(complex1, complex2)); // true
 * console.log(isEqual(complex1, complex3)); // false
 * ```
 * 
 * @example
 * ```typescript
 * // Common use cases
 * 
 * // 1. State change detection in React/Redux
 * const prevState = { user: { name: "John" }, posts: [1, 2, 3] };
 * const nextState = { user: { name: "John" }, posts: [1, 2, 3] };
 * 
 * if (!isEqual(prevState, nextState)) {
 *   // Only re-render if state actually changed
 *   component.render();
 * }
 * 
 * // 2. Form validation
 * const formData = { name: "John", email: "john@example.com" };
 * const originalData = { name: "John", email: "john@example.com" };
 * 
 * const hasChanges = !isEqual(formData, originalData);
 * if (hasChanges) {
 *   showSaveButton();
 * }
 * 
 * // 3. API response comparison
 * const cachedResponse = { users: [{ id: 1, name: "Alice" }] };
 * const newResponse = { users: [{ id: 1, name: "Alice" }] };
 * 
 * if (isEqual(cachedResponse, newResponse)) {
 *   // Use cached data instead of processing new response
 *   return cachedResponse;
 * }
 * 
 * // 4. Configuration comparison
 * const defaultConfig = { timeout: 5000, retries: 3, cache: true };
 * const userConfig = { timeout: 5000, retries: 3, cache: true };
 * 
 * if (isEqual(defaultConfig, userConfig)) {
 *   console.log("Using default configuration");
 * }
 * 
 * // 5. Testing and assertions
 * const expected = { status: "success", data: [1, 2, 3] };
 * const actual = await apiCall();
 * 
 * if (!isEqual(expected, actual)) {
 *   throw new Error("API response doesn't match expected result");
 * }
 * ```
 * 
 * @since 1.0.0
 */
export function isEqual(a: unknown, b: unknown): boolean {
  if (typeof a !== typeof b) {
    return false;
  }

  if (typeof a !== "object" || a === null) {
    return a === b;
  }

  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }

  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) {
      return false;
    }

    if (a.length === 0) {
      return true;
    }

    for (let i = 0; i < a.length; i++) {
      if (!isEqual(a[i], b[i])) {
        return false;
      }
    }

    return true;
  }

  const nameA = Object.prototype.toString.call(a);
  const nameB = Object.prototype.toString.call(b);

  if (nameA !== nameB) {
    return false;
  }

  if (nameA !== "[object Object]") {
    return a === b;
  }

  const keysA = Object.keys(a) as Array<keyof typeof a>;
  const keysB = Object.keys(b as Record<string, unknown>);

  if (keysA.length !== keysB.length) {
    return false;
  }

  if (keysA.length === 0) {
    return true;
  }

  for (const key of keysA) {
    if (!isEqual(a[key], (b as Record<string, unknown>)[key])) {
      return false;
    }
  }

  return true;
}
