import { z } from "zod";

const experienceEntry = z.object({
  role: z.string().trim().max(120).default(""),
  company: z.string().trim().max(120).default(""),
  duration: z.string().trim().max(80).default(""),
  location: z.string().trim().max(80).default(""),
  bullets: z.array(z.string().trim().max(500)).max(12).default([]),
});

const projectEntry = z.object({
  name: z.string().trim().max(120).default(""),
  techStack: z.string().trim().max(200).default(""),
  link: z.string().trim().max(240).default(""),
  bullets: z.array(z.string().trim().max(500)).max(10).default([]),
});

const educationEntry = z.object({
  degree: z.string().trim().max(140).default(""),
  institution: z.string().trim().max(140).default(""),
  duration: z.string().trim().max(80).default(""),
  grade: z.string().trim().max(40).default(""),
});

const leadershipEntry = z.object({
  role: z.string().trim().max(120).default(""),
  organization: z.string().trim().max(120).default(""),
  duration: z.string().trim().max(80).default(""),
  description: z.string().trim().max(400).default(""),
});

const customSectionEntry = z.object({
  heading: z.string().trim().max(80).default(""),
  items: z.array(z.string().trim().max(300)).max(15).default([]),
});

export const resumeDraftSchema = z.object({
  title: z.string().trim().min(1).max(120).default("Untitled Resume"),
  template: z
    .enum([
      "jake-classic",
      "modern-accent",
      "executive-serif",
      "minimal-ats",
      "compact-fresher",
      "modern",
      "executive",
      "minimal",
    ])
    .default("jake-classic"),
  design: z
    .object({
      accentColor: z.enum(["navy", "violet", "emerald", "slate", "royal"]).default("navy"),
      density: z.enum(["compact", "standard", "comfortable"]).default("standard"),
      sectionOrder: z
        .array(z.string().trim().max(40))
        .max(15)
        .default([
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
        ]),
    })
    .optional()
    .default({}),
  contact: z
    .object({
      fullName: z.string().trim().max(100).default(""),
      headline: z.string().trim().max(120).default(""),
      email: z.string().trim().max(120).default(""),
      phone: z.string().trim().max(40).default(""),
      location: z.string().trim().max(100).default(""),
      linkedin: z.string().trim().max(240).default(""),
      github: z.string().trim().max(240).default(""),
      portfolio: z.string().trim().max(240).default(""),
    })
    .default({}),
  summary: z.string().trim().max(2000).default(""),
  skills: z.array(z.string().trim().max(60)).max(60).default([]),
  experience: z.array(experienceEntry).max(15).default([]),
  projects: z.array(projectEntry).max(15).default([]),
  education: z.array(educationEntry).max(10).default([]),
  certifications: z.array(z.string().trim().max(180)).max(20).default([]),
  achievements: z.array(z.string().trim().max(250)).max(20).default([]),
  coursework: z.array(z.string().trim().max(120)).max(20).default([]),
  languages: z.array(z.string().trim().max(80)).max(15).default([]),
  leadership: z.array(leadershipEntry).max(15).default([]),
  customSections: z.array(customSectionEntry).max(8).default([]),
});

export const enhanceBulletSchema = z.object({
  bullet: z
    .string({ required_error: "Bullet text is required" })
    .trim()
    .min(8, "Please provide at least 8 characters to enhance")
    .max(500, "Bullet cannot exceed 500 characters"),
  role: z.string().trim().max(100).optional().default(""),
});

export const generateSummarySchema = z.object({
  headline: z.string().trim().max(120).optional().default(""),
  skills: z.array(z.string().trim().max(60)).max(40).optional().default([]),
  experienceHighlights: z.array(z.string().trim().max(240)).max(10).optional().default([]),
  projectHighlights: z.array(z.string().trim().max(240)).max(10).optional().default([]),
});

export const evaluateDraftSchema = z.object({
  draft: resumeDraftSchema,
  jobTitle: z.string().trim().max(120).optional().default(""),
  jobDescription: z.string().trim().max(15000).optional().default(""),
});

export const buildFromDetailsSchema = z.object({
  resumeId: z.string().trim().optional().default(""),
  targetRole: z.string().trim().max(120).optional().default(""),
  template: z
    .enum([
      "jake-classic",
      "modern-accent",
      "executive-serif",
      "minimal-ats",
      "compact-fresher",
    ])
    .optional()
    .default("jake-classic"),
  extraDetails: z
    .string({ required_error: "Please enter your extra details or notes" })
    .trim()
    .min(15, "Please provide at least 15 characters of extra details")
    .max(12000, "Extra details cannot exceed 12,000 characters"),
  extraSkills: z.array(z.string().trim().max(60)).max(30).optional().default([]),
  coursework: z.array(z.string().trim().max(100)).max(20).optional().default([]),
  languages: z.array(z.string().trim().max(80)).max(15).optional().default([]),
  customHeading: z.string().trim().max(80).optional().default(""),
  customItems: z.array(z.string().trim().max(300)).max(15).optional().default([]),
});
