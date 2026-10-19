import express from "express";
import * as mashupController from "../controllers/mashup.controller";
import { protect, authorize, optionalAuth } from "../middlewares/auth.middleware";
import validate from "../middlewares/validate";
import {
  aiGenerateMashupSchema,
  createMashupSchema,
  mashupIdParamSchema,
  suggestShortsSchema,
  updateMashupSchema,
} from "../validations/mashup.validation";

const router = express.Router();

// ── Static routes (Public / Admin / Auth) ──────────────────────────────────
router.get("/feed", mashupController.getFeed);
router.get("/admin", protect, authorize("admin"), mashupController.getAdminMashups);
router.post(
  "/admin/:id/publish",
  protect,
  authorize("admin"),
  validate(mashupIdParamSchema),
  mashupController.adminSetPublish,
);

// Auth required static routes
router.get("/my", protect, mashupController.getMyMashups);
router.post("/ai-generate", protect, validate(aiGenerateMashupSchema), mashupController.aiGenerateMashup);
router.post("/suggest", protect, validate(suggestShortsSchema), mashupController.suggestShorts);
router.post("/create", protect, validate(createMashupSchema), mashupController.createMashup);

// ── Dynamic routes (/:id) - MUST be defined after static routes ─────────────
router.get("/:id", optionalAuth, mashupController.getMashup);

// Auth required dynamic operations
router.post("/:id/like", protect, validate(mashupIdParamSchema), mashupController.likeMashup);
router.post("/:id/share", protect, validate(mashupIdParamSchema), mashupController.shareMashup);
router.put("/:id", protect, validate(updateMashupSchema), mashupController.updateMashup);
router.delete("/:id", protect, validate(mashupIdParamSchema), mashupController.deleteMashup);
router.post("/:id/publish", protect, validate(mashupIdParamSchema), mashupController.publishMashup);
router.post("/:id/draft", protect, validate(mashupIdParamSchema), mashupController.unpublishMashup);

export default router;
