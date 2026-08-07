import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import doctorModel from "../models/doctorModel.js";
import { buildDoctorPortalCredentials } from "../utils/doctorCredentials.js";

dotenv.config();

const mongoUri = process.env.MONGO_URI || `${process.env.MONGO_LOCAL_URI || "mongodb://localhost:27017"}/doctorapp`;

const run = async () => {
  await mongoose.connect(mongoUri);
  const doctors = await doctorModel.find({}).select("+password name email role verificationStatus");
  const usedEmails = new Set();
  const credentials = [];

  for (const doctor of doctors) {
    await doctorModel.updateOne(
      { _id: doctor._id },
      { $set: { email: `doctor.${doctor._id}@healpoint.temp` } },
      { runValidators: false }
    );
  }

  for (const doctor of doctors) {
    let suffix = "";
    let nextCredentials = buildDoctorPortalCredentials(doctor, suffix);
    let counter = 2;

    while (usedEmails.has(nextCredentials.email)) {
      suffix = String(counter);
      nextCredentials = buildDoctorPortalCredentials(doctor, suffix);
      counter += 1;
    }

    usedEmails.add(nextCredentials.email);
    doctor.email = nextCredentials.email;
    doctor.password = nextCredentials.password;
    doctor.role = "doctor";
    doctor.verificationStatus = doctor.verificationStatus || "Pending";
    await doctor.save();

    const reloaded = await doctorModel.findById(doctor._id).select("+password name email");
    const passwordIsHashed =
      reloaded.password !== nextCredentials.password &&
      (await bcrypt.compare(nextCredentials.password, reloaded.password));

    credentials.push({
      name: doctor.name,
      email: nextCredentials.email,
      password: nextCredentials.password,
      passwordIsHashed,
    });
  }

  console.table(credentials);
  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
