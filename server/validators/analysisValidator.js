import { z } from "zod";

export const analyzeResumeSchema = z
  .object({
    resumeId: z
      .string({ required_error: "resumeId is required" })
      .trim()
      .min(1, "resumeId is required"),
    jobTitle: z.string().trim().max(120).optional().default(""),
    jobDescription: z.string().trim().max(15000).optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (data.jobDescription && data.jobDescription.length > 0 && data.jobDescription.length < 30) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["jobDescription"],
        message: "Job description must be at least 30 characters if provided",
      });
    }
  });

export const jobMatchSchema = z.object({
  jobTitle: z
    .string()
    .trim()
    .max(120, "Job title cannot exceed 120 characters")
    .optional()
    .default("Target Role"),
  jobDescription: z
    .string({ required_error: "Job description is required" })
    .trim()
    .min(30, "Job description must be at least 30 characters")
    .max(15000, "Job description cannot exceed 15,000 characters"),
});
