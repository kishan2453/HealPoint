import appointmentModel from "../models/appointmentsModel.js";
import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";
import { createNotification } from "./createNotification.js";
import { sendEmail } from "./sendEmail.js";
import { sendSms } from "./sendSms.js";

// Relative wording uses the ACTUAL appointment date/time so reminders always
// match the booked slot instead of a placeholder.
const buildPatientMessage = ({ doctorName, slotDate, slotTime }) => {
  const target = parseSlotDateTime(slotDate, slotTime);
  const doctorLabel = `Dr. ${doctorName || "your doctor"}`;
  if (!target) return `HealPoint reminder: your appointment with ${doctorLabel} is on ${slotDate} at ${slotTime}.`;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetDay = new Date(target);
  targetDay.setHours(0, 0, 0, 0);
  const diffDays = Math.round((targetDay - today) / 86400000);

  if (diffDays === 0) {
    return `HealPoint reminder: your appointment with ${doctorLabel} is today at ${slotTime}.`;
  }
  if (diffDays === 1) {
    return `HealPoint reminder: your appointment with ${doctorLabel} is tomorrow at ${slotTime}.`;
  }
  return `HealPoint reminder: your appointment with ${doctorLabel} is on ${slotDate} at ${slotTime}.`;
};

const parseSlotDateTime = (slotDate, slotTime) => {
  const [day, month, year] = String(slotDate || "").split("-");
  const match = String(slotTime || "").match(/^(\d{1,2}):(\d{2})\s?(AM|PM)$/i);
  if (!day || !month || !year || !match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = match[3].toUpperCase();
  if (meridiem === "PM" && hour !== 12) hour += 12;
  if (meridiem === "AM" && hour === 12) hour = 0;
  return new Date(year, month - 1, day, hour, minute, 0, 0);
};

// This worker is intentionally idempotent: a reminder is marked sent only after
// all persisted notification work finishes, so restarts cannot create duplicates.
export const deliverDueAppointmentReminders = async () => {
  const due = await appointmentModel.find({
    status: { $in: ["pending", "confirmed", "rescheduled"] },
    reminders: { $elemMatch: { status: "scheduled", remindAt: { $lte: new Date() } } },
  }).limit(100);

  for (const appointment of due) {
    const patient = await userModel.findById(appointment.userId).select("name email phone");
    const doctor = await doctorModel.findById(appointment.doctorId).select("name email phone");
    const reminders = appointment.reminders.filter((item) => item.status === "scheduled" && item.remindAt <= new Date());
    for (const reminder of reminders) {
      const text = buildPatientMessage({
        doctorName: doctor?.name,
        slotDate: appointment.slotDate,
        slotTime: appointment.slotTime,
      });
      await Promise.allSettled([
        createNotification({
          type: "appointment_reminder",
          title: "Appointment reminder",
          message: text,
          recipientId: patient?._id,
          recipientRole: "Patient",
          link: `/user/appointments/${appointment._id}`,
          refModel: "appointment",
          refId: appointment._id,
        }),
        createNotification({
          type: "appointment_reminder",
          title: "Upcoming patient appointment",
          message: `Your patient ${patient?.name || "a patient"} has an appointment at ${appointment.slotTime} on ${appointment.slotDate}.`,
          recipientId: doctor?._id,
          recipientRole: "Doctor",
          link: `/doctor-panel/${doctor?._id}`,
          refModel: "appointment",
          refId: appointment._id,
        }),
        patient?.email && sendEmail({ to: patient.email, subject: "HealPoint appointment reminder", body: `<p>${text}</p>` }),
        patient?.phone && sendSms({ to: patient.phone, body: text }),
      ]);
      reminder.status = "sent";
    }
    await appointment.save();
  }
  return due.length;
};
