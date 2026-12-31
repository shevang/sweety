// Asks the worker to write today's reminder log now instead of at 9 pm.
// Run it with: npm run reminders
import { Queue, QueueEvents } from "bullmq";
import { connectRedis, QUEUE } from "./reminder-log.mjs";

const WAIT = 10_000;

async function main() {
  const connection = connectRedis();
  connection.on("error", () => {});
  let timer;
  const tooLong = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error('No answer. Are Redis and the worker running? Start them with "npm run dev".')),
      WAIT,
    );
  });
  const run = async () => {
    const queue = new Queue(QUEUE, { connection });
    const events = new QueueEvents(QUEUE, { connection });
    queue.on("error", () => {});
    events.on("error", () => {});
    await events.waitUntilReady();
    if (!(await queue.getWorkersCount())) {
      throw new Error('The worker is not running. Start it with "npm run dev".');
    }
    const job = await queue.add("now", {}, { removeOnComplete: 30, removeOnFail: 30 });
    return job.waitUntilFinished(events);
  };
  const { date, users } = await Promise.race([run(), tooLong]);
  clearTimeout(timer);
  console.log(`Users with fewer than 4 readings on ${date}: ${users}.`);
  console.log("They are listed in the reminder_log table.");
}

main().then(
  () => process.exit(),
  (error) => {
    console.error(error.message);
    process.exit(1);
  },
);
