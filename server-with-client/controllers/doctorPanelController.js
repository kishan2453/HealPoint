import appointmentModel, {
  APPOINTMENT_STATUSES,
} from "../models/appointmentsModel.js";
import doctorModel from "../models/doctorModel.js";
import notificationModel from "../models/notificationModel.js";
import reviewModel from "../models/reviewModel.js";
import userModel from "../models/userModel.js";
import { createNotification } from "../utils/createNotification.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import hospitalModel from "../models/hospitalModel.js";
import { ensureDefaultHospitals } from "./hospitalController.js";
import { validateSlotTime } from "../utils/appointmentTimeValidation.js";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^[6-9]\d{9}$/;
const strongPasswordRegex = /^.{6,}$/;

const getClientInfo = (req) => ({
  ip:
    req.headers["x-forwarded-for"]?.split(",")?.[0] ||
    req.ip ||
    req.socket?.remoteAddress ||
    "",
  userAgent: req.get("user-agent") || "",
});

const specialityAliases = {
  cardiology: "Cardiologist",
  cardiologist: "Cardiologist",
  orthopedic: "Orthopedic",
  orthopedics: "Orthopedic",
  dentist: "Dentist",
  dental: "Dentist",
  neurology: "Neurologist",
  neurologist: "Neurologist",
  dermatology: "Dermatologist",
  dermatologist: "Dermatologist",
  pediatrics: "Pediatrician",
  pediatrician: "Pediatrician",
  psychiatry: "Psychiatrist",
  psychiatrist: "Psychiatrist",
  ent: "ENT Specialist",
  "ent specialist": "ENT Specialist",
  ophthalmology: "Eye Specialist",
  "eye specialist": "Eye Specialist",
  physician: "General Physician",
  "general physician": "General Physician",
  surgeon: "Surgeon",
};

const normalizeSpeciality = (value = "") => {
  const trimmed = String(value).trim();
  return specialityAliases[trimmed.toLowerCase()] || trimmed;
};

const sanitizeDoctor = (doctor) => {
  const data = doctor?.toObject ? doctor.toObject() : { ...doctor };
  if (data) delete data.password;
  return data;
};

export const signupDoctor = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      confirmPassword,
      phone,
      hospitalId,
      department,
      category,
      speciality,
      specialization,
      experience,
    } = req.body || {};

    const normalizedEmail = String(email || "")
      .trim()
      .toLowerCase();
    const normalizedPhone = String(phone || "").replace(/\D/g, "");
    const rawSpecialization = String(
      specialization || speciality || department || category,
    ).trim();
    const doctorSpeciality = normalizeSpeciality(
      department || category || rawSpecialization,
    );
    const doctorDepartment = normalizeSpeciality(
      department || category || doctorSpeciality,
    );

    if (
      !name?.trim() ||
      !normalizedEmail ||
      !password ||
      !confirmPassword ||
      !normalizedPhone ||
      !hospitalId ||
      !doctorDepartment ||
      !doctorSpeciality ||
      experience === undefined
    ) {
      return res.status(400).send({
        success: false,
        message: "Please fill all required signup fields",
      });
    }

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).send({
        success: false,
        message: "Please enter a valid email address like doctor@gmail.com",
      });
    }

    if (!phoneRegex.test(normalizedPhone)) {
      return res.status(400).send({
        success: false,
        message: "Please enter a valid 10-digit Indian mobile number",
      });
    }

    if (!strongPasswordRegex.test(password)) {
      return res.status(400).send({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).send({
        success: false,
        message: "Password and confirm password do not match",
      });
    }

    const numericExperience = Number(experience);
    if (
      !Number.isFinite(numericExperience) ||
      numericExperience < 1 ||
      numericExperience > 60
    ) {
      return res.status(400).send({
        success: false,
        message: "Experience must be between 1 and 60 years",
      });
    }

    const exists = await doctorModel.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(409).send({
        success: false,
        message: "Doctor with this email already exists",
      });
    }

    await ensureDefaultHospitals();
    const hospital = await hospitalModel.findById(hospitalId);
    if (!hospital) {
      return res
        .status(400)
        .send({ success: false, message: "Please select a valid hospital" });
    }

    const doctor = await doctorModel.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: normalizedPhone,
      hospitalId: hospital._id,
      hospitalName: hospital.name,
      department: doctorDepartment,
      speciality: doctorSpeciality,
      specialization: rawSpecialization,
      experience: numericExperience,
      role: "doctor",
      verificationStatus: "Pending",
      isActive: true,
      degree: "Pending verification",
      fees: 500,
      about: `${name.trim()} has registered as a ${doctorSpeciality} and is pending admin verification.`,
      gender: "Other",
      address: hospital.location?.address || hospital.name,
      available: false,
      onlineStatus: "offline",
    });

    await createNotification({
      type: "doctor_added",
      title: "New doctor signup",
      message: `Dr. ${doctor.name} signed up and is pending verification.`,
      priority: "high",
      link: `/doctors/verification/${doctor._id}`,
      actorName: doctor.name,
      refModel: "doctor",
      refId: doctor._id,
      recipientId: doctor._id,
      recipientRole: "Doctor",
      hospitalId: doctor.hospitalId,
    });

    res.status(201).send({
      success: true,
      message:
        "Doctor signup successful. Your account is pending admin verification.",
      doctor: sanitizeDoctor(doctor),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).send({
        success: false,
        message: "Doctor with this email already exists",
      });
    }
    if (error.name === "ValidationError") {
      const message = Object.values(error.errors || {})
        .map((item) => item.message)
        .join(", ");
      return res.status(400).send({
        success: false,
        message: message || "Doctor signup validation failed",
      });
    }
    console.log(error);
    res.status(500).send({
      success: false,
      message: `Error in doctor signup: ${error.message}`,
    });
  }
};

