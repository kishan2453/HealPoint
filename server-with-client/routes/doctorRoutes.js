import express from "express";
import { isAdmin, userAuth } from "../middlewares/authMiddlewares.js";
import upload, { uploadDocument } from "../middlewares/multer.js";
import {
  addDoctor,
  deleteDoctor,
  getAllDoctor,
  getDoctorDetails,
  updateAvailableStatus,
  updateDoctor,
  updateDoctorVerificationStatus,
  uploadDoctorDocuments,
} from "../controllers/doctorController.js";
import {
  getDoctorPanel,
  getDoctorPatientHistory,
  rescheduleDoctorAppointment,
  saveDoctorPrescription,
  updateDoctorAppointmentStatus,
  updateDoctorAvailability,
  updateDoctorPanelProfile,
  loginDoctor,
} from "../controllers/doctorPanelController.js";

const router = express.Router();

// ADD DOCTOR || POST
router.post(
  "/add",
  userAuth,
  isAdmin,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "signatureImage", maxCount: 1 },
  ]),
  addDoctor
);

// DOCTOR LOGIN || POST
router.post("/login", loginDoctor);

//GET ALL DOCTOR || GET
router.get("/get-all", userAuth, getAllDoctor);

// DOCTOR PANEL || GET/PATCH
router.get("/panel/:doctorId", getDoctorPanel);
router.get(
  "/panel/:doctorId/patient/:patientId/history",
  getDoctorPatientHistory
);
router.patch("/panel/:doctorId/profile", updateDoctorPanelProfile);
router.patch("/panel/:doctorId/availability", updateDoctorAvailability);
router.patch(
  "/panel/:doctorId/appointment/:appointmentId/status",
  updateDoctorAppointmentStatus
);
router.patch(
  "/panel/:doctorId/appointment/:appointmentId/reschedule",
  rescheduleDoctorAppointment
);
router.post(
  "/panel/:doctorId/appointment/:appointmentId/prescription",
  saveDoctorPrescription
);

//GET  DOCTOR  DETAILS || GET
router.get("/get-details/:id", getDoctorDetails);

//UPDATE DOCTOR || PATCH
router.patch(
  "/update/:id",
  userAuth,
  isAdmin,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "signatureImage", maxCount: 1 },
  ]),
  updateDoctor
);

//DELETE DOCTOR || DELETE
router.delete("/delete/:id", userAuth, isAdmin, deleteDoctor);

// DOCTOR AVILABLE STATUS  || PATCH
router.patch("/update-status/:id", userAuth, isAdmin, updateAvailableStatus);

// UPLOAD DOCTOR DOCUMENTS || POST
router.post(
  "/upload-documents/:id",
  userAuth,
  uploadDocument,
  uploadDoctorDocuments
);

// UPDATE DOCTOR VERIFICATION STATUS || PATCH
router.patch(
  "/update-verification-status/:id",
  userAuth,
  isAdmin,
  updateDoctorVerificationStatus
);

export default router;
