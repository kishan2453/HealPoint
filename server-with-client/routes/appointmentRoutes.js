import express from "express";
import {
  isAdmin,
  isHospitalAdmin,
  isPlatformOrHospitalAdmin,
  userAuth,
} from "../middlewares/authMiddlewares.js";
import { writeRateLimit } from "../middlewares/security.js";
import {
  bookAppointment,
  cancelAppointment,
  getAllAppointments,
  getAppointmentDetails,
  getUserAppointmentDetails,
  getUserAppointments,
  refundAppointmentPayment,
  rescheduleAppointment,
  updateAppointmentSattus,
  verifyAppointmentPayment,
  uploadMedicalReport,
  addDoctorNotes,
  validateAppointmentSlot,
} from "../controllers/appointmentsController.js";

const router = express.Router();

//VALIDATE SLOT || POST
router.post(
  "/validate-slot/:doctorId",
  userAuth,
  writeRateLimit,
  validateAppointmentSlot,
);

//CREATE || POSt
router.post("/create", userAuth, writeRateLimit, bookAppointment);

// UPLOAD REPORT || POST
router.post(
  "/upload-report/:id",
  userAuth,
  writeRateLimit,
  uploadMedicalReport,
);

// ADD DOCTOR NOTES || POST
router.post(
  "/add-notes/:id",
  userAuth,
  isAdmin,
  isHospitalAdmin,
  writeRateLimit,
  addDoctorNotes,
);

//VERIFY ONLINE PAYMENT || POST
router.post(
  "/verify-payment",
  userAuth,
  writeRateLimit,
  verifyAppointmentPayment,
);

//REFUND ONLINE PAYMENT || POST
router.post(
  "/refund/:id",
  userAuth,
  isAdmin,
  isHospitalAdmin,
  refundAppointmentPayment,
);

//GET ALL  || GET
router.get(
  "/get-all",
  userAuth,
  isAdmin,
  isPlatformOrHospitalAdmin,
  getAllAppointments,
);

//GET DETAILS  || GET
router.get(
  "/get-details/:id",
  userAuth,
  isAdmin,
  isHospitalAdmin,
  getAppointmentDetails,
);

//update status || Patch
router.patch(
  "/update-status/:id",
  userAuth,
  isAdmin,
  isHospitalAdmin,
  writeRateLimit,
  updateAppointmentSattus,
);

//GET ALL USER APPOINTMENT  || GET
router.get("/get-user-appointments/:id", userAuth, getUserAppointments);

//GET USER APPOINTMENT DETAILS  || GET
router.get(
  "/get-user-appointment-details/:id",
  userAuth,
  getUserAppointmentDetails,
);

//CANCEL USER APPOINTMENT || POST
router.post("/cancel/:id", userAuth, writeRateLimit, cancelAppointment);

//RESCHEDULE APPOINTMENT || PATCH
router.patch(
  "/reschedule/:id",
  userAuth,
  writeRateLimit,
  rescheduleAppointment,
);

export default router;
