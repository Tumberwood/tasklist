type Level = "info" | "warn" | "error" | "debug";

function write(level: Level, scope: string, message: string, meta?: unknown) {
  const line = `[${new Date().toISOString()}] [${level.toUpperCase()}] [${scope}] ${message}`;
  if (meta !== undefined) {
    if (level === "error") console.error(line, meta);
    else if (level === "warn") console.warn(line, meta);
    else console.log(line, meta);
  } else {
    if (level === "error") console.error(line);
    else if (level === "warn") console.warn(line);
    else console.log(line);
  }
}

export const logger = {
  info: (scope: string, message: string, meta?: unknown) => write("info", scope, message, meta),
  warn: (scope: string, message: string, meta?: unknown) => write("warn", scope, message, meta),
  error: (scope: string, message: string, meta?: unknown) => write("error", scope, message, meta),
  debug: (scope: string, message: string, meta?: unknown) => {
    if (process.env.NODE_ENV !== "production") write("debug", scope, message, meta);
  },
};
