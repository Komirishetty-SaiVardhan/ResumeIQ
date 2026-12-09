import { Resume } from "../models/Resume.js";
import { Analysis } from "../models/Analysis.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { resolveFileType } from "../middleware/uploadMiddleware.js";
import { extractTextFromBuffer } from "../services/fileExtractorService.js";
import { parseResumeText } from "../services/resumeParserService.js";
import { logger } from "../utils/logger.js";

/**
 * POST /api/resumes/upload
 * Uploads a PDF or DOCX resume, extracts text in memory, parses sections, and persists metadata.
 */
export const uploadResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError("Please attach a PDF or DOCX resume file under field 'resume'.", 400, "FILE_REQUIRED");
  }

  const fileType = resolveFileType(req.file);
  if (!fileType) {
    throw new AppError("Unsupported file format. Only PDF and DOCX are allowed.", 400, "INVALID_FILE_TYPE");
  }

  const extractedText = await extractTextFromBuffer(req.file.buffer, fileType);
  const parsedData = parseResumeText(extractedText);

  const resume = await Resume.create({
    userId: req.user._id,
    originalFilename: req.file.originalname,
    fileType,
    fileSizeBytes: req.file.size,
    extractedText,
    extractionStatus: "Success",
    extractionEngine: fileType === "pdf" ? "pdf-parse" : "mammoth",
    parsedData,
  });

  logger.info("Resume uploaded and parsed", {
    userId: req.user.id,
    resumeId: resume._id.toString(),
    fileType,
    fileSizeBytes: req.file.size,
  });

  res.status(201).json({
    success: true,
    data: {
      resume,
    },
  });
});

/**
 * GET /api/resumes
 * Lists all resumes uploaded by the authenticated user.
 */
export const listResumes = asyncHandler(async (req, res) => {
  const resumes = await Resume.find({ userId: req.user._id })
    .select("-extractedText")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    data: {
      resumes,
    },
  });
});

/**
 * GET /api/resumes/:id
 */
export const getResumeById = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({
    _id: req.params.id,
    userId: req.user._id,
  }).lean();

  if (!resume) {
    throw new AppError("Resume not found.", 404, "NOT_FOUND");
  }

  res.status(200).json({
    success: true,
    data: {
      resume,
    },
  });
});

/**
 * DELETE /api/resumes/:id
 * Deletes the resume and any analyses linked to it for the authenticated user.
 */
export const deleteResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!resume) {
    throw new AppError("Resume not found.", 404, "NOT_FOUND");
  }

  await Analysis.deleteMany({
    resumeId: resume._id,
    userId: req.user._id,
  });

  logger.info("Resume and linked analyses deleted", {
    userId: req.user.id,
    resumeId: resume._id.toString(),
  });

  res.status(200).json({
    success: true,
    data: {
      deletedId: resume._id.toString(),
    },
  });
});
