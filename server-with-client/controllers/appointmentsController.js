import appointmentModel, {
  APPOINTMENT_STATUSES,
} from "../models/appointmentsModel.js";
import doctorModel from "../models/doctorModel.js";
import hospitalModel from "../models/hospitalModel.js";
import userModel from "../models/userModel.js";
import reviewModel from "../models/reviewModel.js";
import crypto from "crypto";
import { createNotification } from "../utils/createNotification.js";
import { notifyPaymentSms } from "../utils/sendSms.js";
import { sendEmail } from "../utils/sendEmail.js";
import { sendSms } from "../utils/sendSms.js";
import { buildAppointmentDisplayId } from "../utils/appointmentDisplayId.js";
import { getHospitalScope } from "../middlewares/authMiddlewares.js";
import { validateSlotTime } from "../utils/appointmentTimeValidation.js";

const getAmountInPaise = (amount) => Math.round(Number(amount) * 100);

const getRazorpayAuthHeader = () =>
  `Basic ${Buffer.from(
    `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`,
  ).toString("base64")}`;

const ensureRazorpayConfig = () => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error("Razorpay keys are missing in server .env");
  }
};

const razorpayRequest = async (path, options = {}) => {
  ensureRazorpayConfig();

  const response = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: options.method || "GET",
    headers: {
      Authorization: getRazorpayAuthHeader(),
      "Content-Type": "application/json",
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.description || "Razorpay request failed");
  }

  return data;
};

const ALLOWED_REPORT_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

const ALLOWED_REPORT_EXTENSIONS = new Set(["pdf", "jpg", "jpeg", "png"]);

const cleanReportValue = (value) =>
  typeof value === "string" ? value.trim() : "";

const getReportMimeType = (url) => {
  const dataUrlMatch = cleanReportValue(url).match(/^data:([^;,]+)[;,]/i);
  return dataUrlMatch?.[1]?.toLowerCase() || "";
};

const getReportExtension = (filename = "") => {
  const cleanName = cleanReportValue(filename).split("?")[0].split("#")[0];
  const lastDotIndex = cleanName.lastIndexOf(".");
  return lastDotIndex >= 0
    ? cleanName.slice(lastDotIndex + 1).toLowerCase()
    : "";
};

const isSupportedReportFile = ({ url, filename, mimeType }) => {
  const normalizedMimeType = cleanReportValue(
    mimeType || getReportMimeType(url),
  ).toLowerCase();
  const extension = getReportExtension(filename || url);

  if (normalizedMimeType && ALLOWED_REPORT_MIME_TYPES.has(normalizedMimeType))
    return true;
  return Boolean(extension && ALLOWED_REPORT_EXTENSIONS.has(extension));
};

const getDataUrlSize = (url) => {
  const cleanUrl = cleanReportValue(url);
  const commaIndex = cleanUrl.indexOf(",");
  if (!cleanUrl.startsWith("data:") || commaIndex < 0) return 0;

  const base64Payload = cleanUrl.slice(commaIndex + 1);
  return Math.ceil((base64Payload.length * 3) / 4);
};

const buildPaymentDetails = (appointment) => ({
  payment: appointment?.payment,
  paymentMethod: appointment?.paymentMethod,
  paymentStatus: appointment?.paymentStatus,
  razorpayOrderId: appointment?.razorpayOrderId,
  razorpayPaymentId: appointment?.razorpayPaymentId,
  razorpayRefundId: appointment?.razorpayRefundId,
  paidAt: appointment?.paidAt,
  refundedAt: appointment?.refundedAt,
});

const getDisplayAppointmentId = (appointment) =>
  appointment?.appointmentId ||
  appointment?.displayAppointmentId ||
  buildAppointmentDisplayId(appointment);

const slotDateRegex = /^\d{2}-\d{2}-\d{4}$/;
const slotTimeRegex = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/i;
const phoneRegex = /^[6-9]\d{9}$/;
const normalizeIndianPhone = (phone = "") => {
  const digits = String(phone).replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91")
    ? digits.slice(2)
    : digits;
};
const activeSlotStatuses = ["pending", "confirmed", "completed", "rescheduled"];
const scopedAppointmentQuery = (req, query = {}) => ({
  ...query,
  ...getHospitalScope(req),
});

const statusLabels = {
  pending: "Pending",
  confirmed: "Confirmed",
  completed: "Completed",
  cancel: "Cancelled",
  rescheduled: "Rescheduled",
  missed: "Missed Appointment",
};

const normalizeAppointmentStatus = (status) => {
  if (status === "cancelled" || status === "rejected") return "cancel";
  if (status === "missed appointment" || status === "missed_appointment")
    return "missed";
  return status;
};

const getStatusLabel = (status) => statusLabels[status] || status || "Pending";

const pushStatusHistory = (
  appointment,
  status,
  reason = "",
  actor = "System",
) => {
  appointment.statusHistory.push({
    status,
    reason,
    actor,
    changedAt: new Date(),
  });
};

