// End-to-end verification for the HealPoint backend fixes:
//   1. Hospital Admin -> Add Doctor -> visible to Users (verified + correct hospital)
//   2. Doctor listing: department / hospital filters + invalid hospitalId
//   3. Favorites: route 200 (not 404), add / get / duplicate / remove, per-user isolation
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import connectDB from "../config/db.js";
import userModel from "../models/userModel.js";

dotenv.config();

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:8080";
const PATIENT_EMAIL = "favflow.patient@healpoint.test";
const PATIENT_PASSWORD = "Patient@123";

// Ensure a patient account exists directly in the DB (the HTTP register route
// also sends a welcome email, which needs an SMTP provider that may not be
// configured in a local/dev environment).
const ensurePatient = async () => {
  await connectDB();
  const existing = await userModel.findOne({ email: PATIENT_EMAIL });
  if (!existing) {
    await userModel.create({
      name: "Fav Flow Patient",
      email: PATIENT_EMAIL,
      password: await bcrypt.hash(PATIENT_PASSWORD, 10),
      role: "Patient",
      isAdmin: false,
      phone: "9000099991",
    });
  }
  await mongoose.disconnect();
};

const request = async (path, options = {}) => {
  const headers = { ...(options.headers || {}) };
  let body = options.body;
  if (body && typeof FormData !== "undefined" && body instanceof FormData) {
    // Let fetch compose the multipart content-type + boundary itself.
  } else if (body && typeof body !== "string") {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
    body,
  });
  const text = await response.text();
  let parsed = {};
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = { raw: text.slice(0, 200) };
  }
  return { status: response.status, body: parsed };
};

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const results = [];
const check = (name, status, outcome, extra = "") =>
  results.push({ name, status: outcome ? "PASS" : "FAIL", extra });

