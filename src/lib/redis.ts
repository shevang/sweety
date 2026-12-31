import "server-only";
import { createClient } from "redis";

function connect(url: string) {
  const client = createClient({
    url,
    // Redis only makes things faster, so never wait long for it.
    disableOfflineQueue: true,
    commandOptions: { timeout: 500 },
    socket: { connectTimeout: 1000, reconnectStrategy: 5000 },
  });
  let reported = false;
  client.on("error", (error) => {
    if (!reported) console.error("Redis is unavailable, using the database:", error.message);
    reported = true; // Once per outage, not once per retry.
  });
  client.on("ready", () => {
    reported = false;
  });
  client.connect().catch(() => {}); // Already reported above.
  return client;
}

// Reuse one connection across hot reloads in development.
const globalForRedis = globalThis as unknown as { redis?: ReturnType<typeof connect> };

/** The Redis client, or null when REDIS_URL is not set. */
export function redis() {
  if (!process.env.REDIS_URL) return null;
  return (globalForRedis.redis ??= connect(process.env.REDIS_URL));
}
