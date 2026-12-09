import { redactSensitiveText } from "../config/env.js";

/**
 * PII- and secret-safe lightweight logger.
 * Never pass raw resume text, passwords, tokens, or connection URIs to logs.
 */
function formatLog(level, message, meta = null) {
  const timestamp = new Date().toISOString();
  const safeMessage = redactSensitiveText(message);
  const base = `[${timestamp}] [${level.toUpperCase()}] ${safeMessage}`;
  if (meta && Object.keys(meta).length > 0) {
    return `${base} ${redactSensitiveText(JSON.stringify(meta))}`;
  }
  return base;
}

export const logger = {
  info(message, meta) {
    console.log(formatLog("info", message, meta));
  },
  warn(message, meta) {
    console.warn(formatLog("warn", message, meta));
  },
  error(message, meta) {
    console.error(formatLog("error", message, meta));
  },
};
