import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        "appointment_new",
        "appointment_cancelled",
        "payment_success",
        "patient_registered",
        "doctor_added",
        "doctor_updated",
        "doctor_deleted",
        "review_submitted",
        "review_reported",
        "message_received",
        "appointment_rescheduled",
        "appointment_status",
        "appointment_reminder",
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
