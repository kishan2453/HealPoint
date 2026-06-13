import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import doctorModel from "../models/doctorModel.js";
import reviewModel from "../models/reviewModel.js";
import userModel from "../models/userModel.js";

dotenv.config();

const counters = {
  doctor: { Female: 0, Male: 0 },
  patient: { Female: 0, Male: 0 },
};

const uniquePortrait = (group, gender = "Male") => {
  const normalizedGender = gender === "Female" ? "Female" : "Male";
  const genderPath = normalizedGender === "Female" ? "women" : "men";
  const baseIndex = group === "patient" ? 50 : 0;
  const portraitIndex = baseIndex + counters[group][normalizedGender];
  counters[group][normalizedGender] += 1;

  if (portraitIndex > 99) {
    throw new Error(`Not enough unique ${genderPath} portraits for ${group}s`);
  }

  return `https://randomuser.me/api/portraits/${genderPath}/${portraitIndex}.jpg`;
};

const refresh = async () => {
  await connectDB();

  const doctors = await doctorModel.find({}).sort({ createdAt: 1, name: 1 });
  const patients = await userModel
    .find({ isAdmin: { $ne: true } })
    .sort({ createdAt: 1, name: 1 });

  const usedImages = new Set();
  const doctorUpdates = doctors.map((doctor) => {
    const image = uniquePortrait("doctor", doctor.gender);
    usedImages.add(image);
    return doctorModel.updateOne({ _id: doctor._id }, { $set: { image } }, { runValidators: false });
  });

  const patientImageById = new Map();
  const patientUpdates = patients.map((patient) => {
    const image = uniquePortrait("patient", patient.gender);
    if (usedImages.has(image)) {
      throw new Error(`Duplicate profile image generated: ${image}`);
    }
    usedImages.add(image);
    patientImageById.set(String(patient._id), image);
    return userModel.updateOne({ _id: patient._id }, { $set: { image } }, { runValidators: false });
  });

  await Promise.all([...doctorUpdates, ...patientUpdates]);

  const reviews = await reviewModel.find({ patientId: { $exists: true, $ne: null } });
  await Promise.all(
    reviews.map((review) => {
      const avatar = patientImageById.get(String(review.patientId));
      if (!avatar) return null;
      return reviewModel.updateOne({ _id: review._id }, { $set: { avatar } }, { runValidators: false });
    })
  );

  console.log(`Updated doctor images: ${doctors.length}`);
  console.log(`Updated patient images: ${patients.length}`);
  console.log(`Synced review avatars: ${reviews.length}`);
  console.log(`Unique image URLs used: ${usedImages.size}`);

  await mongoose.disconnect();
};

refresh().catch(async (error) => {
  console.error("Profile image refresh failed:", error);
  await mongoose.disconnect();
  process.exit(1);
});