const parseSlotDateTime = (slotDate, slotTime) => {
  const [day, month, year] = String(slotDate || "")
    .split("-")
    .map(Number);
  const match = String(slotTime || "").match(/^(\d{1,2}):(\d{2})\s?(AM|PM)$/i);
  if (!day || !month || !year || !match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = match[3].toUpperCase();
  if (meridiem === "PM" && hour !== 12) hour += 12;
  if (meridiem === "AM" && hour === 12) hour = 0;
  return new Date(year, month - 1, day, hour, minute, 0, 0);
};

const buildReminders = (slotDate, slotTime, doctorName = "") => {
  const appointmentAt = parseSlotDateTime(slotDate, slotTime);
  if (!appointmentAt) return [];
  const doctorLabel = doctorName ? `with ${doctorName}` : "with your doctor";
  return [
    {
      type: "one_day_before",
      message: `Your appointment ${doctorLabel} is tomorrow at ${slotTime}.`,
      remindAt: new Date(appointmentAt.getTime() - 24 * 60 * 60 * 1000),
    },
    {
      type: "one_hour_before",
      message: `Reminder: your appointment ${doctorLabel} begins in 1 hour at ${slotTime}.`,
      remindAt: new Date(appointmentAt.getTime() - 60 * 60 * 1000),
    },
  ];
};

const createReminderNotifications = async ({
  appointment,
  patient,
  doctor,
}) => {
  await Promise.all(
    buildReminders(appointment.slotDate, appointment.slotTime, doctor?.name).map((reminder) =>
      Promise.all([
        createNotification({
          type: "appointment_reminder",
          title: "Appointment reminder",
          message: reminder.message,
          priority: "normal",
          link: `/user/appointments/${appointment._id}`,
          actorName: "HealPoint",
          recipientId: patient?._id,
          recipientRole: "Patient",
          refModel: "appointment",
          refId: appointment._id,
        }),
        createNotification({
          type: "appointment_reminder",
          title: "Appointment reminder",
          message: `Your patient ${patient?.name || "a patient"} has an appointment on ${appointment.slotDate} at ${appointment.slotTime}.`,
          priority: "normal",
          link: `/doctor-panel/${doctor?._id}`,
          actorName: "HealPoint",
          recipientId: doctor?._id,
          recipientRole: "Doctor",
          refModel: "appointment",
          refId: appointment._id,
          hospitalId: appointment.hospitalId,
        }),
      ]),
    ),
  );
};

const buildPatientHistory = async (
  userId,
  currentAppointmentId,
  hospitalId,
) => {
  const appointmentQuery = { userId, _id: { $ne: currentAppointmentId } };
  if (hospitalId) appointmentQuery.hospitalId = hospitalId;
  const [appointments, reviews] = await Promise.all([
    appointmentModel
      .find(appointmentQuery)
      .populate("doctorId", "name speciality department")
      .sort({ createdAt: -1 })
      .limit(10),
    reviewModel
      .find({ patientId: userId })
      .populate("doctorId", "name speciality hospitalId")
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  const completedOrVisited = appointments.filter((item) =>
    ["completed", "rescheduled", "missed"].includes(item.status),
  );
  const scopedReviews = hospitalId
    ? reviews.filter(
        (review) => String(review.doctorId?.hospitalId) === String(hospitalId),
      )
    : reviews;
  return {
    previousAppointments: appointments.map((item) => ({
      appointmentId: item._id,
      displayAppointmentId: getDisplayAppointmentId(item),
      doctorName: item.doctorId?.name || "Doctor",
      doctorSpeciality: item.doctorId?.speciality || item.doctorId?.department,
      bookingDate: item.slotDate,
      bookingTime: item.slotTime,
      status: item.status,
      statusLabel: getStatusLabel(item.status),
    })),
    previousDoctors: [
      ...new Set(
        appointments.map((item) => item.doctorId?.name).filter(Boolean),
      ),
    ],
    previousReviews: scopedReviews.map((review) => ({
      doctorName: review.doctorName || review.doctorId?.name,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      createdAt: review.createdAt,
    })),
    totalAppointments: appointments.length + 1,
    missedAppointments: appointments.filter((item) => item.status === "missed")
      .length,
    lastVisitDate:
      completedOrVisited[0]?.slotDate || appointments[0]?.slotDate || null,
  };
};

//validate a slot against server's real-world time before booking
export const validateAppointmentSlot = async (req, res) => {
  try {
    const { slotDate, slotTime } = req.body;
    const doctorId = req.params.doctorId || req.body.doctorId;

    if (!doctorId) {
      return res.status(400).send({
        success: false,
        message: "Doctor ID is required",
      });
    }

    const doctor = await doctorModel.findById(doctorId);
    if (!doctor) {
      return res.status(404).send({
        success: false,
        message: "Doctor not found",
      });
    }

    const timeValidationError = validateSlotTime({
      slotDate,
      slotTime,
      doctor,
    });
    if (timeValidationError) {
      return res.status(200).send({
        success: false,
        available: false,
        message: timeValidationError,
      });
    }

    const existingSlot = await appointmentModel.exists({
      doctorId: doctor._id,
      hospitalId: doctor.hospitalId,
      slotDate,
      slotTime,
      status: { $in: activeSlotStatuses },
    });

    if (existingSlot) {
      return res.status(200).send({
        success: false,
        available: false,
        message: "This slot is already booked. Please choose another time.",
      });
    }

    res.status(200).send({
      success: true,
      available: true,
      message: "Slot is available",
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error validating appointment slot",
      error,
    });
  }
};

//create
export const bookAppointment = async (req, res) => {
  try {
    const userId = req.user?.id;
    const {
      doctorId,
      slotDate,
      slotTime,
      paymentMethod = "cash",
      consultationType = "clinic",
    } = req.body;
    if (!userId || !doctorId || !slotTime || !slotDate) {
      return res.status(400).send({
        success: false,
        message: "Please provide all required booking fields",
      });
    }

    if (!slotDateRegex.test(slotDate) || !slotTimeRegex.test(slotTime)) {
      return res.status(400).send({
        success: false,
        message: "Please select a valid appointment date and time",
      });
    }

    const patient = await userModel.findById(userId).select("name email phone");
    if (!patient) {
      return res.status(404).send({
        success: false,
        message: "Patient not found",
      });
    }

    const normalizedPhone = normalizeIndianPhone(patient.phone);
    if (!normalizedPhone) {
      return res.status(400).send({
        success: false,
        message:
          "Please add a phone number to your profile before booking an appointment.",
      });
    }

    if (!phoneRegex.test(normalizedPhone)) {
      return res.status(400).send({
        success: false,
        message:
          "Please provide a valid 10-digit Indian phone number starting with 6, 7, 8, or 9.",
      });
    }

    if (!["cash", "online"].includes(paymentMethod)) {
      return res.status(400).send({
        success: false,
        message: "Please select a valid payment method",
      });
    }

    if (!["clinic", "video"].includes(consultationType)) {
      return res.status(400).send({
        success: false,
        message: "Please select a valid consultation type",
      });
    }

    const doctor = await doctorModel.findById(doctorId);
    if (!doctor) {
      return res.status(404).send({
        success: false,
        message: "Doctor not found",
      });
    }

    // Every appointment has a mandatory, immutable hospital owner.
    if (!doctor.hospitalId) {
      return res.status(422).send({
        success: false,
        message: "This doctor is not assigned to a hospital",
      });
    }

    // Deactivated doctors must not be bookable in the User Portal. Their record
    // and past appointment history stay intact, but no new appointments can be
    // created while isActive is false.
    if (doctor.isActive === false) {
      return res.status(400).send({
        success: false,
        message: "This doctor is currently not accepting new appointments",
      });
    }

    const hospital = await hospitalModel
      .findOne({ _id: doctor.hospitalId, isActive: true })
      .select("_id name");
    if (!hospital) {
      return res.status(403).send({
        success: false,
        message:
          "This hospital is currently inactive and cannot accept new appointments",
      });
    }

    if (!doctor.available) {
      return res.status(400).send({
        success: false,
        message: "Doctor is currently not available for appointment",
      });
    }

    if (!doctor.consultationTypes?.includes(consultationType)) {
      return res.status(400).send({
        success: false,
        message: "Selected consultation type is not available for this doctor",
      });
    }

    // Server-side real-time validation (source of truth — never trust the client alone)
    const timeValidationError = validateSlotTime({
      slotDate,
      slotTime,
      doctor,
    });
    if (timeValidationError) {
      return res.status(400).send({
        success: false,
        message: timeValidationError,
      });
    }

    const existingSlot = await appointmentModel.findOne({
      doctorId,
      slotDate,
      slotTime,
      status: { $in: activeSlotStatuses },
    });

    if (existingSlot) {
      return res.status(409).send({
        success: false,
        message: "This slot was just booked. Please choose another time.",
      });
    }

    const appointment = new appointmentModel({
      userId,
      doctorId,
      hospitalId: doctor.hospitalId,
      hospitalName: doctor.hospitalName,
      slotDate,
      slotTime,
      patientPhone: normalizedPhone,
      amount: doctor.fees,
      consultationType,
      status: "pending",
      paymentMethod,
      paymentStatus:
        paymentMethod === "online" ? "online_pending" : "cash_pending",
      reminders: buildReminders(slotDate, slotTime, doctor.name),
      statusHistory: [
        {
          status: "pending",
          reason: "Appointment booked and waiting for approval",
          actor: "Patient",
        },
      ],
      appointmentHistory: [
        {
          event: "booked",
          toDate: slotDate,
          toTime: slotTime,
          actor: "Patient",
          reason: "New appointment requested",
        },
      ],
    });

    await appointment.save();

    let razorpayOrder = null;
    if (paymentMethod === "online") {
      razorpayOrder = await razorpayRequest("/orders", {
        method: "POST",
        body: {
          amount: getAmountInPaise(doctor.fees),
          currency: "INR",
          receipt: `appointment_${appointment._id}`,
          notes: {
            appointmentId: String(appointment._id),
            userId: String(userId),
            doctorId: String(doctorId),
          },
        },
      });

      appointment.razorpayOrderId = razorpayOrder.id;
      await appointment.save();
    }

    await userModel.findByIdAndUpdate(userId, {
      $set: {
        lastActivityAt: new Date(),
        hospitalId: patient.hospitalId || doctor.hospitalId,
      },
      $inc: { "appointmentStats.totalBookings": 1 },
    });
    await createNotification({
      type: "appointment_new",
      title: "New appointment booked",
      message: `${patient?.name || "A patient"} booked an appointment with Dr. ${doctor.name} on ${slotDate} at ${slotTime}.`,
      priority: "high",
      link: `/doctor-panel/${doctor._id}`,
      actorName: patient?.name || "Patient",
      refModel: "appointment",
      refId: appointment._id,
      recipientId: doctor._id,
      recipientRole: "Doctor",
      hospitalId: appointment.hospitalId,
    });
    await createNotification({
      type: "appointment_booked",
      title: "Appointment request received",
      message: `Your appointment with Dr. ${doctor.name} is booked for ${slotDate} at ${slotTime}.`,
      priority: "high",
      link: `/user/appointments/${appointment._id}`,
      refModel: "appointment",
      refId: appointment._id,
      recipientId: patient._id,
      recipientRole: "Patient",
    });
    const confirmation = `HealPoint: Appointment with Dr. ${doctor.name} booked for ${slotDate} at ${slotTime}.`;
    await Promise.allSettled([
      patient.email &&
        sendEmail({
          to: patient.email,
          subject: "Appointment booked | HealPoint",
          body: `<h2>Appointment booked</h2><p>${confirmation}</p>`,
        }),
      patient.phone && sendSms({ to: patient.phone, body: confirmation }),
      doctor.email &&
        sendEmail({
          to: doctor.email,
          subject: "New appointment | HealPoint",
          body: `<p>${patient.name} booked an appointment for ${slotDate} at ${slotTime}.</p>`,
        }),
    ]);
    await createReminderNotifications({ appointment, patient, doctor });

    res.status(201).send({
      success: true,
      message: "Appointment Book Successfully",
      appointment,
      razorpayOrder,
      razorpayKey: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error In create appointment API",
      error,
    });
  }
};

//get all appointments
export const getAllAppointments = async (req, res) => {
  try {
    if (req.user?.isSuperAdmin) {
      const [totalCount, statusCounts] = await Promise.all([
        appointmentModel.countDocuments({}),
        appointmentModel.aggregate([
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
      ]);
      return res.status(200).send({
        success: true,
        message:
          "Appointment records are private to patients and their hospital care team",
        privacyRestricted: true,
        totalCount,
        statusCounts,
        appointments: [],
      });
    }
    const appointments = await appointmentModel
      .find(scopedAppointmentQuery(req))
      .populate("userId", "name email phone")
      .populate(
        "doctorId",
        "name email phone speciality department hospitalName",
      )
      .populate("hospitalId", "name slug logo location")
      .sort({ createdAt: -1 });
    res.status(200).send({
      success: true,
      message: "All Appointments",
      totalCount: appointments.length,
      appointments,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error In get all appointment API",
      error,
    });
  }
};

//get details
export const getAppointmentDetails = async (req, res) => {
  try {
    if (req.user?.isSuperAdmin) {
      return res.status(403).send({
        success: false,
        message: "Super Admin cannot access private appointment details",
      });
    }
    const { id } = req.params;
    if (!id) {
      return res.status(404).send({
        success: false,
        message: "Please Prvide Appointment ID",
      });
    }
    const appointment = await appointmentModel.findOne(
      scopedAppointmentQuery(req, { _id: id }),
    );
    if (!appointment) {
      return res.status(404).send({
        success: false,
        message: "no Appointment foud with this ID",
      });
    }
    //find user & doctor
    const user = await userModel.findOne({ _id: appointment?.userId });
    const doctor = await doctorModel.findOne({ _id: appointment?.doctorId });
    const patientHistory = await buildPatientHistory(
      appointment.userId,
      appointment._id,
      appointment.hospitalId,
    );
    res.status(200).send({
      success: true,
      message: "Appointment Details Fetched Successfully",
      appointmentDetails: {
        _id: appointment?._id,
        appointmentId: getDisplayAppointmentId(appointment),
        mongoAppointmentId: appointment?._id,
        userId: user?._id,
        clientName: user?.name,
        clientPhone: appointment?.patientPhone || user?.phone,
        clientEmail: user?.email,
        doctorName: doctor?.name,
        hospitalId: appointment?.hospitalId,
        hospitalName: appointment?.hospitalName || doctor?.hospitalName,
        doctorPhone: doctor?.phone,
        doctorEmail: doctor?.email,
        doctorSignatureImage: doctor?.signatureImage,
        bookingDate: appointment?.slotDate,
        bookingTime: appointment?.slotTime,
        amount: appointment?.amount,
        bookingStatus: appointment?.status,
        bookingStatusLabel: getStatusLabel(appointment?.status),
        statusHistory: appointment?.statusHistory || [],
        medicalReports: appointment?.medicalReports || [],
        diagnosis: appointment?.diagnosis,
        prescription: appointment?.prescription,
        medicalNotes: appointment?.medicalNotes,
        followUpAdvice: appointment?.followUpAdvice,
        appointmentHistory: appointment?.appointmentHistory || [],
        reminders: appointment?.reminders || [],
        patientHistory,
        ...buildPaymentDetails(appointment),
        createdAt: appointment?.createdAt,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error In get  appointment details API",
      error,
    });
  }
};

//change status
export const updateAppointmentSattus = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(404).send({
        success: false,
        message: "Please Prvide Appointment ID",
      });
    }
    const { appoinmtentStatus, reason = "" } = req.body;
    if (!appoinmtentStatus) {
      return res.status(404).send({
        success: false,
        message: "Please Prvide appoinmtent Status",
      });
    }
    const appointment = await appointmentModel.findOne(
      scopedAppointmentQuery(req, { _id: id }),
    );
    if (!appointment) {
      return res.status(404).send({
        success: false,
        message: "Appointment not found",
      });
    }

    const nextStatus = normalizeAppointmentStatus(appoinmtentStatus);
    if (!APPOINTMENT_STATUSES.includes(nextStatus)) {
      return res.status(400).send({
        success: false,
        message: "Please provide a valid appointment status",
      });
    }

    const wasPaymentPaid = appointment.paymentStatus === "paid";
    appointment.status = nextStatus;
    pushStatusHistory(appointment, nextStatus, reason, "Admin");
    appointment.appointmentHistory.push({
      event:
        nextStatus === "cancel" ? "rejected_or_cancelled" : "status_updated",
      toDate: appointment.slotDate,
      toTime: appointment.slotTime,
      reason,
      actor: "Admin",
    });

    if (nextStatus === "completed" && appointment.paymentMethod === "cash") {
      appointment.payment = true;
      appointment.paymentStatus = "paid";
      appointment.paidAt = new Date();
      await userModel.findByIdAndUpdate(appointment.userId, {
        $set: { lastActivityAt: new Date() },
        $inc: { "appointmentStats.completedBookings": 1 },
      });
    }

    if (
      nextStatus === "cancel" &&
      appointment.paymentStatus !== "paid" &&
      appointment.paymentStatus !== "refunded"
    ) {
      appointment.paymentStatus = "failed";
    }

    if (nextStatus === "cancel") {
      appointment.cancelledAt = new Date();
      await userModel.findByIdAndUpdate(appointment.userId, {
        $set: { lastActivityAt: new Date() },
        $inc: { "appointmentStats.cancelledBookings": 1 },
      });
    }

    if (nextStatus === "missed") {
      await userModel.findByIdAndUpdate(appointment.userId, {
        $set: { lastActivityAt: new Date() },
        $inc: { "appointmentStats.missedAppointments": 1 },
      });
    }

    await appointment.save();

    if (
      nextStatus === "completed" &&
      appointment.paymentMethod === "cash" &&
      appointment.paymentStatus === "paid" &&
      !wasPaymentPaid
    ) {
      const [patient, doctor] = await Promise.all([
        userModel.findById(appointment.userId).select("name phone"),
        doctorModel.findById(appointment.doctorId).select("name"),
      ]);
      await createNotification({
        type: "payment_success",
        title: "Payment marked successful",
        message: `${patient?.name || "A patient"} cash payment for Dr. ${doctor?.name || "Doctor"} was completed.`,
        priority: "normal",
        link: `/appointment-details/${appointment._id}`,
        actorName: "Admin",
        refModel: "appointment",
        refId: appointment._id,
      });
      await notifyPaymentSms({ patient, doctor, appointment });
    }

    if (nextStatus === "cancel") {
      const [patient, doctor] = await Promise.all([
        userModel.findById(appointment.userId).select("name"),
        doctorModel.findById(appointment.doctorId).select("name"),
      ]);
      await createNotification({
        type: "appointment_cancelled",
        title: "Appointment cancelled",
        message: `${patient?.name || "A patient"} appointment with Dr. ${doctor?.name || "Doctor"} was cancelled.`,
        priority: "high",
        link: `/appointment-details/${appointment._id}`,
        actorName: patient?.name || "Patient",
        refModel: "appointment",
        refId: appointment._id,
      });
    }

    const [statusPatient, statusDoctor] = await Promise.all([
      userModel.findById(appointment.userId).select("name email phone"),
      doctorModel.findById(appointment.doctorId).select("name email phone"),
    ]);
    const statusMessage = `Your appointment with Dr. ${statusDoctor?.name || "Doctor"} is ${getStatusLabel(nextStatus)}.${reason ? ` Reason: ${reason}` : ""}`;
    await createNotification({
      type: "appointment_status",
      title: `Appointment ${getStatusLabel(nextStatus)}`,
      message: statusMessage,
      priority:
        nextStatus === "cancel" || nextStatus === "missed" ? "high" : "normal",
      link: `/user/appointments/${appointment._id}`,
      actorName: "Admin",
      refModel: "appointment",
      refId: appointment._id,
      hospitalId: appointment.hospitalId,
      recipientId: statusPatient?._id,
      recipientRole: "Patient",
    });
    await createNotification({
      type: "appointment_status",
      title: `Appointment ${getStatusLabel(nextStatus)}`,
      message: `Appointment with ${statusPatient?.name || "patient"} is ${getStatusLabel(nextStatus)}.${reason ? ` Reason: ${reason}` : ""}`,
      priority: nextStatus === "cancel" ? "high" : "normal",
      link: `/appointments/${appointment._id}`,
      actorName: "Admin",
      refModel: "appointment",
      refId: appointment._id,
      recipientId: statusDoctor?._id,
      recipientRole: "Doctor",
      hospitalId: appointment.hospitalId,
    });
    await Promise.allSettled([
      statusPatient?.email &&
        sendEmail({
          to: statusPatient.email,
          subject: `Appointment ${getStatusLabel(nextStatus)} | HealPoint`,
          body: `<h2>Appointment update</h2><p>${statusMessage}</p>`,
        }),
      statusPatient?.phone &&
        sendSms({
          to: statusPatient.phone,
          body: `HealPoint: ${statusMessage}`,
        }),
      statusDoctor?.email &&
        sendEmail({
          to: statusDoctor.email,
          subject: `Appointment ${getStatusLabel(nextStatus)} | HealPoint`,
          body: `<p>Appointment with ${statusPatient?.name || "patient"} is ${getStatusLabel(nextStatus)}.</p>`,
        }),
    ]);

    res.status(200).send({
      success: true,
      message: "Appointment Status Has Been Updated",
      appointment,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error In update status  appointment  API",
      error,
    });
  }
};

//user appointments
export const getUserAppointments = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(404).send({
        success: false,
        message: "Please Prvide Appointment ID",
      });
    }
    const user = await userModel.findById(id);
    if (!user) {
      return res.status(404).send({
        success: false,
        message: "user not found",
      });
    }
    const isHospitalAdmin =
      req.user?.isAdmin &&
      req.user?.role === "Hospital Admin" &&
      req.user?.hospitalId;
    if (String(user._id) !== String(req.user.id) && !isHospitalAdmin) {
      return res.status(403).send({
        success: false,
        message: "You can only view your own appointments",
      });
    }

    const appoinmtent = await appointmentModel
      .find(scopedAppointmentQuery(req, { userId: user?._id }))
      .populate(
        "doctorId",
        "name speciality department image rating reviewCount hospitalName",
      )
      .populate("hospitalId", "name slug logo location")
      .sort({ createdAt: -1 });
    res.status(200).send({
      success: true,
      message: "Your Appointments",
      totalCount: appoinmtent.length,
      appoinmtent,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error In get User appointment  API",
      error,
    });
  }
};

