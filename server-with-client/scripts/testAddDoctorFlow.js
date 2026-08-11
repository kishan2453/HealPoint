import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import doctorModel from "../models/doctorModel.js";

dotenv.config();

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:8080";
const password = "Isolation@123";

const request = async (path, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body };
};

const loginHospital = async (key, name) => request("/api/v1/hospital-admin/login", {
  method: "POST",
  body: JSON.stringify({ hospital: name, email: `admin.${key}@isolation.healpoint.test`, password }),
});

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const createDoctorPayload = (key, num) => ({
  name: `Dr. Test ${key.toUpperCase()}${num}`,
  email: `doctor.test.${key}${num}@isolation.healpoint.test`,
  password: "Doctor@123",
  phone: `9${key === "a" ? "1" : "2"}0000${num}${num}${num}${num}`,
  speciality: num === 1 ? "Cardiologist" : "Neurologist",
  specialization: num === 1 ? "Interventional Cardiology" : "Stroke Neurology",
  department: num === 1 ? "Cardiology" : "Neurology",
  qualification: "MD",
  experience: 10 + num,
  fees: 500 + num * 100,
  registrationNumber: `REG-${key.toUpperCase()}-${num}${num}${num}`,
  availabilitySchedule: "Mon - Sat, 09:00 AM - 05:00 PM",
});

// Send multipart FormData (matches the frontend which uses FormData)
const createDoctorFormData = (payload) => {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => formData.append(key, value));
  return formData;
};

