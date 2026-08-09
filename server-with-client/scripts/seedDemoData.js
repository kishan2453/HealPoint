import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import connectDB from "../config/db.js";
import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentsModel.js";
import reviewModel from "../models/reviewModel.js";
import notificationModel from "../models/notificationModel.js";
import hospitalModel from "../models/hospitalModel.js";
import { defaultHospitals } from "../utils/defaultHospitals.js";

dotenv.config();

const photo = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1800&h=1800&q=90`;

const doctorPortraitCounters = { Female: 0, Male: 0 };
const patientPortraitCounters = { Female: 0, Male: 0 };

const uniquePortrait = (group, gender = "Male") => {
  const normalizedGender = gender === "Female" ? "Female" : "Male";
  const genderPath = normalizedGender === "Female" ? "women" : "men";
  const counters = group === "patient" ? patientPortraitCounters : doctorPortraitCounters;
  const baseIndex = group === "patient" ? 50 : 0;
  const portraitIndex = baseIndex + counters[normalizedGender];
  counters[normalizedGender] += 1;

  return `https://randomuser.me/api/portraits/${genderPath}/${portraitIndex}.jpg`;
};

const doctorPortrait = (doctor) => uniquePortrait("doctor", doctor.gender);

const doctors = [
  {
    name: "Dr. Aanya Mehta",
    email: "aanya.mehta@doctors.anand.demo",
    degree: "MD, DM Cardiology",
    speciality: "Cardiologist",
    department: "Cardiac Sciences",
    experience: 14,
    fees: 1500,
    phone: "+91 98765 41001",
    gender: "Female",
    address: "Anand Hospital, Cardiac Wing, Ahmedabad",
    rating: 4.9,
    reviewCount: 214,
    image: photo("photo-1559839734-2b71ea197ec2"),
    onlineStatus: "online",
    availabilitySchedule: "Mon - Sat, 09:00 AM - 02:00 PM",
    about:
      "Interventional cardiologist focused on preventive heart care, chest pain pathways, hypertension, and post-procedure recovery planning.",
  },
  {
    name: "Dr. Rohan Sethi",
    email: "rohan.sethi@doctors.anand.demo",
    degree: "MD, DM Neurology",
    speciality: "Neurologist",
    department: "Neurosciences",
    experience: 16,
    fees: 1700,
    phone: "+91 98765 41002",
    gender: "Male",
    address: "Anand Hospital, Neuro Care Center",
    rating: 4.8,
    reviewCount: 188,
    image: photo("photo-1622253692010-333f2da6031d"),
    onlineStatus: "online",
    availabilitySchedule: "Mon, Wed, Fri, 10:00 AM - 04:00 PM",
    about:
      "Neurologist specializing in migraine, epilepsy, stroke follow-up, neuro-rehabilitation, and precision diagnostic planning.",
  },
  {
    name: "Dr. Kavya Iyer",
    email: "kavya.iyer@doctors.anand.demo",
    degree: "MDS Prosthodontics",
    speciality: "Dentist",
    department: "Dental Studio",
    experience: 9,
    fees: 700,
    phone: "+91 98765 41003",
    gender: "Female",
    address: "Anand Hospital, Dental and Smile Studio",
    rating: 4.7,
    reviewCount: 132,
    image: photo("photo-1594824476967-48c8b964273f"),
    onlineStatus: "offline",
    availabilitySchedule: "Tue - Sun, 11:00 AM - 06:00 PM",
    about:
      "Cosmetic and restorative dentist providing digital smile planning, painless procedures, implants, crowns, and preventive dental care.",
  },
  {
    name: "Dr. Arjun Malhotra",
    email: "arjun.malhotra@doctors.anand.demo",
    degree: "MS Orthopedics",
    speciality: "Orthopedic",
    department: "Bone and Joint Center",
    experience: 18,
    fees: 1200,
    phone: "+91 98765 41004",
    gender: "Male",
    address: "Anand Hospital, Orthopedic OPD",
    rating: 4.9,
    reviewCount: 246,
    image: photo("photo-1612349317150-e413f6a5b16d"),
    onlineStatus: "online",
    availabilitySchedule: "Mon - Sat, 08:30 AM - 01:30 PM",
    about:
      "Orthopedic surgeon for sports injuries, joint pain, fracture management, arthritis care, and minimally invasive recovery programs.",
  },
  {
    name: "Dr. Nisha Rao",
    email: "nisha.rao@doctors.anand.demo",
    degree: "MD Pediatrics",
    speciality: "Pediatrician",
    department: "Child Health",
    experience: 11,
    fees: 900,
    phone: "+91 98765 41005",
    gender: "Female",
    address: "Anand Hospital, Pediatric Care",
    rating: 4.9,
    reviewCount: 301,
    image: photo("photo-1582750433449-648ed127bb54"),
    onlineStatus: "online",
    availabilitySchedule: "Mon - Sat, 10:00 AM - 05:00 PM",
    about:
      "Pediatrician trusted for newborn care, vaccination planning, childhood infections, nutrition guidance, and family-friendly consultations.",
  },
  {
    name: "Dr. Meera Shah",
    email: "meera.shah@doctors.anand.demo",
    degree: "MD Dermatology",
    speciality: "Dermatologist",
    department: "Skin and Aesthetics",
    experience: 10,
    fees: 1000,
    phone: "+91 98765 41006",
    gender: "Female",
    address: "Anand Hospital, Aesthetic Dermatology Suite",
    rating: 4.8,
    reviewCount: 175,
    image: photo("photo-1651008376811-b90baee60c1f"),
    onlineStatus: "offline",
    availabilitySchedule: "Tue, Thu, Sat, 12:00 PM - 07:00 PM",
    about:
      "Dermatologist for acne, pigmentation, hair concerns, allergy care, and medically guided aesthetic skin treatments.",
  },
  {
    name: "Dr. Kabir Desai",
    email: "kabir.desai@doctors.anand.demo",
    degree: "MD Psychiatry",
    speciality: "Psychiatrist",
    department: "Mind Wellness",
    experience: 13,
    fees: 1400,
    phone: "+91 98765 41007",
    gender: "Male",
    address: "Anand Hospital, Behavioral Health Studio",
    rating: 4.8,
    reviewCount: 119,
    image: photo("photo-1537368910025-700350fe46c7"),
    onlineStatus: "online",
    availabilitySchedule: "Mon - Fri, 02:00 PM - 08:00 PM",
    about:
      "Psychiatrist providing compassionate care for anxiety, depression, sleep concerns, stress, and long-term mental wellness plans.",
  },
  {
    name: "Dr. Sana Khan",
    email: "sana.khan@doctors.anand.demo",
    degree: "MS ENT",
    speciality: "ENT Specialist",
    department: "ENT and Airway Care",
    experience: 12,
    fees: 950,
    phone: "+91 98765 41008",
    gender: "Female",
    address: "Anand Hospital, ENT Unit",
    rating: 4.7,
    reviewCount: 143,
    image: photo("photo-1551601651-2a8555f1a136"),
    onlineStatus: "online",
    availabilitySchedule: "Mon - Sat, 09:30 AM - 03:30 PM",
    about:
      "ENT specialist for sinus care, throat infections, hearing concerns, vertigo, allergy evaluation, and pediatric ENT issues.",
  },
  {
    name: "Dr. Vihaan Kapoor",
    email: "vihaan.kapoor@doctors.anand.demo",
    degree: "MS Ophthalmology",
    speciality: "Eye Specialist",
    department: "Vision Care",
    experience: 15,
    fees: 1100,
    phone: "+91 98765 41009",
    gender: "Male",
    address: "Anand Hospital, Advanced Eye Center",
    rating: 4.9,
    reviewCount: 221,
    image: photo("photo-1605684954998-685c79d6a018"),
    onlineStatus: "offline",
    availabilitySchedule: "Mon, Tue, Thu, Sat, 09:00 AM - 01:00 PM",
    about:
      "Ophthalmologist for cataract evaluation, retina screening, digital eye strain, glaucoma monitoring, and modern vision correction.",
  },
  {
    name: "Dr. Priya Menon",
    email: "priya.menon@doctors.anand.demo",
    degree: "MD Internal Medicine",
    speciality: "General Physician",
    department: "Internal Medicine",
    experience: 17,
    fees: 850,
    phone: "+91 98765 41010",
    gender: "Female",
    address: "Anand Hospital, General Medicine OPD",
    rating: 4.8,
    reviewCount: 334,
    image: photo("photo-1576091160550-2173dba999ef"),
    onlineStatus: "online",
    availabilitySchedule: "Mon - Sat, 08:00 AM - 04:00 PM",
    about:
      "General physician for fever, diabetes, hypertension, preventive checkups, chronic disease follow-up, and coordinated specialist referrals.",
  },
  {
    name: "Dr. Dev Vyas",
    email: "dev.vyas@doctors.anand.demo",
    degree: "MS General Surgery",
    speciality: "Surgeon",
    department: "Surgical Sciences",
    experience: 19,
    fees: 1800,
    phone: "+91 98765 41011",
    gender: "Male",
    address: "Anand Hospital, Modular OT Complex",
    rating: 4.9,
    reviewCount: 207,
    image: photo("photo-1581056771107-24ca5f033842"),
    onlineStatus: "online",
    availabilitySchedule: "Mon - Fri, 11:00 AM - 05:00 PM",
    about:
      "General and laparoscopic surgeon focused on safe surgical planning, minimally invasive procedures, and structured recovery.",
  },
  {
    name: "Dr. Ishan Trivedi",
    email: "ishan.trivedi@doctors.anand.demo",
    degree: "MD Emergency Medicine",
    speciality: "Emergency Specialist",
    department: "Emergency and Trauma",
    experience: 12,
    fees: 1300,
    phone: "+91 98765 41012",
    gender: "Male",
    address: "Anand Hospital, Emergency Command Unit",
    rating: 4.8,
    reviewCount: 164,
    image: photo("photo-1622902046580-2b47f47f5471"),
    onlineStatus: "online",
    availabilitySchedule: "24x7 rotational emergency coverage",
    about:
      "Emergency medicine specialist for rapid triage, trauma stabilization, acute chest pain, critical fever, and urgent care pathways.",
  },
  {
    name: "Dr. Tara Bhandari",
    email: "tara.bhandari@doctors.anand.demo",
    degree: "MD, DM Cardiology",
    speciality: "Cardiologist",
    department: "Heart Rhythm Clinic",
    experience: 10,
    fees: 1450,
    phone: "+91 98765 41013",
    gender: "Female",
    address: "Anand Hospital, Preventive Cardiology Studio",
    rating: 4.7,
    reviewCount: 122,
    image: photo("photo-1594824476967-48c8b964273f"),
    onlineStatus: "offline",
    availabilitySchedule: "Tue - Sat, 01:00 PM - 06:00 PM",
    about:
      "Cardiologist focused on rhythm concerns, lifestyle risk reduction, preventive screening, and follow-up for long-term heart health.",
  },
  {
    name: "Dr. Rehan Qureshi",
    email: "rehan.qureshi@doctors.anand.demo",
    degree: "DNB Orthopedics",
    speciality: "Orthopedic",
    department: "Sports Medicine",
    experience: 8,
    fees: 1050,
    phone: "+91 98765 41014",
    gender: "Male",
    address: "Anand Hospital, Sports Injury Bay",
    rating: 4.6,
    reviewCount: 98,
    image: photo("photo-1622253692010-333f2da6031d"),
    onlineStatus: "online",
    availabilitySchedule: "Mon - Sat, 04:00 PM - 08:00 PM",
    about:
      "Orthopedic sports specialist for ligament injuries, shoulder pain, knee recovery, fracture care, and return-to-activity programs.",
  },
  {
    name: "Dr. Leena Thomas",
    email: "leena.thomas@doctors.anand.demo",
    degree: "MD Pediatrics, Fellowship Neonatology",
    speciality: "Pediatrician",
    department: "Neonatal and Child Care",
    experience: 14,
    fees: 1000,
    phone: "+91 98765 41015",
    gender: "Female",
    address: "Anand Hospital, Neonatal Care Unit",
    rating: 4.9,
    reviewCount: 276,
    image: photo("photo-1559839734-2b71ea197ec2"),
    onlineStatus: "online",
    availabilitySchedule: "Mon - Fri, 09:00 AM - 03:00 PM",
    about:
      "Neonatal and pediatric specialist helping families with newborn readiness, infant feeding, immunization, and child development tracking.",
  },
  {
    name: "Dr. Om Narang",
    email: "om.narang@doctors.anand.demo",
    degree: "MD Internal Medicine",
    speciality: "General Physician",
    department: "Executive Health",
    experience: 21,
    fees: 1200,
    phone: "+91 98765 41016",
    gender: "Male",
    address: "Anand Hospital, Executive Wellness Lounge",
    rating: 4.8,
    reviewCount: 290,
    image: photo("photo-1612349317150-e413f6a5b16d"),
    onlineStatus: "online",
    availabilitySchedule: "Mon - Sat, 07:30 AM - 12:30 PM",
    about:
      "Senior physician for executive health, preventive diagnostics, complex medical coordination, diabetes, thyroid, and lifestyle disease care.",
  },
];