//get user appontment details
export const getUserAppointmentDetails = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(404).send({
        success: false,
        message: "Please Prvide Appointment ID",
      });
    }

    const appointment = await appointmentModel.findOne(
      scopedAppointmentQuery(req, { _id: id }),
    );
    if (!appointment) {
      return res.status(404).send({
        success: false,
        message: "Appointment not found",
      });
    }
    const isHospitalAdmin =
      req.user?.isAdmin &&
      req.user?.role === "Hospital Admin" &&
      req.user?.hospitalId;
    if (
      String(appointment.userId) !== String(req.user.id) &&
      !isHospitalAdmin
    ) {
      return res.status(403).send({
        success: false,
        message: "You can only view your own appointments",
      });
    }
    const doctor = await doctorModel.findOne({ _id: appointment?.doctorId });
    const patientHistory = await buildPatientHistory(
      appointment.userId,
      appointment._id,
    );

    res.status(200).send({
      success: true,
      message: "Appointment Details Fetched Successfully",
      appointmentDetails: {
        _id: appointment?._id,
        appointmentId: getDisplayAppointmentId(appointment),
        mongoAppointmentId: appointment?._id,
        doctorName: doctor?.name,
        hospitalId: appointment?.hospitalId,
        hospitalName: appointment?.hospitalName || doctor?.hospitalName,
        doctorPhone: doctor?.phone,
        doctorEmail: doctor?.email,
        doctorSignatureImage: doctor?.signatureImage,
        bookingDate: appointment?.slotDate,
        bookingTime: appointment?.slotTime,
        amount: appointment?.amount,
        bookingStatus: appointment?.status,
        bookingStatusLabel: getStatusLabel(appointment?.status),
        patientPhone: appointment?.patientPhone,
        statusHistory: appointment?.statusHistory || [],
        medicalReports: appointment?.medicalReports || [],
        appointmentHistory: appointment?.appointmentHistory || [],
        reminders: appointment?.reminders || [],
        patientHistory,
        ...buildPaymentDetails(appointment),
        createdAt: appointment?.createdAt,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error In get  appointment details API",
      error,
    });
  }
};

