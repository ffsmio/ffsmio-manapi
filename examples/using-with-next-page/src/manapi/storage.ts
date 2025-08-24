/**
 * Supported storage types for web applications.
 * 
 * @typedef {("localStorage"|"sessionStorage"|"cookie")} StorageType
 */
type StorageType = "localStorage" | "sessionStorage" | "cookie";

/**
 * Unified storage interface that provides consistent API across different browser storage mechanisms.
 * 
 * This class abstracts the differences between localStorage, sessionStorage, and cookie storage,
 * providing a consistent interface for storing, retrieving, and removing data. It handles
 * the implementation details of each storage type internally.
 * 
 * @class InnerStorage
 * @example
 * ```typescript
 * // Create storage instances for different types
 * const localStorage = new InnerStorage("localStorage");
 * const sessionStorage = new InnerStorage("sessionStorage");
 * const cookieStorage = new InnerStorage("cookie");
 * 
 * // Store data
 * localStorage.setItem("user", JSON.stringify({ id: 1, name: "John" }));
 * sessionStorage.setItem("sessionId", "abc123");
 * cookieStorage.setItem("theme", "dark");
 * 
 * // Retrieve data
 * const user = localStorage.getItem("user");
 * const sessionId = sessionStorage.getItem("sessionId");
 * const theme = cookieStorage.getItem("theme");
 * 
 * // Remove data
 * localStorage.removeItem("user");
 * sessionStorage.removeItem("sessionId");
 * cookieStorage.removeItem("theme");
 * ```
 */
class InnerStorage {
  /**
   * Creates a new InnerStorage instance.
   * 
   * @param {StorageType} storage - The storage type to use. Defaults to "localStorage"
   * 
   * @example
   * ```typescript
   * const localStorage = new InnerStorage("localStorage");
   * const sessionStorage = new InnerStorage("sessionStorage");
   * const cookieStorage = new InnerStorage("cookie");
   * ```
   */
  constructor(private readonly storage: StorageType = "localStorage") {}

  /**
   * Internal method to retrieve a value from the configured storage.
   * 
   * Handles the specific implementation details for each storage type:
   * - localStorage/sessionStorage: Direct getItem() call
   * - cookie: Parses document.cookie string to find the specific key
   * 
   * @private
   * @param {string} key - The key to retrieve
   * @returns {string | null} The stored value, or null if not found
   * 
   * @example
   * ```typescript
   * // Internal usage only
   * const value = this.get("userToken");
   * ```
   */
  private get(key: string): string | null {
    switch (this.storage) {
      case "localStorage":
        return localStorage.getItem(key);
      case "sessionStorage":
        return sessionStorage.getItem(key);
      case "cookie":
        return document.cookie
          .split('; ')
          .find(row => row.startsWith(`${key}=`))
          ?.split('=')[1] || null;
      default:
        return null;
    }
  }

  /**
   * Internal method to store a value in the configured storage.
   * 
   * Handles the specific implementation details for each storage type:
   * - localStorage/sessionStorage: Direct setItem() call
   * - cookie: Creates a cookie string with secure defaults (path=/, SameSite=Strict)
   * 
   * @private
   * @param {string} key - The key to store the value under
   * @param {string} value - The value to store
   * @returns {void}
   * 
   * @example
   * ```typescript
   * // Internal usage only
   * this.set("userToken", "abc123");
   * ```
   */
  private set(key: string, value: string): void {
    switch (this.storage) {
      case "localStorage":
        localStorage.setItem(key, value);
        break;
      case "sessionStorage":
        sessionStorage.setItem(key, value);
        break;
      case "cookie":
        document.cookie = `${key}=${value}; path=/; SameSite=Strict`;
        break;
    }
  }

