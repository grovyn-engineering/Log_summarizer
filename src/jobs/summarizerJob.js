const path = require("path");

const scanLogs = require("../services/logScanner");
const parseLine = require("../services/logParser");
const aggregate = require("../services/aggregator");
const generateHTML = require("../services/reportGenerator");
const sendMail = require("../services/mailService");

const {
  readLines,
  writeFile,
  ensureDir,
  resolvePath,
} = require("../utils/fileUtils");
const logger = require("../utils/logger");
const config = require("../config/config");
const { isWithinWindow } = require("../utils/dateUtils");

async function runJob() {
  try {
    logger.info("Starting log summarizer job");

    // Scan recent log files, then stream and parse line by line.
    const files = scanLogs();
    const events = [];

    for (const filePath of files) {
      const source = path.basename(filePath);
      for await (const line of readLines(filePath)) {
        const parsed = parseLine(line, source);
        if (!parsed) continue;
        // Filter to the configured report window based on the log timestamp.
        if (!isWithinWindow(parsed.timestamp, config.report.windowMs)) continue;
        events.push(parsed);
      }
    }

    const { summary, perFile, severity } = aggregate(events);

    const html = generateHTML(summary, events, perFile, severity);

    const filename = `report-${Date.now()}.html`;
    const outputDir = resolvePath(config.paths.output);
    // Ensure output directory exists before writing.
    ensureDir(outputDir);
    const outputPath = path.join(outputDir, filename);

    writeFile(outputPath, html);

    const subject = `Daily Log Report - ${summary.ERROR} Errors Detected`;

    // Email the report after it is written locally.
    await sendMail(subject, html);

    logger.info("Report generated and email sent");
  } catch (err) {
    logger.error("Job failed", err);
  }
}

module.exports = runJob;

if (require.main === module) {
  runJob();
}
