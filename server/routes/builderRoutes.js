import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  listDrafts,
  createDraft,
  getDraftById,
  updateDraft,
  deleteDraft,
  enhanceBullet,
  generateSummary,
  evaluateDraft,
  buildDraftFromDetails,
} from "../controllers/builderController.js";

const router = Router();

router.use(protect);

router.get("/drafts", listDrafts);
router.post("/drafts", createDraft);
router.get("/drafts/:id", getDraftById);
router.put("/drafts/:id", updateDraft);
router.delete("/drafts/:id", deleteDraft);
router.post("/enhance-bullet", enhanceBullet);
router.post("/generate-summary", generateSummary);
router.post("/evaluate", evaluateDraft);
router.post("/build-from-details", buildDraftFromDetails);

export default router;
