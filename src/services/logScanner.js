const fs = require("fs");
const path = require("path");
const config = require("../config/config");
const logger = require("../utils/logger");
const { resolvePath } = require("../utils/fileUtils");

function scanLogs() {
  const logsDir = resolvePath(config.paths.logs);

  // Skip gracefully if logs directory does not exist.
  if (!fs.existsSync(logsDir)) {
    logger.warn("Logs directory not found", { logsDir });
    return [];
  }

  const files = fs.readdirSync(logsDir, { withFileTypes: true });

  return files
    .filter((dirent) => dirent.isFile() && dirent.name.endsWith(".log"))
    .filter((dirent) => {
      const fullPath = path.join(logsDir, dirent.name);
      const stats = fs.statSync(fullPath);
      // Quick mtime filter to reduce the number of files to process.
      return stats.mtimeMs > Date.now() - config.report.windowMs;
    })
    .map((dirent) => path.join(logsDir, dirent.name));
}

module.exports = scanLogs;
