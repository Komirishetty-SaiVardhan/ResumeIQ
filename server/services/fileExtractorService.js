import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import { AppError } from "../utils/AppError.js";

function normalizeExtractedText(rawText) {
  return (rawText || "")
    .replace(/\r\n/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Extracts normalized plain text from an uploaded PDF or DOCX buffer.
 */
export async function extractTextFromBuffer(buffer, fileType) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new AppError("Uploaded file is empty.", 400, "EMPTY_FILE");
  }

  let rawText = "";

  if (fileType === "pdf") {
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      const result = await parser.getText();
      rawText = result?.text || "";
    } catch (error) {
      throw new AppError(
        `Failed to parse PDF document: ${error.message}`,
        422,
        "PDF_PARSE_ERROR"
      );
    } finally {
      await parser.destroy().catch(() => {});
    }
  } else if (fileType === "docx") {
    try {
      const result = await mammoth.extractRawText({ buffer });
      rawText = result?.value || "";
    } catch (error) {
      throw new AppError(
        `Failed to parse DOCX document: ${error.message}`,
        422,
        "DOCX_PARSE_ERROR"
      );
    }
  } else {
    throw new AppError("Unsupported file type. Only PDF and DOCX are supported.", 400, "INVALID_FILE_TYPE");
  }

  const normalized = normalizeExtractedText(rawText);
  if (normalized.length < 30) {
    throw new AppError(
      "Could not extract enough readable text from this file. If this is a scanned image PDF, please upload a text-based PDF or DOCX.",
      422,
      "TEXT_EXTRACTION_FAILED"
    );
  }

  return normalized;
}
