import express from "express";
import { userAuth, isAdmin } from "../middlewares/authMiddlewares.js";
import { hospitalAdminLogin, getHospitalAdminDashboard, updateHospitalProfile } from "../controllers/hospitalAdminController.js";
const router = express.Router();
const hospitalAdminAuth = (req, res, next) => { if (req.user?.role !== "Hospital Admin" || !req.user?.hospitalId) return res.status(403).send({ success: false, message: "Hospital Admin access required" }); req.hospitalAdmin = req.user; next(); };
router.post("/login", hospitalAdminLogin);
router.get("/dashboard", userAuth, isAdmin, hospitalAdminAuth, getHospitalAdminDashboard);
router.patch("/profile", userAuth, isAdmin, hospitalAdminAuth, updateHospitalProfile);
export default router;
