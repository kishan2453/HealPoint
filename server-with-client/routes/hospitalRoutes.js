import express from "express";
import { compareHospitals, getAllHospitals, getHospitalDetails } from "../controllers/hospitalController.js";

const router = express.Router();

router.get("/get-all", getAllHospitals);
router.get("/compare", compareHospitals);
router.get("/get-details/:id", getHospitalDetails);

export default router;
