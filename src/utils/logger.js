const LEVELS = ["debug", "info", "warn", "error"];

const currentLevel = (() => {
  const envLevel = process.env.LOG_LEVEL || "info";
  return LEVELS.includes(envLevel) ? envLevel : "info";
})();

// Enforce minimum log level.
function shouldLog(level) {
  return LEVELS.indexOf(level) >= LEVELS.indexOf(currentLevel);
}

// Normalize meta input while preserving error stacks.
function normalizeMeta(meta) {
  if (!meta) return null;
  if (meta instanceof Error) {
    return {
      err: {
        message: meta.message,
        stack: meta.stack,
      },
    };
  }
  if (typeof meta === "object") return meta;
  return { meta };
}

// Structured JSON logger with reserved keys protection.
function log(level, msg, meta) {
  if (!shouldLog(level)) return;

  let message = msg;
  let extra = meta;

  if (msg instanceof Error) {
    message = msg.message;
    extra = msg;
  }

  const entry = {
    level,
    time: new Date().toISOString(),
    msg: String(message),
  };

  const metaObj = normalizeMeta(extra);
  if (metaObj) {
    const { err, ...rest } = metaObj;
    if (err) entry.err = err;

    const restKeys = Object.keys(rest);
    if (restKeys.length) {
      const hasReserved = restKeys.some((key) =>
        ["level", "time", "msg", "err"].includes(key),
      );
      if (hasReserved) {
        entry.meta = rest;
      } else {
        Object.assign(entry, rest);
      }
    }
  }

  let line = "";
  try {
    line = JSON.stringify(entry);
  } catch (err) {
    line = JSON.stringify({
      level,
      time: entry.time,
      msg: entry.msg,
      err: {
        message: "Failed to serialize log meta",
      },
    });
  }

  if (level === "error") {
    console.error(line);
  } else {
    console.log(line);
  }
}

module.exports = {
  debug: (msg, meta) => log("debug", msg, meta),
  info: (msg, meta) => log("info", msg, meta),
  warn: (msg, meta) => log("warn", msg, meta),
  error: (msg, meta) => log("error", msg, meta),
};
