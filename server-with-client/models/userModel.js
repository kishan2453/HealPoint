import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "name is required"], trim: true },
    password: { type: String, required: [true, "password is required"] },
    email: {
      type: String,
      required: [true, "email is required"],
      unique: true,
      trim: true,
      lowercase: true,
    },
    // Google Sign-In identity (patient portal). The Google password is never
    // stored; googleId is the opaque Google subject identifier used to link a
    // single Google account to one HealPoint user record.
    googleId: { type: String, unique: true, sparse: true, trim: true },
    authProvider: {
      type: String,
      enum: ["password", "google", "both"],
      default: "password",
    },
    image: { type: String },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    dob: { type: String },
    gender: { type: String },
    isAdmin: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    role: {
      type: String,
      enum: ["Patient", "Hospital Admin", "Super Admin", "Administrator", "Staff"],
      default: "Patient",
      trim: true,
    },
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "hospital",
      index: true,
      required: function requiredHospitalForHospitalAdmin() {
        return this.role === "Hospital Admin";
      },
    },
    adminSettings: {
      general: {
        hospitalName: { type: String, default: "Anand Hospital" },
        timezone: { type: String, default: "Asia/Kolkata" },
        language: { type: String, default: "English" },
      },
      notifications: {
        emailAlerts: { type: Boolean, default: true },
        appointmentAlerts: { type: Boolean, default: true },
        securityAlerts: { type: Boolean, default: true },
      },
      appearance: {
        theme: { type: String, enum: ["light", "dark", "system"], default: "light" },
        density: { type: String, enum: ["comfortable", "compact"], default: "comfortable" },
      },
    },
    loginHistory: [
      {
        sessionId: { type: String },
        loggedInAt: { type: Date, default: Date.now },
        loggedOutAt: { type: Date },
        ip: { type: String },
        userAgent: { type: String },
        browser: { type: String },
        device: { type: String },
        status: { type: String, enum: ["success", "failed"], default: "success" },
        active: { type: Boolean, default: true },
      },
    ],
    securityActivity: [
      {
        type: {
          type: String,
          enum: ["login_success", "login_failed", "logout", "profile_update", "password_change"],
        },
        title: { type: String },
        message: { type: String },
        createdAt: { type: Date, default: Date.now },
        ip: { type: String },
        browser: { type: String },
        device: { type: String },
      },
    ],
    lastActivityAt: { type: Date },
    appointmentStats: {
      totalBookings: { type: Number, default: 0 },
      cancelledBookings: { type: Number, default: 0 },
      completedBookings: { type: Number, default: 0 },
      missedAppointments: { type: Number, default: 0 },
    },
    // Favorite doctors are persisted per-account in the database so a user's
    // saved care providers survive refresh, logout and re-login.
    favorites: [
      {
        doctorId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "doctor",
          required: true,
        },
        addedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

userSchema.index({ lastActivityAt: -1 });

const userModel = mongoose.model("user", userSchema);

export default userModel;
