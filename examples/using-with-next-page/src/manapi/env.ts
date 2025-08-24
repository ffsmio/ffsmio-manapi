declare global {
  var process: {
    env: {
      NODE_ENV: string;
      [key: string]: string;
    };
  };
}

const globalProcess: typeof process = {
  env: {
    NODE_ENV: "",
  },
};

if (typeof process === "object") {
  Object.assign(globalProcess.env, { ...process.env });
}

/**
 * Retrieves environment variables with support for multiple framework-specific prefixes.
 * 
 * This function provides a unified way to access environment variables across different
 * JavaScript frameworks and build tools. It automatically checks for variables with
 * common prefixes used by React, Next.js, and other popular frameworks.
 * 
 * The function searches for environment variables in the following order:
 * 1. `key` - Direct key lookup
 * 2. `REACT_${key}` - React-specific prefix
 * 3. `REACT_APP_${key}` - Create React App prefix
 * 4. `NEXT_PUBLIC_${key}` - Next.js public prefix
 * 5. `VITE_${key}` - Vite build tool prefix
 * 6. `PUBLIC_${key}` - SvelteKit public prefix
 * 7. `NUXT_PUBLIC_${key}` - Nuxt.js public prefix
 * 8. `GATSBY_${key}` - Gatsby prefix
 * 9. `SNOWPACK_PUBLIC_${key}` - Snowpack public prefix
 * 
 * @template T - The type of the default value and return type
 * 
 * @param {string} key - The base name of the environment variable to retrieve
 * @param {T} [defaultValue] - Optional default value to return if the environment variable is not found
 * 
 * @returns {T | undefined} The environment variable value (as string) cast to type T, or the default value if not found
 * 
 * @example
 * ```typescript
 * // Basic usage - returns string or undefined
 * const nodeEnv = getEnv('NODE_ENV');
 * console.log(nodeEnv); // "development" | "production" | "test" | undefined
 * 
 * // With default value
 * const apiUrl = getEnv('API_URL', 'http://localhost:3000');
 * console.log(apiUrl); // Returns the env value or 'http://localhost:3000'
 * 
 * // Framework-specific prefixes (all equivalent)
 * const apiKey1 = getEnv('API_KEY');           // Looks for: API_KEY
 * const apiKey2 = getEnv('API_KEY');           // Also checks: REACT_API_KEY
 * const apiKey3 = getEnv('API_KEY');           // Also checks: REACT_APP_API_KEY  
 * const apiKey4 = getEnv('API_KEY');           // Also checks: NEXT_PUBLIC_API_KEY
 * const apiKey5 = getEnv('API_KEY');           // Also checks: VITE_API_KEY
 * const apiKey6 = getEnv('API_KEY');           // Also checks: PUBLIC_API_KEY (SvelteKit)
 * const apiKey7 = getEnv('API_KEY');           // Also checks: NUXT_PUBLIC_API_KEY
 * const apiKey8 = getEnv('API_KEY');           // Also checks: GATSBY_API_KEY
 * const apiKey9 = getEnv('API_KEY');           // Also checks: SNOWPACK_PUBLIC_API_KEY
 * 
 * // Type-safe defaults
 * const port = getEnv('PORT', 3000);           // Returns string | 3000
 * const debugMode = getEnv('DEBUG', false);    // Returns string | false
 * const timeout = getEnv('TIMEOUT', 5000);     // Returns string | 5000
 * ```
 * 
 * @example
 * ```typescript
 * // Configuration object pattern
 * const config = {
 *   nodeEnv: getEnv('NODE_ENV', 'development'),
 *   apiUrl: getEnv('API_URL', 'http://localhost:3000'),
 *   apiKey: getEnv('API_KEY'),
 *   debugMode: getEnv('DEBUG', 'false'),
 *   port: getEnv('PORT', '3000'),
 *   databaseUrl: getEnv('DATABASE_URL'),
 * };
 * 
 * // Usage in different frameworks:
 * 
 * // React (Create React App) - uses REACT_APP_ prefix
 * // .env file: REACT_APP_API_URL=https://api.example.com
 * const reactApiUrl = getEnv('API_URL'); // Returns 'https://api.example.com'
 * 
 * // Next.js - uses NEXT_PUBLIC_ prefix for client-side
 * // .env.local file: NEXT_PUBLIC_ANALYTICS_ID=GA-123456
 * const analyticsId = getEnv('ANALYTICS_ID'); // Returns 'GA-123456'
 * 
 * // Vite - uses VITE_ prefix for client-side
 * // .env file: VITE_API_ENDPOINT=https://api.example.com
 * const viteApiUrl = getEnv('API_ENDPOINT'); // Returns 'https://api.example.com'
 * 
 * // SvelteKit - uses PUBLIC_ prefix for client-side
 * // .env file: PUBLIC_SUPABASE_URL=https://project.supabase.co
 * const supabaseUrl = getEnv('SUPABASE_URL'); // Returns 'https://project.supabase.co'
 * 
 * // Nuxt.js - uses NUXT_PUBLIC_ prefix for client-side
 * // .env file: NUXT_PUBLIC_GTM_ID=GTM-XXXXXX
 * const gtmId = getEnv('GTM_ID'); // Returns 'GTM-XXXXXX'
 * 
 * // Gatsby - uses GATSBY_ prefix for client-side
 * // .env.development file: GATSBY_CONTENTFUL_SPACE_ID=abc123
 * const contentfulSpaceId = getEnv('CONTENTFUL_SPACE_ID'); // Returns 'abc123'
 * 
 * // Node.js/Express - direct environment variables
 * // .env file: PORT=8080
 * const serverPort = getEnv('PORT', '3000'); // Returns '8080'
 * ```
 * 
 * @example
 * ```typescript
 * // Environment-specific configurations
 * function createDatabaseConfig() {
 *   const env = getEnv('NODE_ENV', 'development');
 *   
 *   return {
 *     host: getEnv('DB_HOST', 'localhost'),
 *     port: getEnv('DB_PORT', '5432'),
 *     database: getEnv('DB_NAME', `myapp_${env}`),
 *     username: getEnv('DB_USER', 'postgres'),
 *     password: getEnv('DB_PASSWORD'),
 *     ssl: env === 'production' ? true : false,
 *   };
 * }
 * 
 * // Feature flags
 * const featureFlags = {
 *   enableNewUI: getEnv('FEATURE_NEW_UI', 'false') === 'true',
 *   enableAnalytics: getEnv('FEATURE_ANALYTICS', 'true') === 'true',
 *   maxUploadSize: parseInt(getEnv('MAX_UPLOAD_SIZE', '10485760')), // 10MB default
 * };
 * ```
 * 
 * @since 1.0.0
 */
export function getEnv<T>(key: string, defaultValue?: T): typeof defaultValue extends undefined ?  undefined : T {
  type P = typeof defaultValue extends undefined ? undefined : T;
  
  if (!key) {
    return defaultValue as P;
  }

  const allKeys = [
    key,
    `REACT_${key}`,
    `REACT_APP_${key}`,
    `NEXT_PUBLIC_${key}`,
    `VITE_${key}`,
    `PUBLIC_${key}`,
    `NUXT_PUBLIC_${key}`,
    `GATSBY_${key}`,
    `SNOWPACK_PUBLIC_${key}`,
  ];

  for (const k of allKeys) {
    if (k in globalProcess.env) {
      return globalProcess.env[k] as P;
    }
  }

  return defaultValue as P;
}
