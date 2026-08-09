import express from "express";
import { isAdmin, isHospitalAdmin, isPlatformOrHospitalAdmin, userAuth } from "../middlewares/authMiddlewares.js";
import {
  createReview,
  deleteReview,
  getAllReviews,
  getPublicReviews,
  updateReviewStatus,
} from "../controllers/reviewController.js";

const router = express.Router();

router.post("/create", userAuth, createReview);
router.get("/public", getPublicReviews);
router.get("/get-all", userAuth, isAdmin, isPlatformOrHospitalAdmin, getAllReviews);
router.patch("/status/:id", userAuth, isAdmin, isHospitalAdmin, updateReviewStatus);
router.delete("/delete/:id", userAuth, isAdmin, isHospitalAdmin, deleteReview);

export default router;