const run = async () => {
  await ensurePatient();

  // 1. Favorites route must EXIST (previously 404 on stale server)
  const favNoAuth = await request("/api/v1/user/favorites");
  check(
    "Favorites route exists (401, not 404)",
    favNoAuth.status,
    favNoAuth.status !== 404,
    `status=${favNoAuth.status} body=${JSON.stringify(favNoAuth.body).slice(0, 80)}`,
  );

  // 2. Patient login for favorites lifecycle test
  let patientToken = null;
  let patientId = null;
  const patientLogin = await request("/api/v1/user/login", {
    method: "POST",
    body: { email: PATIENT_EMAIL, password: PATIENT_PASSWORD },
  });
  if (patientLogin.status === 200) {
    patientToken = patientLogin.body.token;
    patientId = patientLogin.body.user?._id || patientLogin.body._id;
  }
  check(
    "Patient login",
    patientLogin.status,
    Boolean(patientToken),
    `status=${patientLogin.status} message=${patientLogin.body.message || ""}`,
  );

  const favEmpty = await request("/api/v1/user/favorites", { headers: auth(patientToken) });
  check("Get favorites (empty) 200", favEmpty.status, favEmpty.status === 200);
// 3. Doctor listing filter fixes
  const deptBySpeciality = await request("/api/v1/doctor/get-all?department=Cardiologist&limit=50");
  check(
    "Department filter matches speciality (Cardiologist)",
    deptBySpeciality.status,
    deptBySpeciality.status === 200 && (deptBySpeciality.body.doctors || []).length > 0,
    `totalCount=${deptBySpeciality.body.totalCount}`,
  );

  const deptByDeptField = await request("/api/v1/doctor/get-all?department=Cardiology&limit=50");
  check(
    "Department filter matches department field (Cardiology)",
    deptByDeptField.status,
    deptByDeptField.status === 200 && (deptByDeptField.body.doctors || []).length > 0,
    `totalCount=${deptByDeptField.body.totalCount}`,
  );

  const invalidHospital = await request("/api/v1/doctor/get-all?hospitalId=not-a-valid-objectid&limit=50");
  check(
    "Invalid hospitalId returns empty list (no 500)",
    invalidHospital.status,
    invalidHospital.status === 200 && (invalidHospital.body.doctors || []).length === 0,
    `status=${invalidHospital.status} totalCount=${invalidHospital.body.totalCount}`,
  );

  const clearAll = await request("/api/v1/doctor/get-all?limit=200");
  const clearCount = clearAll.body.totalCount || 0;
  check("Unfiltered catalog still loads", clearAll.status, clearAll.status === 200 && clearCount > 0, `totalCount=${clearCount}`);

  // 4. Hospital Admin A -> add doctor -> visible to users
  const adminLogin = await request("/api/v1/hospital-admin/login", {
    method: "POST",
    body: {
      hospital: "HealPoint Isolation Hospital A",
      email: "admin.a@isolation.healpoint.test",
      password: "Isolation@123",
    },
  });
  assert(adminLogin.status === 200, `Hospital A admin login failed: ${adminLogin.status} ${JSON.stringify(adminLogin.body)}`);
  const adminToken = adminLogin.body.token;
  const hospitalAId = adminLogin.body.hospital?._id;

  const adminBLogin = await request("/api/v1/hospital-admin/login", {
    method: "POST",
    body: {
      hospital: "HealPoint Isolation Hospital B",
      email: "admin.b@isolation.healpoint.test",
      password: "Isolation@123",
    },
  });
  assert(adminBLogin.status === 200, "Hospital B admin login failed");
  const adminBToken = adminBLogin.body.token;
  const hospitalBId = adminBLogin.body.hospital?._id;

  const suffix = Date.now();
  const newDoctorEmail = `fixflow.doctor.${suffix}@isolation.healpoint.test`;
  const formData = new FormData();
  const payload = {
    name: `Dr. FixFlow ${suffix}`,
    email: newDoctorEmail,
    password: "Doctor@123",
    phone: "9100000199",
    speciality: "Cardiologist",
    specialization: "Interventional Cardiology",
    department: "Cardiology",
    qualification: "MD",
    experience: "10",
    fees: "750",
    registrationNumber: `FIXFLOW-${suffix}`,
    about: "Test doctor created to verify the hospital admin to patient data flow.",
    degree: "MD",
    availabilitySchedule: "Mon - Sat, 09:00 AM - 05:00 PM",
  };
  Object.entries(payload).forEach(([key, value]) => formData.append(key, value));

  const createRes = await request("/api/v1/hospital-admin/doctors", {
    method: "POST",
    headers: auth(adminToken),
    body: formData,
  });
  check("Hospital Admin creates doctor (201)", createRes.status, createRes.status === 201, JSON.stringify(createRes.body).slice(0, 160));
  const created = createRes.body.data || createRes.body.doctor || {};
  const createdId = created._id;
check(
    "New doctor is Verified (visible publicly)",
    createRes.status,
    String(created.verificationStatus) === "Verified",
    `verificationStatus=${created.verificationStatus}`,
  );
  check(
    "New doctor has correct hospitalId",
    createRes.status,
    String(created.hospitalId) === String(hospitalAId),
    `hospitalId=${created.hospitalId} expected=${hospitalAId}`,
  );

  // Hospital B admin must NOT see Doctor A's new record
  const adminBList = await request("/api/v1/hospital-admin/doctors", { headers: auth(adminBToken) });
  const adminBNames = (adminBList.body.data || []).map((d) => String(d._id));
  check(
    "Hospital B does not see Hospital A's new doctor",
    adminBList.status,
    !adminBNames.includes(String(createdId)),
  );

  // Public user listing under Hospital A now contains the new doctor
  const publicListA = await request(`/api/v1/doctor/get-all?hospitalId=${hospitalAId}&limit=200`);
  const publicIdsA = (publicListA.body.doctors || []).map((d) => String(d._id));
  check(
    "Public listing for Hospital A includes newly added doctor",
    publicListA.status,
    publicIdsA.includes(String(createdId)),
    `hospitalA doctors=${publicIdsA.length}`,
  );

  const publicListHospB = await request(`/api/v1/doctor/get-all?hospitalId=${hospitalBId}&limit=200`);
  const publicIdsB = (publicListHospB.body.doctors || []).map((d) => String(d._id));
  check(
    "Public listing for Hospital B does NOT include Hospital A's new doctor",
    publicListHospB.status,
    !publicIdsB.includes(String(createdId)),
  );

  // Doctor profile must open publicly
  const details = await request(`/api/v1/doctor/get-details/${createdId}`);
  check("New doctor profile opens (200)", details.status, details.status === 200, `status=${details.status}`);

  // Combined hospital + department filter
  const combined = await request(`/api/v1/doctor/get-all?hospitalId=${hospitalAId}&department=Cardiologist&limit=50`);
  const combinedIds = (combined.body.doctors || []).map((d) => String(d._id));
  check(
    "Combined hospital + department returns the new doctor",
    combined.status,
    combinedIds.includes(String(createdId)),
    `totalCount=${combined.body.totalCount}`,
  );
// 5. Favorites full lifecycle (patient scoped)
  const addFav = await request(`/api/v1/user/favorites/${createdId}`, {
    method: "POST",
    headers: auth(patientToken),
  });
  check("Add favorite (200)", addFav.status, addFav.status === 200, JSON.stringify(addFav.body).slice(0, 120));

  const addFavDup = await request(`/api/v1/user/favorites/${createdId}`, {
    method: "POST",
    headers: auth(patientToken),
  });
  check("Duplicate add favorite is safe", addFavDup.status, addFavDup.status === 200);

  const favList1 = await request("/api/v1/user/favorites", { headers: auth(patientToken) });
  const favIdCount = (favList1.body.favorites || []).filter((d) => String(d._id) === String(createdId)).length;
  check(
    "Favorites list contains doctor once (no duplicates)",
    favList1.status,
    favIdCount === 1,
    `count=${favIdCount}`,
  );

  const removeFav = await request(`/api/v1/user/favorites/${createdId}`, {
    method: "DELETE",
    headers: auth(patientToken),
  });
  check("Remove favorite (200)", removeFav.status, removeFav.status === 200, JSON.stringify(removeFav.body).slice(0, 100));

  const favList2 = await request("/api/v1/user/favorites", { headers: auth(patientToken) });
  const stillThere = (favList2.body.favorites || []).some((d) => String(d._id) === String(createdId));
  check("Removed favorite disappears", favList2.status, !stillThere);

  const favGarbageId = await request("/api/v1/user/favorites/not-a-real-id-123", {
    method: "DELETE",
    headers: auth(patientToken),
  });
  check(
    "Invalid favorite id handled cleanly (400, not 500)",
    favGarbageId.status,
    favGarbageId.status === 400,
    `status=${favGarbageId.status}`,
  );

  // Each user can only access their own favorites — a second patient must not
  // see the first patient's saved doctor.
  const patient2Email = `fav2.user.${suffix}@healpoint.test`;
  await connectDB();
  const p2 = await userModel.findOne({ email: patient2Email });
  if (!p2) {
    await userModel.create({
      name: "Fav Test User 2",
      email: patient2Email,
      password: await bcrypt.hash("Test@1234", 10),
      role: "Patient",
      isAdmin: false,
      phone: "9000022222",
    });
  }
  await mongoose.disconnect();
  const patient2Login = await request("/api/v1/user/login", {
    method: "POST",
    body: { email: patient2Email, password: "Test@1234" },
  });
  const favP2 = await request("/api/v1/user/favorites", { headers: auth(patient2Login.body.token) });
  check(
    "Other user's favorites are isolated",
    favP2.status,
    !(favP2.body.favorites || []).some((d) => String(d._id) === String(createdId)),
  );

  // 6. Summary
  const failed = results.filter((r) => r.status === "FAIL");
  console.log(JSON.stringify({ passedTotal: results.length - failed.length, failedTotal: failed.length, checks: results, patientId }, null, 2));
  if (failed.length) process.exit(1);
};

run().catch((error) => {
  console.error(JSON.stringify({ passedTotal: results.filter((r) => r.status === "PASS").length, failedTotal: results.filter((r) => r.status === "FAIL").length, checks: results, fatal: error.message }, null, 2));
  process.exit(1);
});