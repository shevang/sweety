// Registers a user and fills their account with sample readings, up to and
// including today. Run it with: npm run db:seed
// Or in Docker: docker compose exec app node scripts/db-seed.mjs
// For an email that is already registered, it checks the password and adds the
// readings to that account. Readings that are already there are never changed.
import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import bcrypt from "bcrypt";
import pg from "pg";
import { createClient } from "redis";

const BCRYPT_COST = 12;
const MAX_MONTHS = 24;
const MISSED = 0.1; // Share of past readings left out, as in real life.

// Typical mg/dl for each slot, and how far a reading usually strays from it.
const SLOTS = [
  { id: "fasting", typical: 105, spread: 15 },
  { id: "breakfast", typical: 150, spread: 30 },
  { id: "lunch", typical: 140, spread: 30 },
  { id: "dinner", typical: 145, spread: 30 },
];

class Cancelled extends Error {}

/** Asks questions in the terminal, repeating each until its answer is valid. */
function createPrompt() {
  let hidden = false;
  const terminal = Boolean(process.stdin.isTTY);
  const prompt = createInterface({
    input: process.stdin,
    output: new Writable({
      write(chunk, _encoding, done) {
        if (!hidden) process.stdout.write(chunk);
        done();
      },
    }),
    terminal,
    historySize: 0, // Keeps the password out of the up-arrow history.
  });
  const lines = prompt[Symbol.asyncIterator]();

  return {
    /** `check` returns what is wrong with the answer, if anything. */
    async ask(question, check, { secret = false } = {}) {
      for (;;) {
        prompt.setPrompt(question);
        prompt.prompt();
        hidden = secret;
        const { value, done } = await lines.next();
        hidden = false;
        if (secret && terminal) process.stdout.write("\n");
        if (done) throw new Cancelled();
        const problem = await check(value);
        if (!problem) return value;
        console.log(problem);
      }
    },
    close() {
      prompt.close();
      process.stdin.destroy(); // Otherwise Ctrl+C can leave the script waiting.
    },
  };
}

// The same rules as the sign-up page (server/routes/auth.ts).
function checkEmail(answer) {
  const email = answer.trim();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Enter a valid email address.";
  }
}

function checkNewPassword(password) {
  if (password.length < 8) return "Use a password of at least 8 characters.";
  if (Buffer.byteLength(password) > 72) {
    return "That password is too long. Use up to 72 characters.";
  }
}

function checkMonths(answer) {
  const months = answer.trim();
  if (!/^\d+$/.test(months) || +months < 1 || +months > MAX_MONTHS) {
    return `Please enter a whole number from 1 to ${MAX_MONTHS}.`;
  }
}

/** Every date (YYYY-MM-DD) in the last `months` months, ending today. */
function datesFor(months) {
  const now = new Date();
  const [year, month, day] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const today = Date.UTC(year, month, day);
  // Same day `months` ago, or that month's last day if it is shorter.
  const lastDay = new Date(Date.UTC(year, month - months + 1, 0)).getUTCDate();
  const date = new Date(Date.UTC(year, month - months, Math.min(day, lastDay)));

  const dates = [];
  while (date.getTime() < today) {
    date.setUTCDate(date.getUTCDate() + 1);
    dates.push(date.toISOString().slice(0, 10));
  }
  return dates;
}

/** Someone aged about 20 to 80. */
function sampleBirthDate() {
  const years = 20 + Math.random() * 60;
  return new Date(Date.now() - years * 365.25 * 864e5).toISOString().slice(0, 10);
}

function sampleReadings(dates) {
  const today = dates.at(-1);
  return dates.flatMap((date) =>
    SLOTS.filter(() => date === today || Math.random() >= MISSED).map(
      ({ id, typical, spread }) => {
        // Two random numbers, so most values land near the typical one.
        const stray = (Math.random() + Math.random() - 1) * spread;
        const spike = Math.random() < 0.05 ? 40 : 0;
        return { date, slot: id, value: Math.round(typical + stray + spike) };
      },
    ),
  );
}

/** So reports show the new readings at once. Same keys as server/report-cache.ts. */
async function clearCachedReports(userId) {
  if (!process.env.REDIS_URL) return;
  const redis = createClient({
    url: process.env.REDIS_URL,
    socket: { connectTimeout: 1000, reconnectStrategy: false },
  });
  redis.on("error", () => {});
  try {
    await redis.connect();
    await redis
      .multi()
      .set(`reports:{${userId}}:marker`, randomUUID(), { EX: 24 * 60 * 60 })
      .del(`reports:{${userId}}`)
      .exec();
  } catch {
    // Redis is not running, so there is nothing cached to clear.
  } finally {
    if (redis.isOpen) redis.destroy();
  }
}

async function seed(client, { ask }) {
  const email = (await ask("Email: ", checkEmail)).trim().toLowerCase();
  const { rows } = await client.query(
    "SELECT id, password_hash, role FROM users WHERE email = $1",
    [email],
  );
  const account = rows[0];
  if (account?.role === "doctor") {
    throw new Error("This is a doctor's account. Only patients have readings.");
  }
  if (account) console.log("This email is already registered. Readings will be added to it.");
  const password = await ask(
    account ? "Its password: " : "Password (at least 8 characters): ",
    account
      ? async (answer) =>
          (await bcrypt.compare(answer, account.password_hash))
            ? undefined
            : "That password is not right. Try again, or press Ctrl+C to stop."
      : checkNewPassword,
    { secret: true },
  );
  const months = Number(
    await ask(`How many months of data do you want to add? (1-${MAX_MONTHS}) `, checkMonths),
  );

  const dates = datesFor(months);
  const readings = sampleReadings(dates);

  await client.query("BEGIN"); // All or nothing: closing without COMMIT undoes it.
  let userId = account?.id;
  if (!userId) {
    const created = await client.query(
      "INSERT INTO users (name, email, password_hash, date_of_birth) VALUES ($1, $2, $3, $4) RETURNING id",
      // The part before the @ stands in for a name.
      [email.split("@")[0].slice(0, 100), email, await bcrypt.hash(password, BCRYPT_COST), sampleBirthDate()],
    );
    userId = created.rows[0].id;
  }
  const { rowCount } = await client.query(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     SELECT $1, * FROM unnest($2::date[], $3::text[], $4::int[])
     ON CONFLICT (user_id, reading_date, slot) DO NOTHING`,
    [
      userId,
      readings.map(({ date }) => date),
      readings.map(({ slot }) => slot),
      readings.map(({ value }) => value),
    ],
  );
  await client.query("COMMIT");
  await clearCachedReports(userId);

  if (!account) console.log(`Registered ${email}.`);
  console.log(`Added ${rowCount} readings from ${dates[0]} to ${dates.at(-1)}.`);
  console.log(`Sign in as ${email} to see them.`);
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");
  // Made-up readings must never reach real users. In Docker the database has
  // another name, so docker-compose.yml says that it is fine there.
  const isLocal = ["localhost", "127.0.0.1"].includes(new URL(process.env.DATABASE_URL).hostname);
  if (!isLocal && process.env.ALLOW_SAMPLE_DATA !== "yes") {
    throw new Error("DATABASE_URL is not local. Sample data is for development only.");
  }

  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
  } catch (error) {
    if (error.code !== "ECONNREFUSED") throw error;
    throw new Error('The database is not running. Start it with "npm run db" first.');
  }
  const prompt = createPrompt();
  try {
    await seed(client, prompt);
  } catch (error) {
    if (!(error instanceof Cancelled)) throw error;
    console.log("\nNothing was added.");
  } finally {
    prompt.close();
    await client.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
