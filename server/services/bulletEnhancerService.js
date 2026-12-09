import { z } from "zod";
import {
  env,
  buildGeminiGenerationConfig,
  extractGeminiResponseText,
  parseGeminiJson,
} from "../config/env.js";
import { logger } from "../utils/logger.js";

const enhanceResponseSchema = z.object({
  improvedBullet: z.string().min(5),
  tips: z.array(z.string()).default([]),
});

const summaryResponseSchema = z.object({
  summary: z.string().min(20),
});

function isGeminiConfigured() {
  const key = process.env.GEMINI_API_KEY || env.geminiApiKey;
  return Boolean(key && key.trim().length > 10 && !key.includes("your_gemini_api_key"));
}

function deterministicBulletPolish(bullet) {
  let text = (bullet || "").trim().replace(/^[•●▪▫◦\-*]+\s*/, "");
  text = text.replace(/^(I\s+|My\s+role\s+was\s+to\s+|Worked\s+on\s+|Helped\s+with\s+|Responsible\s+for\s+)/i, "");

  if (text.length > 0) {
    text = text.charAt(0).toUpperCase() + text.slice(1);
  }
  if (!/[.!?]$/.test(text)) {
    text = `${text}.`;
  }

  const hasMetric = /\d+%|\d+\+|\$\d+|\d+x\b/i.test(text);
  const tips = [];
  if (!hasMetric) {
    tips.push("Add a concrete metric where accurate (e.g., latency %, users served, or build time saved).");
  }
  tips.push("Start with a strong past-tense action verb (Engineered, Built, Optimized, Automated) followed by the stack and outcome.");

  return {
    improvedBullet: text,
    tips,
    source: "rule-based",
  };
}

function deterministicSummary({ headline = "", skills = [], experienceHighlights = [], projectHighlights = [] }) {
  const roleLabel = headline.trim() || "Software Engineer";
  const topSkills = skills.slice(0, 5);
  const hasExp = experienceHighlights.some((e) => e.trim().length > 0);
  const hasProj = projectHighlights.some((p) => p.trim().length > 0);

  const parts = [];
  parts.push(
    `${roleLabel}${topSkills.length > 0 ? ` specializing in ${topSkills.join(", ")}` : ""}.`
  );
  if (hasExp) {
    parts.push(
      `Hands-on experience delivering production software through ${experienceHighlights[0].trim()}.`
    );
  } else if (hasProj) {
    parts.push(
      `Demonstrated engineering execution building ${projectHighlights[0].trim()}.`
    );
  }
  parts.push(
    "Focused on clean architecture, measurable performance improvements, and reliable collaborative delivery."
  );

  return {
    summary: parts.join(" "),
    source: "rule-based",
  };
}

/**
 * Enhances a resume bullet point using Gemini API when configured, or deterministic cleanup fallback.
 */
export async function enhanceResumeBullet({ bullet, role = "" }) {
  if (!isGeminiConfigured()) {
    return deterministicBulletPolish(bullet);
  }

  const apiKey = (process.env.GEMINI_API_KEY || env.geminiApiKey || "").trim();
  const model = process.env.GEMINI_MODEL || env.geminiModel || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const prompt = `Rewrite this resume bullet point to be concise, ATS-friendly, and action-oriented without inventing fake metrics or tools not mentioned in the input.
${role ? `Target role context: ${role}` : ""}

Return ONLY valid JSON:
{
  "improvedBullet": "string",
  "tips": ["string"]
}

Original bullet:
"${bullet.trim()}"`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: buildGeminiGenerationConfig(model, 0.3),
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API status ${response.status}`);
    }

    const payload = await response.json();
    const rawText = extractGeminiResponseText(payload);
    const parsed = enhanceResponseSchema.parse(parseGeminiJson(rawText));
    return { ...parsed, source: "gemini" };
  } catch (error) {
    logger.warn("Gemini bullet enhancement failed; using deterministic polish", {
      reason: error.message,
    });
    return deterministicBulletPolish(bullet);
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Generates a concise 2-3 sentence ATS-friendly Professional Summary strictly from provided draft facts.
 */
export async function generateResumeSummary(input) {
  if (!isGeminiConfigured()) {
    return deterministicSummary(input);
  }

  const apiKey = (process.env.GEMINI_API_KEY || env.geminiApiKey || "").trim();
  const model = process.env.GEMINI_MODEL || env.geminiModel || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const prompt = `Write a concise, 2-3 sentence professional resume summary (no first-person "I" or "my", no fabricated claims) strictly grounded in these facts:
Target Role: ${input.headline || "Software Engineer"}
Skills: ${(input.skills || []).slice(0, 12).join(", ") || "Not specified"}
Experience: ${(input.experienceHighlights || []).join(" | ") || "None listed"}
Projects: ${(input.projectHighlights || []).join(" | ") || "None listed"}

Return ONLY valid JSON:
{ "summary": "string" }`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: buildGeminiGenerationConfig(model, 0.3),
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API status ${response.status}`);
    }

    const payload = await response.json();
    const rawText = extractGeminiResponseText(payload);
    const parsed = summaryResponseSchema.parse(parseGeminiJson(rawText));
    return { summary: parsed.summary, source: "gemini" };
  } catch (error) {
    logger.warn("Gemini summary generation failed; using deterministic summary", {
      reason: error.message,
    });
    return deterministicSummary(input);
  } finally {
    clearTimeout(timeout);
  }
}
