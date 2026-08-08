import express from "express";
import { compareHospitals, getAllHospitals, getHospitalDetails } from "../controllers/hospitalController.js";
import { createHospitalWithAdmin, resetHospitalAdminPassword, setHospitalActive } from "../controllers/hospitalAdminController.js";
import { isAdmin, userAuth } from "../middlewares/authMiddlewares.js";

const router = express.Router();

router.get("/get-all", getAllHospitals);
router.get("/compare", compareHospitals);
router.get("/get-details/:id", getHospitalDetails);
// Super Admin-only hospital provisioning and lifecycle controls.
router.post("/create-with-admin", userAuth, isAdmin, createHospitalWithAdmin);
router.patch("/:id/status", userAuth, isAdmin, setHospitalActive);
router.patch("/:id/admin-password", userAuth, isAdmin, resetHospitalAdminPassword);

export default router;
