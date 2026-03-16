// Simple weighted score for quick health classification.
function calculateSeverity(summary) {
  const score = summary.ERROR * 5 + summary.WARNING * 3 + summary.INFO * 1;

  let status = "Healthy";

  if (score > 50) status = "Critical";
  else if (score > 20) status = "Warning";

  return { score, status };
}

// Aggregate totals and per-file counts for reporting.
function aggregate(events) {
  const summary = {
    ERROR: 0,
    WARNING: 0,
    INFO: 0,
    SUCCESS: 0,
  };

  const perFile = {};

  events.forEach((event) => {
    if (!summary.hasOwnProperty(event.level)) return;

    summary[event.level]++;

    if (!perFile[event.source]) {
      perFile[event.source] = {
        ERROR: 0,
        WARNING: 0,
        INFO: 0,
        SUCCESS: 0,
      };
    }

    perFile[event.source][event.level]++;
  });

  const severity = calculateSeverity(summary);

  return {
    summary,
    perFile,
    severity,
  };
}

module.exports = aggregate;
