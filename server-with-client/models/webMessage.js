import mongoose from "mongoose";

const webMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "name is required"] },
    contact: {
      type: String,
      required: [true, "contact no or email is required"],
    },
    email: { type: String },
    phone: { type: String },
    subject: { type: String, default: "General inquiry" },
    message: { type: String, required: [true, "message is require"] },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "user" },
    isRead: { type: Boolean, default: false },
    adminReply: { type: String, default: "" },
    repliedAt: { type: Date },
    repliedBy: { type: mongoose.Schema.Types.ObjectId, ref: "user" },
  },
  { timestamps: true }
);

const webmessageModel = mongoose.model("webmessage", webMessageSchema);

export default webmessageModel;
