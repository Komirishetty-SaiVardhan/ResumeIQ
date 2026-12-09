import mongoose from "mongoose";

const experienceEntrySchema = new mongoose.Schema(
  {
    role: { type: String, trim: true, default: "" },
    company: { type: String, trim: true, default: "" },
    duration: { type: String, trim: true, default: "" },
    location: { type: String, trim: true, default: "" },
    bullets: { type: [String], default: [] },
  },
  { _id: false }
);

const projectEntrySchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: "" },
    techStack: { type: String, trim: true, default: "" },
    link: { type: String, trim: true, default: "" },
    bullets: { type: [String], default: [] },
  },
  { _id: false }
);

const educationEntrySchema = new mongoose.Schema(
  {
    degree: { type: String, trim: true, default: "" },
    institution: { type: String, trim: true, default: "" },
    duration: { type: String, trim: true, default: "" },
    grade: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const leadershipEntrySchema = new mongoose.Schema(
  {
    role: { type: String, trim: true, default: "" },
    organization: { type: String, trim: true, default: "" },
    duration: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const customSectionSchema = new mongoose.Schema(
  {
    heading: { type: String, trim: true, default: "" },
    items: { type: [String], default: [] },
  },
  { _id: false }
);

const resumeDraftSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "Untitled Resume",
    },
    template: {
      type: String,
      enum: ["jake-classic", "modern-accent", "executive-serif", "minimal-ats", "compact-fresher", "modern", "executive", "minimal"],
      default: "jake-classic",
    },
    design: {
      accentColor: {
        type: String,
        enum: ["navy", "violet", "emerald", "slate", "royal"],
        default: "navy",
      },
      density: {
        type: String,
        enum: ["compact", "standard", "comfortable"],
        default: "standard",
      },
      sectionOrder: {
        type: [String],
        default: [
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
    },
    contact: {
      fullName: { type: String, trim: true, default: "" },
      headline: { type: String, trim: true, default: "" },
      email: { type: String, trim: true, default: "" },
      phone: { type: String, trim: true, default: "" },
      location: { type: String, trim: true, default: "" },
      linkedin: { type: String, trim: true, default: "" },
      github: { type: String, trim: true, default: "" },
      portfolio: { type: String, trim: true, default: "" },
    },
    summary: { type: String, trim: true, default: "" },
    skills: { type: [String], default: [] },
    experience: { type: [experienceEntrySchema], default: [] },
    projects: { type: [projectEntrySchema], default: [] },
    education: { type: [educationEntrySchema], default: [] },
    certifications: { type: [String], default: [] },
    achievements: { type: [String], default: [] },
    coursework: { type: [String], default: [] },
    languages: { type: [String], default: [] },
    leadership: { type: [leadershipEntrySchema], default: [] },
    customSections: { type: [customSectionSchema], default: [] },
  },
  {
    timestamps: true,
  }
);

resumeDraftSchema.index({ userId: 1, updatedAt: -1 });

export const ResumeDraft = mongoose.models.ResumeDraft || mongoose.model("ResumeDraft", resumeDraftSchema);
