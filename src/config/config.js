const fs = require("fs");
const path = require("path");

require("dotenv").config();

// Load optional JSON defaults for local runs.
function readJsonIfExists(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    throw new Error(`Invalid JSON in ${filePath}: ${err.message}`);
  }
}

function toInt(value) {
  if (value === undefined || value === null || value === "") return null;
  const num = Number.parseInt(value, 10);
  return Number.isNaN(num) ? null : num;
}

function toBoolean(value) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value === "boolean") return value;
  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "y"].includes(normalized)) return true;
  if (["false", "0", "no", "n"].includes(normalized)) return false;
  return null;
}

function parseTimeString(value) {
  if (!value) return null;
  const match = String(value)
    .trim()
    .match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return null;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return {
    hour,
    minute,
    time: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
  };
}

function parseRecipients(value, fallback) {
  const list = value || fallback;
  if (!list) return [];
  if (Array.isArray(list))
    return list.map((v) => String(v).trim()).filter(Boolean);
  return String(list)
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

function validateTimezone(timezone) {
  if (!timezone) return null;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone }).format(new Date());
    return timezone;
  } catch (err) {
    throw new Error(`Invalid REPORT_TIMEZONE: ${timezone}`);
  }
}

const fileConfig = readJsonIfExists(path.join(__dirname, "config.json")) || {};

const env = process.env;

// Resolve report schedule from env or config defaults.
const envTime = parseTimeString(env.REPORT_TIME);
const fileTime = parseTimeString(fileConfig.runTime);
const hour = toInt(env.REPORT_TIME_HOUR);
const minute = toInt(env.REPORT_TIME_MINUTE);

const schedule =
  envTime ||
  (hour !== null && minute !== null
    ? parseTimeString(`${hour}:${String(minute).padStart(2, "0")}`)
    : null) ||
  fileTime;

if (!schedule) {
  throw new Error(
    "Missing report time. Set REPORT_TIME (HH:mm) or REPORT_TIME_HOUR/REPORT_TIME_MINUTE.",
  );
}

// Use explicit timezone if set, otherwise fall back to system timezone.
const timezone =
  validateTimezone(env.REPORT_TIMEZONE || fileConfig.timeZone) ||
  Intl.DateTimeFormat().resolvedOptions().timeZone ||
  "UTC";

// Email credentials and recipients are required for production runs.
const emailUser = env.EMAIL_USER || fileConfig.email?.user;
const emailPass = env.EMAIL_PASS || fileConfig.email?.pass;
const recipients = parseRecipients(
  env.RECIPIENTS,
  fileConfig.email?.recipients,
);

if (!emailUser) throw new Error("EMAIL_USER is required.");
if (!emailPass) throw new Error("EMAIL_PASS is required.");
if (!recipients.length) throw new Error("RECIPIENTS is required.");

const logsDir =
  env.LOGS_DIR || fileConfig.logsDirectory || fileConfig.logsDir || "logs";
const outputDir =
  env.OUTPUT_DIR ||
  fileConfig.outputDirectory ||
  fileConfig.outputDir ||
  "output";

const statePath =
  env.STATE_PATH || fileConfig.statePath || path.join(outputDir, "state.json");

const reportWindowHours =
  toInt(env.REPORT_WINDOW_HOURS) ?? fileConfig.reportWindowHours ?? 24;

const checkIntervalMs = Math.max(
  1000,
  toInt(env.SCHEDULE_CHECK_MS) ?? fileConfig.scheduleCheckMs ?? 5000,
);

const emailRetries = Math.max(
  0,
  toInt(env.EMAIL_RETRIES) ?? fileConfig.emailRetries ?? 2,
);

const emailRetryDelayMs = Math.max(
  250,
  toInt(env.EMAIL_RETRY_DELAY_MS) ?? fileConfig.emailRetryDelayMs ?? 1000,
);

const smtpPort = toInt(env.SMTP_PORT) ?? fileConfig.smtpPort ?? null;
const smtpSecure =
  toBoolean(env.SMTP_SECURE) ?? (smtpPort ? smtpPort === 465 : null) ?? false;

module.exports = {
  email: {
    user: emailUser,
    pass: emailPass,
    from: env.EMAIL_FROM || fileConfig.email?.from || emailUser,
    recipients,
    service: env.EMAIL_SERVICE || fileConfig.email?.service || "gmail",
    smtp: {
      host: env.SMTP_HOST || fileConfig.smtpHost || null,
      port: smtpPort,
      secure: smtpSecure,
    },
    retries: emailRetries,
    retryDelayMs: emailRetryDelayMs,
  },
  schedule: {
    hour: schedule.hour,
    minute: schedule.minute,
    time: schedule.time,
    timezone,
    checkIntervalMs,
  },
  paths: {
    logs: logsDir,
    output: outputDir,
    state: statePath,
  },
  report: {
    windowMs: reportWindowHours * 60 * 60 * 1000,
  },
};
