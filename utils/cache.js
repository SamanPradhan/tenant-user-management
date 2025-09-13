const redis = require('redis');

class CacheManager {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.connect();
  }

  async connect() {
    try {
      if (process.env.REDIS_URL) {
        this.client = redis.createClient({
          url: process.env.REDIS_URL,
          password: process.env.REDIS_PASSWORD
        });

        this.client.on('error', (err) => {
          console.error('Redis Client Error:', err);
          this.isConnected = false;
        });

        this.client.on('connect', () => {
          console.log('✅ Connected to Redis');
          this.isConnected = true;
        });

        this.client.on('ready', () => {
          console.log('✅ Redis client ready');
        });

        await this.client.connect();
      } else {
        console.log('⚠️  Redis URL not provided. Caching will be disabled.');
      }
    } catch (error) {
      console.error('❌ Redis connection error:', error.message);
      this.isConnected = false;
    }
  }

  /**
   * Get value from cache
   * @param {string} key - Cache key
   * @returns {Promise<any>} - Cached value or null
   */
  async get(key) {
    if (!this.isConnected) return null;

    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  /**
   * Set value in cache
   * @param {string} key - Cache key
   * @param {any} value - Value to cache
   * @param {number} ttl - Time to live in seconds (default: 1 hour)
   * @returns {Promise<boolean>} - Success status
   */
  async set(key, value, ttl = 3600) {
    if (!this.isConnected) return false;

    try {
      await this.client.setEx(key, ttl, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error('Cache set error:', error);
      return false;
    }
  }

  /**
   * Delete value from cache
   * @param {string} key - Cache key
   * @returns {Promise<boolean>} - Success status
   */
  async del(key) {
    if (!this.isConnected) return false;

    try {
      await this.client.del(key);
      return true;
    } catch (error) {
      console.error('Cache delete error:', error);
      return false;
    }
  }

  /**
   * Delete multiple keys with pattern
   * @param {string} pattern - Key pattern
   * @returns {Promise<number>} - Number of deleted keys
   */
  async delPattern(pattern) {
    if (!this.isConnected) return 0;

    try {
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(keys);
        return keys.length;
      }
      return 0;
    } catch (error) {
      console.error('Cache delete pattern error:', error);
      return 0;
    }
  }

  /**
   * Check if key exists
   * @param {string} key - Cache key
   * @returns {Promise<boolean>} - Existence status
   */
  async exists(key) {
    if (!this.isConnected) return false;

    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      console.error('Cache exists error:', error);
      return false;
    }
  }

  /**
   * Set expiration for existing key
   * @param {string} key - Cache key
   * @param {number} ttl - Time to live in seconds
   * @returns {Promise<boolean>} - Success status
   */
  async expire(key, ttl) {
    if (!this.isConnected) return false;

    try {
      await this.client.expire(key, ttl);
      return true;
    } catch (error) {
      console.error('Cache expire error:', error);
      return false;
    }
  }

  /**
   * Generate cache key for tenant-specific data
   * @param {string} tenantId - Tenant ID
   * @param {string} resource - Resource type
   * @param {string} identifier - Additional identifier
   * @returns {string} - Cache key
   */
  generateTenantKey(tenantId, resource, identifier = '') {
    return `tenant:${tenantId}:${resource}${identifier ? `:${identifier}` : ''}`;
  }

  /**
   * Generate cache key for user-specific data
   * @param {string} userId - User ID
   * @param {string} resource - Resource type
   * @returns {string} - Cache key
   */
  generateUserKey(userId, resource) {
    return `user:${userId}:${resource}`;
  }

  /**
   * Cache middleware for Express routes
   * @param {number} ttl - Time to live in seconds
   * @returns {Function} - Express middleware
   */
  middleware(ttl = 3600) {
    return async (req, res, next) => {
      if (!this.isConnected) {
        return next();
      }

      const key = `cache:${req.method}:${req.originalUrl}:${JSON.stringify(req.query)}`;
      
      try {
        const cached = await this.get(key);
        if (cached) {
          return res.json(cached);
        }

        // Store original json method
        const originalJson = res.json;
        
        // Override json method to cache response
        res.json = (data) => {
          if (res.statusCode === 200 && data.success) {
            this.set(key, data, ttl);
          }
          return originalJson.call(res, data);
        };

        next();
      } catch (error) {
        console.error('Cache middleware error:', error);
        next();
      }
    };
  }

  /**
   * Clear tenant-specific cache
   * @param {string} tenantId - Tenant ID
   * @returns {Promise<number>} - Number of deleted keys
   */
  async clearTenantCache(tenantId) {
    return await this.delPattern(`tenant:${tenantId}:*`);
  }

  /**
   * Clear user-specific cache
   * @param {string} userId - User ID
   * @returns {Promise<number>} - Number of deleted keys
   */
  async clearUserCache(userId) {
    return await this.delPattern(`user:${userId}:*`);
  }

  /**
   * Close Redis connection
   */
  async disconnect() {
    if (this.client && this.isConnected) {
      await this.client.disconnect();
      console.log('❌ Disconnected from Redis');
    }
  }
}

// Create singleton instance
const cacheManager = new CacheManager();

// Graceful shutdown
process.on('SIGTERM', async () => {
  await cacheManager.disconnect();
});

process.on('SIGINT', async () => {
  await cacheManager.disconnect();
});

module.exports = cacheManager; 