import mongoose from "mongoose";

const parsedDataSchema = new mongoose.Schema(
  {
    fullName: { type: String, default: null },
    email: { type: String, default: null },
    phone: { type: String, default: null },
    technicalSkills: { type: [String], default: [] },
    education: { type: [String], default: [] },
    workExperience: { type: [String], default: [] },
    internships: { type: [String], default: [] },
    projects: { type: [String], default: [] },
    certifications: { type: [String], default: [] },
    achievements: { type: [String], default: [] },
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
      index: true,
    },
    originalFilename: {
      type: String,
      required: [true, "Original filename is required"],
      trim: true,
      maxlength: 255,
    },
    fileType: {
      type: String,
      enum: ["pdf", "docx"],
      required: [true, "File type is required"],
    },
    fileSizeBytes: {
      type: Number,
      required: true,
      min: 1,
      max: 5 * 1024 * 1024,
    },
    extractedText: {
      type: String,
      required: [true, "Extracted resume text is required"],
    },
    extractionStatus: {
      type: String,
      enum: ["Success", "Failure"],
      default: "Success",
    },
    extractionEngine: {
      type: String,
      default: "pdf-parse",
    },
    parsedData: {
      type: parsedDataSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
  }
);

resumeSchema.index({ userId: 1, createdAt: -1 });

export const Resume = mongoose.models.Resume || mongoose.model("Resume", resumeSchema);
