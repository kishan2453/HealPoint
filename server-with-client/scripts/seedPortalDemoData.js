import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import connectDB from "../config/db.js";
import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";
import hospitalModel from "../models/hospitalModel.js";
import appointmentModel from "../models/appointmentsModel.js";
import { defaultHospitals } from "../utils/defaultHospitals.js";

dotenv.config();

// These are local/demo credentials only. Do not reuse them in production.
const hospitalAdminAccounts = [
  ["Anand Hospital Admin", "kisha123@gmail.com", "Kishan_111", "anand-hospital"],
  ["Apollo Hospital Admin", "apollo123@gmail.com", "Apollo_111", "apollo-hospital"],
  ["Sterling Hospital Admin", "sterling123@gmail.com", "Sterling_111", "sterling-hospital"],
  ["Sunshine Hospital Admin", "sunshine123@gmail.com", "Sunshine_111", "sunshine-hospital"],
  ["Metro Hospital Admin", "metro123@gmail.com", "Metro_111", "metro-hospital"],
  ["City Care Hospital Admin", "citycare123@gmail.com", "CityCare_111", "city-care-hospital"],
  ["CarePlus Hospital Admin", "careplus123@gmail.com", "CarePlus_111", "careplus-hospital"],
];

const doctorAccounts = [
  ["Dr. Rahul Sharma", "rahul.sharma@healpoint.demo", "Cardiologist", "MD Cardiology", "Cardiac Sciences", "anand-hospital", 12, 800, "Male", "1559839734-2b71ea197ec2"],
  ["Dr. Priya Patel", "priya.patel@healpoint.demo", "Dermatologist", "MD Dermatology", "Skin and Aesthetics", "apollo-hospital", 10, 700, "Female", "1651008376811-b90baee60c1f"],
  ["Dr. Amit Verma", "amit.verma@healpoint.demo", "Neurologist", "MD Neurology", "Neurosciences", "sterling-hospital", 14, 900, "Male", "1622253692010-333f2da6031d"],
  ["Dr. Neha Gupta", "neha.gupta@healpoint.demo", "Pediatrician", "MD Pediatrics", "Child Health", "sunshine-hospital", 9, 650, "Female", "1582750433449-648ed127bb54"],
  ["Dr. Vikram Joshi", "vikram.joshi@healpoint.demo", "Orthopedic", "MS Orthopedics", "Bone and Joint Center", "metro-hospital", 16, 950, "Male", "1612349317150-e413f6a5b16d"],
  ["Dr. Anjali Mehta", "anjali.mehta@healpoint.demo", "Dentist", "MDS Prosthodontics", "Dental Studio", "city-care-hospital", 8, 600, "Female", "1594824476967-48c8b964273f"],
  ["Dr. Karan Shah", "karan.shah@healpoint.demo", "General Physician", "MD Medicine", "General Medicine", "careplus-hospital", 11, 550, "Male", "1537368910025-700350fe46c7"],
  ["Dr. Simran Kaur", "simran.kaur@healpoint.demo", "Eye Specialist", "MS Ophthalmology", "Vision Care", "anand-hospital", 7, 750, "Female", "1551601651-2a8555f1a136"],
  ["Dr. Dev Malhotra", "dev.malhotra@healpoint.demo", "Surgeon", "MS General Surgery", "Surgical Care", "apollo-hospital", 18, 1200, "Male", "1581056771107-24ca5f033842"],
  ["Dr. Zoya Khan", "zoya.khan@healpoint.demo", "Psychiatrist", "MD Psychiatry", "Mind Wellness", "sterling-hospital", 13, 1000, "Female", "1550831107-1553da8c8464"],
  ["Dr. Arvind Rao", "arvind.rao@healpoint.demo", "ENT Specialist", "MS ENT", "ENT Care", "sunshine-hospital", 9, 700, "Male", "1576091160550-2173dba999ef"],
  ["Dr. Meera Iyer", "meera.iyer@healpoint.demo", "Emergency Specialist", "MD Emergency Medicine", "Emergency Care", "careplus-hospital", 15, 1100, "Female", "1505751172876-fa1923c5c528"],
];

