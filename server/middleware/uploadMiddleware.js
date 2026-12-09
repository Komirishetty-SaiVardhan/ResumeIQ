import multer from "multer";
import path from "path";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

const ALLOWED_EXTENSIONS = new Set([".pdf", ".docx"]);
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const maxFileSizeBytes = (env.maxFileSizeMb || 5) * 1024 * 1024;

export function resolveFileType(file) {
  const ext = path.extname(file.originalname || "").toLowerCase();
  if (ext === ".pdf" || file.mimetype === "application/pdf") {
    return "pdf";
  }
  if (
    ext === ".docx" ||
    file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return "docx";
  }
  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxFileSizeBytes,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const mimeOk = ALLOWED_MIME_TYPES.has(file.mimetype);
    const extOk = ALLOWED_EXTENSIONS.has(ext);

    if (!extOk || (!mimeOk && file.mimetype !== "application/octet-stream")) {
      return cb(
        new AppError(
          "Unsupported file format. Please upload a PDF (.pdf) or Word (.docx) resume.",
          400,
          "INVALID_FILE_TYPE"
        )
      );
    }

    cb(null, true);
  },
});

export function uploadSingleResume(req, res, next) {
  upload.single("resume")(req, res, (err) => {
    if (!err) {
      return next();
    }

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return next(
          new AppError(
            `File exceeds the maximum allowed size of ${env.maxFileSizeMb || 5} MB.`,
            400,
            "FILE_TOO_LARGE"
          )
        );
      }
      return next(new AppError(err.message, 400, "UPLOAD_ERROR"));
    }

    return next(err);
  });
}
