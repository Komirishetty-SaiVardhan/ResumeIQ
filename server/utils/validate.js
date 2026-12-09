import { AppError } from "./AppError.js";

/**
 * Validates data against a Zod schema and throws a normalized AppError on failure.
 */
export function validateSchema(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join(".") || "body",
      message: issue.message,
    }));
    throw new AppError("Validation failed", 400, "VALIDATION_ERROR", details);
  }
  return result.data;
}