const requiredSpecialties = [
  "Cardiologist",
  "Neurologist",
  "Dentist",
  "Orthopedic",
  "Pediatrician",
  "Dermatologist",
  "Psychiatrist",
  "ENT Specialist",
  "Eye Specialist",
  "General Physician",
  "Surgeon",
  "Emergency Specialist",
];

const specialtyMeta = {
  Cardiologist: {
    department: "Cardiac Sciences",
    degree: "MD, DM Cardiology",
    fee: 1450,
    about: "Cardiology specialist focused on preventive heart health, diagnostics, rhythm care, and long-term recovery planning.",
  },
  Neurologist: {
    department: "Neurosciences",
    degree: "MD, DM Neurology",
    fee: 1650,
    about: "Neurology specialist for stroke follow-up, migraine, seizure care, nerve health, and precision diagnostic pathways.",
  },
  Dentist: {
    department: "Dental Studio",
    degree: "MDS",
    fee: 750,
    about: "Dental specialist for painless procedures, restorative dentistry, smile design, implants, and preventive oral care.",
  },
  Orthopedic: {
    department: "Bone and Joint Center",
    degree: "MS Orthopedics",
    fee: 1150,
    about: "Orthopedic specialist for joint pain, fractures, sports injuries, arthritis, and structured movement recovery.",
  },
  Pediatrician: {
    department: "Child Health",
    degree: "MD Pediatrics",
    fee: 950,
    about: "Pediatric specialist for child health, newborn care, vaccinations, nutrition, infections, and family-first guidance.",
  },
  Dermatologist: {
    department: "Skin and Aesthetics",
    degree: "MD Dermatology",
    fee: 1050,
    about: "Dermatology specialist for acne, pigmentation, hair concerns, allergy care, and medical aesthetic treatments.",
  },
  Psychiatrist: {
    department: "Mind Wellness",
    degree: "MD Psychiatry",
    fee: 1350,
    about: "Psychiatry specialist for anxiety, depression, sleep health, stress, and private long-term mental wellness plans.",
  },
  "ENT Specialist": {
    department: "ENT and Airway Care",
    degree: "MS ENT",
    fee: 950,
    about: "ENT specialist for sinus care, throat infections, hearing concerns, vertigo, allergies, and airway evaluation.",
  },
  "Eye Specialist": {
    department: "Vision Care",
    degree: "MS Ophthalmology",
    fee: 1100,
    about: "Ophthalmology specialist for cataract checks, retina screening, digital eye strain, glaucoma, and vision correction.",
  },
  "General Physician": {
    department: "Internal Medicine",
    degree: "MD Internal Medicine",
    fee: 850,
    about: "General medicine specialist for fever, chronic disease follow-up, preventive checkups, and care coordination.",
  },
  Surgeon: {
    department: "Surgical Sciences",
    degree: "MS General Surgery",
    fee: 1750,
    about: "Surgical specialist focused on safe planning, minimally invasive procedures, transparent counseling, and recovery.",
  },
  "Emergency Specialist": {
    department: "Emergency and Trauma",
    degree: "MD Emergency Medicine",
    fee: 1250,
    about: "Emergency specialist for rapid triage, trauma stabilization, urgent care, and critical response pathways.",
  },
};

