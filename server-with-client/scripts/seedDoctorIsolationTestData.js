import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import hospitalModel from "../models/hospitalModel.js";
import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";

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
  departments: ["General Physician", "Cardiology", "Neurology", "Dermatology"],
  isActive: true,
});

// Doctors for Hospital A
const doctorsA = [
  {
    email: "doctor.a1@isolation.healpoint.test",
    name: "Dr. Aarav Sharma",
    about: "Experienced cardiologist with 12 years of practice.",
    degree: "MD",
    speciality: "Cardiologist",
    department: "Cardiology",
    specialization: "Interventional Cardiology",
    experience: 12,
    fees: 800,
    phone: "9000000011",
    available: true,
    isActive: true,
    verificationStatus: "Verified",
    image: "https://placehold.co/200x200/png?text=Dr+Aarav",
  },
  {
    email: "doctor.a2@isolation.healpoint.test",
    name: "Dr. Priya Patel",
    about: "Neurologist specializing in stroke management.",
    degree: "DM",
    speciality: "Neurologist",
    department: "Neurology",
    specialization: "Stroke Neurology",
    experience: 8,
    fees: 700,
    phone: "9000000012",
    available: false,
    isActive: true,
    verificationStatus: "Verified",
    image: "https://placehold.co/200x200/png?text=Dr+Priya",
  },
  {
    email: "doctor.a3@isolation.healpoint.test",
    name: "Dr. Rohan Gupta",
    about: "General physician with focus on preventive care.",
    degree: "MBBS",
    speciality: "General Physician",
    department: "General Physician",
    specialization: "Preventive Medicine",
    experience: 5,
    fees: 400,
    phone: "9000000013",
    available: true,
    isActive: false,
    verificationStatus: "Pending",
    image: "https://placehold.co/200x200/png?text=Dr+Rohan",
  },
];

// Doctors for Hospital B
const doctorsB = [
  {
    email: "doctor.b1@isolation.healpoint.test",
    name: "Dr. Meera Iyer",
    about: "Dermatologist with expertise in cosmetic procedures.",
    degree: "MD",
    speciality: "Dermatologist",
    department: "Dermatology",
    specialization: "Cosmetic Dermatology",
    experience: 10,
    fees: 900,
    phone: "9000000021",
    available: true,
    isActive: true,
    verificationStatus: "Verified",
    image: "https://placehold.co/200x200/png?text=Dr+Meera",
  },
  {
    email: "doctor.b2@isolation.healpoint.test",
    name: "Dr. Vikram Singh",
    about: "Orthopedic surgeon with 15 years of experience.",
    degree: "MS",
    speciality: "Orthopedic",
    department: "Orthopedics",
    specialization: "Joint Replacement",
    experience: 15,
    fees: 1000,
    phone: "9000000022",
    available: true,
    isActive: true,
    verificationStatus: "Verified",
    image: "https://placehold.co/200x200/png?text=Dr+Vikram",
  },
  {
    email: "doctor.b3@isolation.healpoint.test",
    name: "Dr. Ananya Reddy",
    about: "Pediatrician dedicated to child healthcare.",
    degree: "MD",
    speciality: "Pediatrician",
    department: "Pediatrics",
    specialization: "Neonatology",
    experience: 6,
    fees: 600,
    phone: "9000000023",
    available: false,
    isActive: true,
    verificationStatus: "Verified",
    image: "https://placehold.co/200x200/png?text=Dr+Ananya",
  },
];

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

  // Create/update hospital admin accounts
  for (const item of fixture.hospitals) {
    const hospital = hospitals[item.key];
    await userModel.findOneAndUpdate(
      { email: item.email },
      { $set: { name: `Isolation Admin ${item.key.toUpperCase()}`, password, isAdmin: true, role: "Hospital Admin", hospitalId: hospital._id, phone: "9000000000" } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  // Create doctors for Hospital A
  const createdA = [];
  for (const doctor of doctorsA) {
    const saved = await doctorModel.findOneAndUpdate(
      { email: doctor.email },
      { $set: { ...doctor, password, hospitalId: hospitals.a._id, hospitalName: hospitals.a.name } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    createdA.push(saved);
  }

  // Create doctors for Hospital B
  const createdB = [];
  for (const doctor of doctorsB) {
    const saved = await doctorModel.findOneAndUpdate(
      { email: doctor.email },
      { $set: { ...doctor, password, hospitalId: hospitals.b._id, hospitalName: hospitals.b.name } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    createdB.push(saved);
  }

  console.log(JSON.stringify({
    message: "Doctor isolation fixture created in development database only",
    password: fixture.password,
    hospitalA: String(hospitals.a._id),
    hospitalB: String(hospitals.b._id),
    hospitalA_doctors: createdA.map((d) => ({ id: String(d._id), name: d.name, department: d.department, isActive: d.isActive, available: d.available })),
    hospitalB_doctors: createdB.map((d) => ({ id: String(d._id), name: d.name, department: d.department, isActive: d.isActive, available: d.available })),
  }, null, 2));
  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error("Doctor isolation fixture failed:", error.message);
  await mongoose.disconnect();
  process.exit(1);
});