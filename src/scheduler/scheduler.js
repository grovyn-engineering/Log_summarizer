const fs = require("fs");
const path = require("path");

const runSummarizerJob = require("../jobs/summarizerJob");
const config = require("../config/config");
const logger = require("../utils/logger");
const { ensureDir, resolvePath } = require("../utils/fileUtils");

// In-memory guard to avoid overlapping runs in the same process.
let isRunning = false;

// Persisted state prevents duplicate runs across restarts.
function loadState(statePath) {
  try {
    if (!fs.existsSync(statePath)) return {};
    const raw = fs.readFileSync(statePath, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    logger.warn("Failed to read scheduler state", { error: err.message });
    return {};
  }
}

function saveState(statePath, state) {
  try {
    ensureDir(path.dirname(statePath));
    fs.writeFileSync(statePath, JSON.stringify(state, null, 2), "utf8");
  } catch (err) {
    logger.error("Failed to write scheduler state", err);
  }
}

// Convert current time to the configured timezone and extract HH:mm and date.
function getTimeInZone(date, timeZone) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(date).reduce((acc, part) => {
    acc[part.type] = part.value;
    return acc;
  }, {});

  const dateKey = `${parts.year}-${parts.month}-${parts.day}`;
  const time = `${parts.hour}:${parts.minute}`;
  return { dateKey, time };
}

function startScheduler() {
  const statePath = resolvePath(config.paths.state);

  // Log schedule details once at startup.
  logger.info("Scheduler started", {
    scheduleTime: config.schedule.time,
    timezone: config.schedule.timezone,
  });

  setInterval(async () => {
    const { dateKey, time } = getTimeInZone(
      new Date(),
      config.schedule.timezone,
    );

    if (time !== config.schedule.time) return;

    // Avoid duplicate runs if the job is already running or already ran today.
    if (isRunning) {
      logger.warn("Job already running, skipping", { dateKey, time });
      return;
    }

    const state = loadState(statePath);
    if (state.lastRunDate === dateKey) return;

    isRunning = true;
    logger.info("Time matched. Running log summarizer...", { dateKey, time });
    console.log("Current scheduler time:", time);

    try {
      await runSummarizerJob();
      saveState(statePath, {
        lastRunDate: dateKey,
        lastRunAt: new Date().toISOString(),
        lastRunStatus: "success",
      });
      logger.info("Job completed successfully");
    } catch (err) {
      saveState(statePath, {
        lastRunDate: dateKey,
        lastRunAt: new Date().toISOString(),
        lastRunStatus: "failed",
        lastError: err.message,
      });
      logger.error("Job failed", err);
    } finally {
      isRunning = false;
    }
  }, config.schedule.checkIntervalMs);
}

module.exports = startScheduler;
