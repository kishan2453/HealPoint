import appointmentModel, { APPOINTMENT_STATUSES } from "../models/appointmentsModel.js";
import doctorModel from "../models/doctorModel.js";
import notificationModel from "../models/notificationModel.js";
import reviewModel from "../models/reviewModel.js";
import userModel from "../models/userModel.js";
import webmessageModel from "../models/webMessage.js";
import { createNotification } from "../utils/createNotification.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { buildDoctorPortalCredentials } from "../utils/doctorCredentials.js";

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
    const doctor = await doctorModel.findOne({ email: normalizedEmail }).select("+password");

    if (!doctor) {
      return res.status(404).send({
        success: false,
        message: "Doctor not found",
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
      return res.status(401).send({
        success: false,
        message: "Invalid credentials",
      });
    }

    const token = jwt.sign({ id: doctor._id, doctorId: doctor._id, role: "doctor" }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    doctor.password = undefined;
    const safeDoctor = doctor.toObject();
    delete safeDoctor.password;
    safeDoctor.portalEmail = doctor.email || buildDoctorPortalCredentials(doctor).email;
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
    .populate("hospitalId", "name slug logo coverImage location contact opdTimings facilitiesInfo");

  if (!doctor) {
    res.status(404).send({ success: false, message: "Doctor not found" });
    return null;
  }

  return doctor;
};

const buildPatientHistory = async (patientId) => {
  const patient = await userModel.findById(patientId).select("name email phone image dob gender address appointmentStats");
  const appointments = await appointmentModel
    .find({ userId: patientId })
    .populate("doctorId", "name speciality department")
    .populate("hospitalId", "name")
    .sort({ createdAt: -1 })
    .limit(25);

  return {
    patient,
    appointments,
    previousReports: appointments.flatMap((appointment) =>
      (appointment.medicalReports || []).map((report) => {
        const reportData = typeof report.toObject === "function" ? report.toObject() : report;
        return {
          ...reportData,
          appointmentId: appointment._id,
          slotDate: appointment.slotDate,
          doctorName: appointment.doctorId?.name,
        };
      })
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
        .find({ doctorId })
        .populate("userId", "name email phone image dob gender address appointmentStats")
        .populate("doctorId", "name speciality department fees")
        .populate("hospitalId", "name slug logo location")
        .sort({ createdAt: -1 }),
      reviewModel.find({ doctorId }).populate("patientId", "name email image").sort({ createdAt: -1 }),
      notificationModel
        .find({ $or: [{ refModel: "appointment" }, { refModel: "doctor", refId: doctorId }] })
        .sort({ createdAt: -1 })
        .limit(30),
      webmessageModel.find({}).sort({ createdAt: -1 }).limit(20),
    ]);

    const displayAppointments = appointments.map(getDisplayAppointment);
    const todayAppointments = displayAppointments.filter((item) => item.slotDate === today);
    const upcomingAppointments = displayAppointments.filter((item) => {
      const date = parseSlotDate(item.slotDate);
      return date && date >= now && ["pending", "confirmed", "rescheduled"].includes(item.status);
    });
    const pendingAppointments = displayAppointments.filter((item) => item.status === "pending");
    const completedAppointments = displayAppointments.filter((item) => item.status === "completed");
    const cancelledAppointments = displayAppointments.filter((item) => item.status === "cancel");
    const monthlyEarnings = completedAppointments.reduce((months, appointment) => {
      const date = parseSlotDate(appointment.slotDate) || new Date(appointment.createdAt);
      const key = date.toLocaleString("en-IN", { month: "short", year: "numeric" });
      months[key] = (months[key] || 0) + Number(appointment.amount || 0);
      return months;
    }, {});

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
          earnings: completedAppointments.reduce((total, item) => total + Number(item.amount || 0), 0),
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
          }))
        ),
        earnings: {
          total: completedAppointments.reduce((total, item) => total + Number(item.amount || 0), 0),
          monthly: Object.entries(monthlyEarnings).map(([month, amount]) => ({ month, amount })),
        },
        notifications,
        messages,
        reviews,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error in doctor panel API", error });
  }
};

export const getDoctorPatientHistory = async (req, res) => {
  try {
    const { doctorId, patientId } = req.params;
    const hasAppointment = await appointmentModel.exists({ doctorId, userId: patientId });
    if (!hasAppointment) {
      return res.status(404).send({ success: false, message: "No shared patient history found" });
    }

    const history = await buildPatientHistory(patientId);
    res.status(200).send({ success: true, message: "Patient history fetched", history });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error in patient history API", error });
  }
};

