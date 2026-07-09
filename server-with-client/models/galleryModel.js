import mongoose from "mongoose";

const gallerySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, default: "Hospital Photos", trim: true },
    image: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, default: 0 },
    width: { type: Number, default: 1600 },
    height: { type: Number, default: 1067 },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "user" },
  },
  { timestamps: true }
);

gallerySchema.index({ createdAt: -1 });
gallerySchema.index({ category: 1, createdAt: -1 });

const galleryModel = mongoose.model("gallery", gallerySchema);

export default galleryModel;
