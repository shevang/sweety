# Sweety: Blood Glucose Tracker

A web app where a diabetes patient records up to four blood glucose readings a
day and views daily and monthly reports.

- **API:** Node.js and Express, in `server/`
- **Website:** React, with Next.js and Tailwind CSS, in `src/`
- **Data:** PostgreSQL, with Redis for caching and background jobs (BullMQ)

Everything is written in TypeScript.

**Contents:** [Features](#features) ·
[Run it with Node.js](#run-it-with-nodejs) ·
[Run it with Docker](#run-it-with-docker) ·
[Demo user](#create-a-demo-user) ·
[Settings](#settings) ·
[Commands](#commands) ·
[Tests](#tests) ·
[How it works](#how-it-works) ·
[Problems](#if-something-goes-wrong) ·
[Notes](#notes)

## Features

**Main features**

- **Accounts:** register with a name, email and password, then sign in. Passwords
  are stored only as bcrypt hashes. Users see only their own readings.
- **Readings:** add, view, edit and delete. Each has a date, a value in mg/dl and
  one of four slots: Morning (fasting), After breakfast, After lunch or After
  dinner.
- **Validation:** a clear message appears next to the field when a rule is broken.
- **Reports:** daily, month-to-date and monthly, each with the highest, lowest and
  average reading and the number of readings.

**Bonus tasks**

| Task                                              | Done |
| ------------------------------------------------- | ---- |
| Pagination on `GET /readings`                     | Yes  |
| Line chart over the month                         | Yes  |
| Docker, for PostgreSQL, Redis and the app         | Yes  |
| Report caching in Redis                           | Yes  |
| Daily reminder log with BullMQ                    | Yes  |
| Doctor role                                       | Yes  |
| Frontend tests with React Testing Library         | Yes  |

**Extras:** PDF reports, reminders in the browser, and night mode.

## Run it with Node.js

You need [Node.js](https://nodejs.org) 20.19 or later, and Git. You **don't** need
to install PostgreSQL or Redis: local copies come with the project's packages. (On
Mac and Linux, the Redis package needs `make`.)

**1. Get the code and install the packages**

```bash
git clone https://github.com/shevang/sweety.git
cd sweety
npm install
```

**2. Create the settings file**

```bash
cp .env.example .env.local
```

Open `.env.local` and replace both `your-password`s with passwords of your choice,
using only letters and numbers. Do this before the next step, because the database
is created with that password.

**3. Start everything**

```bash
npm run dev
```

It asks whether to start the database, then Redis. Press **Enter** both times for
yes. This one command starts the Express API (server), the website (client), the
database, Redis and the background worker. The first run also creates the database and its tables.

**4. Open <http://localhost:3000>**

The API runs at <http://localhost:4000>. You only need it directly to
[try its addresses](#the-api).

Sign up, or [create a demo user](#create-a-demo-user) with sample readings.

Press `Ctrl+C` to stop everything. Your data is kept.

## Run it with Docker

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/), but not
Node.js. Open it first and wait for **Engine running**.

**1. Get the code**

```bash
git clone https://github.com/shevang/sweety.git
cd sweety
```

**2. Create a file named `.env`** next to `docker-compose.yml`, with passwords of
your choice, using only letters and numbers:

```
POSTGRES_PASSWORD=your-password
REDIS_PASSWORD=your-password
TZ=Asia/Kolkata
```

**3. Start everything**

```bash
docker compose up --build
```

The first time takes a few minutes. It's ready when you see `Ready in`. If
`npm run dev` is running, stop it first, because both use the same ports.

**4. Open <http://localhost:3000>** and sign up, or create a demo user as below.

To stop, press `Ctrl+C`, then run `docker compose down`. Your data is kept.

<details>
<summary>More about Docker: other commands and other ports</summary>

| Command                         | What it does                                     |
| ------------------------------- | ------------------------------------------------ |
| `docker compose up -d --build`  | Starts everything in the background              |
| `docker compose ps`             | Shows what is running                            |
| `docker compose logs app`       | Shows the app's messages                         |
| `docker compose up -d db redis` | Starts only PostgreSQL and Redis                 |
| `docker compose down`           | Stops everything and keeps the data              |
| `docker compose down -v`        | Stops everything and **deletes** the database    |

- Docker has its own database, separate from the one `npm run dev` uses.
- Docker runs a copy of the code. After changing the code, use `--build` again.
- PostgreSQL keeps the password it was first started with. Changing it in `.env`
  later doesn't change the database.

To run Docker and `npm run dev` at the same time, add other ports to `.env`:

```
APP_PORT=7000
API_PORT=4001
DB_PORT=5434
REDIS_PORT=6381
```

Docker's copy is then at <http://localhost:7000>. Browsers share sign-ins between
ports, so use a private window for one of them.

</details>

## Create a demo user

Leave the app running, and open a second terminal in the project folder.

With Node.js:

```bash
npm run db:seed
```

With Docker:

```bash
docker compose exec app node scripts/db-seed.mjs
```

It asks for three things. For example:

| Question           | Example answer     | Rule                                          |
| ------------------ | ------------------ | --------------------------------------------- |
| Email              | `demo@example.com` | Doesn't have to be real                       |
| Password           | `demo-password`    | At least 8 characters. Hidden while you type  |
| How many months    | `4`                | From 1 to 24                                  |

It registers the user and adds readings up to and including today. Then sign in
with that email and password.

- About 1 in 10 past readings is left out on purpose, as if someone forgot.
- If the email is already registered, enter its password and the readings are added
  to that account. Existing readings are never changed.

## Settings

`.env.example` lists every setting. Files with real passwords are ignored by Git.

| Setting             | File         | Needed   | What it is                                  |
| ------------------- | ------------ | -------- | ------------------------------------------- |
| `DATABASE_URL`      | `.env.local` | Yes      | Address of the PostgreSQL database          |
| `REDIS_URL`         | `.env.local` | Optional | Address of Redis                            |
| `API_URL`           | `.env.local` | Optional | Where the API runs. Default: `http://127.0.0.1:4000` |
| `POSTGRES_PASSWORD` | `.env`       | Docker   | Password for Docker's database              |
| `REDIS_PASSWORD`    | `.env`       | Docker   | Password for Docker's Redis                 |
| `TZ`                | `.env`       | Optional | Time zone for the 9 pm log. Default: UTC    |
| `APP_PORT`          | `.env`       | Optional | Docker's port for the app. Default: 3000    |
| `API_PORT`          | `.env`       | Optional | Docker's port for the API. Default: 4000    |
| `DB_PORT`           | `.env`       | Optional | Docker's port for PostgreSQL. Default: 5433 |
| `REDIS_PORT`        | `.env`       | Optional | Docker's port for Redis. Default: 6380      |

**The database** is set up for you. `npm run dev` creates it in the `.postgres/`
folder and applies the tables in `db/schema.sql`. To use your own PostgreSQL
instead, create an empty database, put its address in `DATABASE_URL`, then run
`npm run db:migrate` to create the tables.

## Commands

| Command              | What it does                                              |
| -------------------- | --------------------------------------------------------- |
| `npm run dev`        | Starts the API and website, and asks to start the database and Redis |
| `npm run db:seed`    | Creates a demo user with sample readings                  |
| `npm run reminders`  | Writes today's reminder log now, not at 9 pm              |
| `npm run db:migrate` | Creates or updates the tables in the running database     |
| `npm run db`         | Starts only the database                                  |
| `npm run redis`      | Starts only Redis                                         |
| `npm run api`        | Starts only the Express API                               |
| `npm run worker`     | Starts only the background worker                         |
| `npm test`           | Runs the automated tests                                  |
| `npm run lint`       | Checks the code for problems                              |
| `npm run build`      | Builds the website for production                         |
| `npm start`          | Runs the built website. Run `npm run api` next to it      |

## Tests

PostgreSQL must be running, for example with `npm run dev` or `npm run db` in another
terminal. Then:

```bash
npm test
```

| File                                                         | What it checks                                                                             |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| [`tests/validation.test.ts`](tests/validation.test.ts)       | The rules for the value, the date and the time slot                                        |
| [`tests/reports.test.ts`](tests/reports.test.ts)             | The dates each report covers, and its average, lowest, highest and count                   |
| [`tests/api.test.ts`](tests/api.test.ts)                     | The API: bcrypt, sign-in, one reading per slot, four per day, private readings, pagination |
| [`tests/reading-form.test.tsx`](tests/reading-form.test.tsx) | The "Add reading" form, with React Testing Library: messages, and what it sends            |

The API tests create a temporary database and delete it at the end, so your own data
is never touched. The tests use Node's built-in test runner.

To check the code for other mistakes, run `npm run lint` and `npx tsc --noEmit`.

## How it works

```
Browser ──▶ Website (Next.js, port 3000) ──▶ Express API (port 4000) ──▶ PostgreSQL
                                                     │
                                                     └──▶ Redis ◀── Background worker
```

Only the API and the worker can reach the database. The website passes everything
under `/api` on to the API, so the browser uses one address and one sign-in cookie.

### Validation rules

Every rule is checked in the browser and again on the server. The database also
enforces the value range and one reading per slot per day.

| Rule                                       | Message                                                  |
| ------------------------------------------ | -------------------------------------------------------- |
| Value is required                          | "Please enter a glucose value."                          |
| Value must be between 40 and 600           | "Value must be between 40 and 600 mg/dl."                |
| Value must be a whole number               | "Value must be a whole number between 40 and 600 mg/dl." |
| Only one reading per slot per day          | "You already have an After lunch reading for this date." |
| Maximum 4 readings per day                 | "You can add only 4 readings per day."                   |
| Date cannot be in the future               | "Date cannot be in the future."                          |

### Reports

| Report        | What it covers                            | For 15 Oct 2026      |
| ------------- | ----------------------------------------- | -------------------- |
| Daily         | The selected date, with each reading and its slot | 15 Oct 2026  |
| Month-to-date | The 1st of the month to the selected date | 1 Oct – 15 Oct 2026  |
| Monthly       | The whole month before the selected one   | 1 Sep – 30 Sep 2026  |

- Averages are rounded to one decimal. A period with no readings shows a friendly
  message instead.
- The chart shows the average of each day. The table below it lists every reading,
  ten days to a page.
- **Download PDF** saves the report on screen.

### The API

Sign-in uses a cookie, and everything is sent as JSON.

| Request                                    | What it does                                |
| ------------------------------------------ | ------------------------------------------- |
| `POST /auth/signup`                        | Registers a user                            |
| `POST /auth/login`, `POST /auth/logout`    | Signs in and out                            |
| `GET /auth/me`                             | The signed-in user                          |
| `GET /readings?page=1&limit=20`            | The patient's readings, newest first        |
| `POST /readings`                           | Adds a reading: `date`, `slot` and `value`   |
| `PUT /readings/:id`, `DELETE /readings/:id` | Changes or deletes a reading                |
| `GET /reports?type=monthly&date=2026-10-15` | A report: `daily`, `month-to-date` or `monthly` |
| `GET /reports/pdf?type=…&date=…`           | The same report as a PDF                    |
| `GET /reminders`, `PUT /reminders`         | The patient's reminders                     |
| `GET /doctors`, `POST /doctors`, `DELETE /doctors/:id` | Who can view the patient's reports |
| `PUT /doctors/date-of-birth`               | Changes the patient's date of birth         |
| `GET /patients`                            | The doctor's patients                       |
| `GET /patients/:id/reports`, `…/reports/pdf` | One patient's report, for their doctor   |
| `GET /health`                              | Whether the API is running                  |

For example, `GET /readings?page=1&limit=20` returns:

```json
{
  "data": [
    { "id": "…", "date": "2026-12-30", "slot": "fasting", "value": 105 }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 440, "totalPages": 22 }
}
```

- `limit` can be 1 to 100, and is 20 if left out. Add `&date=2026-12-30` for one day.
- Errors have a message and a status: 400 for something invalid, 401 if not signed in,
  403 if not allowed, 404 if not found, and 409 if it already exists.

To try it, sign in to the website, then open
<http://localhost:4000/readings?page=1&limit=20> in the same browser.

### Doctors

1. Sign up as a **Doctor** in a private browser window.
2. As a patient, open **My doctors**, choose **Add doctor**, and enter the doctor's
   email and your date of birth.
3. The doctor now sees that patient in their list and can open their reports.

Doctors can view reports but can't change readings. They can't open anyone who
hasn't added them, and a patient can remove a doctor at any time.

### Report caching

The first time a report is opened, its readings are kept in Redis for 10 minutes.
Adding, editing or deleting a reading clears that user's cached reports. If Redis is
off, reports come straight from PostgreSQL.

### Daily reminder log

Every day at 9 pm, a BullMQ job adds a row to the `reminder_log` table for each
patient with fewer than four readings that day. It only keeps a record: no email is
sent. To try it now, with the app running:

```bash
npm run reminders
```

With Docker, use `docker compose exec app node scripts/reminders-now.mjs`.

To see the rows, run this in any PostgreSQL tool:

```sql
SELECT u.name, l.log_date, l.readings, l.missing
FROM reminder_log l JOIN users u ON u.id = l.user_id
ORDER BY l.log_date DESC;
```

### Project layout

| Path                        | What is there                                       |
| --------------------------- | --------------------------------------------------- |
| `server/routes/`            | The Express API's routes                            |
| `server/`                   | Database access, sessions, caching and PDF reports  |
| `shared/`                   | Reading and report rules, used by both sides        |
| `src/app/`                  | The website's pages                                 |
| `src/components/dashboard/` | Home, reports, reading form, reminders and doctors  |
| `src/components/base/`      | [BoardUI](https://www.boardui.com) components       |
| `src/lib/`                  | Calls to the API                                    |
| `db/schema.sql`             | The database tables                                 |
| `scripts/`                  | Start, seed and background job scripts              |

## If something goes wrong

| Problem                                  | What to do                                                       |
| ---------------------------------------- | ---------------------------------------------------------------- |
| `.env.local is missing`                  | Do step 2 of [Run it with Node.js](#run-it-with-nodejs)          |
| Password error from the database         | Use the password the database was first created with. Or delete `.postgres/` to start again, which **deletes all accounts and readings** |
| A port is already in use                 | Stop the other copy of Sweety, or use [other ports](#run-it-with-docker) for Docker |
| The seed says the database isn't running | Start the app first, and use a second terminal                   |
| Docker can't connect to its engine       | Open Docker Desktop and wait for **Engine running**              |

## Notes

### Assumptions

- **Next.js for the React website:** the API is a separate Express server. Next.js only
  shows the pages and gets all its data from that API.
- **Monthly report:** as in the assignment, it covers the month before the selected one.
  The page says so under the dates.
- **Chart:** it shows each day's average, because up to four readings a day would make
  a month hard to read.
- **"Today"** follows the user's own time zone. The 9 pm log uses the time zone of
  the computer running it.
- **Doctors** are added by the patient. The app doesn't check that someone who signs
  up as a doctor is one.
- **Reminders** only appear while Sweety is open in the browser.

### What I'd improve with more time

- Add tests for the doctor role, the PDF reports and the other forms.
- Add password reset and email confirmation.
- Send reminders by email, using the daily reminder log.
- Check that doctors are real before they can be added.
- Limit repeated sign-in attempts.
