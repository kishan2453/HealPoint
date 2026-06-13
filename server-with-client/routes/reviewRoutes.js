import express from "express";
import { isAdmin, userAuth } from "../middlewares/authMiddlewares.js";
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
router.get("/get-all", userAuth, isAdmin, getAllReviews);
router.patch("/status/:id", userAuth, isAdmin, updateReviewStatus);
router.delete("/delete/:id", userAuth, isAdmin, deleteReview);

export default router;