const extraNames = [
  "Dr. Advait Sharma",
  "Dr. Myra Fernandes",
  "Dr. Krish Bansal",
  "Dr. Rhea Kapoor",
  "Dr. Neil Arora",
  "Dr. Anvi Kulkarni",
  "Dr. Yuvan Saxena",
  "Dr. Sara D'Souza",
  "Dr. Ishita Jain",
  "Dr. Reyansh Gill",
  "Dr. Avni Chawla",
  "Dr. Parth Nair",
  "Dr. Zoya Sheikh",
  "Dr. Veer Thakur",
  "Dr. Ira Banerjee",
  "Dr. Dhruv Sinha",
  "Dr. Mahi Bhatia",
  "Dr. Ojas Mehra",
  "Dr. Elina Roy",
  "Dr. Samar Prakash",
  "Dr. Lavanya Bose",
  "Dr. Kian Oberoi",
  "Dr. Aditi Suri",
  "Dr. Harsh Rana",
  "Dr. Tia Vohra",
  "Dr. Naman Bajaj",
  "Dr. Siya Anand",
  "Dr. Kunal Mathur",
  "Dr. Raina Lal",
  "Dr. Aryan Grover",
  "Dr. Jiya Khanna",
  "Dr. Manav Bedi",
  "Dr. Esha Pillai",
  "Dr. Tejas Mistry",
  "Dr. Shanaya Dutta",
  "Dr. Viren Modi",
];

