// Expected format: "YYYY-MM-DD HH:mm:ss LEVEL Message"
const LOG_REGEX =
  /^\s*(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\s+(ERROR|WARNING|INFO|SUCCESS)\s+(.*)$/;

function parseLine(line, source) {
  if (!line || typeof line !== "string") return null;

  const match = line.match(LOG_REGEX);

  if (!match) return null;

  const [, timestamp, level, message] = match;

  return {
    timestamp: timestamp.trim(),
    level: level.trim(),
    message: message.trim(),
    source,
  };
}

module.exports = parseLine;
