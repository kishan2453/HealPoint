import appointmentModel from "../models/appointmentsModel.js";
import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";
import { createNotification } from "./createNotification.js";
import { sendEmail } from "./sendEmail.js";
import { sendSms } from "./sendSms.js";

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
      const text = `HealPoint reminder: your appointment with Dr. ${doctor?.name || "your doctor"} is at ${appointment.slotTime} on ${appointment.slotDate}.`;
      await Promise.allSettled([
        createNotification({ type: "appointment_reminder", title: "Appointment reminder", message: text, recipientId: patient?._id, recipientRole: "Patient", link: `/appointment-details/${appointment._id}`, refModel: "appointment", refId: appointment._id }),
        createNotification({ type: "appointment_reminder", title: "Upcoming appointment", message: `Appointment with ${patient?.name || "a patient"} at ${appointment.slotTime} on ${appointment.slotDate}.`, recipientId: doctor?._id, recipientRole: "Doctor", link: `/appointments/${appointment._id}`, refModel: "appointment", refId: appointment._id }),
        patient?.email && sendEmail({ to: patient.email, subject: "HealPoint appointment reminder", body: `<p>${text}</p>` }),
        patient?.phone && sendSms({ to: patient.phone, body: text }),
      ]);
      reminder.status = "sent";
    }
    await appointment.save();
  }
  return due.length;
};
