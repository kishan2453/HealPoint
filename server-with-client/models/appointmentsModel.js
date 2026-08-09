import mongoose from "mongoose";
import { buildAppointmentDisplayId } from "../utils/appointmentDisplayId.js";

export const APPOINTMENT_STATUSES = [
  "pending",
  "confirmed",
  "completed",
  "cancel",
  "rescheduled",
  "missed",
];

const appointmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "user",
    },
    appointmentId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      index: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "doctor",
    },
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "hospital",
      required: [true, "Every appointment must belong to a hospital"],
      index: true,
      immutable: true,
    },
    hospitalName: { type: String, trim: true },
    slotDate: { type: String, required: true },
    slotTime: { type: String, required: true },
    patientPhone: { type: String, trim: true },
    amount: { type: Number, required: true, min: 0 },
    consultationType: {
      type: String,
      enum: ["clinic", "video"],
      default: "clinic",
    },
    status: {
      type: String,
      default: "pending",
      enum: APPOINTMENT_STATUSES,
    },
    statusHistory: [
      {
        status: { type: String, enum: APPOINTMENT_STATUSES, required: true },
        reason: { type: String, trim: true },
        actor: { type: String, default: "System" },
        changedAt: { type: Date, default: Date.now },
      },
    ],
    appointmentHistory: [
      {
        event: { type: String, required: true },
        fromDate: { type: String },
        fromTime: { type: String },
        toDate: { type: String },
        toTime: { type: String },
        reason: { type: String, trim: true },
        actor: { type: String, default: "System" },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    reminders: [
      {
        type: { type: String, enum: ["one_day_before", "one_hour_before", "two_hours_before"] },
        message: { type: String },
        remindAt: { type: Date },
        channel: { type: String, default: "notification_center" },
        status: { type: String, enum: ["scheduled", "sent"], default: "scheduled" },
      },
    ],
    payment: { type: Boolean, default: false },
    paymentMethod: {
      type: String,
      default: "cash",
      enum: ["cash", "online"],
    },
    paymentStatus: {
      type: String,
      default: "cash_pending",
      enum: [
        "cash_pending",
        "online_pending",
        "paid",
        "failed",
        "refunded",
      ],
    },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },
    razorpayRefundId: { type: String },
    paidAt: { type: Date },
    refundedAt: { type: Date },
    cancelledAt: { type: Date },
    medicalReports: [
      {
        name: { type: String, required: true },
        url: { type: String, required: true },
        type: { type: String, default: "report" },
        filename: { type: String },
        mimeType: { type: String },
        size: { type: Number },
        uploadedAt: { type: Date, default: Date.now },
      }
    ],
    diagnosis: { type: String },
    prescription: { type: String },
    medicalNotes: { type: String },
    followUpAdvice: { type: String },
  },
  { timestamps: true }
);

appointmentSchema.pre("validate", function setAppointmentDisplayId(next) {
  if (!this.appointmentId) {
    this.appointmentId = buildAppointmentDisplayId(this);
  }
  next();
});

appointmentSchema.virtual("displayAppointmentId").get(function getDisplayAppointmentId() {
  return this.appointmentId || buildAppointmentDisplayId(this);
});

appointmentSchema.set("toJSON", { virtuals: true });
appointmentSchema.set("toObject", { virtuals: true });

appointmentSchema.index(
  { doctorId: 1, slotDate: 1, slotTime: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["pending", "confirmed", "completed", "rescheduled"] },
    },
  }
);
appointmentSchema.index({ userId: 1, createdAt: -1 });
appointmentSchema.index({ status: 1, paymentStatus: 1 });
appointmentSchema.index({ userId: 1, status: 1 });
appointmentSchema.index({ hospitalId: 1, status: 1, createdAt: -1 });

const appointmentModel = mongoose.model("appointment", appointmentSchema);

export default appointmentModel;