//update user booking sattaus
export const cancelAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(404).send({
        success: false,
        message: "Please Prvide Appointment ID",
      });
    }
    const appoinmtent = await appointmentModel.findOne(
      scopedAppointmentQuery(req, { _id: id }),
    );
    if (!appoinmtent) {
      return res.status(404).send({
        success: false,
        message: "No Appointment found wiuth this ID",
      });
    }

    const isHospitalAdmin =
      req.user?.isAdmin &&
      req.user?.role === "Hospital Admin" &&
      req.user?.hospitalId;
    if (
      String(appoinmtent.userId) !== String(req.user.id) &&
      !isHospitalAdmin
    ) {
      return res.status(403).send({
        success: false,
        message: "You can only cancel your own appointments",
      });
    }

    appoinmtent.status = "cancel";
    appoinmtent.cancelledAt = new Date();
    const cancelActor = isHospitalAdmin ? "Hospital Admin" : "Patient";
    pushStatusHistory(
      appoinmtent,
      "cancel",
      isHospitalAdmin ? "Cancelled by hospital admin" : "Cancelled by patient",
      cancelActor,
    );
    appoinmtent.appointmentHistory.push({
      event: "cancelled",
      fromDate: appoinmtent.slotDate,
      fromTime: appoinmtent.slotTime,
      reason: "Cancelled by patient",
      actor: cancelActor,
    });
    if (
      appoinmtent.paymentStatus !== "paid" &&
      appoinmtent.paymentStatus !== "refunded"
    ) {
      appoinmtent.paymentStatus = "failed";
    }
    await appoinmtent.save();
    await userModel.findByIdAndUpdate(appoinmtent.userId, {
      $set: { lastActivityAt: new Date() },
      $inc: { "appointmentStats.cancelledBookings": 1 },
    });
    const [patient, doctor] = await Promise.all([
      userModel.findById(appoinmtent.userId).select("name"),
      doctorModel.findById(appoinmtent.doctorId).select("name"),
    ]);
    await createNotification({
      type: "appointment_cancelled",
      title: "Appointment cancelled by patient",
      message: `${patient?.name || "A patient"} cancelled an appointment with Dr. ${doctor?.name || "Doctor"}.`,
      priority: "high",
      link: `/user/appointments/${appoinmtent._id}`,
      actorName: cancelActor,
      refModel: "appointment",
      refId: appoinmtent._id,
      recipientId: appoinmtent.userId,
      recipientRole: "Patient",
      hospitalId: appoinmtent.hospitalId,
    });
    res.status(200).send({
      success: true,
      message: "Appointment Cancelled Successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error In cancel  appointment  API",
      error,
    });
  }
};

