// Runs background jobs: every day at 9 pm, in this computer's time zone, it
// records who has fewer than four readings. Run it with: npm run worker
import { Queue, Worker } from "bullmq";
import { connectRedis, localDate, QUEUE, writeReminderLog } from "./reminder-log.mjs";

const HOUR = 21;
const JOB_OPTIONS = {
  attempts: 3,
  backoff: { type: "fixed", delay: 60_000 },
  removeOnComplete: 30,
  removeOnFail: 30,
};

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");
const connection = connectRedis();

let stopping = false;
let reported = false;
function reportOnce(error) {
  if (!reported && !stopping) {
    console.error("Reminder log: waiting for Redis:", error.message || error.code);
  }
  reported = true; // Once per outage, not once per retry.
}
connection.on("ready", () => {
  reported = false;
});

const queue = new Queue(QUEUE, { connection });
const worker = new Worker(
  QUEUE,
  async (job) => {
    // The day the job was due, even if the computer was asleep and it runs late.
    const date = localDate(job.timestamp + (job.opts.delay ?? 0));
    return { date, users: await writeReminderLog(date) };
  },
  { connection },
);
queue.on("error", reportOnce);
worker.on("error", reportOnce);
worker.on("completed", (_job, { date, users }) => {
  console.log(`Reminder log for ${date}: users with fewer than 4 readings: ${users}.`);
});
worker.on("failed", (job, error) => {
  const next = job && job.attemptsMade < job.opts.attempts ? "Trying again in a minute." : "Giving up.";
  console.error(`Reminder log failed: ${error.message || error.code}. ${next}`);
});

async function stop() {
  if (stopping) return;
  stopping = true;
  // Redis may already be gone, so do not wait for it forever.
  setTimeout(() => process.exit(), 3000).unref();
  await Promise.allSettled([worker.close(), queue.close()]);
  process.exit();
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
process.on("disconnect", stop); // Started by scripts/dev.mjs, which has ended.

// Adding it again on every start only updates the one that is there.
await queue.upsertJobScheduler(
  "daily",
  { pattern: `0 ${HOUR} * * *` },
  { name: "daily", opts: JOB_OPTIONS },
);
// Started after 9 pm: today's run may have been missed.
if (new Date().getHours() >= HOUR) await queue.add("late", {}, JOB_OPTIONS);
console.log("Reminder log: runs every day at 9 pm.");