export const loginDoctor = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).send({
        success: false,
        message: "Please provide email and password",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const doctor = await doctorModel
      .findOne({ email: normalizedEmail })
      .select("+password");

    if (!doctor) {
      return res.status(404).send({
        success: false,
        message: "Doctor not found",
      });
    }

    if (!doctor.isActive) {
      return res.status(403).send({
        success: false,
        message: "Doctor account is inactive. Please contact admin.",
      });
    }

    if (["Suspended", "Blocked"].includes(doctor.verificationStatus)) {
      return res.status(403).send({
        success: false,
        message: `Doctor account is ${doctor.verificationStatus.toLowerCase()}`,
      });
    }

    const isMatch = await bcrypt.compare(password, doctor.password);
    if (!isMatch) {
      doctor.loginHistory = [
        { ...getClientInfo(req), status: "failed", loggedInAt: new Date() },
        ...(doctor.loginHistory || []),
      ].slice(0, 25);
      await doctor.save();
      return res.status(401).send({
        success: false,
        message: "Invalid credentials",
      });
    }

    doctor.lastLoginAt = new Date();
    doctor.loginHistory = [
      {
        ...getClientInfo(req),
        status: "success",
        loggedInAt: doctor.lastLoginAt,
      },
      ...(doctor.loginHistory || []),
    ].slice(0, 25);
    await doctor.save();

    const token = jwt.sign(
      { id: doctor._id, doctorId: doctor._id, role: "doctor" },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      },
    );

    doctor.password = undefined;
    const safeDoctor = sanitizeDoctor(doctor);
    safeDoctor.portalEmail = doctor.email;
    res.status(200).send({
      success: true,
      message: "Login successful",
      token,
      doctor: safeDoctor,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: `Error in login api ${error.message}`,
    });
  }
};

export const getDoctorHistory = async (req, res) => {
  try {
    if (req.user?.isSuperAdmin) {
      const totalDoctors = await doctorModel.countDocuments({});
      const verificationCounts = await doctorModel.aggregate([
        { $group: { _id: "$verificationStatus", count: { $sum: 1 } } },
      ]);
      return res.status(200).send({
        success: true,
        message: "Doctor records are private to hospital administrators",
        privacyRestricted: true,
        totalDoctors,
        verificationCounts,
        doctors: [],
      });
    }
    const doctors = await doctorModel
      .find({})
      .select(
        "name email phone hospitalId hospitalName department speciality specialization createdAt lastLoginAt loginHistory verificationStatus isActive onlineStatus",
      )
      .populate("hospitalId", "name")
      .sort({ createdAt: -1 });

    res.status(200).send({
      success: true,
      message: "Doctor history fetched successfully",
      doctors,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error fetching doctor history",
      error,
    });
  }
};