//reschedule appointment
export const rescheduleAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const { slotDate, slotTime, reason = "" } = req.body;

    if (
      !slotDateRegex.test(slotDate || "") ||
      !slotTimeRegex.test(slotTime || "")
    ) {
      return res.status(400).send({
        success: false,
        message: "Please select a valid appointment date and time",
      });
    }

    const appointment = await appointmentModel.findOne(
      scopedAppointmentQuery(req, { _id: id }),
    );
    if (!appointment) {
      return res.status(404).send({
        success: false,
        message: "Appointment not found",
      });
    }

    const isHospitalAdmin =
      req.user?.isAdmin &&
      req.user?.role === "Hospital Admin" &&
      req.user?.hospitalId;
    if (
      String(appointment.userId) !== String(req.user.id) &&
      !isHospitalAdmin
    ) {
      return res.status(403).send({
        success: false,
        message: "You can only reschedule your own appointments",
      });
    }

    if (["completed", "cancel", "missed"].includes(appointment.status)) {
      return res.status(400).send({
        success: false,
        message:
          "Completed, cancelled, or missed appointments cannot be rescheduled",
      });
    }

    const rescheduleDoctor = await doctorModel.findById(appointment.doctorId);
    if (!rescheduleDoctor) {
      return res
        .status(404)
        .send({ success: false, message: "Doctor not found" });
    }

    // Server-side real-time validation for rescheduling
    const timeValidationError = validateSlotTime({
      slotDate,
      slotTime,
      doctor: rescheduleDoctor,
    });
    if (timeValidationError) {
      return res.status(400).send({
        success: false,
        message: timeValidationError,
      });
    }

    const existingSlot = await appointmentModel.findOne({
      _id: { $ne: appointment._id },
      doctorId: appointment.doctorId,
      hospitalId: appointment.hospitalId,
      slotDate,
      slotTime,
      status: { $in: activeSlotStatuses },
    });

    if (existingSlot) {
      return res.status(409).send({
        success: false,
        message: "This slot was just booked. Please choose another time.",
      });
    }

    const oldDate = appointment.slotDate;
    const oldTime = appointment.slotTime;
    appointment.slotDate = slotDate;
    appointment.slotTime = slotTime;
    appointment.status = "rescheduled";
    appointment.reminders = buildReminders(slotDate, slotTime, rescheduleDoctor?.name);
    const rescheduleActor = isHospitalAdmin ? "Hospital Admin" : "Patient";
    pushStatusHistory(appointment, "rescheduled", reason, rescheduleActor);
    appointment.appointmentHistory.push({
      event: "rescheduled",
      fromDate: oldDate,
      fromTime: oldTime,
      toDate: slotDate,
      toTime: slotTime,
      reason,
      actor: rescheduleActor,
    });

    await appointment.save();

    const [patient, doctor] = await Promise.all([
      userModel.findById(appointment.userId).select("name"),
      doctorModel.findById(appointment.doctorId).select("name"),
    ]);
    await createNotification({
      type: "appointment_rescheduled",
      title: "Appointment rescheduled",
      message: `${patient?.name || "Patient"} appointment with Dr. ${
        doctor?.name || "Doctor"
      } moved from ${oldDate} at ${oldTime} to ${slotDate} at ${slotTime}.`,
      priority: "high",
      link: `/user/appointments/${appointment._id}`,
      actorName: rescheduleActor,
      refModel: "appointment",
      refId: appointment._id,
      recipientId: appointment.userId,
      recipientRole: "Patient",
      hospitalId: appointment.hospitalId,
      hospitalId: appointment.hospitalId,
    });
    await createReminderNotifications({ appointment, patient, doctor });

    res.status(200).send({
      success: true,
      message: "Appointment rescheduled successfully",
      appointment,
    });
  } catch (error) {
    console.log(error);
    if (error?.code === 11000) {
      return res.status(409).send({
        success: false,
        message:
          "This slot is no longer available. Please choose another time.",
      });
    }
    res.status(500).send({
      success: false,
      message: "Error In reschedule appointment API",
      error,
    });
  }
};

