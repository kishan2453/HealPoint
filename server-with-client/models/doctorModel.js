import mongoose from "mongoose";
import bcrypt from "bcryptjs";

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
    password: {
      type: String,
      required: [true, "password is required"],
      select: false,
    },
    image: { type: String },
    signatureImage: { type: String },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "hospital" },
    hospitalName: { type: String, trim: true, default: "Anand Hospital" },
    clinicInfo: {
      name: { type: String, trim: true },
      address: { type: String, trim: true },
      phone: { type: String, trim: true },
      email: { type: String, trim: true },
      roomNo: { type: String, trim: true },
    },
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
    weeklySchedule: [
      {
        day: { type: String, required: true },
        enabled: { type: Boolean, default: true },
        startTime: { type: String, default: "09:00 AM" },
        endTime: { type: String, default: "05:00 PM" },
      },
    ],
    blockedHolidays: [
      {
        date: { type: String, required: true },
        reason: { type: String, trim: true, default: "Holiday" },
      },
    ],
    timeSlots: [
      {
        date: { type: String, trim: true },
        startTime: { type: String, required: true },
        endTime: { type: String, required: true },
        isAvailable: { type: Boolean, default: true },
      },
    ],
    consultationTypes: {
      type: [String],
      enum: ["clinic", "video"],
      default: ["clinic", "video"],
    },
    languages: { type: [String], default: ["English", "Hindi"] },
    qualification: { type: String, trim: true },
    registrationNumber: { type: String, trim: true },
    verificationStatus: {
      type: String,
      enum: ["Pending", "Verified", "Rejected", "Suspended", "Blocked"],
      default: "Pending",
    },
    medicalCouncilRegistrationNumber: { type: String, trim: true },
    governmentRegistrationNumber: { type: String, trim: true },
    medicalLicenseUrl: { type: String },
    mbbsCertificateUrl: { type: String },
    mdMsCertificateUrl: { type: String },
    specializationCertificateUrl: { type: String },
    experienceCertificatesUrls: { type: [String], default: [] },
    governmentIdUrl: { type: String },
    aadhaarPanUrl: { type: String },
    hospitalAffiliationLetterUrl: { type: String },
    additionalCertificatesUrls: { type: [String], default: [] },
    slotDurationMinutes: { type: Number, default: 30, min: 15, max: 90 },
    certificates: [
      {
        name: { type: String, required: true },
        issuer: { type: String, trim: true },
        fileUrl: { type: String, required: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

doctorSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

doctorSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

doctorSchema.index({ speciality: 1, available: 1, rating: -1 });
doctorSchema.index({ hospitalId: 1, speciality: 1, available: 1 });

const doctorModel = mongoose.model("doctor", doctorSchema);

export default doctorModel;

