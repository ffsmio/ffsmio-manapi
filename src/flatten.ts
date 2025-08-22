import { Primitive } from "./types";

function flattenArray(data: Array<unknown>) {
  const result: Record<string, Primitive> = {};

  data.forEach((item, index) => {
    if (typeof item === "object" && item !== null) {
      const resultItem = flatten(
        item as Record<string, unknown> | Array<unknown>,
      );
      Object.entries(resultItem).forEach(([key, value]) => {
        result[`${index}.${key}`] = value as Primitive;
      });
    } else {
      result[`${index}`] = item as Primitive;
    }
  });

  return result;
}

function flattenObject(data: Record<string, unknown>) {
  const result: Record<string, Primitive> = {};

  Object.entries(data).forEach(([key, item]) => {
    if (typeof item === "object" && item !== null) {
      const resultItem = flatten(
        item as Record<string, unknown> | Array<unknown>,
      );
      Object.entries(resultItem).forEach(([subKey, value]) => {
        result[`${key}.${subKey}`] = value;
      });
    } else {
      result[key] = item as Primitive;
    }
  });

  return result;
}

/**
 * Flattens nested objects and arrays into a single-level object with dot-notation keys.
 * 
 * This function recursively traverses through nested objects and arrays, converting them
 * into a flat object where nested properties are represented using dot notation paths.
 * Array indices are treated as object keys in the flattened result.
 * 
 * @param {Record<string, unknown> | Array<unknown>} data - The nested object or array to flatten
 * 
 * @returns {Record<string, Primitive>} A flat object with dot-notation keys and primitive values
 * 
 * @example
 * ```typescript
 * // Flatten nested objects
 * const nestedObj = {
 *   user: {
 *     name: "John",
 *     address: {
 *       street: "123 Main St",
 *       city: "New York",
 *       coordinates: {
 *         lat: 40.7128,
 *         lng: -74.0060
 *       }
 *     }
 *   },
 *   active: true
 * };
 * 
 * const flattened = flatten(nestedObj);
 * console.log(flattened);
 * // {
 * //   "user.name": "John",
 * //   "user.address.street": "123 Main St", 
 * //   "user.address.city": "New York",
 * //   "user.address.coordinates.lat": 40.7128,
 * //   "user.address.coordinates.lng": -74.0060,
 * //   "active": true
 * // }
 * ```
 * 
 * @example
 * ```typescript
 * // Flatten arrays
 * const nestedArray = [
 *   "item1",
 *   { name: "item2", value: 42 },
 *   ["nested", "array", { deep: "value" }]
 * ];
 * 
 * const flattened = flatten(nestedArray);
 * console.log(flattened);
 * // {
 * //   "0": "item1",
 * //   "1.name": "item2",
 * //   "1.value": 42,
 * //   "2.0": "nested",
 * //   "2.1": "array", 
 * //   "2.2.deep": "value"
 * // }
 * ```
 * 
 * @example
 * ```typescript
 * // Mixed objects and arrays
 * const complexData = {
 *   metadata: {
 *     version: "1.0",
 *     tags: ["prod", "api", "v1"]
 *   },
 *   users: [
 *     { id: 1, name: "Alice", roles: ["admin", "user"] },
 *     { id: 2, name: "Bob", roles: ["user"] }
 *   ],
 *   config: {
 *     database: {
 *       host: "localhost",
 *       ports: [5432, 5433]
 *     }
 *   }
 * };
 * 
 * const flattened = flatten(complexData);
 * console.log(flattened);
 * // {
 * //   "metadata.version": "1.0",
 * //   "metadata.tags.0": "prod",
 * //   "metadata.tags.1": "api", 
 * //   "metadata.tags.2": "v1",
 * //   "users.0.id": 1,
 * //   "users.0.name": "Alice",
 * //   "users.0.roles.0": "admin",
 * //   "users.0.roles.1": "user",
 * //   "users.1.id": 2,
 * //   "users.1.name": "Bob",
 * //   "users.1.roles.0": "user",
 * //   "config.database.host": "localhost",
 * //   "config.database.ports.0": 5432,
 * //   "config.database.ports.1": 5433
 * // }
 * ```
 * 
 * @example
 * ```typescript
 * // Common use cases
 * 
 * // 1. Form data processing
 * const formData = {
 *   personal: {
 *     firstName: "John",
 *     lastName: "Doe"
 *   },
 *   contact: {
 *     emails: ["john@work.com", "john@personal.com"],
 *     phone: {
 *       mobile: "+1234567890",
 *       home: "+0987654321"
 *     }
 *   }
 * };
 * const flatForm = flatten(formData);
 * // Use for form validation, database storage, etc.
 * 
 * // 2. Configuration merging
 * const config = {
 *   server: {
 *     port: 3000,
 *     middleware: ["cors", "helmet"]
 *   },
 *   database: {
 *     connection: {
 *       host: "localhost",
 *       credentials: {
 *         username: "admin",
 *         password: "secret"
 *       }
 *     }
 *   }
 * };
 * const flatConfig = flatten(config);
 * // Easy to merge with environment variables or other configs
 * 
 * // 3. API response processing
 * const apiResponse = {
 *   data: {
 *     results: [
 *       { id: 1, attributes: { name: "Product A", price: 99.99 } },
 *       { id: 2, attributes: { name: "Product B", price: 149.99 } }
 *     ],
 *     pagination: {
 *       page: 1,
 *       limit: 10,
 *       total: 2
 *     }
 *   }
 * };
 * const flatResponse = flatten(apiResponse);
 * // Easy to extract specific values by path
 * ```
 * 
 * @since 1.0.0
 */
export function flatten(data: Record<string, unknown> | Array<unknown>) {
  return Array.isArray(data) ? flattenArray(data) : flattenObject(data);
}
