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
  // Over once the first attempt has worked, failed or taken too long.
  const firstAttempt = new Promise<void>((resolve) => {
    client.once("ready", resolve);
    client.once("error", () => resolve());
    setTimeout(resolve, 1000);
  });
  client.connect().catch(() => {}); // Already reported above.
  return { client, firstAttempt };
}

// Reuse one connection across hot reloads in development.
const globalForRedis = globalThis as unknown as {
  redisConnection?: ReturnType<typeof connect>;
};

/**
 * The Redis client, or null when REDIS_URL is not set. Only the first use after
 * the app starts waits for the connection, so that it isn't skipped.
 */
export async function redis() {
  if (!process.env.REDIS_URL) return null;
  const { client, firstAttempt } = (globalForRedis.redisConnection ??= connect(
    process.env.REDIS_URL,
  ));
  await firstAttempt;
  return client;
}