const extraPhotoIds = [
  "photo-1637059824899-a441006a6875",
  "photo-1582750433449-648ed127bb54",
  "photo-1622253692010-333f2da6031d",
  "photo-1559839734-2b71ea197ec2",
  "photo-1612349317150-e413f6a5b16d",
  "photo-1594824476967-48c8b964273f",
  "photo-1651008376811-b90baee60c1f",
  "photo-1537368910025-700350fe46c7",
  "photo-1551601651-2a8555f1a136",
  "photo-1605684954998-685c79d6a018",
  "photo-1576091160550-2173dba999ef",
  "photo-1581056771107-24ca5f033842",
];

const slugify = (value) => value.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.+|\.+$/g, "");

const buildDoctorRoster = () => {
  const roster = [...doctors].map((doctor) => ({
    ...doctor,
    speciality: doctor.speciality?.trim().toLowerCase() === "eye" ? "Eye Specialist" : doctor.speciality,
  }));
  let nameIndex = 0;

  requiredSpecialties.forEach((speciality) => {
    while (roster.filter((doctor) => doctor.speciality === speciality).length < 4) {
      const meta = specialtyMeta[speciality];
      const name = extraNames[nameIndex % extraNames.length];
      const sequence = roster.filter((doctor) => doctor.speciality === speciality).length + 1;
      roster.push({
        name,
        email: `${slugify(name)}.${slugify(speciality)}@doctors.anand.demo`,
        degree: meta.degree,
        speciality,
        department: meta.department,
        experience: 6 + ((nameIndex + sequence) % 18),
        fees: meta.fee + sequence * 100,
        phone: `+91 98765 ${String(43000 + nameIndex).slice(0, 5)}`,
        gender: nameIndex % 2 ? "Female" : "Male",
        address: `Anand Hospital, ${meta.department}, Ahmedabad`,
        rating: Number((4.6 + ((nameIndex + sequence) % 4) * 0.1).toFixed(1)),
        reviewCount: 82 + nameIndex * 7,
        image: photo(extraPhotoIds[nameIndex % extraPhotoIds.length]),
        onlineStatus: nameIndex % 3 === 0 ? "offline" : "online",
        availabilitySchedule: sequence % 2 ? "Mon - Sat, 09:00 AM - 03:00 PM" : "Tue - Sun, 12:00 PM - 07:00 PM",
        about: meta.about,
      });
      nameIndex += 1;
    }
  });

  return roster.map((doctor, index) => ({
    ...doctor,
    image: doctorPortrait(doctor),
  }));
};

