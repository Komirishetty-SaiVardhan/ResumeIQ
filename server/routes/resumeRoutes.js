import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import { uploadSingleResume } from "../middleware/uploadMiddleware.js";
import {
  uploadResume,
  listResumes,
  getResumeById,
  deleteResume,
} from "../controllers/resumeController.js";

const router = Router();

router.use(protect);

router.post("/upload", uploadSingleResume, uploadResume);
router.get("/", listResumes);
router.get("/:id", getResumeById);
router.delete("/:id", deleteResume);

export default router;