//verify online payment
export const verifyAppointmentPayment = async (req, res) => {
  try {
    const {
      appointmentId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !appointmentId ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).send({
        success: false,
        message: "Missing payment verification details",
      });
    }

    const appointment = await appointmentModel.findOne({
      _id: appointmentId,
      userId: req.user.id,
    });
    if (!appointment) {
      return res.status(404).send({
        success: false,
        message: "Appointment not found",
      });
    }

    if (String(appointment.userId) !== String(req.user.id)) {
      return res.status(403).send({
        success: false,
        message: "Unauthorized payment verification",
      });
    }

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${appointment.razorpayOrderId}|${razorpay_payment_id}`)
      .digest("hex");

    if (
      appointment.razorpayOrderId !== razorpay_order_id ||
      expectedSignature !== razorpay_signature
    ) {
      appointment.paymentStatus = "failed";
      await appointment.save();
      return res.status(400).send({
        success: false,
        message: "Payment verification failed",
      });
    }

    appointment.payment = true;
    if (appointment.status !== "pending") {
      appointment.status = "confirmed";
      pushStatusHistory(appointment, "confirmed", "Payment verified", "System");
    }
    appointment.paymentStatus = "paid";
    appointment.razorpayPaymentId = razorpay_payment_id;
    appointment.razorpaySignature = razorpay_signature;
    appointment.paidAt = new Date();
    await appointment.save();
    let razorpayPayment = null;
    try {
      razorpayPayment = await razorpayRequest(
        `/payments/${razorpay_payment_id}`,
      );
    } catch (error) {
      console.log("Razorpay payment contact lookup failed:", error.message);
    }

    const [patient, doctor] = await Promise.all([
      userModel.findById(appointment.userId).select("name phone"),
      doctorModel.findById(appointment.doctorId).select("name"),
    ]);
    await createNotification({
      type: "payment_success",
      title: "Payment successful",
      message: `${patient?.name || "A patient"} completed online payment for Dr. ${doctor?.name || "Doctor"}.`,
      priority: "high",
      link: `/appointment-details/${appointment._id}`,
      actorName: patient?.name || "Patient",
      refModel: "appointment",
      refId: appointment._id,
      hospitalId: appointment.hospitalId,
    });
    await notifyPaymentSms({
      patient,
      doctor,
      appointment,
      phone: razorpayPayment?.contact,
    });

    res.status(200).send({
      success: true,
      message: "Payment verified successfully",
      appointment,
    });
  } catch (error) {
    console.log(error);
    if (error?.code === 11000) {
      return res.status(409).send({
        success: false,
        message:
          "This slot is no longer available. Please choose another time.",
      });
    }
    res.status(500).send({
      success: false,
      message: "Error In verify payment API",
      error,
    });
  }
};

//refund online payment
export const refundAppointmentPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const appointment = await appointmentModel.findOne(
      scopedAppointmentQuery(req, { _id: id }),
    );

    if (!appointment) {
      return res.status(404).send({
        success: false,
        message: "Appointment not found",
      });
    }

    if (
      appointment.paymentMethod !== "online" ||
      appointment.paymentStatus !== "paid" ||
      !appointment.razorpayPaymentId
    ) {
      return res.status(400).send({
        success: false,
        message: "Only paid online appointments can be refunded",
      });
    }

    const refund = await razorpayRequest(
      `/payments/${appointment.razorpayPaymentId}/refund`,
      {
        method: "POST",
        body: {
          amount: getAmountInPaise(appointment.amount),
          notes: {
            appointmentId: String(appointment._id),
          },
        },
      },
    );

    appointment.payment = false;
    appointment.paymentStatus = "refunded";
    appointment.razorpayRefundId = refund.id;
    appointment.refundedAt = new Date();
    appointment.status = "cancel";
    pushStatusHistory(
      appointment,
      "cancel",
      "Payment refunded by admin",
      "Admin",
    );
    appointment.appointmentHistory.push({
      event: "refunded_and_cancelled",
      fromDate: appointment.slotDate,
      fromTime: appointment.slotTime,
      reason: "Payment refunded by admin",
      actor: "Admin",
    });
    await appointment.save();
    await createNotification({
      type: "admin_action",
      title: "Payment refunded",
      message: `Admin refunded Rs ${appointment.amount} for appointment ${getDisplayAppointmentId(appointment)}.`,
      priority: "high",
      link: `/appointment-details/${appointment._id}`,
      actorName: "Admin",
      refModel: "appointment",
      refId: appointment._id,
      hospitalId: appointment.hospitalId,
    });

    res.status(200).send({
      success: true,
      message: "Payment refunded successfully",
      appointment,
      refund,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: error.message || "Error In refund payment API",
      error,
    });
  }
};

export const uploadMedicalReport = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name: rawName,
      url: rawUrl,
      type: rawType,
      filename: rawFilename,
      mimeType: rawMimeType,
      size: rawSize,
    } = req.body || {};
    const name = cleanReportValue(rawName);
    const url = cleanReportValue(rawUrl);
    const type = cleanReportValue(rawType) || "report";
    const filename = cleanReportValue(rawFilename) || name;
    const mimeType = cleanReportValue(rawMimeType || getReportMimeType(url));

    if (!name || !url) {
      return res.status(400).send({
        success: false,
        message: "Report name and file URL are required",
      });
    }

    if (!isSupportedReportFile({ url, filename, mimeType })) {
      return res.status(400).send({
        success: false,
        message: "Only PDF, JPG, JPEG, and PNG reports are allowed",
      });
    }

    const reportSize = Number(rawSize) || getDataUrlSize(url);
    if (reportSize > 5 * 1024 * 1024) {
      return res.status(400).send({
        success: false,
        message: "File size should not exceed 5MB",
      });
    }

    const appointment = await appointmentModel.findOne(
      scopedAppointmentQuery(req, { _id: id }),
    );
    if (!appointment) {
      return res.status(404).send({
        success: false,
        message: "Appointment not found",
      });
    }

    const userId = req.user?.id || req.user?._id || req.user?.userId;

    if (!userId) {
      return res.status(401).send({
        success: false,
        message: "Unauthorized: User ID is missing",
      });
    }

    if (!appointment.userId) {
      return res.status(400).send({
        success: false,
        message: "Invalid appointment: User reference is missing",
      });
    }

    const authUser = await userModel
      .findById(userId)
      .select("isAdmin role hospitalId");
    const isOwner = String(appointment.userId) === String(userId);
    const isHospitalAdminForAppointment =
      authUser?.isAdmin &&
      authUser?.role === "Hospital Admin" &&
      authUser?.hospitalId &&
      String(authUser.hospitalId) === String(appointment.hospitalId);

    if (!isOwner && !isHospitalAdminForAppointment) {
      return res.status(403).send({
        success: false,
        message: "Unauthorized to upload reports for this appointment",
      });
    }

    appointment.medicalReports.push({
      name,
      url,
      type,
      filename,
      mimeType,
      size: reportSize || undefined,
      uploadedAt: new Date(),
    });

    await appointment.save();

    res.status(200).send({
      success: true,
      message: "Report uploaded successfully",
      appointment,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: error.message || "Error uploading report",
      error,
    });
  }
};
export const addDoctorNotes = async (req, res) => {
  try {
    const { id } = req.params;
    const { diagnosis, prescription, medicalNotes, followUpAdvice } = req.body;

    const appointment = await appointmentModel.findOne(
      scopedAppointmentQuery(req, { _id: id }),
    );
    if (!appointment) {
      return res.status(404).send({
        success: false,
        message: "Appointment not found",
      });
    }

    if (diagnosis !== undefined) appointment.diagnosis = diagnosis;
    if (prescription !== undefined) appointment.prescription = prescription;
    if (medicalNotes !== undefined) appointment.medicalNotes = medicalNotes;
    if (followUpAdvice !== undefined)
      appointment.followUpAdvice = followUpAdvice;

    await appointment.save();

    res.status(200).send({
      success: true,
      message: "Doctor notes saved successfully",
      appointment,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error adding doctor notes",
      error,
    });
  }
};
