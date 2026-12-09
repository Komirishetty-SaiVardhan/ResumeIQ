export const ACTION_VERB_CATEGORIES = [
  {
    category: "Architecture & Engineering",
    verbs: ["Architected", "Engineered", "Designed", "Developed", "Implemented", "Built", "Integrated", "Migrated"],
  },
  {
    category: "Optimization & Scale",
    verbs: ["Optimized", "Accelerated", "Reduced", "Scaled", "Streamlined", "Refactored", "Automated", "Eliminated"],
  },
  {
    category: "Data, Testing & Reliability",
    verbs: ["Validated", "Benchmarked", "Diagnosed", "Instrumented", "Tested", "Secured", "Hardened", "Monitored"],
  },
  {
    category: "Leadership & Delivery",
    verbs: ["Spearheaded", "Collaborated", "Delivered", "Launched", "Mentored", "Coordinated", "Established", "Led"],
  },
];

export const RESUME_PRESETS = {
  "swe-fresher": {
    label: "Campus Fresher — No Experience (Template)",
    title: "Campus Fresher Resume",
    template: "compact-fresher",
    design: {
      accentColor: "navy",
      density: "compact",
      sectionOrder: [
        "education",
        "skills",
        "projects",
        "coursework",
        "leadership",
        "certifications",
        "achievements",
        "languages",
        "summary",
      ],
    },
    contact: {
      fullName: "",
      headline: "Computer Science Undergraduate • Entry-Level Software Developer",
      email: "",
      phone: "",
      location: "",
      github: "",
      linkedin: "",
      portfolio: "",
    },
    summary: "",
    skills: [],
    experience: [],
    projects: [
      {
        name: "[Project Name]",
        techStack: "[Tech Stack, e.g. React, Node.js, PostgreSQL]",
        link: "[github.com/username/repo]",
        bullets: [
          "[Describe what you built, technical architecture choices, and measurable outcome]",
        ],
      },
    ],
    education: [
      {
        degree: "[Degree, e.g. B.Tech in Computer Science]",
        institution: "[University / Institute Name]",
        duration: "[2022 – 2026]",
        grade: "[CGPA / GPA]",
      },
    ],
    coursework: ["Data Structures & Algorithms", "DBMS", "Operating Systems", "Computer Networks"],
    certifications: [],
    achievements: [],
    languages: [],
  },
  "experienced-swe": {
    label: "Software Engineer — With Experience (Template)",
    title: "Software Engineer Resume",
    template: "jake-classic",
    design: {
      accentColor: "violet",
      density: "standard",
      sectionOrder: [
        "summary",
        "skills",
        "experience",
        "projects",
        "education",
        "certifications",
        "achievements",
      ],
    },
    contact: {
      fullName: "",
      headline: "Software Engineer",
      email: "",
      phone: "",
      location: "",
      github: "",
      linkedin: "",
      portfolio: "",
    },
    summary: "",
    skills: [],
    experience: [
      {
        role: "[Role Title]",
        company: "[Company Name]",
        duration: "[Start Date – End Date]",
        location: "[City / Remote]",
        bullets: [
          "[Action verb + system/feature built + measurable impact or scale]",
        ],
      },
    ],
    projects: [
      {
        name: "[Project Name]",
        techStack: "[Tech Stack]",
        link: "[GitHub / Live URL]",
        bullets: [
          "[Describe core engineering contribution and outcome]",
        ],
      },
    ],
    education: [
      {
        degree: "[Degree]",
        institution: "[University Name]",
        duration: "[Graduation Year]",
        grade: "[GPA / CGPA]",
      },
    ],
    certifications: [],
    achievements: [],
  },
};

export function downloadDraftAsText(draft) {
  const c = draft.contact || {};
  const lines = [
    c.fullName || "Your Name",
    c.headline || "",
    [c.email, c.phone, c.location, c.github, c.linkedin, c.portfolio].filter(Boolean).join(" | "),
    "",
  ];

  if (draft.summary) {
    lines.push("SUMMARY", "----------------------------------------", draft.summary, "");
  }
  if (draft.skills?.length > 0) {
    lines.push("TECHNICAL SKILLS", "----------------------------------------", draft.skills.join(", "), "");
  }
  if (draft.experience?.some((e) => e.role || e.company)) {
    lines.push("EXPERIENCE", "----------------------------------------");
    draft.experience.forEach((e) => {
      lines.push(`${e.role}${e.company ? ` — ${e.company}` : ""} (${e.duration || ""})`);
      (e.bullets || []).filter(Boolean).forEach((b) => lines.push(`  • ${b}`));
    });
    lines.push("");
  }
  if (draft.projects?.some((p) => p.name)) {
    lines.push("PROJECTS", "----------------------------------------");
    draft.projects.forEach((p) => {
      lines.push(`${p.name}${p.techStack ? ` | ${p.techStack}` : ""}${p.link ? ` (${p.link})` : ""}`);
      (p.bullets || []).filter(Boolean).forEach((b) => lines.push(`  • ${b}`));
    });
    lines.push("");
  }
  if (draft.education?.some((ed) => ed.degree || ed.institution)) {
    lines.push("EDUCATION", "----------------------------------------");
    draft.education.forEach((ed) => {
      lines.push(`${ed.degree} — ${ed.institution} (${ed.duration || ""}) ${ed.grade || ""}`.trim());
    });
    lines.push("");
  }
  if (draft.certifications?.some(Boolean)) {
    lines.push("CERTIFICATIONS", "----------------------------------------");
    draft.certifications.filter(Boolean).forEach((cert) => lines.push(`  • ${cert}`));
    lines.push("");
  }
  if (draft.achievements?.some(Boolean)) {
    lines.push("ACHIEVEMENTS", "----------------------------------------");
    draft.achievements.filter(Boolean).forEach((ach) => lines.push(`  • ${ach}`));
    lines.push("");
  }
  if (draft.coursework?.some(Boolean)) {
    lines.push("RELEVANT COURSEWORK", "----------------------------------------", draft.coursework.filter(Boolean).join(", "), "");
  }
  if (draft.leadership?.some((l) => l.role || l.description)) {
    lines.push("LEADERSHIP & EXTRACURRICULARS", "----------------------------------------");
    draft.leadership
      .filter((l) => l.role || l.description)
      .forEach((l) => {
        lines.push(`${l.role}${l.organization ? ` — ${l.organization}` : ""} (${l.duration || ""})`);
        if (l.description) lines.push(`  • ${l.description}`);
      });
    lines.push("");
  }
  if (draft.languages?.some(Boolean)) {
    lines.push("LANGUAGES", "----------------------------------------", draft.languages.filter(Boolean).join(", "), "");
  }
  if (draft.customSections?.some((s) => s.heading && s.items?.some(Boolean))) {
    draft.customSections
      .filter((s) => s.heading && s.items?.some(Boolean))
      .forEach((s) => {
        lines.push(s.heading.toUpperCase(), "----------------------------------------");
        s.items.filter(Boolean).forEach((item) => lines.push(`  • ${item}`));
        lines.push("");
      });
  }

  const filename = (draft.title || "resume").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
