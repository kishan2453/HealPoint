import "dotenv/config";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import userModel from "../models/userModel.js";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:8080";
const suffix = Date.now();
const superEmail = `platform-flow-${suffix}@healpoint.test`;
const superPassword = "PlatformFlow@123";
const hospitalName = `HealPoint Flow Hospital ${suffix}`;
let testHospitalId = null;

const request = async (path, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body };
};

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const run = async () => {
  await mongoose.connect(`${process.env.MONGO_LOCAL_URI}/doctorapp`);
  const passwordHash = await bcrypt.hash(superPassword, 10);
  await userModel.findOneAndUpdate(
    { email: superEmail },
    { name: "Platform Flow Test", email: superEmail, password: passwordHash, isAdmin: true, role: "Super Admin", isActive: true },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  try {
    const login = await request("/api/v1/user/login", { method: "POST", body: JSON.stringify({ email: superEmail, password: superPassword }) });
    assert(login.status === 200 && login.body.token, "Temporary Super Admin login failed");
    const auth = { Authorization: `Bearer ${login.body.token}` };

    const created = await request("/api/v1/hospital/create-with-admin", {
      method: "POST",
      headers: auth,
      body: JSON.stringify({
        name: hospitalName,
        address: "100 Integration Avenue",
        city: "Ahmedabad",
        state: "Gujarat",
        pincode: "380001",
        phone: "9000000011",
        email: `hospital-${suffix}@healpoint.test`,
        adminName: "Flow Admin One",
        adminEmail: `flow-admin-1-${suffix}@healpoint.test`,
        adminPassword: "FlowAdmin@123",
      }),
    });
    assert(created.status === 201, `Hospital creation failed: ${created.body.message || created.status}`);
    testHospitalId = created.body.hospital?._id;
    assert(testHospitalId && created.body.hospital.location?.mapsUrl === "", "Optional mapsUrl was not safely stored");

    const listed = await request("/api/v1/hospital/get-all", { headers: auth });
    const listedHospital = (listed.body.hospitals || []).find((item) => String(item._id) === String(testHospitalId));
    assert(listed.status === 200 && listedHospital, "Created hospital did not appear in Super Admin list");
    assert(!("patients" in listedHospital) && !("appointments" in listedHospital), "Private records leaked into hospital summary");

    const edited = await request(`/api/v1/hospital/${testHospitalId}`, {
      method: "PATCH",
      headers: auth,
      body: JSON.stringify({ name: hospitalName, address: "101 Updated Avenue", city: "Ahmedabad", state: "Gujarat", pincode: "380002", phone: "9000000011", email: `hospital-${suffix}@healpoint.test` }),
    });
    assert(edited.status === 200 && edited.body.hospital.location?.mapsUrl === "", "Hospital edit failed without mapsUrl");

    const suspended = await request(`/api/v1/hospital/${testHospitalId}/status`, { method: "PATCH", headers: auth, body: JSON.stringify({ isActive: false }) });
    assert(suspended.status === 200 && suspended.body.hospital.isActive === false, "Hospital suspend failed");
    const suspendedList = await request("/api/v1/hospital/get-all", { headers: auth });
    assert(suspendedList.body.hospitals?.some((item) => String(item._id) === String(testHospitalId) && item.isActive === false), "Suspended hospital disappeared from Super Admin list");
    const activated = await request(`/api/v1/hospital/${testHospitalId}/status`, { method: "PATCH", headers: auth, body: JSON.stringify({ isActive: true }) });
    assert(activated.status === 200 && activated.body.hospital.isActive === true, "Hospital activate failed");

    for (const index of [2, 3]) {
      const admin = await request("/api/v1/user/admin/admins", {
        method: "POST",
        headers: auth,
        body: JSON.stringify({ name: `Flow Admin ${index}`, email: `flow-admin-${index}-${suffix}@healpoint.test`, password: "FlowAdmin@123", currentPassword: superPassword, hospitalId: testHospitalId }),
      });
      assert(admin.status === 201, `Hospital Admin ${index} creation failed`);
    }
    const fourthAdmin = await request("/api/v1/user/admin/admins", {
      method: "POST",
      headers: auth,
      body: JSON.stringify({ name: "Flow Admin Four", email: `flow-admin-4-${suffix}@healpoint.test`, password: "FlowAdmin@123", currentPassword: superPassword, hospitalId: testHospitalId }),
    });
    assert(fourthAdmin.status === 409, "Fourth Hospital Admin was not blocked");

    console.log(JSON.stringify({ passed: true, checks: ["mapsUrl optional create", "hospital list visibility", "hospital edit", "activate/suspend", "maximum 3 Hospital Admins", "privacy-safe summary"] }, null, 2));
  } finally {
    if (testHospitalId) await userModel.deleteMany({ hospitalId: testHospitalId });
    await userModel.deleteOne({ email: superEmail });
  }
};

run().catch((error) => {
  console.error(JSON.stringify({ passed: false, message: error.message }));
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState) await mongoose.disconnect();
});
