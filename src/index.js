const startScheduler = require("./scheduler/scheduler");
const logger = require("./utils/logger");

// App entry point: start the scheduler loop.
logger.info("Log summarizer started. Scheduler active.");

startScheduler();
