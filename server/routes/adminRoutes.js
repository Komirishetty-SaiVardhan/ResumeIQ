import { Router } from "express";
import { protect, requireAdmin } from "../middleware/authMiddleware.js";
import { getAdminDiagnostics, updateUserRole } from "../controllers/adminController.js";

const router = Router();

router.use(protect, requireAdmin);

router.get("/diagnostics", getAdminDiagnostics);
router.patch("/users/:id/role", updateUserRole);

export default router;
