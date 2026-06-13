import mongoose from "mongoose";

const doctorSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "name is required"], trim: true },
    about: { type: String, required: [true, "about is required"], trim: true, minlength: 10 },
    degree: { type: String, required: [true, "degree is required"], trim: true },
    speciality: {
      type: String,
      required: [true, "speciality is required"],
      trim: true,
      enum: [
        "Cardiologist",
        "Neurologist",
        "Dentist",
        "Orthopedic",
        "Pediatrician",
        "Dermatologist",
        "Psychiatrist",
        "ENT Specialist",
        "Eye Specialist",
        "General Physician",
        "Surgeon",
        "Emergency Specialist",
      ],
    },
    department: { type: String, trim: true },
    rating: { type: Number, min: 0, max: 5, default: 4.8 },
    reviewCount: { type: Number, min: 0, default: 0 },
    experience: { type: Number, required: [true, "experience is required"], min: 1, max: 60 },
    fees: { type: Number, required: [true, "fees is required"], min: 100 },
    email: {
      type: String,
      required: [true, "email is required"],
      unique: true,
    },
    image: { type: String },
    signatureImage: { type: String },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    dob: { type: String },
    gender: { type: String },
    available: { type: Boolean, default: true },
    onlineStatus: {
      type: String,
      enum: ["online", "offline"],
      default: "offline",
    },
    availabilitySchedule: {
      type: String,
      default: "Mon - Sat, 09:00 AM - 05:00 PM",
    },
    leaveDates: {
      type: [String],
      default: [],
    },
    consultationTypes: {
      type: [String],
      enum: ["clinic", "video"],
      default: ["clinic", "video"],
    },
    slotDurationMinutes: { type: Number, default: 30, min: 15, max: 90 },
  },
  { timestamps: true }
);

doctorSchema.index({ speciality: 1, available: 1, rating: -1 });

const doctorModel = mongoose.model("doctor", doctorSchema);

export default doctorModel;
