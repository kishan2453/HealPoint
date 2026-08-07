import express from "express";
import { isAdmin, userAuth } from "../middlewares/authMiddlewares.js";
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
} from "../controllers/appointmentsController.js";

const router = express.Router();

//CREATE || POSt
router.post("/create", userAuth, writeRateLimit, bookAppointment);

// UPLOAD REPORT || POST
router.post("/upload-report/:id", userAuth, writeRateLimit, uploadMedicalReport);

// ADD DOCTOR NOTES || POST
router.post("/add-notes/:id", userAuth, isAdmin, writeRateLimit, addDoctorNotes);

//VERIFY ONLINE PAYMENT || POST
router.post("/verify-payment", userAuth, writeRateLimit, verifyAppointmentPayment);

//REFUND ONLINE PAYMENT || POST
router.post("/refund/:id", userAuth, isAdmin, refundAppointmentPayment);

//GET ALL  || GET
router.get("/get-all", userAuth, isAdmin, getAllAppointments);

//GET DETAILS  || GET
router.get("/get-details/:id", userAuth, isAdmin, getAppointmentDetails);

//update status || Patch
router.patch("/update-status/:id", userAuth, isAdmin, writeRateLimit, updateAppointmentSattus);

//GET ALL USER APPOINTMENT  || GET
router.get("/get-user-appointments/:id", userAuth, getUserAppointments);

//GET USER APPOINTMENT DETAILS  || GET
router.get(
  "/get-user-appointment-details/:id",
  userAuth,
  getUserAppointmentDetails
);

//CANCEL USER APPOINTMENT || POST
router.post("/cancel/:id", userAuth, writeRateLimit, cancelAppointment);

//RESCHEDULE APPOINTMENT || PATCH
router.patch("/reschedule/:id", userAuth, writeRateLimit, rescheduleAppointment);

export default router;
