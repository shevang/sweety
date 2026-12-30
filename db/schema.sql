-- Safe to run repeatedly.
CREATE TABLE IF NOT EXISTS users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL,
  email         text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- Only a SHA-256 of the session token is stored; the token itself lives in the cookie.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);

-- The unique constraint also caps a day at four readings, one per slot.
CREATE TABLE IF NOT EXISTS readings (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  reading_date date NOT NULL,
  slot         text NOT NULL CHECK (slot IN ('fasting', 'breakfast', 'lunch', 'dinner')),
  value        integer NOT NULL CHECK (value BETWEEN 40 AND 600), -- mg/dl
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, reading_date, slot)
);

-- A row means the reminder is on. Times are in the user's own time zone.
CREATE TABLE IF NOT EXISTS reminders (
  user_id   uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  slot      text NOT NULL CHECK (slot IN ('fasting', 'breakfast', 'lunch', 'dinner')),
  remind_at time NOT NULL,
  PRIMARY KEY (user_id, slot)
);
