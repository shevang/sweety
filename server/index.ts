// The Express API. The website in src/ gets and saves all its data here.
import { app } from "./app";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");

const port = Number(new URL(process.env.API_URL ?? "http://127.0.0.1:4000").port || 80);
// Only this computer can connect, unless API_HOST says otherwise, as in Docker.
const host = process.env.API_HOST ?? "127.0.0.1";

const server = app.listen(port, host, (error) => {
  if (error) {
    console.error(`The API could not start: ${error.message}`);
    process.exit(1);
  }
  console.log(`The API is ready on port ${port}.`);
});

// Longer than the website keeps idle connections, so it never uses one just closed.
server.keepAliveTimeout = 65_000;

function stop() {
  server.close(() => process.exit());
  server.closeIdleConnections();
  setTimeout(() => process.exit(), 3000).unref();
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
process.on("disconnect", stop); // Started by scripts/dev.mjs, which has ended.
