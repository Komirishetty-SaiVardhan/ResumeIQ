import {
  env,
  buildGeminiGenerationConfig,
  extractGeminiResponseText,
  parseGeminiJson,
} from "../config/env.js";
import { extractCanonicalSkills } from "../config/skillsCatalog.js";
import { logger } from "../utils/logger.js";
import { resumeDraftSchema } from "../validators/builderValidator.js";
import { parseResumeText } from "./resumeParserService.js";
import { generateResumeSummary } from "./bulletEnhancerService.js";

function isGeminiConfigured() {
  const key = process.env.GEMINI_API_KEY || env.geminiApiKey;
  return Boolean(key && key.trim().length > 10 && !key.includes("your_gemini_api_key"));
}

function splitNonEmptyLines(text) {
  return (text || "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^[•●▪▫◦\-*]+\s*/, "").trim())
    .filter((l) => l.length >= 4);
}

async function deterministicSynthesize({
  baseResume,
  targetRole,
  template,
  extraDetails,
  extraSkills,
  coursework,
  languages,
  customHeading,
  customItems,
  user,
}) {
  const base = baseResume?.parsedData || {};
  const parsedExtra = parseResumeText(extraDetails);

  const githubMatch =
    (baseResume?.extractedText || "").match(/github\.com\/[a-zA-Z0-9_-]+/i)?.[0] ||
    extraDetails.match(/github\.com\/[a-zA-Z0-9_-]+/i)?.[0] ||
    "";
  const linkedinMatch =
    (baseResume?.extractedText || "").match(/linkedin\.com\/in\/[a-zA-Z0-9_-]+/i)?.[0] ||
    extraDetails.match(/linkedin\.com\/in\/[a-zA-Z0-9_-]+/i)?.[0] ||
    "";

  const mergedSkills = Array.from(
    new Set([
      ...(base.technicalSkills || []),
      ...parsedExtra.technicalSkills,
      ...extractCanonicalSkills(extraDetails),
      ...(extraSkills || []),
    ])
  ).slice(0, 45);

  const experience = [];
  if (base.workExperience?.length > 0) {
    experience.push({
      role: "Experience (From Uploaded Resume)",
      company: "",
      duration: "",
      location: "",
      bullets: base.workExperience.slice(0, 6),
    });
  }
  if (parsedExtra.workExperience?.length > 0) {
    experience.push({
      role: "Additional Experience",
      company: "",
      duration: "",
      location: "",
      bullets: parsedExtra.workExperience.slice(0, 6),
    });
  }

  const projects = [];
  if (base.projects?.length > 0) {
    projects.push({
      name: "Core Projects (From Uploaded Resume)",
      techStack: "",
      link: "",
      bullets: base.projects.slice(0, 6),
    });
  }
  if (parsedExtra.projects?.length > 0) {
    projects.push({
      name: "Additional Projects",
      techStack: "",
      link: "",
      bullets: parsedExtra.projects.slice(0, 6),
    });
  }

  // Any unstructured lines in extraDetails not captured by section headings go into a clean Additional Highlights project/leadership block
  const structuredCount =
    parsedExtra.workExperience.length +
    parsedExtra.projects.length +
    parsedExtra.education.length +
    parsedExtra.certifications.length +
    parsedExtra.achievements.length;

  const extraLines = splitNonEmptyLines(extraDetails);
  if (structuredCount === 0 && extraLines.length > 0) {
    const projectLike = extraLines.filter((l) =>
      /\b(built|created|developed|designed|implemented|app|platform|api|project|system|deployed|react|node|python|java)\b/i.test(
        l
      )
    );
    const leadershipLike = extraLines.filter((l) =>
      /\b(lead|president|coordinator|volunteer|club|mentor|organized|hackathon|committee|member)\b/i.test(
        l
      )
    );
    const remaining = extraLines.filter(
      (l) => !projectLike.includes(l) && !leadershipLike.includes(l)
    );

    if (projectLike.length > 0) {
      projects.push({
        name: "Additional Technical Initiatives",
        techStack: extractCanonicalSkills(projectLike.join(" ")).slice(0, 5).join(", "),
        link: "",
        bullets: projectLike.slice(0, 6),
      });
    }

    if (remaining.length > 0 && projectLike.length === 0) {
      projects.push({
        name: "Additional Highlights & Builds",
        techStack: "",
        link: "",
        bullets: remaining.slice(0, 6),
      });
    }
  }

  const leadership = extraLines
    .filter((l) =>
      /\b(lead|president|coordinator|volunteer|club|mentor|organized|hackathon|committee|captain)\b/i.test(
        l
      )
    )
    .slice(0, 5)
    .map((l) => ({
      role: "Leadership / Extracurricular",
      organization: "",
      duration: "",
      description: l,
    }));

  const education = [];
  const eduLines = Array.from(new Set([...(base.education || []), ...(parsedExtra.education || [])]));
  eduLines.slice(0, 3).forEach((line) => {
    education.push({
      degree: line,
      institution: "",
      duration: "",
      grade: "",
    });
  });

  const certifications = Array.from(
    new Set([...(base.certifications || []), ...(parsedExtra.certifications || [])])
  ).slice(0, 10);

  const achievements = Array.from(
    new Set([...(base.achievements || []), ...(parsedExtra.achievements || [])])
  ).slice(0, 10);

  const customSections = [];
  if (customHeading && customItems?.some((i) => i.trim())) {
    customSections.push({
      heading: customHeading.trim(),
      items: customItems.map((i) => i.trim()).filter(Boolean),
    });
  }

  const headline = targetRole || user?.targetRole || "Software Engineer";
  const summaryResult = await generateResumeSummary({
    headline,
    skills: mergedSkills,
    experienceHighlights: experience.map((e) => e.role).filter(Boolean),
    projectHighlights: projects.map((p) => p.name).filter(Boolean),
  });

  return {
    draft: {
      title: `${headline} — Enhanced Draft`,
      template: template || "jake-classic",
      design: {
        accentColor: "navy",
        density: "standard",
        sectionOrder:
          template === "compact-fresher"
            ? [
                "education",
                "skills",
                "projects",
                "experience",
                "coursework",
                "leadership",
                "certifications",
                "achievements",
                "languages",
                "customSections",
                "summary",
              ]
            : [
                "summary",
                "skills",
                "experience",
                "projects",
                "education",
                "coursework",
                "leadership",
                "certifications",
                "achievements",
                "languages",
                "customSections",
              ],
      },
      contact: {
        fullName: parsedExtra.fullName || base.fullName || user?.name || "",
        headline,
        email: parsedExtra.email || base.email || user?.email || "",
        phone: parsedExtra.phone || base.phone || "",
        location: "",
        linkedin: linkedinMatch,
        github: githubMatch,
        portfolio: "",
      },
      summary: summaryResult.summary,
      skills: mergedSkills,
      experience: experience.length > 0 ? experience : [],
      projects: projects.length > 0 ? projects : [],
      education: education.length > 0 ? education : [],
      certifications,
      achievements,
      coursework: (coursework || []).filter(Boolean),
      languages: (languages || []).filter(Boolean),
      leadership,
      customSections,
    },
    source: "rule-based",
  };
}

/**
 * Synthesizes a structured ResumeDraft from optional uploaded resume + user's extra details.
 */
export async function synthesizeDraftFromExtraDetails(params) {
  const {
    baseResume,
    targetRole,
    template,
    extraDetails,
    extraSkills,
    coursework,
    languages,
    customHeading,
    customItems,
    user,
  } = params;

  if (!isGeminiConfigured()) {
    return deterministicSynthesize(params);
  }

  const apiKey = (process.env.GEMINI_API_KEY || env.geminiApiKey || "").trim();
  const model = process.env.GEMINI_MODEL || env.geminiModel || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const prompt = `You are a professional technical resume architect.
Build a clean, structured resume JSON combining the optional uploaded resume text AND the user's extra details.
STRICT RULE: Only use facts, projects, skills, roles, and metrics present in the provided inputs. Never fabricate companies, degrees, internships, or fake metrics. If the user has NO work experience or internships in the inputs, return "experience": [] (an empty array).

Target Role: ${targetRole || user?.targetRole || "Software Engineer"}
Template: ${template || "jake-classic"}
Extra Skills Requested: ${(extraSkills || []).join(", ") || "None"}
Relevant Coursework: ${(coursework || []).join(", ") || "None"}
Languages: ${(languages || []).join(", ") || "None"}
Custom Section (${customHeading || "None"}): ${(customItems || []).join(" | ") || "None"}

UPLOADED RESUME TEXT (optional):
"""
${(baseResume?.extractedText || "None provided — build strictly from extra details below.").slice(0, 8000)}
"""

USER EXTRA DETAILS:
"""
${extraDetails.slice(0, 8000)}
"""

Return ONLY valid JSON matching this schema:
{
  "title": "string",
  "template": "${template || "jake-classic"}",
  "contact": {
    "fullName": "string",
    "headline": "string",
    "email": "string",
    "phone": "string",
    "location": "string",
    "linkedin": "string",
    "github": "string",
    "portfolio": "string"
  },
  "summary": "string",
  "skills": ["string"],
  "experience": [{ "role": "string", "company": "string", "duration": "string", "location": "string", "bullets": ["string"] }],
  "projects": [{ "name": "string", "techStack": "string", "link": "string", "bullets": ["string"] }],
  "education": [{ "degree": "string", "institution": "string", "duration": "string", "grade": "string" }],
  "certifications": ["string"],
  "achievements": ["string"],
  "coursework": ["string"],
  "languages": ["string"],
  "leadership": [{ "role": "string", "organization": "string", "duration": "string", "description": "string" }],
  "customSections": [{ "heading": "string", "items": ["string"] }]
}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: buildGeminiGenerationConfig(model, 0.2),
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API status ${response.status}`);
    }

    const payload = await response.json();
    const rawText = extractGeminiResponseText(payload);
    const parsed = resumeDraftSchema.parse(parseGeminiJson(rawText));
    return { draft: parsed, source: "gemini" };
  } catch (error) {
    logger.warn("Gemini draft synthesis failed; falling back to deterministic synthesis", {
      reason: error.message,
    });
    return deterministicSynthesize(params);
  } finally {
    clearTimeout(timeout);
  }
}
