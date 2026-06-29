/**
 * Network request retry utility module
 * Provides unified retry strategies, error classification, and backoff algorithms
 */

// Default retry configuration
const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_RETRY_DELAYS = [1000, 2000, 5000]; // milliseconds
const DEFAULT_TIMEOUT_RETRY_DELAYS = [500, 1500, 3000]; // Faster retries for timeout errors

// Environment variable configuration
const MAX_RETRIES = parseInt(process.env.MAX_RETRIES || String(DEFAULT_MAX_RETRIES), 10);
const ENABLE_RETRY = process.env.ENABLE_RETRY !== "false";

/**
 * Determine if an error is retriable
 * @param {Error|Object} error Error object
 * @param {number} statusCode HTTP status code
 * @returns {boolean} Whether it is retriable
 */
export function isRetriableError(error, statusCode) {
  if (!ENABLE_RETRY) {
    return false;
  }

  // Network layer errors (retriable)
  const retriableNetworkCodes = [
    "ETIMEDOUT",      // Connection timed out
    "ECONNRESET",     // Connection reset
    "ECONNREFUSED",   // Connection refused
    "ENOTFOUND",      // DNS resolution failed
    "EAI_AGAIN",      // DNS temporary failure
    "ENETUNREACH",    // Network unreachable
    "EHOSTUNREACH",   // Host unreachable
    "EPIPE",          // Broken pipe
    "ECONNABORTED"    // Connection aborted
  ];

  if (error && error.code && retriableNetworkCodes.includes(error.code)) {
    return true;
  }

  // HTTP status code errors (retriable)
  // 502: Bad Gateway (Upstream server error)
  // 503: Service Unavailable (Service unavailable)
  // 504: Gateway Timeout (Gateway timeout)
  // 408: Request Timeout (Request timeout)
  // 429: Too Many Requests (Rate limited, needs special handling)
  if (statusCode === 502 || statusCode === 503 || statusCode === 504 || statusCode === 408) {
    return true;
  }

  // Rate limit error (429) - Retriable but requires longer delay
  if (statusCode === 429) {
    return true;
  }

  // Non-retriable errors
  // 4xx Client errors (except 408, 429)
  // 401: Unauthorized (Authentication failed)
  // 403: Forbidden (Insufficient permissions)
  // 400: Bad Request (Parameter error)
  // 404: Not Found (Resource does not exist)
  if (statusCode >= 400 && statusCode < 500 && statusCode !== 408 && statusCode !== 429) {
    return false;
  }

  return false;
}

/**
 * Determine if it is a timeout error
 * @param {Error|Object} error Error object
 * @returns {boolean} Whether it is a timeout error
 */
export function isTimeoutError(error) {
  return error && (error.code === "ETIMEDOUT" || error.timeout === true);
}

/**
 * Calculate retry delay time (exponential backoff algorithm)
 * @param {number} retryCount Current retry count (starting from 0)
 * @param {number} statusCode HTTP status code
 * @param {Object} headers Response headers
 * @param {boolean} isTimeout Whether it is a timeout error
 * @returns {number} Delay in milliseconds
 */
export function calculateRetryDelay(retryCount, statusCode = 0, headers = {}, isTimeout = false) {
  // 429 Rate limit error: Prioritize using Retry-After header
  if (statusCode === 429) {
    const retryAfter = headers["retry-after"] || headers["Retry-After"];
    if (retryAfter) {
      const delaySeconds = parseInt(retryAfter, 10);
      if (!isNaN(delaySeconds)) {
        // Retry-After could be seconds or a timestamp
        if (delaySeconds > 1000000000) {
          // Looks like a timestamp
          return Math.max(0, delaySeconds * 1000 - Date.now());
        }
        // Seconds, wait at most 60 seconds
        return Math.min(delaySeconds * 1000, 60000);
      }
    }
    // No Retry-After header, use default long delay
    return 10000 + retryCount * 5000; // 10s, 15s, 20s
  }

  // Timeout errors use a faster retry strategy
  const delays = isTimeout ? DEFAULT_TIMEOUT_RETRY_DELAYS : DEFAULT_RETRY_DELAYS;

  if (retryCount < delays.length) {
    return delays[retryCount];
  }

  // Beyond predefined delays, use exponential backoff (max 30 seconds)
  const exponentialDelay = Math.min(1000 * Math.pow(2, retryCount), 30000);

  // Add random jitter (±20%) to avoid thundering herd effect
  const jitter = exponentialDelay * (0.8 + Math.random() * 0.4);

  return Math.floor(jitter);
}

/**
 * Generic retry wrapper (Promise style)
 * @param {Function} fn Async function to execute
 * @param {Object} options Retry options
 * @returns {Promise} Execution result
 */
