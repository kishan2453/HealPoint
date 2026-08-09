import express from "express";
import { compareHospitals, getAllHospitals, getHospitalDetails, getPublicHospitalDetails, getPublicHospitals } from "../controllers/hospitalController.js";
import { createHospitalWithAdmin, deleteHospital, resetHospitalAdminPassword, setHospitalActive, updateHospital } from "../controllers/hospitalAdminController.js";
import { isAdmin, optionalUserAuth, userAuth } from "../middlewares/authMiddlewares.js";

const router = express.Router();

// Public patient catalog routes intentionally do not attach an optional admin
// identity. This keeps a stale Super Admin session from changing the user view.
router.get("/public/get-all", getPublicHospitals);
router.get("/public/get-details/:id", getPublicHospitalDetails);
router.get("/get-all", optionalUserAuth, getAllHospitals);
router.get("/compare", optionalUserAuth, compareHospitals);
router.get("/get-details/:id", optionalUserAuth, getHospitalDetails);
// Super Admin-only hospital provisioning and lifecycle controls.
router.post("/create-with-admin", userAuth, isAdmin, createHospitalWithAdmin);
router.patch("/:id", userAuth, isAdmin, updateHospital);
router.patch("/:id/status", userAuth, isAdmin, setHospitalActive);
router.patch("/:id/admin-password", userAuth, isAdmin, resetHospitalAdminPassword);
router.delete("/:id", userAuth, isAdmin, deleteHospital);

export default router;
