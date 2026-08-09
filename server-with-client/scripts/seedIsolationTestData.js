import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import hospitalModel from "../models/hospitalModel.js";
import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentsModel.js";

dotenv.config();

const fixture = {
  password: "Isolation@123",
  hospitals: [
    { key: "a", name: "HealPoint Isolation Hospital A", slug: "healpoint-isolation-a", email: "admin.a@isolation.healpoint.test" },
    { key: "b", name: "HealPoint Isolation Hospital B", slug: "healpoint-isolation-b", email: "admin.b@isolation.healpoint.test" },
  ],
};

const hospitalDefaults = (item) => ({
  name: item.name,
  slug: item.slug,
  logo: "https://placehold.co/200x200/png?text=HealPoint",
  coverImage: "https://placehold.co/1200x400/png?text=HealPoint",
  about: "Development-only isolation test hospital.",
  location: { address: `${item.name}, Development`, mapsUrl: "https://example.test" },
  contact: { emergency: "+91 9000000000", reception: "+91 9000000000", email: item.email },
  departments: ["General Physician"],
  isActive: true,
});

const run = async () => {
  await connectDB();
  const password = await bcrypt.hash(fixture.password, 10);
  const hospitals = {};

  for (const item of fixture.hospitals) {
    hospitals[item.key] = await hospitalModel.findOneAndUpdate(
      { slug: item.slug },
      { $set: hospitalDefaults(item) },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  const accounts = {};
  for (const item of fixture.hospitals) {
    const hospital = hospitals[item.key];
    accounts[`admin${item.key}`] = await userModel.findOneAndUpdate(
      { email: item.email },
      { $set: { name: `Isolation Admin ${item.key.toUpperCase()}`, password, isAdmin: true, role: "Hospital Admin", hospitalId: hospital._id, phone: "9000000000" } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    accounts[`patient${item.key}`] = await userModel.findOneAndUpdate(
      { email: `patient.${item.key}@isolation.healpoint.test` },
      { $set: { name: `Isolation Patient ${item.key.toUpperCase()}`, password, isAdmin: false, role: "Patient", hospitalId: hospital._id, phone: "9000000001" } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    accounts[`doctor${item.key}`] = await doctorModel.findOneAndUpdate(
      { email: `doctor.${item.key}@isolation.healpoint.test` },
      { $set: {
        name: `Isolation Doctor ${item.key.toUpperCase()}`,
        about: "Development-only isolation test doctor.",
        degree: "MBBS",
        speciality: "General Physician",
        experience: 5,
        fees: 500,
        password,
        phone: "9000000002",
        hospitalId: hospital._id,
        hospitalName: hospital.name,
        verificationStatus: "Verified",
        available: true,
        isActive: true,
      } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  const slotDate = "31-12-2099";
  const slotTime = "10:00 AM";
  await appointmentModel.deleteMany({
    hospitalId: hospitals.a._id,
    doctorId: accounts.doctora._id,
    userId: accounts.patienta._id,
    slotDate,
    slotTime,
  });
  const appointment = await appointmentModel.create({
    hospitalId: hospitals.a._id,
    hospitalName: hospitals.a.name,
    doctorId: accounts.doctora._id,
    userId: accounts.patienta._id,
    slotDate,
    slotTime,
    patientPhone: "9000000001",
    amount: 500,
    status: "pending",
    paymentMethod: "cash",
    paymentStatus: "cash_pending",
  });

  console.log(JSON.stringify({
    message: "Isolation fixture created in development database only",
    password: fixture.password,
    hospitalA: String(hospitals.a._id),
    hospitalB: String(hospitals.b._id),
    appointmentA: String(appointment._id),
  }, null, 2));
  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error("Isolation fixture failed:", error.message);
  await mongoose.disconnect();
  process.exit(1);
});
