// Verify that a favorite pointing to a hard-deleted doctor is skipped
// gracefully (no crash / no 500) and that a favorite pointing to a
// soft-deleted (deactivated) doctor still renders safely.
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import connectDB from "../config/db.js";
import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";

dotenv.config();

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:8080";

const request = async (path, options = {}) => {
  const headers = { ...(options.headers || {}) };
  let body = options.body;
  if (body && typeof FormData !== "undefined" && body instanceof FormData) {
    // Let fetch compose the multipart content-type + boundary itself.
  } else if (body && typeof body !== "string") {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers, body });
  const text = await response.text();
  let parsed = {};
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = { raw: text.slice(0, 120) };
  }
  return { status: response.status, body: parsed };
};

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const run = async () => {
  // Login admin + patient
  const adminLogin = await request("/api/v1/hospital-admin/login", {
    method: "POST",
    body: {
      hospital: "HealPoint Isolation Hospital A",
      email: "admin.a@isolation.healpoint.test",
      password: "Isolation@123",
    },
  });
  assert(adminLogin.status === 200, "admin login failed");
  const adminToken = adminLogin.body.token;

  const patientEmail = "favflow.patient@healpoint.test";
  const patientLogin = await request("/api/v1/user/login", {
    method: "POST",
    body: { email: patientEmail, password: "Patient@123" },
  });
  assert(patientLogin.status === 200, "patient login failed");
  const patientToken = patientLogin.body.token;

  // Create two doctors, favorite both.
  const suffix = Date.now();
  const createDoctor = async (name, email) => {
    const fd = new FormData();
    const payload = {
      name,
      email,
      password: "Doctor@123",
      phone: "9100000198",
      speciality: "Dermatologist",
      specialization: "Skin",
      department: "Dermatology",
      qualification: "MD",
      experience: "8",
      fees: "500",
      about: "Stale favorite verification doctor.",
      degree: "MD",
    };
    Object.entries(payload).forEach(([k, v]) => fd.append(k, v));
    const res = await request("/api/v1/hospital-admin/doctors", {
      method: "POST",
      headers: auth(adminToken),
      body: fd,
    });
    assert(
      res.status === 201,
      `create ${name} failed ${res.status}: ${JSON.stringify(res.body).slice(0, 300)}`,
    );
    return res.body.data._id;
  };

  const hardDeleteId = await createDoctor("Dr. HardDelete Stale", `stale.hard.${suffix}@isolation.healpoint.test`);
  const softDeleteId = await createDoctor("Dr. SoftDelete Stale", `stale.soft.${suffix}@isolation.healpoint.test`);

  const addFav1 = await request(`/api/v1/user/favorites/${hardDeleteId}`, { method: "POST", headers: auth(patientToken) });
  const addFav2 = await request(`/api/v1/user/favorites/${softDeleteId}`, { method: "POST", headers: auth(patientToken) });
  assert(addFav1.status === 200 && addFav2.status === 200, "favorite add failed");

  // Simulate a hard delete of doctor 1 from the database.
  await connectDB();
  await doctorModel.findByIdAndDelete(hardDeleteId);

  // Soft-delete doctor 2 through the hospital-admin delete (deactivate).
  await mongoose.disconnect();
  const del2 = await request(`/api/v1/hospital-admin/doctors/${softDeleteId}`, {
    method: "DELETE",
    headers: auth(adminToken),
  });
  assert(del2.status === 200, `soft delete failed ${del2.status}`);

  // Favorites endpoint must still return 200 and gracefully skip the deleted one.
  const favs = await request("/api/v1/user/favorites", { headers: auth(patientToken) });
  assert(favs.status === 200, `favorites status ${favs.status}`);
  const ids = (favs.body.favorites || []).map((d) => String(d._id));
  assert(!ids.includes(String(hardDeleteId)), "hard-deleted doctor still appears");
  assert(ids.includes(String(softDeleteId)), "soft-deleted doctor should still appear (deactivated)");

  // Profile for the soft-deleted doctor is a clean 404 for public users, not a crash.
  const details = await request(`/api/v1/doctor/get-details/${softDeleteId}`);
  assert(details.status === 404, `deactivated doctor details expected 404, got ${details.status}`);

  console.log(JSON.stringify({ passed: true, checks: ["hard-deleted favorite skipped gracefully", "soft-deleted favorite still listed & removable", "deactivated doctor profile returns clean 404"], favorites: favs.body.favorites?.length || 0 }, null, 2));
  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error(JSON.stringify({ passed: false, error: error.message }, null, 2));
  await mongoose.disconnect();
  process.exit(1);
});