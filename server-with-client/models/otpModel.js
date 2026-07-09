import mongoose from "mongoose";

const otpSchema = new mongoose.Schema({
  identifier: {
    type: String, // email or phone
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user",
  },
  purpose: {
    type: String,
    default: "password_reset",
    index: true,
  },
  otp: {
    type: String, // hashed OTP
    required: true,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
  attempts: {
    type: Number,
    default: 0,
  },
  verifiedAt: {
    type: Date,
  },
  resetTokenHash: {
    type: String,
  },
  resetTokenExpiresAt: {
    type: Date,
  },
  consumedAt: {
    type: Date,
  },
}, { timestamps: true });

// Create a TTL index that automatically removes documents after they expire.
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
otpSchema.index({ identifier: 1, purpose: 1 });

const otpModel = mongoose.model("otp", otpSchema);

export default otpModel;
