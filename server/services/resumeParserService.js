import { extractCanonicalSkills } from "../config/skillsCatalog.js";

const SECTION_PATTERNS = [
  { key: "summary", regex: /^(summary|professional summary|profile|objective|about me)\s*:?$/i },
  { key: "skills", regex: /^(skills|technical skills|core competencies|technologies|tech stack)\s*:?$/i },
  { key: "education", regex: /^(education|academic background|academics|qualifications)\s*:?$/i },
  { key: "experience", regex: /^(experience|work experience|professional experience|employment|career history)\s*:?$/i },
  { key: "internships", regex: /^(internships?|industrial training)\s*:?$/i },
  { key: "projects", regex: /^(projects|personal projects|academic projects|key projects)\s*:?$/i },
  { key: "certifications", regex: /^(certifications?|licenses?|courses)\s*:?$/i },
  { key: "achievements", regex: /^(achievements?|awards?|honors?|accomplishments?)\s*:?$/i },
];

function detectSectionHeading(line) {
  const cleaned = line.replace(/[:\-–—|]+$/, "").trim();
  if (!cleaned || cleaned.length > 48) return null;
  for (const section of SECTION_PATTERNS) {
    if (section.regex.test(cleaned)) {
      return section.key;
    }
  }
  return null;
}

function cleanEntryLines(lines) {
  return lines
    .map((l) => l.replace(/^[•●▪▫◦\-*]+\s*/, "").trim())
    .filter((l) => l.length > 2)
    .slice(0, 20);
}

/**
 * Parses extracted plain-text resume content into structured sections matching the Resume schema.
 */
export function parseResumeText(extractedText) {
  const rawLines = (extractedText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // Contact details
  const emailMatch = extractedText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = extractedText.match(
    /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/
  );

  // Heuristic for full name: first short line at the top that isn't contact info or heading
  let fullName = null;
  for (const line of rawLines.slice(0, 6)) {
    if (
      !line.includes("@") &&
      !/https?:\/\//i.test(line) &&
      !/linkedin|github/i.test(line) &&
      !/\d{4,}/.test(line) &&
      !detectSectionHeading(line) &&
      line.split(/\s+/).length <= 5 &&
      line.length >= 3 &&
      line.length <= 60
    ) {
      fullName = line.replace(/[^a-zA-Z\s.'-]/g, "").trim() || null;
      if (fullName) break;
    }
  }

  // Group lines by detected section heading
  const sections = {
    summary: [],
    skills: [],
    education: [],
    experience: [],
    internships: [],
    projects: [],
    certifications: [],
    achievements: [],
  };

  let currentSection = null;
  for (const line of rawLines) {
    const heading = detectSectionHeading(line);
    if (heading) {
      currentSection = heading;
      continue;
    }
    if (currentSection) {
      sections[currentSection].push(line);
    }
  }

  // Extract technical skills from entire text plus comma-separated tokens in skills section
  const catalogSkills = extractCanonicalSkills(extractedText);
  const skillSet = new Set(catalogSkills);

  if (sections.skills.length > 0) {
    const skillsText = sections.skills.join(", ");
    const tokens = skillsText
      .split(/[,|•·/\n]+/)
      .map((t) => t.replace(/^[^:]+:\s*/, "").trim())
      .filter((t) => t.length >= 2 && t.length <= 32);

    for (const token of tokens) {
      const matched = extractCanonicalSkills(token);
      if (matched.length > 0) {
        matched.forEach((m) => skillSet.add(m));
      } else if (skillSet.size < 25 && /^[a-zA-Z0-9.+#\-\s]{2,25}$/.test(token)) {
        // Avoid adding full sentences as skills
        if (token.split(/\s+/).length <= 3) {
          skillSet.add(token);
        }
      }
    }
  }

  // Detect internships embedded in general experience section if dedicated section empty
  const workExperience = cleanEntryLines(sections.experience);
  let internships = cleanEntryLines(sections.internships);
  if (internships.length === 0 && workExperience.length > 0) {
    internships = workExperience.filter((line) => /\bintern(ship)?\b/i.test(line));
  }

  return {
    fullName,
    email: emailMatch ? emailMatch[0] : null,
    phone: phoneMatch ? phoneMatch[0].trim() : null,
    technicalSkills: Array.from(skillSet).slice(0, 40),
    education: cleanEntryLines(sections.education),
    workExperience,
    internships,
    projects: cleanEntryLines(sections.projects),
    certifications: cleanEntryLines(sections.certifications),
    achievements: cleanEntryLines(sections.achievements),
    detectedSections: Object.entries(sections)
      .filter(([, lines]) => lines.length > 0)
      .map(([key]) => key),
  };
}
