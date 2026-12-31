// Runs a local Redis server for development, using REDIS_URL. It holds
// cached reports and the job schedule, in memory. Both are made again when
// needed, so nothing is lost by stopping it with Ctrl+C.
import { RedisMemoryServer } from "redis-memory-server";

if (!process.env.REDIS_URL) throw new Error("REDIS_URL is not set");
const url = new URL(process.env.REDIS_URL);
// Not "localhost", which can mean an address this server does not listen on.
if (url.hostname !== "127.0.0.1") {
  throw new Error("To start a local server, REDIS_URL must use 127.0.0.1.");
}

const port = Number(url.port || 6379);
const password = decodeURIComponent(url.password);
const server = new RedisMemoryServer({
  autoStart: false,
  instance: {
    port,
    ip: "127.0.0.1",
    // BullMQ needs a server that never drops data to make room.
    args: [
      ...(password ? ["--requirepass", password] : []),
      ...["--maxmemory-policy", "noeviction"],
    ],
  },
});
await server.start();

// Started by scripts/dev.mjs: shut down properly when that ends.
process.on("disconnect", async () => {
  await server.stop();
  process.exit();
});

if ((await server.getPort()) !== port) {
  await server.stop();
  throw new Error(`Port ${port} is already in use. Is Redis already running?`);
}
console.log(`Redis is ready on port ${port} (Ctrl+C to stop).`);
