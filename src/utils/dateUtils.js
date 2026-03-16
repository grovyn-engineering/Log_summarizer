const MS_PER_HOUR = 60 * 60 * 1000;

exports.last24Hours = () => Date.now() - 24 * MS_PER_HOUR;

// Parse timestamps in the log format into epoch milliseconds.
exports.parseLogTimestamp = (timestamp) => {
  if (!timestamp) return null;
  const normalized = String(timestamp).includes("T")
    ? String(timestamp)
    : String(timestamp).replace(" ", "T");
  const ms = Date.parse(normalized);
  return Number.isNaN(ms) ? null : ms;
};

// Check if a timestamp falls within the recent report window.
exports.isWithinWindow = (timestamp, windowMs) => {
  const ms = exports.parseLogTimestamp(timestamp);
  if (ms === null) return false;
  const threshold = Date.now() - windowMs;
  return ms >= threshold;
};

exports.formatDate = (date) =>
  new Date(date).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
