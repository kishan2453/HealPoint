import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        "appointment_new",
        "appointment_booked",
        "appointment_accepted",
        "appointment_rejected",
        "appointment_cancelled",
        "appointment_completed",
        "appointment_missed",
        "payment_success",
        "patient_registered",
        "doctor_added",
        "doctor_updated",
        "doctor_deleted",
        "doctor_verified",
        "doctor_rejected",
        "verification_status_updated",
        "review_submitted",
        "review_received",
        "review_reported",
        "message_received",
        "appointment_rescheduled",
        "appointment_status",
        "appointment_reminder",
        "prescription_uploaded",
        "report_uploaded",
        "admin_action",
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
    priority: {
      type: String,
      enum: ["low", "normal", "high"],
      default: "normal",
    },
    link: { type: String },
    actorName: { type: String },
    refModel: { type: String },
    refId: { type: mongoose.Schema.Types.ObjectId },
  },
  { timestamps: true }
);

notificationSchema.index({ isRead: 1, createdAt: -1 });

const notificationModel = mongoose.model("notification", notificationSchema);

export default notificationModel;
