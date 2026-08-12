import express from "express";
import {
  getPublicSettings,
  getSettings,
  updateSettings,
  uploadGuideVideo,
} from "../controllers/settingsController.js";
import {
  isAdmin,
  isSuperAdmin,
  userAuth,
} from "../middlewares/authMiddlewares.js";
import { uploadVideo } from "../middlewares/multer.js";

const router = express.Router();

// Public read for the patient side — intentionally no auth, returns the guide
// video URL only.
router.get("/public", getPublicSettings);

// Super Admin only — read and update platform settings.
router.get("/", userAuth, isAdmin, isSuperAdmin, getSettings);
router.patch("/", userAuth, isAdmin, isSuperAdmin, updateSettings);

// Super Admin only — upload / replace the patient guide video from the PC.
router.patch(
  "/video",
  userAuth,
  isAdmin,
  isSuperAdmin,
  uploadVideo.single("video"),
  uploadGuideVideo,
);

export default router;
