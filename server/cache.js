// Caching layer: uses Redis when REDIS_URL is configured, with a bounded in-memory TTL fallback
// for zero-cost free-tier deployments.

let redisClient = null;
let redisReady = false;
const memoryCache = new Map();
const MAX_MEMORY_ENTRIES = 200;

async function initCache() {
  const redisUrl = (process.env.REDIS_URL || "").trim();
  if (!redisUrl) {
    console.log("Cache: REDIS_URL not set — using in-memory TTL fallback");
    return;
  }

  try {
    const { createClient } = require("redis");
    const client = createClient({
      url: redisUrl,
      socket: {
        connectTimeout: 4000,
        reconnectStrategy: (retries) => Math.min(retries * 200, 3000),
      },
    });

    client.on("error", (err) => {
      if (redisReady) {
        console.warn("Cache: Redis error, falling back to memory:", err.message);
      }
      redisReady = false;
    });

    client.on("ready", () => {
      redisReady = true;
      console.log("Cache: connected to Redis");
    });

    await client.connect();
    redisClient = client;
    redisReady = true;
  } catch (err) {
    console.warn("Cache: Redis unavailable, using in-memory TTL fallback:", err.message);
    redisClient = null;
    redisReady = false;
  }
}

function getBackendName() {
  return redisReady && redisClient ? "redis" : "memory";
}

function pruneMemoryCache() {
  const now = Date.now();
  for (const [k, entry] of memoryCache) {
    if (entry.expiresAt <= now) {
      memoryCache.delete(k);
    }
  }
  while (memoryCache.size > MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey === undefined) break;
    memoryCache.delete(oldestKey);
  }
}

async function cacheGet(key) {
  if (redisReady && redisClient) {
    try {
      const raw = await redisClient.get(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      // fall through to memory fallback
    }
  }

  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    memoryCache.delete(key);
    return null;
  }
  return entry.value;
}

async function cacheSet(key, value, ttlSeconds = 60) {
  const ttl = Math.max(1, Math.floor(ttlSeconds));
  if (redisReady && redisClient) {
    try {
      await redisClient.set(key, JSON.stringify(value), { EX: ttl });
      return;
    } catch {
      // fall through to memory fallback
    }
  }

  pruneMemoryCache();
  memoryCache.set(key, { value, expiresAt: Date.now() + ttl * 1000 });
}

async function cacheDelPrefix(prefix) {
  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }

  if (redisReady && redisClient) {
    try {
      let cursor = "0";
      do {
        const result = await redisClient.scan(cursor, { MATCH: `${prefix}*`, COUNT: 100 });
        cursor = String(result.cursor);
        if (Array.isArray(result.keys) && result.keys.length > 0) {
          await redisClient.del(result.keys);
        }
      } while (cursor !== "0");
    } catch {
      // ignore redis invalidation error; TTL will expire naturally
    }
  }
}

async function cacheClearProducts() {
  await Promise.all([
    cacheDelPrefix("products:"),
    cacheDelPrefix("product:"),
    cacheDelPrefix("categories:"),
  ]);
}

module.exports = {
  initCache,
  getBackendName,
  cacheGet,
  cacheSet,
  cacheDelPrefix,
  cacheClearProducts,
};