const image = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&h=900&q=88`;
const slotDate = (daysAhead) => {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
};

const seed = async () => {
  await connectDB();

  const hospitals = {};
  for (const hospital of defaultHospitals) {
    hospitals[hospital.slug] = await hospitalModel.findOneAndUpdate(
      { slug: hospital.slug },
      { $setOnInsert: hospital },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
  }

  for (const [name, email, password, hospitalSlug] of hospitalAdminAccounts) {
    const hospital = hospitals[hospitalSlug];
    const hashedPassword = await bcrypt.hash(password, 10);
    await userModel.findOneAndUpdate(
      { email },
      {
        $set: {
          name,
          email,
          password: hashedPassword,
          isAdmin: true,
          isActive: true,
          role: "Hospital Admin",
          hospitalId: hospital._id,
          phone: "9000012345",
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
  }

  const doctorPassword = await bcrypt.hash("Doctor@123", 10);
  for (const [name, email, speciality, degree, department, hospitalSlug, experience, fees, gender, portrait] of doctorAccounts) {
    const hospital = hospitals[hospitalSlug];
    await doctorModel.findOneAndUpdate(
      { email },
      {
        $set: {
          name,
          email,
          password: doctorPassword,
          role: "doctor",
          speciality,
          specialization: speciality,
          department,
          degree,
          qualification: degree,
          about: `${name} provides evidence-based ${speciality.toLowerCase()} consultations with a clear, patient-friendly care plan.`,
          biography: `A trusted ${speciality.toLowerCase()} specialist focused on timely diagnosis, transparent guidance, and comfortable follow-up care.`,
          experience,
          fees,
          rating: 4.7,
          reviewCount: 120,
          gender,
          hospitalId: hospital._id,
          hospitalName: hospital.name,
          clinicInfo: { name: hospital.name, address: hospital.location.address, phone: hospital.contact.reception },
          image: image(portrait),
          hdProfilePicture: image(portrait),
          available: true,
          isActive: true,
          verificationStatus: "Verified",
          verificationDate: new Date(),
          availabilitySchedule: "Mon - Sat, 09:00 AM - 05:00 PM",
          consultationTypes: ["clinic", "video"],
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
  }

  const patientPassword = await bcrypt.hash("Patient@123", 10);
  const patientHospital = hospitals["anand-hospital"];
  await userModel.findOneAndUpdate(
    { email: "patient@healpoint.demo" },
    {
      $set: {
        name: "Demo Patient",
        email: "patient@healpoint.demo",
        password: patientPassword,
        phone: "9000099999",
        address: "Satellite, Ahmedabad",
        dob: "15/08/1995",
        gender: "Female",
        hospitalId: patientHospital._id,
        isAdmin: false,
        isActive: true,
        role: "Patient",
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
  );

  const demoPatient = await userModel.findOne({ email: "patient@healpoint.demo" });
  const demoDoctors = await doctorModel.find({ email: { $in: doctorAccounts.map(([, email]) => email) } });
  for (const [index, doctor] of demoDoctors.entries()) {
    await appointmentModel.findOneAndUpdate(
      { appointmentId: `HP-DEMO-${String(index + 1).padStart(3, "0")}` },
      {
        $setOnInsert: {
          appointmentId: `HP-DEMO-${String(index + 1).padStart(3, "0")}`,
          userId: demoPatient._id,
          doctorId: doctor._id,
          hospitalId: doctor.hospitalId,
          hospitalName: doctor.hospitalName,
          slotDate: slotDate(index + 2),
          slotTime: index % 2 ? "11:30 AM" : "09:30 AM",
          patientPhone: demoPatient.phone,
          amount: doctor.fees,
          status: index % 3 === 0 ? "pending" : "confirmed",
          payment: false,
          paymentMethod: "cash",
          paymentStatus: "cash_pending",
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
  }

  console.log("Portal demo data is ready.");
  console.log("Hospital Admin demo accounts:");
  hospitalAdminAccounts.forEach(([, email, password]) => console.log(`  ${email} / ${password}`));
  console.log("Doctor demo password: Doctor@123");
  console.log("Patient demo account: patient@healpoint.demo / Patient@123");
  console.log(`Doctor demo appointments ready: ${demoDoctors.length}`);
  await mongoose.disconnect();
};

seed().catch(async (error) => {
  console.error("Portal demo seed failed:", error);
  await mongoose.disconnect();
  process.exit(1);
});
