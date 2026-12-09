export const TEMPLATE_CATALOG = [
  {
    id: "jake-classic",
    name: "Tech Classic",
    tag: "ATS Gold Standard",
    desc: "Centered header, crisp horizontal rules, right-aligned dates.",
  },
  {
    id: "modern-accent",
    name: "Modern Two-Column",
    tag: "Visual + Clean",
    desc: "Sidebar rail for skills & education paired with main career column.",
  },
  {
    id: "executive-serif",
    name: "Executive Serif",
    tag: "Leadership",
    desc: "Authoritative serif typography with double-ruled masthead.",
  },
  {
    id: "minimal-ats",
    name: "Strict ATS Plain",
    tag: "Parser-First",
    desc: "Zero decorative badges; pure high-contrast single column.",
  },
  {
    id: "compact-fresher",
    name: "Campus & Fresher",
    tag: "Placement Ready",
    desc: "Highlights Education, Skills & Projects first for students/freshers.",
  },
];

const ACCENT_MAP = {
  navy: {
    text: "text-[#0B132B]",
    border: "border-[#0B132B]",
    bg: "bg-[#0B132B]",
    softBg: "bg-slate-100 text-[#0B132B]",
  },
  violet: {
    text: "text-[#6D28D9]",
    border: "border-[#6D28D9]",
    bg: "bg-[#6D28D9]",
    softBg: "bg-violet-50 text-[#6D28D9]",
  },
  emerald: {
    text: "text-[#047857]",
    border: "border-[#047857]",
    bg: "bg-[#047857]",
    softBg: "bg-emerald-50 text-[#047857]",
  },
  slate: {
    text: "text-slate-800",
    border: "border-slate-700",
    bg: "bg-slate-800",
    softBg: "bg-slate-100 text-slate-800",
  },
  royal: {
    text: "text-[#1D4ED8]",
    border: "border-[#1D4ED8]",
    bg: "bg-[#1D4ED8]",
    softBg: "bg-blue-50 text-[#1D4ED8]",
  },
};

function normalizeTemplateId(template) {
  if (template === "modern") return "modern-accent";
  if (template === "executive") return "executive-serif";
  if (template === "minimal") return "minimal-ats";
  return template || "jake-classic";
}