export const updateDoctorAppointmentStatus = async (req, res) => {
  try {
    const { doctorId, appointmentId } = req.params;
    const { status, reason = "" } = req.body;
    const nextStatus = normalizeStatus(status);
    if (!APPOINTMENT_STATUSES.includes(nextStatus)) {
      return res.status(400).send({ success: false, message: "Please provide a valid appointment status" });
    }

    const appointment = await appointmentModel.findOne({ _id: appointmentId, doctorId });
    if (!appointment) {
      return res.status(404).send({ success: false, message: "Appointment not found for this doctor" });
    }

    appointment.status = nextStatus;
    if (nextStatus === "completed" && appointment.paymentMethod === "cash") {
      appointment.payment = true;
      appointment.paymentStatus = "paid";
      appointment.paidAt = new Date();
    }
    if (nextStatus === "cancel") {
      appointment.cancelledAt = new Date();
      if (!["paid", "refunded"].includes(appointment.paymentStatus)) appointment.paymentStatus = "failed";
    }
    appointment.statusHistory.push({ status: nextStatus, reason, actor: "Doctor" });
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
      });
    }

    res.status(200).send({ success: true, message: "Appointment status updated", appointment });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error updating doctor appointment status", error });
  }
};

export const rescheduleDoctorAppointment = async (req, res) => {
  try {
    const { doctorId, appointmentId } = req.params;
    const { slotDate, slotTime, reason = "" } = req.body;
    if (!slotDate || !slotTime) {
      return res.status(400).send({ success: false, message: "Please provide date and time" });
    }

    const appointment = await appointmentModel.findOne({ _id: appointmentId, doctorId });
    if (!appointment) {
      return res.status(404).send({ success: false, message: "Appointment not found for this doctor" });
    }

    const duplicate = await appointmentModel.findOne({
      _id: { $ne: appointment._id },
      doctorId,
      slotDate,
      slotTime,
      status: { $in: ["pending", "confirmed", "rescheduled"] },
    });
    if (duplicate) {
      return res.status(409).send({ success: false, message: "This slot is already booked" });
    }

    const oldDate = appointment.slotDate;
    const oldTime = appointment.slotTime;
    appointment.slotDate = slotDate;
    appointment.slotTime = slotTime;
    appointment.status = "rescheduled";
    appointment.statusHistory.push({ status: "rescheduled", reason, actor: "Doctor" });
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
    });

    res.status(200).send({ success: true, message: "Appointment rescheduled", appointment });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error rescheduling appointment", error });
  }
};

export const saveDoctorPrescription = async (req, res) => {
  try {
    const { doctorId, appointmentId } = req.params;
    const { diagnosis, prescription, medicalNotes, followUpAdvice, reports = [] } = req.body;
    const appointment = await appointmentModel.findOne({ _id: appointmentId, doctorId });
    if (!appointment) {
      return res.status(404).send({ success: false, message: "Appointment not found for this doctor" });
    }

    if (diagnosis !== undefined) appointment.diagnosis = diagnosis;
    if (prescription !== undefined) appointment.prescription = prescription;
    if (medicalNotes !== undefined) appointment.medicalNotes = medicalNotes;
    if (followUpAdvice !== undefined) appointment.followUpAdvice = followUpAdvice;
    if (Array.isArray(reports) && reports.length) {
      appointment.medicalReports.push(
        ...reports
          .filter((report) => report?.name && report?.url)
          .map((report) => ({ ...report, type: report.type || "doctor_report", uploadedAt: new Date() }))
      );
    }
    await appointment.save();

    await createNotification({
      type: reports?.length ? "report_uploaded" : "prescription_uploaded",
      title: reports?.length ? "Medical report uploaded" : "Prescription updated",
      message: `Doctor updated notes, prescription, or reports for appointment ${appointment._id}.`,
      priority: "normal",
      link: `/doctor-panel/${doctorId}`,
      actorName: "Doctor",
      refModel: "appointment",
      refId: appointment._id,
    });

    res.status(200).send({ success: true, message: "Prescription and reports saved", appointment });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error saving prescription", error });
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
      "hospitalId",
      "hospitalName",
      "certificates",
    ];
    const update = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) update[field] = req.body[field];
    });

    const doctor = await doctorModel.findByIdAndUpdate(
      doctorId,
      { $set: update },
      { new: true, runValidators: true }
    );
    if (!doctor) return res.status(404).send({ success: false, message: "Doctor not found" });

    res.status(200).send({ success: true, message: "Doctor profile updated", doctor });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error updating doctor profile", error });
  }
};

export const updateDoctorAvailability = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { available, weeklySchedule, timeSlots, blockedHolidays, leaveDates, availabilitySchedule, slotDurationMinutes } = req.body;
    const update = {};
    if (available !== undefined) update.available = Boolean(available);
    if (weeklySchedule !== undefined) update.weeklySchedule = weeklySchedule;
    if (timeSlots !== undefined) update.timeSlots = timeSlots;
    if (blockedHolidays !== undefined) update.blockedHolidays = blockedHolidays;
    if (leaveDates !== undefined) update.leaveDates = leaveDates;
    if (availabilitySchedule !== undefined) update.availabilitySchedule = availabilitySchedule;
    if (slotDurationMinutes !== undefined) update.slotDurationMinutes = Number(slotDurationMinutes);

    const doctor = await doctorModel.findByIdAndUpdate(doctorId, { $set: update }, { new: true, runValidators: true });
    if (!doctor) return res.status(404).send({ success: false, message: "Doctor not found" });

    res.status(200).send({ success: true, message: "Availability updated", doctor });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error updating availability", error });
  }
};
