/**
 * Curated catalog of technical skills, soft skills, action verbs, and domain recommendations
 * shared across resume parsing, rule-based scoring, and job description matching.
 */
export const TECHNICAL_SKILLS_CATALOG = [
  // Languages
  "JavaScript",
  "TypeScript",
  "Python",
  "Java",
  "C",
  "C++",
  "C#",
  "Go",
  "Rust",
  "Ruby",
  "PHP",
  "Swift",
  "Kotlin",
  "Scala",
  "SQL",
  "Bash",
  "Shell",
  "R",
  "MATLAB",

  // Frontend
  "React",
  "Next.js",
  "Vue.js",
  "Angular",
  "Svelte",
  "HTML",
  "HTML5",
  "CSS",
  "CSS3",
  "Tailwind CSS",
  "Bootstrap",
  "Redux",
  "Zustand",
  "Vite",
  "Webpack",
  "Material UI",

  // Backend & APIs
  "Node.js",
  "Express.js",
  "Express",
  "NestJS",
  "Django",
  "Flask",
  "FastAPI",
  "Spring Boot",
  "Spring",
  "ASP.NET",
  ".NET",
  "GraphQL",
  "REST API",
  "WebSockets",
  "Socket.io",
  "Microservices",

  // Databases & Caching
  "MongoDB",
  "Mongoose",
  "PostgreSQL",
  "MySQL",
  "SQLite",
  "Redis",
  "Firebase",
  "Supabase",
  "DynamoDB",
  "Oracle",
  "Prisma",

  // Cloud, DevOps & Testing
  "AWS",
  "Azure",
  "Google Cloud",
  "GCP",
  "Docker",
  "Kubernetes",
  "CI/CD",
  "GitHub Actions",
  "Jenkins",
  "Terraform",
  "Linux",
  "Nginx",
  "Git",
  "GitHub",
  "Jest",
  "Vitest",
  "Cypress",
  "Playwright",
  "PyTest",
  "JUnit",
  "Postman",

  // Data Science & AI/ML
  "Machine Learning",
  "Deep Learning",
  "TensorFlow",
  "PyTorch",
  "Scikit-learn",
  "Pandas",
  "NumPy",
  "NLP",
  "LangChain",
  "OpenAI",
  "Gemini",
  "Data Structures",
  "Algorithms",
  "System Design",
  "OOP",
];

/**
 * Aliases mapped to canonical skill names for accurate matching.
 */
export const SKILL_ALIASES = {
  js: "JavaScript",
  ts: "TypeScript",
  reactjs: "React",
  "react.js": "React",
  nextjs: "Next.js",
  vuejs: "Vue.js",
  nodejs: "Node.js",
  "node js": "Node.js",
  expressjs: "Express.js",
  tailwind: "Tailwind CSS",
  tailwindcss: "Tailwind CSS",
  postgres: "PostgreSQL",
  mongo: "MongoDB",
  k8s: "Kubernetes",
  "ci cd": "CI/CD",
  "rest apis": "REST API",
  restful: "REST API",
  "restful api": "REST API",
  "restful apis": "REST API",
  ml: "Machine Learning",
  dl: "Deep Learning",
  dsa: "Data Structures",
  "object oriented programming": "OOP",
  "amazon web services": "AWS",
};

export const SOFT_SKILLS_CATALOG = [
  "Communication",
  "Leadership",
  "Teamwork",
  "Collaboration",
  "Problem Solving",
  "Analytical Thinking",
  "Time Management",
  "Adaptability",
  "Critical Thinking",
  "Mentoring",
  "Agile",
  "Scrum",
  "Ownership",
  "Presentation",
  "Project Management",
];