const run = async () => {
  await connectDB();

  // Clean up test doctors from previous runs
  await doctorModel.deleteMany({ email: { $regex: /^doctor\.test\.(a|b)\d@isolation\.healpoint\.test$/ } });

  // Login both hospital admins
  const hospitalA = await loginHospital("a", "HealPoint Isolation Hospital A");
  const hospitalB = await loginHospital("b", "HealPoint Isolation Hospital B");
  assert(hospitalA.status === 200, "Hospital A admin login failed");
  assert(hospitalB.status === 200, "Hospital B admin login failed");

  const tokenA = hospitalA.body.token;
  const tokenB = hospitalB.body.token;
  const hospitalAId = hospitalA.body.hospital._id;
  const hospitalBId = hospitalB.body.hospital._id;

  // Create 2 doctors for Hospital A (using multipart FormData)
  const createdA = [];
  for (let i = 1; i <= 2; i++) {
    const formData = createDoctorFormData(createDoctorPayload("a", i));
    const response = await fetch(`${baseUrl}/api/v1/hospital-admin/doctors`, {
      method: "POST",
      headers: auth(tokenA),
      body: formData,
    });
    const body = await response.json().catch(() => ({}));
    assert(response.status === 201, `Hospital A doctor ${i} creation failed (${response.status}): ${body.message || JSON.stringify(body)}`);
    assert(String(body.data.hospitalId) === String(hospitalAId), `Hospital A doctor ${i} has wrong hospitalId`);
    createdA.push(body.data);
  }

  // Create 2 doctors for Hospital B (using multipart FormData)
  const createdB = [];
  for (let i = 1; i <= 2; i++) {
    const formData = createDoctorFormData(createDoctorPayload("b", i));
    const response = await fetch(`${baseUrl}/api/v1/hospital-admin/doctors`, {
      method: "POST",
      headers: auth(tokenB),
      body: formData,
    });
    const body = await response.json().catch(() => ({}));
    assert(response.status === 201, `Hospital B doctor ${i} creation failed (${response.status}): ${body.message || JSON.stringify(body)}`);
    assert(String(body.data.hospitalId) === String(hospitalBId), `Hospital B doctor ${i} has wrong hospitalId`);
    createdB.push(body.data);
  }

  // Verify Hospital A sees ONLY its own new doctors
  const doctorsA = await request("/api/v1/hospital-admin/doctors", { headers: auth(tokenA) });
  const doctorsB = await request("/api/v1/hospital-admin/doctors", { headers: auth(tokenB) });
  assert(doctorsA.status === 200, "Hospital A doctors list failed");
  assert(doctorsB.status === 200, "Hospital B doctors list failed");

  const listA = doctorsA.body.data || [];
  const listB = doctorsB.body.data || [];

  // Verify each admin sees only their own doctors
  assert(listA.every((d) => String(d.hospitalId) === String(hospitalAId)), "Hospital A sees a doctor from another hospital!");
  assert(listB.every((d) => String(d.hospitalId) === String(hospitalBId)), "Hospital B sees a doctor from another hospital!");

  // Verify the new doctors appear in each list
  const namesA = listA.map((d) => d.name);
  const namesB = listB.map((d) => d.name);
  assert(namesA.includes("Dr. Test A1"), "Hospital A missing Dr. Test A1");
  assert(namesA.includes("Dr. Test A2"), "Hospital A missing Dr. Test A2");
  assert(namesB.includes("Dr. Test B1"), "Hospital B missing Dr. Test B1");
  assert(namesB.includes("Dr. Test B2"), "Hospital B missing Dr. Test B2");

  // Verify no cross-contamination
  assert(!namesA.some((name) => namesB.includes(name)), "Doctor names overlap between hospitals!");

  // Test duplicate email validation (multipart)
  const dupEmailForm = createDoctorFormData(createDoctorPayload("a", 1));
  const dupEmailResp = await fetch(`${baseUrl}/api/v1/hospital-admin/doctors`, {
    method: "POST",
    headers: auth(tokenA),
    body: dupEmailForm,
  });
  assert(dupEmailResp.status === 400, `Duplicate email should return 400, got ${dupEmailResp.status}`);

  // Test duplicate registration number validation (multipart)
  const dupRegForm = createDoctorFormData({ ...createDoctorPayload("b", 1), email: "different.email@isolation.healpoint.test" });
  const dupRegResp = await fetch(`${baseUrl}/api/v1/hospital-admin/doctors`, {
    method: "POST",
    headers: auth(tokenB),
    body: dupRegForm,
  });
  assert(dupRegResp.status === 400, `Duplicate registration number should return 400, got ${dupRegResp.status}`);

  // Test missing required fields (multipart)
  const missingForm = createDoctorFormData({ name: "Dr. Incomplete" });
  const missingResp = await fetch(`${baseUrl}/api/v1/hospital-admin/doctors`, {
    method: "POST",
    headers: auth(tokenA),
    body: missingForm,
  });
  assert(missingResp.status === 400, `Missing fields should return 400, got ${missingResp.status}`);

  // Test cross-hospital access is blocked
  const crossAccess = await request(`/api/v1/hospital-admin/doctors/${createdB[0]._id}`, { headers: auth(tokenA) });
  assert(crossAccess.status === 404, `Hospital A should NOT access Hospital B doctor (got ${crossAccess.status})`);

  console.log(JSON.stringify({
    passed: true,
    checks: [
      "Hospital A admin created 2 doctors (multipart)",
      "Hospital B admin created 2 doctors (multipart)",
      "hospitalId auto-attached server-side from session",
      "Hospital A sees ONLY Hospital A doctors",
      "Hospital B sees ONLY Hospital B doctors",
      "No cross-hospital doctor leakage",
      "Duplicate email rejected (400)",
      "Duplicate registration number rejected (400)",
      "Missing required fields rejected (400)",
      "Cross-hospital doctor ID access blocked (404)",
    ],
    hospitalA_created: createdA.map((d) => ({ name: d.name, hospitalId: String(d.hospitalId) })),
    hospitalB_created: createdB.map((d) => ({ name: d.name, hospitalId: String(d.hospitalId) })),
  }, null, 2));

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error(JSON.stringify({ passed: false, message: error.message }));
  await mongoose.disconnect();
  process.exit(1);
});