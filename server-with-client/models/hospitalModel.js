import mongoose from "mongoose";

const contactSchema = new mongoose.Schema(
  {
    emergency: { type: String, required: true, trim: true },
    reception: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    website: { type: String, trim: true, default: "" },
  },
  { _id: false },
);

const locationSchema = new mongoose.Schema(
  {
    address: { type: String, required: true, trim: true },
    city: { type: String, trim: true, default: "" },
    state: { type: String, trim: true, default: "" },
    pincode: { type: String, trim: true, default: "" },
    mapsUrl: { type: String, trim: true, default: "" },
    lat: { type: Number },
    lng: { type: Number },
  },
  { _id: false },
);

const facilitySchema = new mongoose.Schema(
  {
    ambulance: { type: Boolean, default: true },
    icu: { type: Boolean, default: true },
    operationTheatre: { type: Boolean, default: true },
    facilities: { type: [String], default: [] },
  },
  { _id: false },
);

const hospitalSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    logo: { type: String, required: true },
    coverImage: { type: String, required: true },
    about: { type: String, required: true, trim: true },
    location: { type: locationSchema, required: true },
    contact: { type: contactSchema, required: true },
    departments: { type: [String], default: [] },
    services: { type: [String], default: [] },
    gallery: { type: [String], default: [] },
    hospitalImages: { type: [String], default: [] },
    facilitiesInfo: { type: facilitySchema, default: () => ({}) },
    beds: { type: Number, min: 0, default: 120 },
    icuBeds: { type: Number, min: 0, default: 24 },
    emergencyFacility: { type: Boolean, default: true },
    opdTimings: { type: String, default: "Mon - Sat, 09:00 AM - 06:00 PM" },
    rating: { type: Number, min: 0, max: 5, default: 4.7 },
    reviewCount: { type: Number, min: 0, default: 0 },
    subscriptionPlan: {
      type: String,
      enum: ["trial", "starter", "growth", "enterprise"],
      default: "trial",
    },
    subscriptionStatus: {
      type: String,
      enum: ["trialing", "active", "past_due", "cancelled"],
      default: "trialing",
    },
    subscriptionRenewAt: { type: Date },
    platformSettings: {
      brandingColor: { type: String, default: "#2563eb" },
      allowOnlineConsultation: { type: Boolean, default: true },
      requireDoctorVerification: { type: Boolean, default: true },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

hospitalSchema.index({ isActive: 1, rating: -1 });
hospitalSchema.index({ departments: 1 });

const hospitalModel = mongoose.model("hospital", hospitalSchema);

export default hospitalModel;