export const ACTION_VERBS = [
  "architected",
  "automated",
  "built",
  "collaborated",
  "created",
  "decreased",
  "delivered",
  "deployed",
  "designed",
  "developed",
  "engineered",
  "enhanced",
  "established",
  "executed",
  "improved",
  "implemented",
  "increased",
  "integrated",
  "launched",
  "led",
  "maintained",
  "migrated",
  "optimized",
  "orchestrated",
  "reduced",
  "refactored",
  "researched",
  "resolved",
  "scaled",
  "spearheaded",
  "streamlined",
  "tested",
];

export const CORE_ENGINEERING_RECOMMENDATIONS = [
  "TypeScript",
  "Docker",
  "Git",
  "CI/CD",
  "REST API",
  "SQL",
  "PostgreSQL",
  "Jest",
  "AWS",
  "System Design",
];

export const SKILL_DOMAINS = {
  languages: ["JavaScript", "TypeScript", "Python", "Java", "C", "C++", "C#", "Go", "Rust", "SQL"],
  frontend: ["React", "Next.js", "Vue.js", "Angular", "Svelte", "HTML5", "CSS3", "Tailwind CSS", "Redux", "Vite"],
  backend: ["Node.js", "Express.js", "NestJS", "Django", "Flask", "FastAPI", "Spring Boot", "GraphQL", "REST API", "Microservices"],
  databases: ["MongoDB", "PostgreSQL", "MySQL", "SQLite", "Redis", "Firebase", "Supabase", "DynamoDB", "Prisma"],
  cloudDevopsTesting: ["AWS", "Azure", "Google Cloud", "GCP", "Docker", "Kubernetes", "CI/CD", "GitHub Actions", "Git", "Jest", "Vitest", "Cypress", "Playwright", "PyTest"],
};

export function countCoveredSkillDomains(technicalSkills = []) {
  const lowerSet = new Set(technicalSkills.map((s) => s.toLowerCase()));
  let covered = 0;
  for (const domainSkills of Object.values(SKILL_DOMAINS)) {
    if (domainSkills.some((s) => lowerSet.has(s.toLowerCase()))) {
      covered += 1;
    }
  }
  return covered;
}

export const SKILL_LEARNING_GUIDE = {
  TypeScript: {
    priority: "High",
    reason: "Strongly preferred for modern React and Node.js production codebases.",
    learningTopics: ["Strict typing & interfaces", "Generics & utility types", "Typing Express/React APIs"],
    actionStep: "Migrate one existing JavaScript project to TypeScript with strict mode enabled.",
  },
  Docker: {
    priority: "High",
    reason: "Standardizes local environments and deployment workflows across engineering teams.",
    learningTopics: ["Multi-stage Dockerfiles", "Docker Compose for API + DB", "Container image optimization"],
    actionStep: "Containerize a full-stack project with a Dockerfile and docker-compose.yml.",
  },
  "CI/CD": {
    priority: "Medium",
    reason: "Demonstrates automated testing and reliable release engineering practices.",
    learningTopics: ["GitHub Actions workflows", "Automated test & lint gates", "Build & deploy pipelines"],
    actionStep: "Add a GitHub Actions workflow that runs tests and production builds on every push.",
  },
  Jest: {
    priority: "High",
    reason: "Automated unit and integration testing separates production-ready engineers from beginners.",
    learningTopics: ["Unit vs integration testing", "Mocking external APIs", "Supertest endpoint assertions"],
    actionStep: "Add 10+ automated tests covering core API routes and edge cases in your flagship project.",
  },
  AWS: {
    priority: "Medium",
    reason: "Cloud fundamentals are frequently screened in backend and full-stack placement interviews.",
    learningTopics: ["EC2 / App Runner / Lambda", "S3 object storage & IAM", "Managed databases & VPC basics"],
    actionStep: "Deploy one backend service or static asset pipeline using AWS free-tier services.",
  },
  PostgreSQL: {
    priority: "Medium",
    reason: "Relational schema modeling and SQL indexing complement NoSQL experience well.",
    learningTopics: ["Joins & relational normalization", "Query indexing & EXPLAIN", "Transactions & migrations"],
    actionStep: "Build a schema with foreign keys and indexed queries in PostgreSQL.",
  },
  SQL: {
    priority: "High",
    reason: "Core querying fluency is tested in nearly every software and data engineering interview.",
    learningTopics: ["JOINs & GROUP BY aggregations", "Window functions", "Subqueries & CTEs"],
    actionStep: "Solve 20 intermediate SQL problems and document schema design in a project README.",
  },
  "System Design": {
    priority: "Medium",
    reason: "Architecture awareness helps explain scalability, caching, and API trade-offs.",
    learningTopics: ["Caching & rate limiting", "Database indexing & sharding", "Load balancing & queues"],
    actionStep: "Write an architecture diagram and trade-off section in your top project repository.",
  },
  Git: {
    priority: "High",
    reason: "Version control workflows are baseline expectations across all software roles.",
    learningTopics: ["Feature branching & PRs", "Rebasing vs merging", "Resolving merge conflicts"],
    actionStep: "Highlight collaborative Git/PR workflow in your internship or open-source bullets.",
  },
  "REST API": {
    priority: "High",
    reason: "Clear API design with validation, pagination, and error handling is core backend craft.",
    learningTopics: ["HTTP status codes & idempotency", "Input validation & auth middleware", "Rate limiting & pagination"],
    actionStep: "Document your REST endpoints with request/response contracts and error codes.",
  },
};

