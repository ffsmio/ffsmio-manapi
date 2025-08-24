import { getEnv } from "./env";

/**
 * Determines whether logging is enabled based on environment variables.
 * Logging is disabled in production or when DEBUG is explicitly set to "false".
 * 
 * @internal
 */
const allowLog = getEnv("NODE_ENV") !== "production" && getEnv("DEBUG") !== "false";
const warnPrefix = "\x1b[33m[@ffsm/manapi]\x1b[0m"; // yellow
const logPrefix = "\x1b[36m[@ffsm/manapi]\x1b[0m"; // cyan
const errorPrefix = "\x1b[31m[@ffsm/manapi]\x1b[0m"; // red
const infoPrefix = "\x1b[32m[@ffsm/manapi]\x1b[0m"; // green
const debugPrefix = "\x1b[34m[@ffsm/manapi]\x1b[0m"; // blue

/**
 * A configurable logger utility for the @ffsm/manapi package that provides
 * colored console output with automatic environment-based enabling/disabling.
 * 
 * The logger is automatically disabled in production environments or when
 * the DEBUG environment variable is explicitly set to "false". All log methods
 * include a colored [@ffsm/manapi] prefix to distinguish package logs from
 * application logs.
 * 
 * Color scheme:
 * - warn: Yellow prefix
 * - log: Cyan prefix  
 * - error: Red prefix
 * - info: Green prefix
 * - debug: Blue prefix
 * 
 * @example
 * ```typescript
 * import { logger } from '@ffsm/manapi';
 * 
 * // Basic logging
 * logger.info('User authentication successful');
 * logger.warn('API rate limit approaching');
 * logger.error('Failed to connect to database');
 * logger.debug('Request payload:', requestData);
 * logger.log('General information message');
 * 
 * // Multiple parameters
 * logger.error('HTTP request failed', { 
 *   status: 500, 
 *   url: '/api/users',
 *   error: errorObject 
 * });
 * 
 * // Conditional logging (automatically handled)
 * // In production: no output
 * // In development: colored output with prefix
 * logger.debug('This will only show in development');
 * ```
 * 
 * @example
 * ```typescript
 * // Environment-based behavior
 * 
 * // Development (NODE_ENV !== "production", DEBUG !== "false")
 * logger.info('Hello World'); 
 * // Output: [32m[@ffsm/manapi][0m Hello World
 * 
 * // Production (NODE_ENV === "production")  
 * logger.info('Hello World');
 * // Output: (nothing - logging disabled)
 * 
 * // Explicit disable (DEBUG === "false")
 * logger.info('Hello World');
 * // Output: (nothing - logging disabled)
 * ```
 * 
 * @since 1.0.0
 */
export const logger = {
  /**
   * Logs a warning message with yellow-colored prefix.
   * Warning messages are typically used for non-critical issues that should
   * be brought to attention but don't prevent normal operation.
   * 
   * @param {any} [message] - The primary warning message to log
   * @param {...any} optionalParams - Additional parameters to log alongside the message
   * 
   * @example
   * ```typescript
   * logger.warn('API rate limit approaching');
   * logger.warn('Deprecated function used:', functionName);
   * logger.warn('Configuration issue:', { setting: 'timeout', value: 0 });
   * ```
   */
  warn: (message?: any, ...optionalParams: any[]) => {
    allowLog && console.warn(`${warnPrefix} ${message}`, ...optionalParams);
  },

  /**
   * Logs a general message with cyan-colored prefix.
   * Used for general informational messages and debugging output.
   * 
   * @param {any} [message] - The primary message to log
   * @param {...any} optionalParams - Additional parameters to log alongside the message
   * 
   * @example
   * ```typescript
   * logger.log('Processing request');
   * logger.log('User data:', userData);
   * logger.log('Operation completed in', elapsedTime, 'ms');
   * ```
   */
  log: (message?: any, ...optionalParams: any[]) => {
    allowLog && console.log(`${logPrefix} ${message}`, ...optionalParams);
  },

  /**
   * Logs an error message with red-colored prefix.
   * Error messages indicate problems that prevent normal operation
   * or unexpected conditions that need immediate attention.
   * 
   * @param {any} [message] - The primary error message to log
   * @param {...any} optionalParams - Additional parameters to log alongside the message
   * 
   * @example
   * ```typescript
   * logger.error('Database connection failed');
   * logger.error('HTTP request error:', error.message);
   * logger.error('Validation failed:', { field: 'email', value: 'invalid' });
   * ```
   */
  error: (message?: any, ...optionalParams: any[]) => {
    allowLog && console.error(`${errorPrefix} ${message}`, ...optionalParams);
  },

  /**
   * Logs an informational message with green-colored prefix.
   * Info messages are used for positive confirmations, successful operations,
   * and important status updates.
   * 
   * @param {any} [message] - The primary info message to log
   * @param {...any} optionalParams - Additional parameters to log alongside the message
   * 
   * @example
   * ```typescript
   * logger.info('User authentication successful');
   * logger.info('Database migration completed');
   * logger.info('Server started on port:', port);
   * ```
   */
  info: (message?: any, ...optionalParams: any[]) => {
    allowLog && console.info(`${infoPrefix} ${message}`, ...optionalParams);
  },

  /**
   * Logs a debug message with blue-colored prefix.
   * Debug messages are used for detailed troubleshooting information,
   * variable states, and development-time diagnostic output.
   * 
   * @param {any} [message] - The primary debug message to log
   * @param {...any} optionalParams - Additional parameters to log alongside the message
   * 
   * @example
   * ```typescript
   * logger.debug('Request payload:', requestData);
   * logger.debug('Cache hit for key:', cacheKey);
   * logger.debug('Function entered with params:', params);
   * ```
   */
  debug: (message?: any, ...optionalParams: any[]) => {
    allowLog && console.debug(`${debugPrefix} ${message}`, ...optionalParams);
  },
}
