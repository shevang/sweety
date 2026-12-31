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

-- Who had fewer than four readings on a day. Written daily by scripts/worker.mjs.
CREATE TABLE IF NOT EXISTS reminder_log (
  user_id    uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  log_date   date NOT NULL,
  readings   integer NOT NULL CHECK (readings BETWEEN 0 AND 3),
  missing    integer NOT NULL GENERATED ALWAYS AS (4 - readings) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, log_date)
);

-- Doctors, added later: every account that already exists is a patient.
ALTER TABLE users ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'patient'
  CHECK (role IN ('patient', 'doctor'));
-- Asked for on sign-up. Older accounts and doctors may not have one.
ALTER TABLE users ADD COLUMN IF NOT EXISTS date_of_birth date;
-- Shown as SW-1001, to tell apart patients with the same name.
ALTER TABLE users ADD COLUMN IF NOT EXISTS patient_number integer
  GENERATED ALWAYS AS IDENTITY (START WITH 1001) UNIQUE;

-- A row lets that doctor view that patient's reports. Only the patient adds it.
CREATE TABLE IF NOT EXISTS doctor_patients (
  patient_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  doctor_id  uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (patient_id, doctor_id),
  CHECK (patient_id <> doctor_id)
);

CREATE INDEX IF NOT EXISTS doctor_patients_doctor_id_idx ON doctor_patients (doctor_id);