const patientNames = [
  "Aarav Sharma",
  "Mira Patel",
  "Kabir Joshi",
  "Anika Singh",
  "Riya Desai",
  "Vivaan Mehta",
  "Ira Kapoor",
  "Neel Shah",
  "Saanvi Rao",
  "Aditya Nair",
  "Diya Iyer",
  "Reyansh Verma",
  "Aisha Khan",
  "Arjun Reddy",
  "Kiara Malhotra",
  "Rudra Trivedi",
  "Tara Menon",
  "Yash Bansal",
  "Zoya Qureshi",
  "Krish Vyas",
  "Naira Chawla",
  "Ishaan Gill",
  "Myra Thomas",
  "Rohan Kapoor",
  "Avni Sethi",
  "Devansh Jain",
  "Sara Fernandes",
  "Veer Saxena",
  "Anaya Bhat",
  "Parth Kulkarni",
  "Mehak Arora",
  "Neil D'Souza",
];

const reviews = [
  ["Mira Patel", "A calm premium hospital experience", 5, "The booking flow was smooth, the staff was prepared, and Dr. Aanya explained every cardiac risk marker clearly."],
  ["Kabir Joshi", "Fast diagnosis and very professional", 5, "The neurology consultation felt structured and reassuring. Reports, follow-up, and medication guidance were handled beautifully."],
  ["Anika Singh", "Excellent pediatric care", 5, "Dr. Nisha made my child comfortable immediately. The vaccination plan and follow-up reminders were extremely helpful."],
  ["Riya Desai", "Clean, modern, and caring", 4, "The clinic interiors feel premium and the appointment process was organized. Waiting time was lower than expected."],
  ["Vivaan Mehta", "Great orthopedic recovery plan", 5, "My knee injury plan was practical and detailed. The doctor explained activity limits and physiotherapy steps very clearly."],
  ["Ira Kapoor", "Skin treatment with real clarity", 5, "Dr. Meera gave a thoughtful skin plan without rushing. The digital prescription and follow-up advice were excellent."],
  ["Neel Shah", "Very strong emergency response", 5, "The emergency team moved quickly and kept the family informed. It felt like a real command center in action."],
  ["Saanvi Rao", "Best dental visit I have had", 4, "The dental studio was clean and modern. Procedure was painless and the doctor explained the cost before starting."],
  ["Aditya Nair", "Reliable general medicine team", 5, "Dr. Priya connected symptoms, tests, and next steps in a simple way. The staff coordination was impressive."],
  ["Diya Iyer", "Premium but still human", 5, "Everything felt polished without feeling cold. The care team was kind, punctual, and very transparent."],
  ["Aisha Khan", "ENT consultation was excellent", 4, "Dr. Sana found the issue quickly and gave a simple treatment plan. The appointment reminders were useful."],
  ["Arjun Reddy", "Surgical care felt safe", 5, "Dr. Dev explained the surgical plan and recovery expectations with patience. The hospital process was very smooth."],
  ["Kiara Malhotra", "Mental wellness care done right", 5, "Dr. Kabir was empathetic and professional. The consultation felt private, calm, and thoughtfully designed."],
  ["Tara Menon", "Eye care was precise", 4, "The eye screening was efficient and the doctor explained digital strain habits in a practical way."],
  ["Yash Bansal", "Great digital experience", 5, "Appointments, notifications, and the profile system made the hospital feel advanced and reliable."],
  ["Zoya Qureshi", "Very organized hospital", 5, "From reception to doctor consultation, every step felt coordinated. It genuinely feels like a modern healthcare platform."],
  ["Myra Thomas", "Warm pediatric team", 5, "The child health team was patient and clear. The hospital feels premium and family-friendly."],
  ["Neil D'Souza", "Efficient executive health check", 4, "The physician covered every report carefully and created a realistic health plan. Very professional experience."],
];

