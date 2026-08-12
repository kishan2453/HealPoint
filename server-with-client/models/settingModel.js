import mongoose from "mongoose";

/**
 * Global platform settings (singleton document).
 *
 * Super Admin manages the patient-facing "How to Book a Doctor?" guide video
 * through this store. Only the video URL/reference is persisted — the actual
 * video file is never uploaded to MongoDB. When guideVideoUrl is empty the
 * patient side gracefully hides its video player.
 */
const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "platform",
    },
    // Public video URL/reference used by the patient-side guide modal.
    guideVideoUrl: { type: String, default: "" },
    // Reference to the Super Admin who last updated the value.
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      default: null,
    },
  },
  { timestamps: true }
);

const settingModel = mongoose.model("setting", settingSchema);

export default settingModel;
