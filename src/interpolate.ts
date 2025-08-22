import { flatten } from "./flatten";

/**
 * Interpolates variables in a string template using curly brace placeholders.
 * 
 * This function replaces placeholders in the format `{variableName}` with corresponding
 * values from a parameters object. It supports nested object properties using dot notation
 * and automatically flattens the parameters object for easy access to deeply nested values.
 * 
 * Common use cases include:
 * - URL path parameter replacement
 * - Internationalization (i18n) string templating
 * - Dynamic message generation
 * - Configuration string templating
 * - API endpoint URL construction
 * 
 * @param {string} pattern - The template string containing placeholders in `{variable}` format
 * @param {Record<string, unknown>} [params={}] - Object containing values to replace placeholders
 * 
 * @returns {string} The interpolated string with placeholders replaced by parameter values
 * 
 * @example
 * ```typescript
 * // Basic string interpolation
 * const greeting = interpolate("Hello {name}!", { name: "John" });
 * console.log(greeting); // "Hello John!"
 * 
 * const message = interpolate("You have {count} new messages", { count: 5 });
 * console.log(message); // "You have 5 new messages"
 * ```
 * 
 * @example
 * ```typescript
 * // URL path parameter replacement
 * const apiUrl = interpolate("/api/users/{userId}/posts/{postId}", {
 *   userId: 123,
 *   postId: 456
 * });
 * console.log(apiUrl); // "/api/users/123/posts/456"
 * 
 * const resourcePath = interpolate("/files/{category}/{filename}", {
 *   category: "images",
 *   filename: "avatar.jpg"
 * });
 * console.log(resourcePath); // "/files/images/avatar.jpg"
 * ```
 * 
 * @example
 * ```typescript
 * // Nested object properties using dot notation
 * const template = "Welcome {user.name} from {user.address.city}!";
 * const params = {
 *   user: {
 *     name: "Alice",
 *     address: {
 *       city: "New York",
 *       country: "USA"
 *     }
 *   }
 * };
 * 
 * const result = interpolate(template, params);
 * console.log(result); // "Welcome Alice from New York!"
 * ```
 * 
 * @example
 * ```typescript
 * // Internationalization (i18n) use case
 * const translations = {
 *   en: {
 *     welcome: "Welcome {user.name}! You have {notifications.count} notifications.",
 *     error: "Error {error.code}: {error.message}"
 *   },
 *   es: {
 *     welcome: "¡Bienvenido {user.name}! Tienes {notifications.count} notificaciones.",
 *     error: "Error {error.code}: {error.message}"
 *   }
 * };
 * 
 * const userData = {
 *   user: { name: "Carlos" },
 *   notifications: { count: 3 }
 * };
 * 
 * const englishMessage = interpolate(translations.en.welcome, userData);
 * const spanishMessage = interpolate(translations.es.welcome, userData);
 * 
 * console.log(englishMessage); // "Welcome Carlos! You have 3 notifications."
 * console.log(spanishMessage); // "¡Bienvenido Carlos! Tienes 3 notificaciones."
 * ```
 * 
 * @example
 * ```typescript
 * // Array indexing support (via flatten)
 * const template = "First item: {items.0}, Second item: {items.1}";
 * const params = {
 *   items: ["apple", "banana", "cherry"]
 * };
 * 
 * const result = interpolate(template, params);
 * console.log(result); // "First item: apple, Second item: banana"
 * 
 * // Complex nested arrays and objects
 * const complexTemplate = "User {users.0.name} lives in {users.0.addresses.0.city}";
 * const complexParams = {
 *   users: [
 *     {
 *       name: "John",
 *       addresses: [
 *         { city: "Boston", state: "MA" },
 *         { city: "NYC", state: "NY" }
 *       ]
 *     }
 *   ]
 * };
 * 
 * const complexResult = interpolate(complexTemplate, complexParams);
 * console.log(complexResult); // "User John lives in Boston"
 * ```
 * 
 * @example
 * ```typescript
 * // Missing parameters - returns empty string
 * const template = "Hello {name}, your score is {score}";
 * const params = { name: "Alice" }; // missing 'score'
 * 
 * const result = interpolate(template, params);
 * console.log(result); // "Hello Alice, your score is "
 * 
 * // Handle missing parameters gracefully
 * const safeTemplate = "Hello {name}, your score is {score}";
 * const safeParams = { 
 *   name: "Alice", 
 *   score: undefined // or null
 * };
 * 
 * const safeResult = interpolate(safeTemplate, safeParams);
 * console.log(safeResult); // "Hello Alice, your score is "
 * ```
 * 
 * @example
 * ```typescript
 * // Email template system
 * function createEmailTemplate(type: string, data: any) {
 *   const templates = {
 *     welcome: `
 *       Welcome to {app.name}, {user.firstName}!
 *       
 *       Your account has been created successfully.
 *       Login URL: {app.baseUrl}/login
 *       
 *       If you have questions, contact us at {support.email}
 *     `,
 *     
 *     passwordReset: `
 *       Hi {user.firstName},
 *       
 *       You requested a password reset for your {app.name} account.
 *       Click here to reset: {resetUrl}
 *       
 *       This link expires in {expiry.hours} hours.
 *     `,
 *     
 *     orderConfirmation: `
 *       Order Confirmation #{order.id}
 *       
 *       Hi {customer.name},
 *       Thank you for your order of ${order.total}!
 *       
 *       Items:
 *       - {order.items.0.name} x{order.items.0.quantity}
 *       - {order.items.1.name} x{order.items.1.quantity}
 *       
 *       Delivery to: {shipping.address.street}, {shipping.address.city}
 *     `
 *   };
 *   
 *   return interpolate(templates[type], data);
 * }
 * 
 * // Usage
 * const welcomeEmail = createEmailTemplate('welcome', {
 *   app: { name: "MyApp", baseUrl: "https://myapp.com" },
 *   user: { firstName: "John" },
 *   support: { email: "help@myapp.com" }
 * });
 * ```
 * 
 * @since 1.0.0
 */
export function interpolate(
  pattern: string,
  params: Record<string, unknown> = {},
) {
  if (
    !pattern ||
    typeof pattern !== "string" ||
    !pattern.trim().length ||
    !pattern.includes("{") ||
    !pattern.includes("}")
  ) {
    return pattern;
  }

  const flatParams = flatten(params);

  return pattern.replace(/\{[a-zA-Z-_0-9.]+\}/g, (match) => {
    const variable = match.replace("{", "").replace("}", "");
    return `${flatParams[variable] ?? ""}`;
  });
}