  /**
   * Internal method to remove a value from the configured storage.
   * 
   * Handles the specific implementation details for each storage type:
   * - localStorage/sessionStorage: Direct removeItem() call
   * - cookie: Sets cookie with past expiration date to delete it
   * 
   * @private
   * @param {string} key - The key to remove
   * @returns {void}
   * 
   * @example
   * ```typescript
   * // Internal usage only
   * this.remove("userToken");
   * ```
   */
  private remove(key: string): void {
    switch (this.storage) {
      case "localStorage":
        localStorage.removeItem(key);
        break;
      case "sessionStorage":
        sessionStorage.removeItem(key);
        break;
      case "cookie":
        document.cookie = `${key}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
        break;
    }
  }

  /**
   * Retrieves a value from storage by key.
   * 
   * This is the public interface for getting stored values. It works consistently
   * across all storage types and returns null if the key doesn't exist.
   * 
   * @public
   * @param {string} key - The key to retrieve the value for
   * @returns {string | null} The stored value as a string, or null if not found
   * 
   * @example
   * ```typescript
   * const storage = new InnerStorage("localStorage");
   * 
   * // Get a stored value
   * const userToken = storage.getItem("userToken");
   * if (userToken) {
   *   console.log("Token found:", userToken);
   * } else {
   *   console.log("No token stored");
   * }
   * 
   * // Working with JSON data
   * const userDataString = storage.getItem("userData");
   * if (userDataString) {
   *   const userData = JSON.parse(userDataString);
   *   console.log("User:", userData.name);
   * }
   * ```
   */
  getItem(key: string): string | null {
    return this.get(key);
  }

  /**
   * Stores a value in storage under the specified key.
   * 
   * This is the public interface for storing values. All values must be strings.
   * For objects or other data types, serialize them to JSON first.
   * 
   * @public
   * @param {string} key - The key to store the value under
   * @param {string} value - The string value to store
   * @returns {void}
   * 
   * @example
   * ```typescript
   * const storage = new InnerStorage("localStorage");
   * 
   * // Store simple string values
   * storage.setItem("userToken", "abc123xyz");
   * storage.setItem("theme", "dark");
   * 
   * // Store objects as JSON
   * const user = { id: 1, name: "John Doe", email: "john@example.com" };
   * storage.setItem("userData", JSON.stringify(user));
   * 
   * // Store arrays as JSON
   * const preferences = ["notifications", "darkMode", "autoSave"];
   * storage.setItem("userPreferences", JSON.stringify(preferences));
   * ```
   */
  setItem(key: string, value: string): void {
    this.set(key, value);
  }

  /**
   * Removes a value from storage by key.
   * 
   * This is the public interface for removing stored values. The operation
   * is safe and won't throw errors even if the key doesn't exist.
   * 
   * @public
   * @param {string} key - The key to remove from storage
   * @returns {void}
   * 
   * @example
   * ```typescript
   * const storage = new InnerStorage("localStorage");
   * 
   * // Remove specific items
   * storage.removeItem("userToken");
   * storage.removeItem("sessionData");
   * 
   * // Safe to call even if key doesn't exist
   * storage.removeItem("nonExistentKey"); // No error thrown
   * 
   * // Cleanup user session
   * const keysToRemove = ["userToken", "userData", "preferences"];
   * keysToRemove.forEach(key => storage.removeItem(key));
   * ```
   */
  removeItem(key: string): void {
    this.remove(key);
  }
}

/**
 * Factory object for creating storage instances with different storage types.
 * 
 * This provides a convenient way to create InnerStorage instances without directly
 * instantiating the class. It ensures type safety and provides a clean API for
 * working with different storage mechanisms.
 * 
 * @namespace storage
 * 
 * @example
 * Basic usage with different storage types:
 * ```typescript
 * import { storage } from '@ffsm/manapi';
 * 
 * // Create storage instances for different types
 * const localStore = storage.from("localStorage");
 * const sessionStore = storage.from("sessionStorage");
 * const cookieStore = storage.from("cookie");
 * 
 * // Use them interchangeably
 * localStore.setItem("persistentData", "value");
 * sessionStore.setItem("temporaryData", "value");
 * cookieStore.setItem("cookieData", "value");
 * ```
 * 
 * @example
 * Authentication token management:
 * ```typescript
 * import { storage } from '@ffsm/manapi';
 * 
 * // Store auth tokens in localStorage for persistence
 * const authStorage = storage.from("localStorage");
 * 
 * // Login flow
 * function saveAuthTokens(accessToken: string, refreshToken: string) {
 *   authStorage.setItem("accessToken", accessToken);
 *   authStorage.setItem("refreshToken", refreshToken);
 * }
 * 
 * // Get tokens for API calls
 * function getAccessToken(): string | null {
 *   return authStorage.getItem("accessToken");
 * }
 * 
 * // Logout flow
 * function clearAuthTokens() {
 *   authStorage.removeItem("accessToken");
 *   authStorage.removeItem("refreshToken");
 * }
 * ```
 * 
 * @example
 * Session-specific data:
 * ```typescript
 * import { storage } from '@ffsm/manapi';
 * 
 * // Store session data that should be cleared when tab closes
 * const sessionStore = storage.from("sessionStorage");
 * 
 * // Store user's current form state
 * function saveFormDraft(formData: any) {
 *   sessionStore.setItem("formDraft", JSON.stringify(formData));
 * }
 * 
 * // Restore form state
 * function loadFormDraft(): any | null {
 *   const draft = sessionStore.getItem("formDraft");
 *   return draft ? JSON.parse(draft) : null;
 * }
 * ```
 * 
 * @example
 * Cookie storage for cross-domain scenarios:
 * ```typescript
 * import { storage } from '@ffsm/manapi';
 * 
 * // Store data that needs to be sent with HTTP requests
 * const cookieStore = storage.from("cookie");
 * 
 * // Store user preferences that should be sent to server
 * function saveUserPreference(key: string, value: string) {
 *   cookieStore.setItem(`pref_${key}`, value);
 * }
 * 
 * // Note: Cookies have size limitations (~4KB total)
 * function saveTheme(theme: "light" | "dark") {
 *   cookieStore.setItem("theme", theme);
 * }
 * ```
 */
export const storage = {
  /**
   * Creates a new storage instance for the specified storage type.
   * 
   * This factory method provides type-safe creation of storage instances
   * with the unified InnerStorage interface. Each storage type has different
   * characteristics:
   * 
   * - **localStorage**: Persistent across browser sessions, ~5-10MB limit
   * - **sessionStorage**: Cleared when tab closes, ~5-10MB limit  
   * - **cookie**: Sent with HTTP requests, ~4KB total limit, can set expiration
   * 
   * @param {StorageType} storageType - The type of storage to create
   * @returns {InnerStorage} A new storage instance configured for the specified type
   * 
   * @example
   * ```typescript
   * // Create different storage types
   * const local = storage.from("localStorage");    // Persistent storage
   * const session = storage.from("sessionStorage"); // Session-only storage
   * const cookie = storage.from("cookie");          // Cookie storage
   * 
   * // All instances have the same interface
   * local.setItem("key", "value");
   * session.setItem("key", "value");
   * cookie.setItem("key", "value");
   * 
   * const localValue = local.getItem("key");
   * const sessionValue = session.getItem("key");
   * const cookieValue = cookie.getItem("key");
   * ```
   */
  from(storageType: StorageType): InnerStorage {
    return new InnerStorage(storageType);
  },
};
