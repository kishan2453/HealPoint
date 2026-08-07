import express from "express";
import { getAllHospitals, getHospitalDetails } from "../controllers/hospitalController.js";

const router = express.Router();

router.get("/get-all", getAllHospitals);
router.get("/get-details/:id", getHospitalDetails);

export default router;
