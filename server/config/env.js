import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from server directory if present
dotenv.config({ path: path.resolve(__dirname, "../.env") });

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.MONGO_URI || "",
  jwtSecret: process.env.JWT_SECRET || "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB) || 5,
};

/**
 * Builds generationConfig for Gemini REST requests, minimizing thinking latency
 * on Gemini 3 models so structured JSON calls finish well within request timeouts.
 */
export function buildGeminiGenerationConfig(model, temperature = 0.2) {
  const config = {
    temperature,
    maxOutputTokens: 8192,
    responseMimeType: "application/json",
  };
  if (typeof model === "string" && model.startsWith("gemini-3")) {
    config.thinkingConfig = { thinkingLevel: "minimal" };
  }
  return config;
}

/**
 * Extracts non-thought text parts from a Gemini generateContent JSON payload.
 */
export function extractGeminiResponseText(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return "";
  return parts
    .filter((part) => typeof part?.text === "string" && !part.thought)
    .map((part) => part.text)
    .join("")
    .trim();
}

function escapeControlCharsInJsonStrings(input) {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
      } else if (ch === "\\") {
        out += ch;
        escaped = true;
      } else if (ch === "\"") {
        out += ch;
        inString = false;
      } else if (ch === "\n") {
        out += "\\n";
      } else if (ch === "\r") {
        out += "\\r";
      } else if (ch === "\t") {
        out += "\\t";
      } else {
        out += ch;
      }
    } else {
      if (ch === "\"") inString = true;
      out += ch;
    }
  }
  return out;
}

/**
 * Parses Gemini JSON output reliably, stripping code fences and repairing
 * common trailing-comma or unescaped-control-character glitches.
 */
export function parseGeminiJson(rawText) {
  let cleaned = (rawText || "")
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    const repaired = escapeControlCharsInJsonStrings(cleaned).replace(/,\s*([}\]])/g, "$1");
    return JSON.parse(repaired);
  }
}

/**
 * Redacts API keys, database connection credentials, and Bearer tokens from text.
 */
export function redactSensitiveText(text) {
  return String(text ?? "")
    .replace(/(mongodb(?:\+srv)?:\/\/)[^\s@]+@/gi, "$1[REDACTED]@")
    .replace(/([?&]key=)[^&\s]+/gi, "$1[REDACTED]")
    .replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, "[REDACTED_API_KEY]")
    .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, "$1[REDACTED_TOKEN]");
}
