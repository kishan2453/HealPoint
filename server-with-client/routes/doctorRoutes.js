import express from "express";
import { doctorAuth, isAdmin, isHospitalAdmin, isSuperAdmin, optionalUserAuth, userAuth } from "../middlewares/authMiddlewares.js";
import upload, { uploadDocument } from "../middlewares/multer.js";
import { authRateLimit, writeRateLimit } from "../middlewares/security.js";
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
  signupDoctor,
  getDoctorHistory,
  forgotDoctorPassword,
  changeDoctorPassword,
  deleteDoctorReport,
  updateDoctorNotificationSettings,
} from "../controllers/doctorPanelController.js";

const router = express.Router();

// ADD DOCTOR || POST
router.post(
  "/add",
  writeRateLimit,
  userAuth,
  isAdmin,
  isHospitalAdmin,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "signatureImage", maxCount: 1 },
  ]),
  addDoctor
);

// DOCTOR LOGIN || POST
router.post("/login", authRateLimit, loginDoctor);
router.post("/signup", authRateLimit, signupDoctor);
router.post("/forgot-password", authRateLimit, forgotDoctorPassword);

router.get("/admin/history", userAuth, isAdmin, isSuperAdmin, getDoctorHistory);

//GET ALL DOCTOR || GET
router.get("/get-all", optionalUserAuth, getAllDoctor);

// DOCTOR PANEL || GET/PATCH
router.get("/panel/:doctorId", doctorAuth, getDoctorPanel);
router.get(
  "/panel/:doctorId/patient/:patientId/history",
  doctorAuth,
  getDoctorPatientHistory
);
router.patch("/panel/:doctorId/profile", doctorAuth, updateDoctorPanelProfile);
router.patch("/panel/:doctorId/change-password", doctorAuth, writeRateLimit, changeDoctorPassword);
router.patch("/panel/:doctorId/availability", doctorAuth, updateDoctorAvailability);
router.patch("/panel/:doctorId/notification-settings", doctorAuth, updateDoctorNotificationSettings);
router.patch(
  "/panel/:doctorId/appointment/:appointmentId/status",
  doctorAuth,
  writeRateLimit,
  updateDoctorAppointmentStatus
);
router.patch(
  "/panel/:doctorId/appointment/:appointmentId/reschedule",
  doctorAuth,
  writeRateLimit,
  rescheduleDoctorAppointment
);
router.post(
  "/panel/:doctorId/appointment/:appointmentId/prescription",
  doctorAuth,
  writeRateLimit,
  saveDoctorPrescription
);
router.delete("/panel/:doctorId/appointment/:appointmentId/report/:reportId", doctorAuth, writeRateLimit, deleteDoctorReport);

//GET  DOCTOR  DETAILS || GET
router.get("/get-details/:id", getDoctorDetails);

//UPDATE DOCTOR || PATCH
router.patch(
  "/update/:id",
  userAuth,
  isAdmin,
  isHospitalAdmin,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "signatureImage", maxCount: 1 },
  ]),
  updateDoctor
);

//DELETE DOCTOR || DELETE
router.delete("/delete/:id", userAuth, isAdmin, isHospitalAdmin, deleteDoctor);

// DOCTOR AVILABLE STATUS  || PATCH
router.patch("/update-status/:id", userAuth, isAdmin, isHospitalAdmin, updateAvailableStatus);

// UPLOAD DOCTOR DOCUMENTS || POST
router.post(
  "/upload-documents/:id",
  writeRateLimit,
  doctorAuth,
  uploadDocument,
  uploadDoctorDocuments
);

// UPDATE DOCTOR VERIFICATION STATUS || PATCH
router.patch(
  "/update-verification-status/:id",
  writeRateLimit,
  userAuth,
  isAdmin,
  isHospitalAdmin,
  updateDoctorVerificationStatus
);

export default router;
