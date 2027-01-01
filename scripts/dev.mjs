// npm run dev: asks whether to start PostgreSQL and Redis, then starts the Express
// API, the website, and the worker for background jobs if it has both.
// Ctrl+C stops everything it started.
import { spawn } from "node:child_process";
import { existsSync, readFileSync, watch } from "node:fs";
import { createRequire } from "node:module";
import { connect } from "node:net";
import { createInterface } from "node:readline";
import { parseEnv } from "node:util";

const ENV_FILE = ".env.local";
const LOCAL = ["localhost", "127.0.0.1"];

const SERVICES = [
  {
    name: "PostgreSQL database",
    script: "scripts/db-dev.mjs",
    variable: "DATABASE_URL",
    defaultPort: 5432,
    without: "Signing in and readings won't work without the database.",
  },
  {
    name: "Redis",
    script: "scripts/redis-dev.mjs",
    variable: "REDIS_URL",
    defaultPort: 6379,
    without: "Reports will come straight from the database, and the daily reminder log won't run.",
  },
];

function isRunning(port) {
  return new Promise((resolve) => {
    const socket = connect({ port, host: "127.0.0.1", timeout: 1000 });
    const finish = (running) => {
      socket.destroy();
      resolve(running);
    };
    socket.on("connect", () => finish(true));
    socket.on("error", () => finish(false));
    socket.on("timeout", () => finish(false));
  });
}

/** Yes or no. Enter means yes. Null if cancelled. */
async function ask(lines, prompt, question) {
  for (;;) {
    prompt.setPrompt(`${question} (yes/no) [yes] `);
    prompt.prompt();
    const { value, done } = await lines.next();
    if (done) return null;
    const answer = value.trim().toLowerCase();
    if (["", "y", "yes"].includes(answer)) return true;
    if (["n", "no"].includes(answer)) return false;
    console.log("Please answer yes or no.");
  }
}

/** Which services to start, and whether all will be running. Null if cancelled. */
async function chooseServices(env) {
  const chosen = [];
  let complete = true;
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  const lines = prompt[Symbol.asyncIterator]();
  try {
    for (const service of SERVICES) {
      const { name, variable, defaultPort, without } = service;
      if (!env[variable]) {
        console.log(`${name}: skipped, because ${variable} is not in ${ENV_FILE}.`);
        complete = false;
        continue;
      }
      const url = new URL(env[variable]);
      if (!LOCAL.includes(url.hostname)) {
        console.log(`${name}: using the one at ${url.hostname}.`);
        continue;
      }
      if (await isRunning(Number(url.port || defaultPort))) {
        console.log(`${name}: already running.`);
        continue;
      }
      const answer = await ask(lines, prompt, `Start the ${name}?`);
      if (answer === null) return null;
      if (answer) chosen.push(service);
      else {
        complete = false;
        console.log(without);
      }
    }
    return { chosen, complete };
  } finally {
    prompt.close();
  }
}

const children = new Set();

function run(args, stdio) {
  const child = spawn(process.execPath, args, { stdio });
  children.add(child);
  child.on("exit", () => children.delete(child));
  return child;
}

/** Starts a service and waits until it says it is ready. */
function startService({ name, script }) {
  console.log(`Starting the ${name}…`);
  // The "ipc" channel closes when this process ends, which tells the service
  // to shut down properly, however this process ended.
  const child = run(
    [`--env-file=${ENV_FILE}`, script],
    ["ignore", "pipe", "inherit", "ipc"],
  );
  return new Promise((resolve, reject) => {
    child.stdout.on("data", (chunk) => {
      const text = String(chunk);
      if (text.includes("is ready on port")) {
        console.log(`The ${name} is ready.`);
        resolve();
      }
    });
    child.on("exit", () => reject(new Error(`The ${name} could not start, or stopped.`)));
  });
}

const API = {
  name: "API",
  args: ["--import", "tsx", "server/index.ts"],
  stdio: ["ignore", "pipe", "inherit", "ipc"],
};

/** Starts the Express API, and starts it again whenever its code changes. */
async function startApi() {
  let child = run([`--env-file=${ENV_FILE}`, ...API.args], API.stdio);
  await new Promise((resolve, reject) => {
    child.stdout.on("data", (chunk) => {
      process.stdout.write(chunk);
      if (String(chunk).includes("is ready on port")) resolve();
    });
    child.once("exit", () => reject(new Error("The API could not start, or stopped.")));
  });

  let timer;
  let restarting = false;
  const restart = () => {
    if (restarting) return; // It will start with the newest code anyway.
    const start = () => {
      restarting = false;
      if (stopping) return;
      child = run([`--env-file=${ENV_FILE}`, ...API.args], API.stdio);
      child.stdout.pipe(process.stdout, { end: false });
    };
    // Already stopped: the last change had a mistake.
    if (child.exitCode !== null || child.signalCode !== null) return start();
    restarting = true;
    child.once("exit", start);
    child.kill();
  };
  for (const folder of ["server", "shared"]) {
    watch(folder, { recursive: true }, () => {
      clearTimeout(timer); // Saving one file can report several changes.
      timer = setTimeout(restart, 200);
    }).unref();
  }
}

let stopping = false;

async function stopServices() {
  stopping = true;
  await Promise.all(
    [...children].map(
      (child) =>
        new Promise((resolve) => {
          child.on("exit", resolve);
          if (child.connected) child.disconnect();
        }),
    ),
  );
}

async function main() {
  if (!existsSync(ENV_FILE)) {
    throw new Error(`${ENV_FILE} is missing. Copy .env.example to ${ENV_FILE} and fill it in.`);
  }
  const services = await chooseServices(parseEnv(readFileSync(ENV_FILE, "utf8")));
  if (!services) return console.log("\nNothing was started.");

  // The terminal sends Ctrl+C to the children too. Stay until they are done.
  process.on("SIGINT", () => {});
  process.on("SIGTERM", stopServices);

  try {
    for (const service of services.chosen) await startService(service);
    await startApi();
    if (services.complete) {
      run([`--env-file=${ENV_FILE}`, "scripts/worker.mjs"], ["ignore", "inherit", "inherit", "ipc"]);
    }
    const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
    const app = run([next, "dev", ...process.argv.slice(2)], "inherit");
    process.exitCode = await new Promise((resolve) => {
      app.on("exit", (code) => resolve(code ?? 0));
    });
  } finally {
    await stopServices();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