const addDays = (date, days) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

const formatSlotDate = (date) =>
  date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

const makePatients = async () => {
  const password = await bcrypt.hash("Patient@123", 10);
  return patientNames.map((name, index) => {
    const slug = name.toLowerCase().replace(/[^a-z]+/g, ".");
    const gender = [
      "Mira",
      "Anika",
      "Riya",
      "Ira",
      "Saanvi",
      "Diya",
      "Aisha",
      "Kiara",
      "Tara",
      "Zoya",
      "Naira",
      "Myra",
      "Avni",
      "Sara",
      "Anaya",
      "Mehak",
    ].some((part) => name.startsWith(part))
      ? "Female"
      : "Male";
    const portraitGender = gender === "Female" ? "women" : "men";
    return {
      name,
      email: `${slug}@patients.anand.demo`,
      password,
      phone: `+91 90000 ${String(21000 + index).slice(0, 5)}`,
      address: `${12 + index}, ${["Riverfront Road", "Satellite", "Prahlad Nagar", "Navrangpura", "Bodakdev"][index % 5]}, Ahmedabad`,
      dob: `${String((index % 27) + 1).padStart(2, "0")}/0${(index % 9) + 1}/${1980 + (index % 25)}`,
      gender,
      image: uniquePortrait("patient", gender),
      isAdmin: false,
      createdAt: addDays(new Date(), -45 + index),
      updatedAt: addDays(new Date(), -10 + (index % 9)),
    };
  });
};

