import express from "express";
import { userAuth, isAdmin, isHospitalAdmin } from "../middlewares/authMiddlewares.js";
import upload from "../middlewares/multer.js";
import {
  getAllDoctors,
  createDoctor,
  getDoctorById,
  updateDoctor,
  deleteDoctor,
  updateDoctorStatus,
} from "../controllers/hospitalAdminDoctorController.js";

const router = express.Router();

// Middleware for all routes in this file
router.use(userAuth, isAdmin, isHospitalAdmin);

// Routes
router.get("/", getAllDoctors);
router.post("/", upload.single("image"), createDoctor);
router.get("/:doctorId", getDoctorById);
router.put("/:doctorId", upload.single("image"), updateDoctor);
router.delete("/:doctorId", deleteDoctor);
router.put("/:doctorId/status", updateDoctorStatus);

export default router;