export default function ResumePreviewSheet({ draft }) {
  const templateId = normalizeTemplateId(draft.template);
  const accent = ACCENT_MAP[draft.design?.accentColor || "navy"] || ACCENT_MAP.navy;
  const density = draft.design?.density || "standard";
  const contact = draft.contact || {};

  const densityClass =
    density === "compact"
      ? "p-4 sm:p-6 text-[11px] leading-snug"
      : density === "comfortable"
      ? "p-5 sm:p-10 text-[12px] sm:text-[12.5px] leading-relaxed"
      : "p-4 sm:p-8 text-[11.5px] leading-normal";

  const sectionSpacing =
    density === "compact" ? "mb-3.5" : density === "comfortable" ? "mb-6" : "mb-4.5";

  const defaultOrder =
    templateId === "compact-fresher"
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
        ];

  const sectionOrder =
    draft.design?.sectionOrder?.length > 0 ? draft.design.sectionOrder : defaultOrder;

  const contactItems = [
    contact.email,
    contact.phone,
    contact.location,
    contact.github,
    contact.linkedin,
    contact.portfolio,
  ].filter(Boolean);

  const headingStyle =
    templateId === "jake-classic"
      ? `text-xs font-bold uppercase tracking-wider border-b ${accent.border} ${accent.text} pb-0.5 mb-2`
      : templateId === "executive-serif"
      ? `text-xs font-bold uppercase tracking-widest border-b border-slate-300 ${accent.text} pb-1 mb-2`
      : templateId === "minimal-ats"
      ? "text-xs font-bold uppercase tracking-wide text-slate-900 border-b border-slate-300 pb-0.5 mb-2"
      : `text-xs font-bold uppercase tracking-wider ${accent.text} border-b border-slate-200 pb-1 mb-2`;

  const renderSection = (key) => {
    if (key === "summary" && draft.summary) {
      return (
        <section key="summary" className={sectionSpacing}>
          <h3 className={headingStyle}>Professional Summary</h3>
          <p className="text-slate-700">{draft.summary}</p>
        </section>
      );
    }

    if (key === "skills" && draft.skills?.length > 0) {
      return (
        <section key="skills" className={sectionSpacing}>
          <h3 className={headingStyle}>Technical Skills</h3>
          {templateId === "modern-accent" ? (
            <div className="flex flex-wrap gap-1">
              {draft.skills.map((s) => (
                <span key={s} className={`px-2 py-0.5 rounded text-[10.5px] font-medium ${accent.softBg}`}>
                  {s}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-slate-800">
              <span className="font-semibold">Core Stack: </span>
              {draft.skills.join(" • ")}
            </p>
          )}
        </section>
      );
    }

    if (
      key === "experience" &&
      draft.experience?.some((e) => e.role || e.company || e.bullets?.some(Boolean))
    ) {
      return (
        <section key="experience" className={sectionSpacing}>
          <h3 className={headingStyle}>Experience</h3>
          <div className="space-y-2.5">
            {draft.experience.map((exp, idx) => (
              <div key={idx}>
                <div className="flex justify-between items-baseline gap-2">
                  <div className="font-bold text-slate-900">
                    {exp.role}
                    {exp.company ? (
                      <span className="font-semibold text-slate-700"> — {exp.company}</span>
                    ) : null}
                  </div>
                  <div className="text-[10.5px] text-slate-500 shrink-0 text-right">
                    {[exp.duration, exp.location].filter(Boolean).join(" • ")}
                  </div>
                </div>
                <ul className="list-disc pl-4 mt-1 space-y-0.5 text-slate-700">
                  {(exp.bullets || []).filter(Boolean).map((b, bIdx) => (
                    <li key={bIdx}>{b}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (
      key === "projects" &&
      draft.projects?.some((p) => p.name || p.bullets?.some(Boolean))
    ) {
      return (
        <section key="projects" className={sectionSpacing}>
          <h3 className={headingStyle}>Projects</h3>
          <div className="space-y-2.5">
            {draft.projects.map((proj, idx) => (
              <div key={idx}>
                <div className="flex justify-between items-baseline gap-2">
                  <div className="font-bold text-slate-900">
                    {proj.name}
                    {proj.techStack ? (
                      <span className="font-normal italic text-slate-600"> | {proj.techStack}</span>
                    ) : null}
                  </div>
                  {proj.link && (
                    <span className="text-[10.5px] text-slate-500 shrink-0">{proj.link}</span>
                  )}
                </div>
                <ul className="list-disc pl-4 mt-1 space-y-0.5 text-slate-700">
                  {(proj.bullets || []).filter(Boolean).map((b, bIdx) => (
                    <li key={bIdx}>{b}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (key === "education" && draft.education?.some((ed) => ed.degree || ed.institution)) {
      return (
        <section key="education" className={sectionSpacing}>
          <h3 className={headingStyle}>Education</h3>
          <div className="space-y-1.5">
            {draft.education
              .filter((ed) => ed.degree || ed.institution)
              .map((ed, idx) => (
                <div key={idx} className="flex justify-between items-baseline gap-2">
                  <div>
                    <span className="font-bold text-slate-900">{ed.degree}</span>
                    {ed.institution && <span className="text-slate-700"> — {ed.institution}</span>}
                    {ed.grade && <span className="text-slate-600 font-medium"> ({ed.grade})</span>}
                  </div>
                  <span className="text-[10.5px] text-slate-500 shrink-0">{ed.duration}</span>
                </div>
              ))}
          </div>
        </section>
      );
    }

    if (key === "certifications" && draft.certifications?.some(Boolean)) {
      return (
        <section key="certifications" className={sectionSpacing}>
          <h3 className={headingStyle}>Certifications</h3>
          <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
            {draft.certifications.filter(Boolean).map((c, idx) => (
              <li key={idx}>{c}</li>
            ))}
          </ul>
        </section>
      );
    }

    if (key === "achievements" && draft.achievements?.some(Boolean)) {
      return (
        <section key="achievements" className={sectionSpacing}>
          <h3 className={headingStyle}>Achievements</h3>
          <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
            {draft.achievements.filter(Boolean).map((a, idx) => (
              <li key={idx}>{a}</li>
            ))}
          </ul>
        </section>
      );
    }

    if (key === "coursework" && draft.coursework?.some(Boolean)) {
      return (
        <section key="coursework" className={sectionSpacing}>
          <h3 className={headingStyle}>Relevant Coursework</h3>
          <p className="text-slate-700">{draft.coursework.filter(Boolean).join(" • ")}</p>
        </section>
      );
    }

    if (
      key === "leadership" &&
      draft.leadership?.some((l) => l.role || l.organization || l.description)
    ) {
      return (
        <section key="leadership" className={sectionSpacing}>
          <h3 className={headingStyle}>Leadership & Extracurriculars</h3>
          <div className="space-y-1.5">
            {draft.leadership
              .filter((l) => l.role || l.organization || l.description)
              .map((l, idx) => (
                <div key={idx}>
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="font-bold text-slate-900">
                      {l.role}
                      {l.organization ? ` — ${l.organization}` : ""}
                    </span>
                    {l.duration && (
                      <span className="text-[10.5px] text-slate-500 shrink-0">{l.duration}</span>
                    )}
                  </div>
                  {l.description && <p className="text-slate-700 mt-0.5">{l.description}</p>}
                </div>
              ))}
          </div>
        </section>
      );
    }

    if (key === "languages" && draft.languages?.some(Boolean)) {
      return (
        <section key="languages" className={sectionSpacing}>
          <h3 className={headingStyle}>Languages</h3>
          <p className="text-slate-700">{draft.languages.filter(Boolean).join(" • ")}</p>
        </section>
      );
    }

    if (
      key === "customSections" &&
      draft.customSections?.some((sec) => sec.heading && sec.items?.some(Boolean))
    ) {
      return (
        <div key="customSections">
          {draft.customSections
            .filter((sec) => sec.heading && sec.items?.some(Boolean))
            .map((sec, idx) => (
              <section key={idx} className={sectionSpacing}>
                <h3 className={headingStyle}>{sec.heading}</h3>
                <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                  {sec.items.filter(Boolean).map((item, iIdx) => (
                    <li key={iIdx}>{item}</li>
                  ))}
                </ul>
              </section>
            ))}
        </div>
      );
    }

    return null;
  };

  // Dedicated Two-Column Template (`modern-accent`)
  if (templateId === "modern-accent") {
    const mainKeys = sectionOrder.filter((k) =>
      ["summary", "experience", "projects", "leadership", "customSections"].includes(k)
    );
    const sideKeys = sectionOrder.filter((k) =>
      ["skills", "education", "coursework", "certifications", "achievements", "languages"].includes(k)
    );

    return (
      <div className={`print-container bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-[780px] font-sans ${density === "compact" ? "text-[11px]" : "text-[11.5px]"}`}>
        {/* Top Accent Banner */}
        <div className={`${accent.bg} text-white px-4 sm:px-7 py-4 sm:py-5`}>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight break-words">
            {contact.fullName || "Your Full Name"}
          </h2>
          {contact.headline && (
            <p className="text-xs text-white/85 font-medium mt-0.5">{contact.headline}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 sm:min-h-[680px]">
          {/* Sidebar Rail */}
          <aside className="sm:col-span-4 bg-slate-50 border-b sm:border-b-0 sm:border-r border-slate-200 p-4 sm:p-5 space-y-4">
            <div>
              <h3 className={headingStyle}>Contact</h3>
              <ul className="space-y-1 text-[10.5px] text-slate-700 break-words">
                {contactItems.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            {sideKeys.map((k) => renderSection(k))}
          </aside>

          {/* Main Column */}
          <div className="sm:col-span-8 p-4 sm:p-6 space-y-4 min-w-0">
            {mainKeys.map((k) => renderSection(k))}
          </div>
        </div>
      </div>
    );
  }

  // Single-Column Templates (`jake-classic`, `executive-serif`, `minimal-ats`, `compact-fresher`)
  const isCenteredHeader = templateId === "jake-classic" || templateId === "executive-serif";
  const fontClass = templateId === "executive-serif" ? "font-serif" : "font-sans";

  return (
    <div
      className={`print-container bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-sm min-h-[780px] ${fontClass} ${densityClass}`}
    >
      <header
        className={`pb-3 mb-4 ${
          isCenteredHeader ? "text-center" : ""
        } ${
          templateId === "executive-serif"
            ? `border-b-4 border-double ${accent.border}`
            : templateId === "jake-classic"
            ? `border-b-2 ${accent.border}`
            : "border-b border-slate-300"
        }`}
      >
        <h2 className={`text-2xl font-bold tracking-tight ${templateId === "minimal-ats" ? "text-slate-950" : accent.text}`}>
          {contact.fullName || "Your Full Name"}
        </h2>
        {contact.headline && (
          <p className="text-xs font-medium text-slate-600 mt-0.5">{contact.headline}</p>
        )}
        <div
          className={`flex flex-wrap gap-x-2.5 gap-y-0.5 text-[10.5px] text-slate-600 mt-1.5 ${
            isCenteredHeader ? "justify-center" : ""
          }`}
        >
          {contactItems.map((val, i) => (
            <span key={i}>
              {i > 0 && <span className="mr-2.5 text-slate-300">|</span>}
              {val}
            </span>
          ))}
        </div>
      </header>

      <div>{sectionOrder.map((key) => renderSection(key))}</div>
    </div>
  );
}