const seed = async () => {
  await connectDB();

  await Promise.all(defaultHospitals.map((hospital) => hospitalModel.updateOne({ slug: hospital.slug }, { $setOnInsert: hospital }, { upsert: true, runValidators: true })));
  const activeHospitals = await hospitalModel.find({ isActive: true }).sort({ name: 1 });
  if (!activeHospitals.length) throw new Error("No active hospitals are available for demo seeding");

  const patients = await makePatients();
  const doctorPassword = await bcrypt.hash("Doctor@123", 10);
  const demoDoctors = buildDoctorRoster().map((doctor, index) => {
    const hospital = activeHospitals[index % activeHospitals.length];
    return {
      ...doctor,
      password: doctorPassword,
      hospitalId: hospital._id,
      hospitalName: hospital.name,
      address: `${hospital.name}, ${doctor.department}, ${hospital.location?.city || "Ahmedabad"}`,
      verificationStatus: "Verified",
      isActive: true,
      available: index % 7 !== 2,
      consultationTypes: ["clinic", "video"],
    };
  });
  const demoPatients = patients.map((patient, index) => ({
    ...patient,
    hospitalId: activeHospitals[index % activeHospitals.length]._id,
  }));
  await doctorModel.updateMany(
    { speciality: { $regex: /^eye$/i } },
    { $set: { speciality: "Eye Specialist", department: "Vision Care" } }
  );
  const doctorEmails = demoDoctors.map((doctor) => doctor.email);
  const patientEmails = demoPatients.map((patient) => patient.email);

  const existingDoctors = await doctorModel.find({ email: { $in: doctorEmails } }).select("_id");
  const existingPatients = await userModel.find({ email: { $in: patientEmails } }).select("_id");

  await appointmentModel.deleteMany({
    $or: [
      { doctorId: { $in: existingDoctors.map((item) => item._id) } },
      { userId: { $in: existingPatients.map((item) => item._id) } },
    ],
  });
  await reviewModel.deleteMany({ email: { $regex: /@patients\.anand\.demo$/ } });
  await notificationModel.deleteMany({
    actorName: { $in: [...demoDoctors.map((item) => item.name), ...patients.map((item) => item.name)] },
  });

  await Promise.all(
    demoDoctors.map((doctor, index) =>
      doctorModel.updateOne(
        { email: doctor.email },
        {
          $set: {
            ...doctor,
            available: index % 7 !== 2,
            createdAt: addDays(new Date(), -90 + index),
            updatedAt: addDays(new Date(), -index),
          },
        },
        { upsert: true, runValidators: true }
      )
    )
  );

  await Promise.all(
    demoPatients.map((patient) =>
      userModel.updateOne(
        { email: patient.email },
        { $set: patient },
        { upsert: true, runValidators: true }
      )
    )
  );

  const seededDoctors = await doctorModel.find({ email: { $in: doctorEmails } });
  const seededPatients = await userModel.find({ email: { $in: patientEmails } });
  const adminPassword = "HospitalAdmin@123";
  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);
  const demoAdmins = [];
  for (const hospital of activeHospitals) {
    const slug = hospital.slug.replace(/[^a-z0-9]+/g, ".");
    const email = `demo.admin.${slug}@admins.healpoint.test`;
    let admin = await userModel.findOne({ email });
    if (!admin) {
      const existingCount = await userModel.countDocuments({ hospitalId: hospital._id, isAdmin: true, role: "Hospital Admin" });
      if (existingCount >= 3) {
        console.warn(`Skipped demo admin for ${hospital.name}: hospital already has 3 admins`);
        continue;
      }
      admin = await userModel.create({ name: `${hospital.name} Demo Admin`, email, password: adminPasswordHash, isAdmin: true, role: "Hospital Admin", hospitalId: hospital._id, isActive: true, phone: "9000000000" });
    } else {
      await userModel.updateOne({ _id: admin._id }, { $set: { name: `${hospital.name} Demo Admin`, password: adminPasswordHash, isAdmin: true, role: "Hospital Admin", hospitalId: hospital._id, isActive: true, phone: "9000000000" } });
      admin = await userModel.findById(admin._id);
    }
    demoAdmins.push(admin);
  }

  const appointments = Array.from({ length: 96 }, (_, index) => {
    const doctor = seededDoctors[(index * 3) % seededDoctors.length];
    const patient = seededPatients[index % seededPatients.length];
    const dayOffset = index < 32 ? index % 18 : index < 72 ? -((index % 42) + 1) : -((index % 80) + 8);
    const slotDate = addDays(new Date(), dayOffset);
    const status = index < 32 ? "pending" : index < 78 ? "completed" : "cancel";
    const paymentMethod = index % 3 === 0 ? "online" : "cash";
    const paid = status === "completed";
    const createdAt = addDays(new Date(), -(index % 55));
    createdAt.setHours(9 + (index % 9), (index * 7) % 60, 0, 0);
    return {
      userId: patient._id,
      doctorId: doctor._id,
      hospitalId: doctor.hospitalId,
      hospitalName: doctor.hospitalName,
      slotDate: formatSlotDate(slotDate),
      slotTime: `${String(9 + (index % 9)).padStart(2, "0")}:${index % 2 ? "30" : "00"} ${9 + (index % 9) >= 12 ? "PM" : "AM"}`,
      amount: String(doctor.fees),
      status,
      payment: paid,
      paymentMethod,
      paymentStatus:
        status === "cancel"
          ? index % 2
            ? "refunded"
            : "failed"
          : paid
          ? "paid"
          : paymentMethod === "online"
          ? "online_pending"
          : "cash_pending",
      razorpayOrderId: paymentMethod === "online" ? `order_demo_${index + 1000}` : undefined,
      razorpayPaymentId: paid && paymentMethod === "online" ? `pay_demo_${index + 5000}` : undefined,
      razorpayRefundId: status === "cancel" && index % 2 ? `rfnd_demo_${index + 7000}` : undefined,
      paidAt: paid ? addDays(createdAt, 1) : undefined,
      refundedAt: status === "cancel" && index % 2 ? addDays(createdAt, 2) : undefined,
      createdAt,
      updatedAt: addDays(createdAt, status === "pending" ? 0 : 1),
    };
  });

  const insertedAppointments = await appointmentModel.insertMany(appointments);

  const reviewDocs = reviews.map(([name, title, rating, comment], index) => {
    const patient = seededPatients.find((item) => item.name === name) || seededPatients[index];
    const doctor = seededDoctors[index % seededDoctors.length];
    return {
      patientId: patient._id,
      doctorId: doctor._id,
      doctorName: doctor.name,
      name,
      email: patient.email,
      rating,
      title,
      comment,
      avatar: patient.image,
      isApproved: true,
      isHidden: false,
      createdAt: addDays(new Date(), -index - 2),
      updatedAt: addDays(new Date(), -index - 1),
    };
  });
  await reviewModel.insertMany(reviewDocs);

  const notifications = [
    ...insertedAppointments.slice(0, 36).map((appointment, index) => {
      const patient = seededPatients.find((item) => String(item._id) === String(appointment.userId));
      const doctor = seededDoctors.find((item) => String(item._id) === String(appointment.doctorId));
      return {
        type: appointment.status === "cancel" ? "appointment_cancelled" : "appointment_new",
        title: appointment.status === "cancel" ? "Appointment cancelled" : "New appointment booked",
        message: `${patient?.name || "Patient"} ${appointment.status === "cancel" ? "cancelled" : "booked"} ${doctor?.name || "a doctor"} for ${appointment.slotDate} at ${appointment.slotTime}.`,
        priority: index % 9 === 0 ? "high" : "normal",
        link: `/appointment-details/${appointment._id}`,
        actorName: patient?.name,
        refModel: "appointment",
        refId: appointment._id,
        isRead: index % 4 === 0,
        createdAt: appointment.createdAt,
        updatedAt: appointment.updatedAt,
      };
    }),
    ...seededPatients.slice(0, 14).map((patient, index) => ({
      type: "patient_registered",
      title: "New patient registration",
      message: `${patient.name} created a patient account and completed profile setup.`,
      priority: "normal",
      link: `/user-details/${patient._id}`,
      actorName: patient.name,
      refModel: "user",
      refId: patient._id,
      isRead: index % 3 === 0,
      createdAt: patient.createdAt,
      updatedAt: patient.updatedAt,
    })),
    ...reviewDocs.slice(0, 12).map((review, index) => ({
      type: "review_submitted",
      title: "New premium testimonial",
      message: `${review.name} submitted a ${review.rating}-star review: ${review.title}.`,
      priority: review.rating >= 5 ? "normal" : "low",
      link: "/reviews",
      actorName: review.name,
      refModel: "review",
      isRead: index % 2 === 0,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt,
    })),
  ];
  notifications.push(...insertedAppointments.slice(0, 24).map((appointment) => {
    const doctor = seededDoctors.find((item) => String(item._id) === String(appointment.doctorId));
    return {
      type: "appointment_new",
      title: "Demo appointment request",
      message: `Demo appointment for ${appointment.slotDate} at ${appointment.slotTime}.`,
      priority: "normal",
      link: `/doctor-panel/${doctor?._id || ""}`,
      actorName: "HealPoint Demo",
      recipientId: doctor?._id,
      recipientRole: "Doctor",
      hospitalId: appointment.hospitalId,
      refModel: "appointment",
      refId: appointment._id,
      isRead: false,
    };
  }).filter((notification) => notification.recipientId));
  notifications.push(...insertedAppointments.slice(0, 24).map((appointment) => {
    const patient = seededPatients.find((item) => String(item._id) === String(appointment.userId));
    const doctor = seededDoctors.find((item) => String(item._id) === String(appointment.doctorId));
    return {
      type: "appointment_reminder",
      title: "Your HealPoint appointment",
      message: `${doctor?.name || "Your doctor"} appointment is scheduled for ${appointment.slotDate} at ${appointment.slotTime}.`,
      priority: "normal",
      link: `/user/appointments/${appointment._id}`,
      actorName: "HealPoint",
      recipientId: patient?._id,
      recipientRole: "Patient",
      hospitalId: appointment.hospitalId,
      refModel: "appointment",
      refId: appointment._id,
      isRead: false,
    };
  }).filter((notification) => notification.recipientId));
  notifications.push(...demoAdmins.flatMap((admin) => insertedAppointments.filter((appointment) => String(appointment.hospitalId) === String(admin.hospitalId)).slice(0, 4).map((appointment) => ({
    type: "appointment_new",
    title: "Demo hospital appointment",
    message: `A demo appointment is scheduled for ${appointment.slotDate} at ${appointment.slotTime}.`,
    priority: "normal",
    link: "/appointments",
    actorName: "HealPoint Demo",
    recipientId: admin._id,
    recipientRole: "Hospital Admin",
    hospitalId: appointment.hospitalId,
    refModel: "appointment",
    refId: appointment._id,
    isRead: false,
  }))));
  await notificationModel.insertMany(notifications);

  console.log("Demo data seeded successfully");
  console.log(`Doctors: ${seededDoctors.length}`);
  console.log(`Patients: ${seededPatients.length}`);
  console.log(`Appointments refreshed: ${insertedAppointments.length}`);
  console.log(`Reviews refreshed: ${reviewDocs.length}`);
  console.log(`Notifications refreshed: ${notifications.length}`);
  console.log(`Demo Hospital Admins ready: ${demoAdmins.length}`);
  console.log("Development credentials: doctors Doctor@123 | patients Patient@123 | hospital admins HospitalAdmin@123");

  await mongoose.disconnect();
};

seed().catch(async (error) => {
  console.error("Demo seed failed:", error);
  await mongoose.disconnect();
  process.exit(1);
});
