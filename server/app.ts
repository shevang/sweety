import cookieParser from "cookie-parser";
import express, { type ErrorRequestHandler } from "express";
import { auth } from "./routes/auth";
import { doctors } from "./routes/doctors";
import { patients } from "./routes/patients";
import { readings } from "./routes/readings";
import { reminders } from "./routes/reminders";
import { reports } from "./routes/reports";

export const app = express();

app.disable("x-powered-by");
app.use((_req, res, next) => {
  // Health data: never kept by browsers or anything in between.
  res.set("Cache-Control", "private, no-store");
  next();
});
app.use(express.json());
app.use(cookieParser());

app.get("/health", (_req, res) => void res.json({ ok: true }));
app.use("/auth", auth);
app.use("/readings", readings);
app.use("/reminders", reminders);
app.use("/reports", reports);
app.use("/doctors", doctors);
app.use("/patients", patients);

app.use((_req, res) => void res.status(404).json({ error: "Not found." }));

// Express also sends errors from async routes here.
const onError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  // Such as a body that isn't valid JSON.
  if (error.status >= 400 && error.status < 500) {
    return void res.status(error.status).json({ error: "The request could not be read." });
  }
  console.error("Request failed:", error);
  res.status(500).json({ error: "Something went wrong. Please try again in a moment." });
};
app.use(onError);
