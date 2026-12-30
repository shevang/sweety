# Sweety

A blood glucose tracker. Record up to four readings a day, see your daily
average, and look back with daily and monthly reports.

## What it does

- **Accounts:** register with a name, email and password, then sign in.
- **Readings:** one for each time slot a day: Morning (fasting), After
  breakfast, After lunch and After dinner. You can edit or delete them.
- **Reports:** average, highest and lowest values, and the number of readings,
  for a date you select:
  - *Daily:* that date, with each reading and its slot.
  - *Month-to-date:* the 1st of the month to that date.
  - *Monthly:* the whole month before.
- **Reminders:** choose a time for each slot. If that reading isn't recorded by
  then, Sweety reminds you. This only works while Sweety is open in the browser.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.19 or later. You don't need to install
PostgreSQL: a local copy comes with the project's packages.

1. Install the packages:

   ```bash
   npm install
   ```

2. Copy `.env.example` to a new file named `.env.local`, and replace
   `your-password` with a password of your choice. Use only letters and numbers.
   Do this before the next step, because the database is created with it.

3. Start the database, and leave it running:

   ```bash
   npm run db
   ```

   The first run creates the database and its tables.

4. In a second terminal, start the app:

   ```bash
   npm run dev
   ```

5. Open <http://localhost:3000> and sign up, or add sample data as below.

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
  The part before the @ is used as the user's name.
- If the email is already registered, enter that account's password and the
  readings are added to it.
- About 1 in 10 past readings is left out, as if someone forgot.
- Readings that are already there are never changed, but there is no command to
  undo a seed.
- It only works with a database on your own computer.

## Commands

| Command              | What it does                                         |
| -------------------- | ---------------------------------------------------- |
| `npm run dev`        | Starts the app for development                       |
| `npm run db`         | Starts the local database and updates its tables     |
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

## Where data is kept

- `.postgres/` holds the local database: accounts, readings and reminders.
  Deleting this folder deletes all of that data.
- `db/schema.sql` describes the tables. It holds no data.
- `.env.local` holds the database address and password.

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
| `db/`, `scripts/`           | Database tables and the database commands      |

Built with Next.js, React, TypeScript, Tailwind CSS and PostgreSQL.
