import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "user" },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "doctor", required: true },
    doctorName: { type: String, required: true },
    name: { type: String, required: [true, "name is required"] },
    email: { type: String },
    rating: { type: Number, min: 1, max: 5, required: true },
    title: { type: String, default: "Trusted care" },
    comment: { type: String, required: [true, "review is required"] },
    avatar: { type: String },
    isApproved: { type: Boolean, default: false },
    isHidden: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const reviewModel = mongoose.model("review", reviewSchema);

export default reviewModel;