export async function retryWithBackoff(fn, options = {}) {
  const {
    maxRetries = MAX_RETRIES,
    onRetry = null,
    context = "request",
    shouldRetry = isRetriableError
  } = options;

  let lastError = null;
  let lastStatusCode = 0;
  let lastHeaders = {};

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn(attempt);
    } catch (error) {
      lastError = error;
      lastStatusCode = error.statusCode || error.status || 0;
      lastHeaders = error.headers || {};

      // Check if retriable
      const canRetry = shouldRetry(error, lastStatusCode);
      const isLastAttempt = attempt >= maxRetries;

      if (!canRetry || isLastAttempt) {
        throw error;
      }

      // Calculate delay
      const isTimeout = isTimeoutError(error);
      const delay = calculateRetryDelay(attempt, lastStatusCode, lastHeaders, isTimeout);

      // Callback notification
      if (onRetry) {
        onRetry(attempt + 1, maxRetries, delay, error);
      } else {
        const errorDesc = error.code || error.message || `HTTP ${lastStatusCode}`;
        console.log(`  ↩️  [${context}] Retry ${attempt + 1}/${maxRetries} after ${delay}ms (${errorDesc})`);
      }

      // Retry after waiting
      await sleep(delay);
    }
  }

  throw lastError;
}

/**
 * Wrap HTTP request, adding retry capability (callback-based)
 * @param {Function} requestFn Function to initiate request, receives (resolve, reject, attempt) parameters
 * @param {Object} options Retry options
 * @returns {Promise} Request result
 */
export function retryHttpRequest(requestFn, options = {}) {
  const {
    maxRetries = MAX_RETRIES,
    context = "HTTP",
    onRetry = null
  } = options;

  return new Promise((resolve, reject) => {
    let attempt = 0;

    const attemptRequest = () => {
      requestFn(
        resolve,
        (error, statusCode = 0, headers = {}) => {
          // Determine if retriable
          const canRetry = isRetriableError(error, statusCode);
          const isLastAttempt = attempt >= maxRetries;

          if (!canRetry || isLastAttempt) {
            reject(error);
            return;
          }

          // Calculate delay
          const isTimeout = isTimeoutError(error);
          const delay = calculateRetryDelay(attempt, statusCode, headers, isTimeout);

          // Callback notification
          if (onRetry) {
            onRetry(attempt + 1, maxRetries, delay, error);
          } else {
            const errorDesc = error.code || error.message || `HTTP ${statusCode}`;
            console.log(`  ↩️  [${context}] Retry ${attempt + 1}/${maxRetries} after ${delay}ms (${errorDesc})`);
          }

          // Retry after delay
          attempt++;
          setTimeout(attemptRequest, delay);
        },
        attempt
      );
    };

    attemptRequest();
  });
}

/**
 * Simple sleep function
 * @param {number} ms Number of milliseconds
 * @returns {Promise} Delay Promise
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Circuit Breaker (prevents cascading failures)
 */
export class CircuitBreaker {
  constructor(options = {}) {
    this.failureThreshold = options.failureThreshold || 5; // Threshold for consecutive failures
    this.resetTimeout = options.resetTimeout || 60000; // Recovery time after tripping (milliseconds)
    this.failureCount = 0;
    this.lastFailureTime = 0;
    this.state = "CLOSED"; // CLOSED, OPEN, HALF_OPEN
  }
  /**
   * Record success
   */
  recordSuccess() {
    this.failureCount = 0;
    if (this.state === "HALF_OPEN") {
      this.state = "CLOSED";
      console.log("  🔓 Circuit breaker: state changed to CLOSED (recovered)");
    }
  }

  /**
   * Record failure
   */
  recordFailure() {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.failureCount >= this.failureThreshold && this.state === "CLOSED") {
      this.state = "OPEN";
      console.error(`  🔒 Circuit breaker: state changed to OPEN (${this.failureCount} consecutive failures)`);
    }
  }

  /**
   * Check if request is allowed to pass through
   * @returns {boolean} Whether it is allowed
   */
  allowRequest() {
    if (this.state === "CLOSED") {
      return true;
    }

    if (this.state === "OPEN") {
      // Check if it can enter half-open state
      if (Date.now() - this.lastFailureTime > this.resetTimeout) {
        this.state = "HALF_OPEN";
        console.log("  🔓 Circuit breaker: state changed to HALF_OPEN (attempting recovery)");
        return true;
      }
      return false;
    }

    // HALF_OPEN state, allow a small number of requests to attempt recovery
    return true;
  }

  /**
   * Get current state
   * @returns {string} State
   */
  getState() {
    return this.state;
  }
}

/**
 * Create dedicated circuit breaker instances for specific services
 */
export const serviceCircuitBreakers = {
  anthropic: new CircuitBreaker({ failureThreshold: 10, resetTimeout: 60000 }),
  openai: new CircuitBreaker({ failureThreshold: 10, resetTimeout: 60000 }),
  voyage: new CircuitBreaker({ failureThreshold: 5, resetTimeout: 30000 }),
  duckduckgo: new CircuitBreaker({ failureThreshold: 5, resetTimeout: 30000 })
};
};
