# Sweety

A blood glucose tracker. Record up to four readings a day, see your daily
average, and look back with daily and monthly reports.

## What it does

- **Accounts:** register as a patient or a doctor, then sign in.
- **Readings:** one for each time slot a day: Morning (fasting), After
  breakfast, After lunch and After dinner. You can edit or delete them.
- **Reports:** average, highest and lowest values, and the number of readings,
  for a date you select:
  - *Daily:* that date, with each reading and its slot.
  - *Month-to-date:* the 1st of this month to that date. If the date is in an
    earlier month, it runs from that date to today instead.
  - *Monthly:* a whole month, which you pick from a list of months.
- **PDF reports:** **Download PDF** on a report saves it with the Sweety logo. See
  [PDF reports](#pdf-reports).
- **Reminders:** choose a time for each slot. If that reading isn't recorded by
  then, Sweety reminds you. This only works while Sweety is open in the browser.
- **Doctors:** a patient can add a doctor, who can then view that patient's
  reports. See [Doctors and patients](#doctors-and-patients).
- **Night mode:** the moon button at the top of every page. The browser remembers
  the choice.
- **Daily reminder log:** every day at 9 pm, a background job records who has
  fewer than four readings that day.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.19 or later. You don't need to install
PostgreSQL or Redis: local copies come with the project's packages. On Mac and
Linux, installing Redis that way needs `make`.

1. Install the packages:

   ```bash
   npm install
   ```

2. Copy `.env.example` to a new file named `.env.local`, and replace
   both `your-password`s with passwords of your choice. Use only letters and numbers.
   Do this before the next step, because the database is created with it.

3. Start everything:

   ```bash
   npm run dev
   ```

   It asks whether to start the database, then Redis. Press Enter for yes, or
   type `no`. The app needs the database. Redis is optional: it makes reports
   faster and runs the daily reminder log. Anything already running is left as it is. The first run also
   creates the database and its tables.

   Ctrl+C stops the app and everything it started.

4. Open <http://localhost:3000> and sign up, or add sample data as below.

## Run it with Docker

This starts PostgreSQL, Redis, the app and the background worker together. You
need [Docker Desktop](https://www.docker.com/products/docker-desktop/), but not
Node.js.

1. Create a file named `.env` next to `docker-compose.yml`. Use only letters and
   numbers in the passwords. The 9 pm reminder log uses the time zone:

   ```
   POSTGRES_PASSWORD=your-password
   REDIS_PASSWORD=your-password
   TZ=Asia/Kolkata
   ```

2. Stop `npm run dev` if it's running, because both use the same ports. Then:

   ```bash
   docker compose up --build
   ```

3. Open <http://localhost:3000>.

| Command                         | What it does                                      |
| ------------------------------- | ------------------------------------------------- |
| `docker compose up --build`     | Starts everything, with your latest code          |
| `docker compose up -d db redis` | Starts only PostgreSQL and Redis                  |
| `docker compose down`           | Stops everything. Accounts and readings are kept  |
| `docker compose down -v`        | Stops everything and **deletes** the database     |

- Docker has its own database, separate from the one `npm run dev` makes in
  `.postgres/`. Accounts from one aren't in the other.
- To work on the code with Docker's database, start only `db` and `redis`, use
  the same passwords in `.env.local`, then run `npm run db:migrate` and
  `npm run dev`. `npm run db:seed` works too.
- PostgreSQL keeps the password it was first started with. Changing it in `.env`
  later doesn't change the database.
- The app only answers on this computer.

## Add sample data

With the database running:

```bash
npm run db:seed
```

It asks for three things:

1. **Email:** the account to create.
2. **Password:** at least 8 characters. It stays hidden while you type.
3. **Months of data:** from 1 to 24. If you enter 4, it adds the last four
   months of readings, including all four for today.

It then registers the user and adds the readings. To see them, open
<http://localhost:3000/login> and sign in with that email and password.

Good to know:

- The email doesn't have to be real, so something like `dev@example.com` works.
  The part before the @ is used as the user's name, and the date of birth is
  made up. The account is always a patient's.
- If the email is already registered, enter that account's password and the
  readings are added to it.
- About 1 in 10 past readings is left out, as if someone forgot.
- Readings that are already there are never changed, but there is no command to
  undo a seed.
- It only works with a database on your own computer.

## Commands

| Command              | What it does                                         |
| -------------------- | ---------------------------------------------------- |
| `npm run dev`        | Starts the app, and asks to start the two below      |
| `npm run db`         | Starts the local database and updates its tables     |
| `npm run redis`      | Starts the local Redis                               |
| `npm run worker`     | Starts the background worker. `npm run dev` does too |
| `npm run reminders`  | Writes today's reminder log now, not at 9 pm         |
| `npm run db:migrate` | Applies `db/schema.sql` to the running database      |
| `npm run db:seed`    | Registers a user and adds sample readings            |
| `npm run lint`       | Checks the code for problems                         |
| `npm run build`      | Builds the app for production                        |
| `npm start`          | Runs the production build                            |

## Rules for readings

These are checked in the browser and again on the server:

- The value must be a whole number from 40 to 600 mg/dl.
- Each time slot can be used once a day, so there are at most four readings a day.
- The date cannot be in the future.

## Doctors and patients

|                               | Patient   | Doctor                         |
| ----------------------------- | --------- | ------------------------------ |
| Add, edit and delete readings | Their own | No                             |
| View reports                  | Their own | Their patients' (view only)    |
| Home page                     | Today     | List of their patients         |

- A patient adds a doctor under **My doctors**, using the email the doctor signed
  up with, and can remove them there at any time. Nobody else can assign a doctor.
- Patients must give their date of birth when they add a doctor.
- A doctor sees nobody until a patient adds them. This is checked on the server
  each time a page loads, so removing a doctor works straight away.
- Patients can share a name, so doctors also see a patient ID (such as
  `SW-1001`), age and email. Patients find their ID under **My doctors**.
- Sweety doesn't check that someone who signs up as a doctor is one.

To try it, sign up as a doctor in a private browser window, then add that email
from a patient's account.

## Readings API

`GET /readings` returns the signed-in patient's readings as JSON, one page at a
time, newest first:

```
GET /readings?page=1&limit=31
```

| Parameter | Default | Allowed        |
| --------- | ------- | -------------- |
| `page`    | 1       | 1 to 1,000,000 |
| `limit`   | 31      | 1 to 100       |

```json
{
  "data": [
    { "id": "…", "date": "2026-12-30", "slot": "fasting", "value": 105 }
  ],
  "pagination": { "page": 1, "limit": 31, "total": 440, "totalPages": 15 }
}
```

A page past the last one has an empty `data` list. An invalid `page` or
`limit` gets a 400 response, and a visitor who isn't signed in gets a 401 and a
doctor gets a 403, all with an `error` message. To try it, sign in and open
<http://localhost:3000/readings?page=1&limit=31> in the same browser.

## PDF reports

**Download PDF** saves the report on screen: the patient's name, ID and age, the
numbers, the chart, and every reading in the period. A month fits on one A4 page.

- Patients can download their own reports, and doctors those of their patients.
  This is checked on every download.
- PDFs are made when asked for and never stored on the server.
- Names can use Latin and Devanagari (Hindi) letters. Others show as `?`.

The design is in `src/lib/report-pdf.tsx`, and its logo and fonts are in
`assets/pdf/`.

## Report caching

The first time a report is opened, its readings are loaded from PostgreSQL and
kept in Redis. Opening it again uses that copy.

- Adding, editing or deleting a reading clears all of that user's cached
  reports, and nobody else's. So does `npm run db:seed`.
- Cached reports are dropped after 10 minutes in any case. If you change
  readings directly in the database, reports can be out of date until then.
- If Redis is off, or `REDIS_URL` isn't set, reports come from PostgreSQL.

The code is in `src/lib/report-cache.ts`.

## Daily reminder log

Every day at 9 pm, a [BullMQ](https://docs.bullmq.io) job adds a row to the
`reminder_log` table for each patient with fewer than four readings that day. It
only keeps a record: no email or notification is sent.

| Column     | What it holds                         |
| ---------- | ------------------------------------- |
| `user_id`  | The user                              |
| `log_date` | The day                               |
| `readings` | How many readings they had, 0 to 3    |
| `missing`  | How many were missing, 1 to 4         |

`npm run dev` starts the worker that runs the job, if the database and Redis are
both on. To try it without waiting for 9 pm, run this in a second terminal:

```bash
npm run reminders
```

To see the log with names, run this query in any PostgreSQL tool, such as the
PostgreSQL extension for VS Code, connected with the details in `DATABASE_URL`:

```sql
SELECT u.name, u.email, l.log_date, l.readings, l.missing
FROM reminder_log l
JOIN users u ON u.id = l.user_id
ORDER BY l.log_date DESC, l.missing DESC;
```

If it returns nothing, every patient has all four readings, or the job hasn't run
yet. If the table doesn't exist, restart `npm run dev`, which creates it.

Good to know:

- The worker has to be running at 9 pm. If it starts later that evening, it
  writes that day's log then. Earlier days that were missed are not filled in.
- Running it again for the same day counts again and replaces that day's rows.
- 9 pm and "that day" use the time zone of the computer running the worker, not
  each user's own.
- If the job fails, it is tried twice more, a minute apart.
- With your own Redis server, set `maxmemory-policy` to `noeviction`, so that it
  never drops the job. In production, keep `npm run worker` running next to
  `npm start`.

The code is in `scripts/worker.mjs` and `scripts/reminder-log.mjs`.

## Where data is kept

- `.postgres/` holds the local database: accounts, readings, reminders, who is
  assigned to which doctor, and the reminder log.
  Deleting this folder deletes all of that data.
- `db/schema.sql` describes the tables. It holds no data.
- Redis holds copies of recent reports and the job schedule, in memory only.
- `.env.local` holds the database and Redis addresses and passwords.

Git ignores `.postgres/` and `.env.local`, so neither is uploaded. Passwords are
stored only as bcrypt hashes, never as plain text.

To use another PostgreSQL database, set `DATABASE_URL` in `.env.local` to its
address and run `npm run db:migrate` instead of `npm run db`.

## Project layout

| Path                        | What is there                                  |
| --------------------------- | ---------------------------------------------- |
| `src/app/`                  | Pages and server actions                       |
| `src/components/dashboard/` | Home, reports, reading form and reminders       |
| `src/components/base/`      | [BoardUI](https://www.boardui.com) components  |
| `src/components/motion/`    | Small animations, adapted from beUI            |
| `src/lib/`                  | Database access, sessions and the reading rules |
| `db/`, `scripts/`           | Database tables, commands and the worker       |

Built with Next.js, React, TypeScript, Tailwind CSS, PostgreSQL, Redis
and BullMQ.
