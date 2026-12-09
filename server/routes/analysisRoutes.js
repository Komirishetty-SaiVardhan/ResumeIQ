import { Router } from "express";
import { protect, requireAdmin } from "../middleware/authMiddleware.js";
import {
  analyzeResume,
  listAnalyses,
  getAnalysisById,
  deleteAnalysis,
  matchJobDescription,
  getNlpEngineStatus,
} from "../controllers/analysisController.js";

const router = Router();

router.use(protect);

router.get("/engine-status", requireAdmin, getNlpEngineStatus);
router.post("/analyze", analyzeResume);
router.get("/", listAnalyses);
router.get("/:id", getAnalysisById);
router.delete("/:id", deleteAnalysis);
router.post("/:id/job-match", matchJobDescription);

export default router;
