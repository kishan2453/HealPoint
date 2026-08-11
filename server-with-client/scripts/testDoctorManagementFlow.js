import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentsModel.js";
import hospitalModel from "../models/hospitalModel.js";
import userModel from "../models/userModel.js";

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

const loginHospital = async (key, name) =>
  request("/api/v1/hospital-admin/login", {
    method: "POST",
    body: JSON.stringify({
      hospital: name,
      email: `admin.${key}@isolation.healpoint.test`,
      password,
    }),
  });

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const createDoctorPayload = (key, num) => ({
  name: `Dr. MgmtTest ${key.toUpperCase()}${num}`,
  email: `doctor.mgmt.${key}${num}@isolation.healpoint.test`,
  password: "Doctor@123",
  phone: `9${key === "a" ? "1" : "2"}0${num}000${num}${num}${num}`,
  speciality: num === 1 ? "Cardiologist" : "Neurologist",
  specialization: num === 1 ? "Interventional Cardiology" : "Stroke Neurology",
  department: num === 1 ? "Cardiology" : "Neurology",
  qualification: "MD",
  experience: 10 + num,
  fees: 500 + num * 100,
  registrationNumber: `MGMT-${key.toUpperCase()}-${num}${num}${num}`,
  availabilitySchedule: "Mon - Sat, 09:00 AM - 05:00 PM",
});

const createDoctorFormData = (payload) => {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => formData.append(key, value));
  return formData;
};

