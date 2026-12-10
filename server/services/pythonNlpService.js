import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import { env, redactSensitiveText } from "../config/env.js";
import { logger } from "../utils/logger.js";
import {
  computeBaselineTfIdfRelevance,
  computeTfIdfCosineSimilarity,
} from "./nlpMetricsService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const NLP_SCRIPT_PATH = path.resolve(__dirname, "../nlp/nlp_pipeline.py");

const WORKER_STATE_KEY = Symbol.for("resumeiq.pythonNlpWorkerState");
const workerState =
  globalThis[WORKER_STATE_KEY] ||
  (globalThis[WORKER_STATE_KEY] = {
    proc: null,
    stdoutBuffer: "",
    nextReqId: 1,
    pendingRequests: new Map(),
    exitHookRegistered: false,
  });

export function shutdownNlpWorker() {
  if (workerState.proc && !workerState.proc.killed) {
    try {
      workerState.proc.kill();
    } catch {
      // Ignore already-closed process errors
    }
  }
  workerState.proc = null;
}

if (!workerState.exitHookRegistered) {
  workerState.exitHookRegistered = true;
  process.once("exit", shutdownNlpWorker);
}

function rejectAllPending(reason) {
  for (const [, entry] of workerState.pendingRequests.entries()) {
    clearTimeout(entry.timer);
    entry.reject(new Error(reason));
  }
  workerState.pendingRequests.clear();
}

function getOrStartWorker() {
  if (workerState.proc && !workerState.proc.killed) {
    return workerState.proc;
  }

  workerState.stdoutBuffer = "";
  const proc = spawn("python", [NLP_SCRIPT_PATH, "--worker"], {
    stdio: ["pipe", "pipe", "pipe"],
    windowsHide: true,
  });

  proc.unref();
  proc.stdin?.unref?.();
  proc.stdout?.unref?.();
  proc.stderr?.unref?.();

  proc.stdout.on("data", (chunk) => {
    workerState.stdoutBuffer += chunk.toString();
    let newlineIdx;
    while ((newlineIdx = workerState.stdoutBuffer.indexOf("\n")) !== -1) {
      const line = workerState.stdoutBuffer.slice(0, newlineIdx).trim();
      workerState.stdoutBuffer = workerState.stdoutBuffer.slice(newlineIdx + 1);
      if (!line) continue;

      try {
        const parsed = JSON.parse(line);
        const entry = workerState.pendingRequests.get(parsed._reqId);
        if (entry) {
          workerState.pendingRequests.delete(parsed._reqId);
          clearTimeout(entry.timer);
          if (parsed._error) {
            entry.reject(new Error(parsed._error));
          } else {
            entry.resolve(parsed);
          }
        }
      } catch {
        // Ignore non-JSON stdout
      }
    }
  });

  proc.on("error", (err) => {
    workerState.proc = null;
    rejectAllPending(`Python worker error: ${err.message}`);
  });

  proc.on("close", (code) => {
    workerState.proc = null;
    rejectAllPending(`Python worker closed with code ${code}`);
  });

  workerState.proc = proc;
  return proc;
}

function sendToWorker(payload, timeoutMs = 90000) {
  return new Promise((resolve, reject) => {
    const proc = getOrStartWorker();
    const reqId = workerState.nextReqId++;

    const timer = setTimeout(() => {
      workerState.pendingRequests.delete(reqId);
      reject(new Error("Python NLP pipeline timed out"));
    }, timeoutMs);

    workerState.pendingRequests.set(reqId, { resolve, reject, timer });
    proc.stdin.write(JSON.stringify({ ...payload, _reqId: reqId }) + "\n");
  });
}

/**
 * Executes the real Python NLP pipeline (spaCy, NLTK, Scikit-learn TF-IDF + Cosine, Sentence Transformers)
 * on actual resume text (and optional job description), falling back to Node.js TF-IDF if Python fails.
 */
export async function executeNlpPipeline({
  mode = "analyze",
  resumeText = "",
  jobDescription = "",
  resumeSkills = "",
  jdSkills = "",
} = {}) {
  try {
    const pyResult = await sendToWorker({
      mode,
      resumeText,
      jobDescription,
      resumeSkills,
      jdSkills,
    });
    return {
      spacy: pyResult.spacy || { active: false, reason: "Missing output", entities: [] },
      nltk: pyResult.nltk || { active: false, reason: "Missing output", tokenCount: 0 },
      tfidf: pyResult.tfidf || {
        active: false,
        reason: "Missing output",
        cosineSimilarity: 0,
        skillsCosineSimilarity: 0,
        topResumeTerms: [],
        topJdTerms: [],
        topSharedTerms: [],
        missingJdTerms: [],
        explanation: "",
      },
      semantic: pyResult.semantic || {
        active: false,
        reason: "Missing output",
        semanticSimilarity: null,
        fallback: "tf-idf",
      },
      workerError: null,
    };
  } catch (error) {
    logger.warn("Python NLP runner failed; falling back to Node.js TF-IDF", {
      reason: error.message,
    });

    const nodeTfidf = jobDescription
      ? computeTfIdfCosineSimilarity(resumeText, jobDescription)
      : computeBaselineTfIdfRelevance(resumeText);

    return {
      spacy: {
        active: false,
        status: "Error",
        reason: `Python worker failed: ${error.message}`,
        entities: [],
        organizations: [],
        locations: [],
        dates: [],
      },
      nltk: {
        active: false,
        status: "Error",
        reason: `Python worker failed: ${error.message}`,
        tokenCount: 0,
        uniqueTokenCount: 0,
        sampleTokens: [],
      },
      tfidf: {
        active: true,
        engine: "Node.js TF-IDF fallback",
        cosineSimilarity: nodeTfidf.cosineSimilarity,
        skillsCosineSimilarity: 0,
        topResumeTerms: nodeTfidf.topTargetTerms || [],
        topJdTerms: [],
        topSharedTerms: nodeTfidf.topSharedTerms || [],
        missingJdTerms: [],
        explanation: "Calculated via Node.js TF-IDF fallback because Python worker was unavailable.",
      },
      semantic: {
        active: false,
        reason: `Python worker failed: ${error.message}`,
        semanticSimilarity: null,
        fallback: "tf-idf",
      },
      workerError: error.message,
    };
  }
}

