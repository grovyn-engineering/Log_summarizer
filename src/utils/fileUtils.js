const fs = require("fs");
const path = require("path");
const readline = require("readline");

// Stream file lines to avoid loading large logs into memory.
exports.readLines = async function* (filePath) {
  const stream = fs.createReadStream(filePath, { encoding: "utf8" });
  const rl = readline.createInterface({
    input: stream,
    crlfDelay: Infinity,
  });

  try {
    for await (const line of rl) {
      yield line;
    }
  } finally {
    rl.close();
    stream.destroy();
  }
};

exports.writeFile = (filePath, content) => {
  fs.writeFileSync(filePath, content, "utf8");
};

// Create directory tree if missing.
exports.ensureDir = (dirPath) => {
  if (!dirPath) return;
  fs.mkdirSync(dirPath, { recursive: true });
};

// Resolve relative paths against the current working directory.
exports.resolvePath = (...args) => {
  if (!args.length) return process.cwd();
  if (path.isAbsolute(args[0])) return path.join(...args);
  return path.join(process.cwd(), ...args);
};