export function buildSkillGapRoadmap(missingSkills = []) {
  return missingSkills.slice(0, 6).map((skill) => {
    const guide = SKILL_LEARNING_GUIDE[skill];
    if (guide) {
      return {
        skill,
        priority: guide.priority,
        reason: guide.reason,
        learningTopics: guide.learningTopics,
        actionStep: guide.actionStep,
      };
    }
    return {
      skill,
      priority: "Medium",
      reason: `Frequently expected alongside your core stack for target technical roles.`,
      learningTopics: [`${skill} core fundamentals`, `${skill} production best practices`, `Hands-on ${skill} integration`],
      actionStep: `Build and document a small real-world feature demonstrating ${skill} on GitHub.`,
    };
  });
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Extracts canonical technical skills present in text using boundary-aware matching
 * (safe for C++, C#, .NET, Node.js, etc.).
 */
export function extractCanonicalSkills(text) {
  if (!text) return [];
  const normalized = text;
  const found = new Set();

  for (const skill of TECHNICAL_SKILLS_CATALOG) {
    const escaped = escapeRegex(skill);
    // Use non-alphanumeric boundary checks so C++, C#, .NET, Next.js match reliably
    const pattern = new RegExp(`(^|[^a-zA-Z0-9])${escaped}(?=$|[^a-zA-Z0-9])`, "i");
    if (pattern.test(normalized)) {
      found.add(skill);
    }
  }

  for (const [alias, canonical] of Object.entries(SKILL_ALIASES)) {
    const escaped = escapeRegex(alias);
    const pattern = new RegExp(`(^|[^a-zA-Z0-9])${escaped}(?=$|[^a-zA-Z0-9])`, "i");
    if (pattern.test(normalized)) {
      found.add(canonical);
    }
  }

  // Deduplicate Express vs Express.js if Express.js is present
  if (found.has("Express.js") && found.has("Express")) {
    found.delete("Express");
  }
  if (found.has("HTML5") && found.has("HTML")) {
    found.delete("HTML");
  }
  if (found.has("CSS3") && found.has("CSS")) {
    found.delete("CSS");
  }

  return Array.from(found);
}

export function extractSoftSkills(text) {
  if (!text) return [];
  const found = [];
  for (const skill of SOFT_SKILLS_CATALOG) {
    const pattern = new RegExp(`(^|[^a-zA-Z0-9])${escapeRegex(skill)}(?=$|[^a-zA-Z0-9])`, "i");
    if (pattern.test(text)) {
      found.push(skill);
    }
  }
  return found;
}
