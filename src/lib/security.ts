// Security utilities for API calls and data handling

export interface SecurityConfig {
  maxRetries: number;
  timeoutMs: number;
  rateLimitDelay: number;
  allowedOrigins: string[];
}

export const DEFAULT_SECURITY_CONFIG: SecurityConfig = {
  maxRetries: 3,
  timeoutMs: 30000, // 30 seconds
  rateLimitDelay: 1000, // 1 second
  allowedOrigins: ['http://localhost:3000', 'http://localhost:3001'],
};

// Rate limiting utility
class RateLimiter {
  private requests: Map<string, number[]> = new Map();
  private config: SecurityConfig;

  constructor(config: SecurityConfig = DEFAULT_SECURITY_CONFIG) {
    this.config = config;
  }

  canMakeRequest(endpoint: string): boolean {
    const now = Date.now();
    const requests = this.requests.get(endpoint) || [];
    
    // Remove requests older than 1 minute
    const recentRequests = requests.filter(time => now - time < 60000);
    
    // Allow max 10 requests per minute per endpoint
    if (recentRequests.length >= 10) {
      return false;
    }
    
    recentRequests.push(now);
    this.requests.set(endpoint, recentRequests);
    return true;
  }

  async waitIfNeeded(endpoint: string): Promise<void> {
    if (!this.canMakeRequest(endpoint)) {
      await new Promise(resolve => setTimeout(resolve, this.config.rateLimitDelay));
    }
  }
}

export const rateLimiter = new RateLimiter();

// Input validation
export const validateCostFilters = (filters: unknown): boolean => {
  if (!filters || typeof filters !== 'object') return false;
  
  const filterObj = filters as Record<string, unknown>;
  
  // Validate days
  if (filterObj.days !== undefined) {
    const days = Number(filterObj.days);
    if (isNaN(days) || days < 1 || days > 365) return false;
  }
  
  // Validate granularity
  if (filterObj.granularity && !['DAILY', 'MONTHLY'].includes(filterObj.granularity as string)) {
    return false;
  }
  
  // Validate region (basic check)
  if (filterObj.region && typeof filterObj.region !== 'string') return false;
  
  // Validate service (basic check)
  if (filterObj.service && typeof filterObj.service !== 'string') return false;
  
  return true;
};

// Error sanitization
export const sanitizeError = (error: unknown): Error => {
  // Don't expose internal error details to the client
  if (error instanceof Error) {
    // Check if it's a known AWS error
    if (error.message.includes('AccessDenied') || error.message.includes('Unauthorized')) {
      return new Error('Access denied. Please check your AWS permissions.');
    }
    
    if (error.message.includes('ThrottlingException')) {
      return new Error('Too many requests. Please try again later.');
    }
    
    if (error.message.includes('ServiceUnavailable')) {
      return new Error('AWS service is temporarily unavailable. Please try again later.');
    }
    
    // For other errors, return a generic message
    return new Error('An error occurred while fetching data. Please try again.');
  }
  
  return new Error('An unexpected error occurred.');
};

// Request timeout utility
export const withTimeout = <T>(
  promise: Promise<T>,
  timeoutMs: number = DEFAULT_SECURITY_CONFIG.timeoutMs
): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Request timeout')), timeoutMs)
    ),
  ]);
};

// CORS validation
export const validateOrigin = (origin: string): boolean => {
  return DEFAULT_SECURITY_CONFIG.allowedOrigins.includes(origin);
};

// Data sanitization for display
export const sanitizeCostData = (data: unknown): unknown => {
  if (!data || typeof data !== 'object') return data;
  
  // Deep clone to avoid mutating original data
  const sanitized = JSON.parse(JSON.stringify(data));
  
  // Ensure numeric values are valid
  const sanitizeNumber = (value: unknown): number => {
    const num = Number(value);
    return isNaN(num) || !isFinite(num) ? 0 : Math.max(0, num);
  };
  
  // Recursively sanitize nested objects
  const sanitizeObject = (obj: unknown): unknown => {
    if (Array.isArray(obj)) {
      return obj.map(sanitizeObject);
    }
    
    if (obj && typeof obj === 'object') {
      const result: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(obj)) {
        if (typeof value === 'number') {
          result[key] = sanitizeNumber(value);
        } else if (typeof value === 'string') {
          // Sanitize strings to prevent XSS
          result[key] = String(value).replace(/[<>]/g, '');
        } else {
          result[key] = sanitizeObject(value);
        }
      }
      return result;
    }
    
    return obj;
  };
  
  return sanitizeObject(sanitized);
};

// Logging utility for security events
export const logSecurityEvent = (event: string, details: Record<string, unknown> = {}): void => {
  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    event,
    details,
    userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : 'server',
  };
  
  console.log('Security Event:', logEntry);
  
  // In production, send to security monitoring service
  // sendToSecurityService(logEntry);
}; 