export const forgotDoctorPassword = async (req, res) => {
  try {
    const { email } = req.body || {};
    const normalizedEmail = String(email || "")
      .trim()
      .toLowerCase();
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).send({
        success: false,
        message: "Please enter a valid registered email address",
      });
    }

    const doctor = await doctorModel
      .findOne({ email: normalizedEmail })
      .select("email name");
    if (!doctor) {
      return res.status(404).send({
        success: false,
        message: "No doctor account found with this email",
      });
    }

    res.status(200).send({
      success: true,
      message:
        "Password reset request verified. Please contact the admin desk to issue a new password.",
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error processing forgot password request",
    });
  }
};

export const changeDoctorPassword = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { currentPassword, newPassword, confirmPassword } = req.body || {};
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).send({
        success: false,
        message: "Please provide current, new and confirm password",
      });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).send({
        success: false,
        message: "New password and confirm password must match",
      });
    }
    if (!strongPasswordRegex.test(newPassword)) {
      return res.status(400).send({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    const doctor = await doctorModel.findById(doctorId).select("+password");
    if (!doctor)
      return res
        .status(404)
        .send({ success: false, message: "Doctor not found" });

    const isMatch = await bcrypt.compare(currentPassword, doctor.password);
    if (!isMatch) {
      return res
        .status(401)
        .send({ success: false, message: "Current password is incorrect" });
    }

    doctor.password = newPassword;
    await doctor.save();
    res
      .status(200)
      .send({ success: true, message: "Password changed successfully" });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .send({ success: false, message: "Error changing doctor password" });
  }
};

const statusLabels = {
  pending: "Pending",
  confirmed: "Confirmed",
  completed: "Completed",
  cancel: "Cancelled",
  rescheduled: "Rescheduled",
  missed: "Missed",
};

const normalizeStatus = (status) => {
  if (status === "accepted") return "confirmed";
  if (status === "rejected" || status === "cancelled") return "cancel";
  return status;
};

const doctorNotificationByStatus = {
  confirmed: {
    type: "appointment_accepted",
    title: "Appointment accepted",
    priority: "normal",
  },
  completed: {
    type: "appointment_completed",
    title: "Appointment completed",
    priority: "normal",
  },
  cancel: {
    type: "appointment_rejected",
    title: "Appointment rejected or cancelled",
    priority: "high",
  },
  missed: {
    type: "appointment_missed",
    title: "Appointment marked missed",
    priority: "high",
  },
};

const parseSlotDate = (slotDate = "") => {
  const [day, month, year] = String(slotDate).split("-").map(Number);
  if (!day || !month || !year) return null;
  const date = new Date(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  return date;
};

const todayString = () => {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, "0");
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${day}-${month}-${now.getFullYear()}`;
};

const getDisplayAppointment = (appointment) => ({
  ...appointment.toObject(),
  bookingStatusLabel: statusLabels[appointment.status] || appointment.status,
  patient: appointment.userId,
  doctor: appointment.doctorId,
  hospital: appointment.hospitalId,
});

const getDoctorOr404 = async (doctorId, res) => {
  const doctor = await doctorModel
    .findById(doctorId)
    .populate(
      "hospitalId",
      "name slug logo coverImage location contact opdTimings facilitiesInfo",
    );

  if (!doctor) {
    res.status(404).send({ success: false, message: "Doctor not found" });
    return null;
  }

  return doctor;
};

const buildPatientHistory = async (patientId, doctorId, hospitalId) => {
  const patient = await userModel
    .findById(patientId)
    .select("name email phone image dob gender address appointmentStats");
  const appointments = await appointmentModel
    .find({ userId: patientId, doctorId, hospitalId })
    .populate("doctorId", "name speciality department")
    .populate("hospitalId", "name")
    .sort({ createdAt: -1 })
    .limit(25);

  return {
    patient,
    appointments,
    previousReports: appointments.flatMap((appointment) =>
      (appointment.medicalReports || []).map((report) => {
        const reportData =
          typeof report.toObject === "function" ? report.toObject() : report;
        return {
          ...reportData,
          appointmentId: appointment._id,
          slotDate: appointment.slotDate,
          doctorName: appointment.doctorId?.name,
        };
      }),
    ),
  };
};

export const getDoctorPanel = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const doctor = await getDoctorOr404(doctorId, res);
    if (!doctor) return;

    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const today = todayString();

    const [appointments, reviews, notifications, messages] = await Promise.all([
      appointmentModel
        .find({ doctorId: doctor._id, hospitalId: req.doctor.hospitalId })
        .populate(
          "userId",
          "name email phone image dob gender address appointmentStats",
        )
        .populate("doctorId", "name speciality department fees")
        .populate("hospitalId", "name slug logo location")
        .sort({ createdAt: -1 }),
      reviewModel
        .find({ doctorId })
        .populate("patientId", "name email image")
        .sort({ createdAt: -1 }),
      notificationModel
        .find({
          recipientId: doctorId,
          $or: [
            { refModel: "appointment" },
            { refModel: "doctor", refId: doctorId },
          ],
        })
        .sort({ createdAt: -1 })
        .limit(30),
      Promise.resolve([]),
    ]);

    const displayAppointments = appointments.map(getDisplayAppointment);
    const todayAppointments = displayAppointments.filter(
      (item) => item.slotDate === today,
    );
    const upcomingAppointments = displayAppointments.filter((item) => {
      const date = parseSlotDate(item.slotDate);
      return (
        date &&
        date >= now &&
        ["pending", "confirmed", "rescheduled"].includes(item.status)
      );
    });
    const pendingAppointments = displayAppointments.filter(
      (item) => item.status === "pending",
    );
    const completedAppointments = displayAppointments.filter(
      (item) => item.status === "completed",
    );
    const cancelledAppointments = displayAppointments.filter(
      (item) => item.status === "cancel",
    );
    const monthlyEarnings = completedAppointments.reduce(
      (months, appointment) => {
        const date =
          parseSlotDate(appointment.slotDate) ||
          new Date(appointment.createdAt);
        const key = date.toLocaleString("en-IN", {
          month: "short",
          year: "numeric",
        });
        months[key] = (months[key] || 0) + Number(appointment.amount || 0);
        return months;
      },
      {},
    );

    res.status(200).send({
      success: true,
      message: "Doctor dashboard fetched successfully",
      doctor,
      dashboard: {
        totals: {
          today: todayAppointments.length,
          upcoming: upcomingAppointments.length,
          pending: pendingAppointments.length,
          completed: completedAppointments.length,
          cancelled: cancelledAppointments.length,
          reviews: reviews.length,
          earnings: completedAppointments.reduce(
            (total, item) => total + Number(item.amount || 0),
            0,
          ),
        },
        todayAppointments,
        upcomingAppointments,
        pendingAppointments,
        completedAppointments,
        cancelledAppointments,
        allAppointments: displayAppointments,
        previousReports: displayAppointments.flatMap((appointment) =>
          (appointment.medicalReports || []).map((report) => ({
            ...report,
            appointmentId: appointment._id,
            patientName: appointment.patient?.name,
            slotDate: appointment.slotDate,
          })),
        ),
        earnings: {
          total: completedAppointments.reduce(
            (total, item) => total + Number(item.amount || 0),
            0,
          ),
          monthly: Object.entries(monthlyEarnings).map(([month, amount]) => ({
            month,
            amount,
          })),
        },
        notifications,
        messages,
        reviews,
      },
    });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .send({ success: false, message: "Error in doctor panel API", error });
  }
};

export const getDoctorPatientHistory = async (req, res) => {
  try {
    const { doctorId, patientId } = req.params;
    const hasAppointment = await appointmentModel.exists({
      doctorId,
      userId: patientId,
      hospitalId: req.doctor.hospitalId,
    });
    if (!hasAppointment) {
      return res
        .status(404)
        .send({ success: false, message: "No shared patient history found" });
    }

    const history = await buildPatientHistory(
      patientId,
      req.doctor._id,
      req.doctor.hospitalId,
    );
    res
      .status(200)
      .send({ success: true, message: "Patient history fetched", history });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .send({ success: false, message: "Error in patient history API", error });
  }
};

export const updateDoctorAppointmentStatus = async (req, res) => {
  try {
    const { doctorId, appointmentId } = req.params;
    const { status, reason = "" } = req.body;
    const nextStatus = normalizeStatus(status);
    if (!APPOINTMENT_STATUSES.includes(nextStatus)) {
      return res.status(400).send({
        success: false,
        message: "Please provide a valid appointment status",
      });
    }

    const appointment = await appointmentModel.findOne({
      _id: appointmentId,
      doctorId,
      hospitalId: req.doctor.hospitalId,
    });
    if (!appointment) {
      return res.status(404).send({
        success: false,
        message: "Appointment not found for this doctor",
      });
    }

    appointment.status = nextStatus;
    if (nextStatus === "completed" && appointment.paymentMethod === "cash") {
      appointment.payment = true;
      appointment.paymentStatus = "paid";
      appointment.paidAt = new Date();
    }
    if (nextStatus === "cancel") {
      appointment.cancelledAt = new Date();
      if (!["paid", "refunded"].includes(appointment.paymentStatus))
        appointment.paymentStatus = "failed";
    }
    appointment.statusHistory.push({
      status: nextStatus,
      reason,
      actor: "Doctor",
    });
    appointment.appointmentHistory.push({
      event: nextStatus === "confirmed" ? "accepted" : nextStatus,
      toDate: appointment.slotDate,
      toTime: appointment.slotTime,
      reason,
      actor: "Doctor",
    });
    await appointment.save();

    const [patient, doctor] = await Promise.all([
      userModel.findById(appointment.userId).select("name email phone"),
      doctorModel.findById(doctorId).select("name"),
    ]);
    const notificationMeta = doctorNotificationByStatus[nextStatus] || {
      type: "appointment_status",
      title: `Appointment ${statusLabels[nextStatus] || nextStatus}`,
      priority: nextStatus === "cancel" ? "high" : "normal",
    };

    await createNotification({
      type: notificationMeta.type,
      title: notificationMeta.title,
      message: `Dr. ${doctor?.name || "Doctor"} updated ${patient?.name || "patient"} appointment to ${statusLabels[nextStatus] || nextStatus}.${reason ? ` Reason: ${reason}` : ""}`,
      priority: notificationMeta.priority,
      link: `/doctor-panel/${doctorId}`,
      actorName: "Doctor",
      refModel: "appointment",
      refId: appointment._id,
      recipientId: patient?._id,
      recipientRole: "Patient",
      hospitalId: appointment.hospitalId,
    });

    if (
      nextStatus === "completed" &&
      appointment.paymentMethod === "cash" &&
      appointment.paymentStatus === "paid"
    ) {
      await createNotification({
        type: "payment_success",
        title: "Payment successful",
        message: `${patient?.name || "Patient"} cash payment was marked paid by Dr. ${doctor?.name || "Doctor"}.`,
        priority: "normal",
        link: `/appointment-details/${appointment._id}`,
        actorName: "Doctor",
        refModel: "appointment",
        refId: appointment._id,
        recipientId: patient?._id,
        recipientRole: "Patient",
        hospitalId: appointment.hospitalId,
      });
    }

    res.status(200).send({
      success: true,
      message: "Appointment status updated",
      appointment,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error updating doctor appointment status",
      error,
    });
  }
};

export const rescheduleDoctorAppointment = async (req, res) => {
  try {
    const { doctorId, appointmentId } = req.params;
    const { slotDate, slotTime, reason = "" } = req.body;
    if (!slotDate || !slotTime) {
      return res
        .status(400)
        .send({ success: false, message: "Please provide date and time" });
    }

    const appointment = await appointmentModel.findOne({
      _id: appointmentId,
      doctorId,
      hospitalId: req.doctor.hospitalId,
    });
    if (!appointment) {
      return res.status(404).send({
        success: false,
        message: "Appointment not found for this doctor",
      });
    }

    // Server-side real-time validation for doctor reschedule
    const timeValidationError = validateSlotTime({
      slotDate,
      slotTime,
      doctor: req.doctor,
    });
    if (timeValidationError) {
      return res.status(400).send({
        success: false,
        message: timeValidationError,
      });
    }

    const duplicate = await appointmentModel.findOne({
      _id: { $ne: appointment._id },
      doctorId,
      hospitalId: req.doctor.hospitalId,
      slotDate,
      slotTime,
      status: { $in: ["pending", "confirmed", "rescheduled"] },
    });
    if (duplicate) {
      return res
        .status(409)
        .send({ success: false, message: "This slot is already booked" });
    }

    const oldDate = appointment.slotDate;
    const oldTime = appointment.slotTime;
    appointment.slotDate = slotDate;
    appointment.slotTime = slotTime;
    appointment.status = "rescheduled";
    appointment.statusHistory.push({
      status: "rescheduled",
      reason,
      actor: "Doctor",
    });
    appointment.appointmentHistory.push({
      event: "rescheduled",
      fromDate: oldDate,
      fromTime: oldTime,
      toDate: slotDate,
      toTime: slotTime,
      reason,
      actor: "Doctor",
    });
    await appointment.save();

    const [patient, doctor] = await Promise.all([
      userModel.findById(appointment.userId).select("name"),
      doctorModel.findById(doctorId).select("name"),
    ]);
    await createNotification({
      type: "appointment_rescheduled",
      title: "Appointment rescheduled",
      message: `Dr. ${doctor?.name || "Doctor"} rescheduled ${patient?.name || "patient"} appointment from ${oldDate} at ${oldTime} to ${slotDate} at ${slotTime}.${reason ? ` Reason: ${reason}` : ""}`,
      priority: "high",
      link: `/doctor-panel/${doctorId}`,
      actorName: "Doctor",
      refModel: "appointment",
      refId: appointment._id,
      recipientId: patient?._id,
      recipientRole: "Patient",
      hospitalId: appointment.hospitalId,
    });

    res
      .status(200)
      .send({ success: true, message: "Appointment rescheduled", appointment });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error rescheduling appointment",
      error,
    });
  }
};

export const saveDoctorPrescription = async (req, res) => {
  try {
    const { doctorId, appointmentId } = req.params;
    const {
      diagnosis,
      prescription,
      medicalNotes,
      followUpAdvice,
      reports = [],
    } = req.body;
    const appointment = await appointmentModel.findOne({
      _id: appointmentId,
      doctorId,
      hospitalId: req.doctor.hospitalId,
    });
    if (!appointment) {
      return res.status(404).send({
        success: false,
        message: "Appointment not found for this doctor",
      });
    }

    if (diagnosis !== undefined) appointment.diagnosis = diagnosis;
    if (prescription !== undefined) appointment.prescription = prescription;
    if (medicalNotes !== undefined) appointment.medicalNotes = medicalNotes;
    if (followUpAdvice !== undefined)
      appointment.followUpAdvice = followUpAdvice;
    if (Array.isArray(reports) && reports.length) {
      appointment.medicalReports.push(
        ...reports
          .filter((report) => report?.name && report?.url)
          .map((report) => ({
            ...report,
            type: report.type || "doctor_report",
            uploadedAt: new Date(),
          })),
      );
    }
    await appointment.save();
    const patient = await userModel
      .findById(appointment.userId)
      .select("_id name");

    await createNotification({
      type: reports?.length ? "report_uploaded" : "prescription_uploaded",
      title: reports?.length
        ? "Medical report uploaded"
        : "Prescription updated",
      message: `Doctor updated notes, prescription, or reports for appointment ${appointment._id}.`,
      priority: "normal",
      link: `/doctor-panel/${doctorId}`,
      actorName: "Doctor",
      refModel: "appointment",
      refId: appointment._id,
      recipientId: patient?._id,
      recipientRole: "Patient",
      hospitalId: appointment.hospitalId,
    });

    res.status(200).send({
      success: true,
      message: "Prescription and reports saved",
      appointment,
    });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .send({ success: false, message: "Error saving prescription", error });
  }
};

export const deleteDoctorReport = async (req, res) => {
  try {
    const { doctorId, appointmentId, reportId } = req.params;
    const appointment = await appointmentModel.findOne({
      _id: appointmentId,
      doctorId,
      hospitalId: req.doctor.hospitalId,
    });
    if (!appointment)
      return res.status(404).send({
        success: false,
        message: "Appointment not found for this doctor",
      });
    const before = appointment.medicalReports.length;
    appointment.medicalReports = appointment.medicalReports.filter(
      (report) => String(report._id) !== String(reportId),
    );
    if (appointment.medicalReports.length === before)
      return res
        .status(404)
        .send({ success: false, message: "Report not found" });
    await appointment.save();
    res
      .status(200)
      .send({ success: true, message: "Report deleted", appointment });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .send({ success: false, message: "Error deleting medical report" });
  }
};

export const updateDoctorPanelProfile = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const allowedFields = [
      "name",
      "about",
      "degree",
      "speciality",
      "department",
      "fees",
      "phone",
      "address",
      "available",
      "onlineStatus",
      "availabilitySchedule",
      "consultationTypes",
      "slotDurationMinutes",
      "clinicInfo",
      "certificates",
      "image",
      "hdProfilePicture",
      "dob",
      "gender",
      "biography",
      "specialization",
      "languages",
      "clinicInfo",
    ];
    const update = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) update[field] = req.body[field];
    });

    const doctor = await doctorModel.findOneAndUpdate(
      { _id: doctorId, hospitalId: req.doctor.hospitalId },
      { $set: update },
      { new: true, runValidators: true },
    );
    if (!doctor)
      return res
        .status(404)
        .send({ success: false, message: "Doctor not found" });

    res
      .status(200)
      .send({ success: true, message: "Doctor profile updated", doctor });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error updating doctor profile",
      error,
    });
  }
};

export const updateDoctorAvailability = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const {
      available,
      weeklySchedule,
      timeSlots,
      blockedHolidays,
      leaveDates,
      availabilitySchedule,
      slotDurationMinutes,
      breakTimes,
    } = req.body;
    const update = {};
    if (available !== undefined) update.available = Boolean(available);
    if (weeklySchedule !== undefined) update.weeklySchedule = weeklySchedule;
    if (timeSlots !== undefined) update.timeSlots = timeSlots;
    if (blockedHolidays !== undefined) update.blockedHolidays = blockedHolidays;
    if (leaveDates !== undefined) update.leaveDates = leaveDates;
    if (availabilitySchedule !== undefined)
      update.availabilitySchedule = availabilitySchedule;
    if (slotDurationMinutes !== undefined)
      update.slotDurationMinutes = Number(slotDurationMinutes);
    if (breakTimes !== undefined) update.breakTimes = breakTimes;

    const doctor = await doctorModel.findOneAndUpdate(
      { _id: doctorId, hospitalId: req.doctor.hospitalId },
      { $set: update },
      { new: true, runValidators: true },
    );
    if (!doctor)
      return res
        .status(404)
        .send({ success: false, message: "Doctor not found" });

    res
      .status(200)
      .send({ success: true, message: "Availability updated", doctor });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .send({ success: false, message: "Error updating availability", error });
  }
};

export const updateDoctorNotificationSettings = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const settingKeys = [
      "appointmentAlerts",
      "cancellationAlerts",
      "rescheduleAlerts",
      "completionAlerts",
      "securityAlerts",
    ];
    const notificationSettings = {};
    settingKeys.forEach((key) => {
      if (req.body[key] !== undefined)
        notificationSettings[key] = Boolean(req.body[key]);
    });
    const doctor = await doctorModel.findOneAndUpdate(
      { _id: doctorId, hospitalId: req.doctor.hospitalId },
      { $set: { notificationSettings } },
      { new: true, runValidators: true },
    );
    if (!doctor)
      return res
        .status(404)
        .send({ success: false, message: "Doctor not found" });
    res.status(200).send({
      success: true,
      message: "Notification settings updated",
      notificationSettings: doctor.notificationSettings,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error updating notification settings",
    });
  }
};