/**
 * Verifies live Gemini API connectivity with explicit status (`Active`, `Not Configured`, or `Error`).
 */
export async function probeGeminiConnection() {
  const apiKey = process.env.GEMINI_API_KEY || env.geminiApiKey;
  if (!apiKey || apiKey.trim().length < 10 || apiKey.includes("your_gemini_api_key")) {
    return {
      connected: false,
      status: "Not Configured",
      reason: "Gemini API key is not configured",
    };
  }

  const model = process.env.GEMINI_MODEL || env.geminiModel || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(endpoint, {
      headers: { "x-goog-api-key": apiKey.trim() },
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        connected: false,
        status: "Error",
        reason: `Gemini API returned HTTP ${res.status}`,
      };
    }
    return { connected: true, status: "Active", model };
  } catch (error) {
    return {
      connected: false,
      status: "Error",
      reason: redactSensitiveText(error.message),
    };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Formats live runtime probes for NLP & AI components without exposing secrets.
 */
export function formatEngineDiagnostics({ nlpProbe, geminiProbe, latestResume }) {
  let pdfExtraction;
  if (!latestResume) {
    pdfExtraction = {
      status: "Failure",
      hasExecuted: false,
      detail: "No uploaded PDF/DOCX resume tested yet",
    };
  } else if (
    latestResume.extractionStatus === "Success" &&
    (latestResume.extractedText || "").trim().length >= 30
  ) {
    pdfExtraction = {
      status: "Success",
      hasExecuted: true,
      detail: `${latestResume.originalFilename} (${latestResume.extractionEngine || latestResume.fileType})`,
    };
  } else {
    pdfExtraction = {
      status: "Failure",
      hasExecuted: true,
      detail: "Latest extraction yielded insufficient text",
    };
  }

  return {
    checkedAt: new Date().toISOString(),
    pdfTextExtraction: pdfExtraction,
    spacy: {
      active: Boolean(nlpProbe.spacy?.active),
      label: nlpProbe.spacy?.active
        ? "Active"
        : nlpProbe.spacy?.status === "Error"
        ? "Error"
        : "Inactive",
      detail: nlpProbe.spacy?.active
        ? `Model ${nlpProbe.spacy.model} loaded`
        : nlpProbe.spacy?.reason || "Not installed",
    },
    nltk: {
      active: Boolean(nlpProbe.nltk?.active),
      label: nlpProbe.nltk?.active
        ? "Active"
        : nlpProbe.nltk?.status === "Error"
        ? "Error"
        : "Inactive",
      detail: nlpProbe.nltk?.active
        ? "Tokenization, stopwords & lemmatizer"
        : nlpProbe.nltk?.reason || "Not installed",
    },
    tfidf: {
      active: Boolean(nlpProbe.tfidf?.active),
      label: nlpProbe.tfidf?.active ? "Active" : "Inactive",
      detail: nlpProbe.tfidf?.active
        ? nlpProbe.tfidf.engine
        : nlpProbe.tfidf?.reason || "Unavailable",
    },
    cosineSimilarity: {
      active: Boolean(nlpProbe.tfidf?.active),
      label: nlpProbe.tfidf?.active ? "Active" : "Inactive",
      detail: nlpProbe.tfidf?.active
        ? `${nlpProbe.tfidf.engine} cosine_similarity`
        : nlpProbe.tfidf?.reason || "Unavailable",
    },
    semanticMatching: {
      active: Boolean(nlpProbe.semantic?.active),
      label: nlpProbe.semantic?.active ? "Active" : "Inactive",
      detail: nlpProbe.semantic?.active
        ? nlpProbe.semantic.model
        : `${nlpProbe.semantic?.reason || "Not installed"} (fallback: TF-IDF)`,
    },
    geminiApi: {
      connected: Boolean(geminiProbe.connected),
      status: geminiProbe.status || (geminiProbe.connected ? "Active" : "Not Configured"),
      label: geminiProbe.connected
        ? "Connected"
        : geminiProbe.status === "Error"
        ? "Error"
        : "Disconnected",
      detail: geminiProbe.connected
        ? geminiProbe.model
        : geminiProbe.reason || "Not configured",
    },
  };
}
