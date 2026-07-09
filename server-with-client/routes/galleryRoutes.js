import express from "express";
import {
  deleteGalleryImage,
  getGalleryImages,
  updateGalleryImage,
  uploadGalleryImages,
} from "../controllers/galleryController.js";
import { isAdmin, userAuth } from "../middlewares/authMiddlewares.js";
import upload from "../middlewares/multer.js";

const router = express.Router();

router.get("/", getGalleryImages);
router.post("/", userAuth, isAdmin, upload.array("images", 12), uploadGalleryImages);
router.patch("/:id", userAuth, isAdmin, upload.single("image"), updateGalleryImage);
router.delete("/:id", userAuth, isAdmin, deleteGalleryImage);

export default router;