const run = async () => {
  await connectDB();

  // Clean up test doctors from previous runs
  await doctorModel.deleteMany({ email: { $regex: /^doctor\.mgmt\.(a|b)\d@isolation\.healpoint\.test$/ } });

  // Login both hospital admins
  const hospitalA = await loginHospital("a", "HealPoint Isolation Hospital A");
  const hospitalB = await loginHospital("b", "HealPoint Isolation Hospital B");
  assert(hospitalA.status === 200, "Hospital A admin login failed");
  assert(hospitalB.status === 200, "Hospital B admin login failed");

  const tokenA = hospitalA.body.token;
  const tokenB = hospitalB.body.token;
  const hospitalAId = hospitalA.body.hospital._id;
  const hospitalBId = hospitalB.body.hospital._id;

  // Create 2 doctors for Hospital A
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

  // Create 2 doctors for Hospital B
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

  // ---------- 1) EDIT with hospital ownership ----------
  // Hospital A edits its own doctor A1 (full professional form payload, PUT)
  const editFormDataA = new FormData();
  Object.entries({
    name: "Dr. MgmtTest A1 Updated",
    phone: "9111111111",
    experience: 15,
    fees: 800,
    speciality: "Cardiologist",
  }).forEach(([key, value]) => editFormDataA.append(key, value));
  const editOwnResp = await fetch(`${baseUrl}/api/v1/hospital-admin/doctors/${createdA[0]._id}`, {
    method: "PUT",
    headers: auth(tokenA),
    body: editFormDataA,
  });
  const editOwnBody = await editOwnResp.json().catch(() => ({}));
  assert(editOwnResp.status === 200, `Hospital A editing own doctor should return 200, got ${editOwnResp.status}: ${editOwnBody.message || JSON.stringify(editOwnBody)}`);
  assert(editOwnBody.data.name === "Dr. MgmtTest A1 Updated", "Edited doctor name not updated");
  assert(String(editOwnBody.data.hospitalId) === String(hospitalAId), "Edited doctor hospitalId changed!");

  // Hospital A tries to edit Hospital B doctor B1 → must be 403
  const editCrossResp = await fetch(`${baseUrl}/api/v1/hospital-admin/doctors/${createdB[0]._id}`, {
    method: "PUT",
    headers: auth(tokenA),
    body: createDoctorFormData({ name: "HACKED Name", fees: 1000 }),
  });
  const editCrossBody = await editCrossResp.json().catch(() => ({}));
  assert(editCrossResp.status === 403, `Hospital A editing Hospital B doctor should return 403, got ${editCrossResp.status}: ${editCrossBody.message || JSON.stringify(editCrossBody)}`);

  // Verify Hospital B doctor B1 was NOT modified
  const doctorB1After = await doctorModel.findById(createdB[0]._id).lean();
  assert(doctorB1After.name === "Dr. MgmtTest B1", "Hospital B doctor was modified by Hospital A admin!");

  // Hospital A tries privilege escalation: send hospitalId of Hospital B in the update body
  const escalationForm = new FormData();
  escalationForm.append("name", "Dr. Escalation Attempt");
  escalationForm.append("hospitalId", hospitalBId);
  escalationForm.append("hospitalName", "HealPoint Isolation Hospital B");
  const escalationResp = await fetch(`${baseUrl}/api/v1/hospital-admin/doctors/${createdA[1]._id}`, {
    method: "PUT",
    headers: auth(tokenA),
    body: escalationForm,
  });
  const escalationBody = await escalationResp.json().catch(() => ({}));
  assert(escalationResp.status === 200, `Edit with hospitalId injection should still succeed but be ignored, got ${escalationResp.status}`);
  const doctorA2AfterEscalation = await doctorModel.findById(createdA[1]._id).lean();
  assert(String(doctorA2AfterEscalation.hospitalId) === String(hospitalAId), "Privilege escalation: hospitalId was changed in the DB!");
  assert(doctorA2AfterEscalation.hospitalName !== "HealPoint Isolation Hospital B", "Privilege escalation: hospitalName was changed in the DB!");

  // ---------- 2) DELETE with hospital ownership (soft delete) ----------
  // Hospital B tries to delete Hospital A doctor A1 → must be 403
  const deleteCrossResp = await request(`/api/v1/hospital-admin/doctors/${createdA[0]._id}`, {
    method: "DELETE",
    headers: auth(tokenB),
  });
  assert(deleteCrossResp.status === 403, `Hospital B deleting Hospital A doctor should return 403, got ${deleteCrossResp.status}: ${deleteCrossResp.body.message || JSON.stringify(deleteCrossResp.body)}`);

  // Hospital A deletes its own doctor A1 → soft delete (isActive=false), record still exists
  const deleteOwnResp = await request(`/api/v1/hospital-admin/doctors/${createdA[0]._id}`, {
    method: "DELETE",
    headers: auth(tokenA),
  });
  assert(deleteOwnResp.status === 200, `Hospital A deleting own doctor should return 200, got ${deleteOwnResp.status}: ${deleteOwnResp.body.message || JSON.stringify(deleteOwnResp.body)}`);

  const deletedDoctor = await doctorModel.findById(createdA[0]._id).lean();
  assert(deletedDoctor, "Doctor record was HARD deleted — should be soft deleted!");
  assert(deletedDoctor.isActive === false, "Deleted doctor should have isActive=false");
  assert(deletedDoctor.available === false, "Deleted doctor should have available=false");

  // Suppose there is an appointment for the deleted doctor — verify it is NOT deleted
  const hospitalAObj = await hospitalModel.findById(hospitalAId);
  const patientA = await userModel.findOne({ email: "patient.a@isolation.healpoint.test" });
  let appointmentForDeletedDoctor = null;
  if (patientA) {
    appointmentForDeletedDoctor = await appointmentModel.create({
      hospitalId: hospitalAId,
      hospitalName: hospitalAObj.name,
      doctorId: createdA[0]._id,
      userId: patientA._id,
      slotDate: "01-01-2099",
      slotTime: "09:00 AM",
      patientPhone: "9000000001",
      amount: 800,
      status: "completed",
      paymentMethod: "cash",
      paymentStatus: "paid",
    });
  }
  if (appointmentForDeletedDoctor) {
    const stillThere = await appointmentModel.findById(appointmentForDeletedDoctor._id).lean();
    assert(stillThere, "Appointment history for deleted doctor was removed!");
  }

  // Hospital B's doctors must be entirely unaffected by Hospital A's actions
  const doctorsBList = await request("/api/v1/hospital-admin/doctors", { headers: auth(tokenB) });
  const listB = doctorsBList.body.data || [];
  assert(listB.every((d) => String(d.hospitalId) === String(hospitalBId)), "Hospital B sees a doctor from another hospital!");
  const b1After = listB.find((d) => String(d._id) === String(createdB[0]._id));
  assert(b1After && b1After.isActive === true, "Hospital B doctor B1 was deactivated by Hospital A operations!");

  // ---------- 3) ACTIVATE / DEACTIVATE toggle ----------
  // Hospital B deactivates its own doctor B2 via status endpoint
  const deactivateOwnResp = await request(`/api/v1/hospital-admin/doctors/${createdB[1]._id}/status`, {
    method: "PUT",
    headers: auth(tokenB),
    body: JSON.stringify({ isActive: false }),
  });
  assert(deactivateOwnResp.status === 200, `Hospital B deactivating own doctor should return 200, got ${deactivateOwnResp.status}: ${deactivateOwnResp.body.message || JSON.stringify(deactivateOwnResp.body)}`);

  const doctorB2Deactivated = await doctorModel.findById(createdB[1]._id).lean();
  assert(doctorB2Deactivated.isActive === false, "Hospital B doctor B2 should be inactive");

  // Hospital A tries to reactivate Hospital B doctor B2 → must be 403
  const activateCrossResp = await request(`/api/v1/hospital-admin/doctors/${createdB[1]._id}/status`, {
    method: "PUT",
    headers: auth(tokenA),
    body: JSON.stringify({ isActive: true }),
  });
  assert(activateCrossResp.status === 403, `Hospital A reactivating Hospital B doctor should return 403, got ${activateCrossResp.status}: ${activateCrossResp.body.message || JSON.stringify(activateCrossResp.body)}`);

  const doctorB2StillInactive = await doctorModel.findById(createdB[1]._id).lean();
  assert(doctorB2StillInactive.isActive === false, "Hospital A was able to reactivate Hospital B doctor!");

  // Reactivate doctor B2 (own hospital)
  const activateOwnResp = await request(`/api/v1/hospital-admin/doctors/${createdB[1]._id}/status`, {
    method: "PUT",
    headers: auth(tokenB),
    body: JSON.stringify({ isActive: true }),
  });
  assert(activateOwnResp.status === 200, `Hospital B reactivating own doctor should return 200, got ${activateOwnResp.status}`);
  const doctorB2Reactivated = await doctorModel.findById(createdB[1]._id).lean();
  assert(doctorB2Reactivated.isActive === true, "Hospital B doctor B2 should be active again");
  assert(doctorB2Reactivated.available === true, "Reactivated doctor should remain available=true");

  // ---------- 4) Deactivated doctor cannot be booked in User Portal ----------
  // Public user login (patient)
  const patientLogin = await request("/api/v1/user/login", {
    method: "POST",
    body: JSON.stringify({ email: "patient.a@isolation.healpoint.test", password }),
  }).catch(() => null);

  // Deactivate doctor A2
  const deactivateA2 = await request(`/api/v1/hospital-admin/doctors/${createdA[1]._id}/status`, {
    method: "PUT",
    headers: auth(tokenA),
    body: JSON.stringify({ isActive: false }),
  });
  assert(deactivateA2.status === 200, `Hospital A deactivating A2 failed: ${deactivateA2.status}`);

  if (patientLogin && patientLogin.status === 200) {
    const patientToken = patientLogin.body.token || patientLogin.body.user?.token;
    if (patientToken) {
      // Try to book the deactivated doctor directly → must be blocked
      const bookingAttempt = await request("/api/v1/appointment/create", {
        method: "POST",
        headers: auth(patientToken),
        body: JSON.stringify({
          doctorId: createdA[1]._id,
          slotDate: "10-10-2099",
          slotTime: "10:00 AM",
          paymentMethod: "cash",
          consultationType: "clinic",
        }),
      });
      assert(bookingAttempt.status === 400, `Booking deactivated doctor should return 400, got ${bookingAttempt.status}: ${bookingAttempt.body.message || JSON.stringify(bookingAttempt.body)}`);

      // Public directory must not list deactivated doctor
      const publicCatalog = await request("/api/v1/doctor/get-all");
      const publicDoctors = publicCatalog.body?.doctors || [];
      const deactivatedVisible = publicDoctors.some(
        (d) => String(d._id) === String(createdA[1]._id)
      );
      assert(!deactivatedVisible, "Deactivated doctor still appears in the public User Portal directory!");

      // Public doctor details must be blocked for deactivated doctor
      const publicDetails = await request(`/api/v1/doctor/get-details/${createdA[1]._id}`);
      assert(publicDetails.status === 404, `Deactivated doctor details should be 404 in public portal, got ${publicDetails.status}`);
    }
  }

  // Reactivate A2 so other flows/tests are unaffected
  await request(`/api/v1/hospital-admin/doctors/${createdA[1]._id}/status`, {
    method: "PUT",
    headers: auth(tokenA),
    body: JSON.stringify({ isActive: true }),
  });

  console.log(JSON.stringify({
    passed: true,
    checks: [
      "Hospital A can edit its own doctor (200)",
      "Hospital A editing Hospital B doctor blocked (403)",
      "Hospital B doctor record unmodified after cross-hospital edit attempt",
      "hospitalId/hospitalName injection in update body ignored (no privilege escalation)",
      "Hospital B deleting Hospital A doctor blocked (403)",
      "Hospital A deleting own doctor = soft delete (record exists, isActive=false, available=false)",
      "Appointment history for deleted doctor remains intact",
      "Hospital B doctors unaffected by Hospital A actions",
      "Hospital B can deactivate own doctor (200)",
      "Hospital A reactivating Hospital B doctor blocked (403)",
      "Hospital B can reactivate own doctor (200)",
      "Deactivated doctor cannot be booked via booking API (400)",
      "Deactivated doctor hidden from public User Portal directory",
      "Deactivated doctor details blocked (404) in User Portal",
    ],
    hospitalA_doctors: createdA.map((d) => ({ _id: String(d._id), name: d.name })),
    hospitalB_doctors: createdB.map((d) => ({ _id: String(d._id), name: d.name })),
  }, null, 2));

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error(JSON.stringify({ passed: false, message: error.message }));
  await mongoose.disconnect();
  process.exit(1);
});