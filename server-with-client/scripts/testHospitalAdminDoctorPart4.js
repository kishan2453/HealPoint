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

const loginUser = async (email) =>
  request("/api/v1/user/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const createDoctorPayload = (
  hospitalKey,
  name,
  email,
  phone,
  dept,
  speciality,
  fees,
  experience,
) => ({
  name,
  email,
  password: "Doctor@123",
  phone,
  speciality,
  specialization: `${speciality} specialization`,
  department: dept,
  qualification: "MD",
  experience,
  fees,
  registrationNumber: `PART4-${hospitalKey.toUpperCase()}-${name.replace(/[^A-Za-z0-9]/g, "")}`,
  availabilitySchedule: "Mon - Sat, 09:00 AM - 05:00 PM",
});

const createDoctorFormData = (payload) => {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) =>
    formData.append(key, value),
  );
  return formData;
};

const run = async () => {
  await connectDB();

  // Clean up previous test doctors
  await doctorModel.deleteMany({
    email: { $regex: /^doctor\.part4\.(a|b)\d@isolation\.healpoint\.test$/ },
  });

  // Login both hospital admins
  const hospitalA = await loginHospital("a", "HealPoint Isolation Hospital A");
  const hospitalB = await loginHospital("b", "HealPoint Isolation Hospital B");
  assert(hospitalA.status === 200, "Hospital A admin login failed");
  assert(hospitalB.status === 200, "Hospital B admin login failed");

  const tokenA = hospitalA.body.token;
  const tokenB = hospitalB.body.token;
  const hospitalAId = hospitalA.body.hospital._id;
  const hospitalBId = hospitalB.body.hospital._id;

  // Utility to create a doctor via API and return the created doctor
  const createDoctorViaAPI = async (token, payload) => {
    const response = await fetch(`${baseUrl}/api/v1/hospital-admin/doctors`, {
      method: "POST",
      headers: auth(token),
      body: createDoctorFormData(payload),
    });
    const body = await response.json().catch(() => ({}));
    assert(
      response.status === 201,
      `Doctor creation failed (${response.status}): ${body.message || JSON.stringify(body)}`,
    );
    return body.data;
  };

  // ============================================================
  // 1) CREATE DOCTORS: A1, A2 for Hospital A; B1, B2 for Hospital B
  // ============================================================
  const doctorA1 = await createDoctorViaAPI(
    tokenA,
    createDoctorPayload(
      "a",
      "Dr. Part4 A1",
      "doctor.part4.a1@isolation.healpoint.test",
      "9100000001",
      "Cardiology",
      "Cardiologist",
      800,
      12,
    ),
  );
  const doctorA2 = await createDoctorViaAPI(
    tokenA,
    createDoctorPayload(
      "a",
      "Dr. Part4 A2",
      "doctor.part4.a2@isolation.healpoint.test",
      "9100000002",
      "Neurology",
      "Neurologist",
      700,
      8,
    ),
  );
  const doctorB1 = await createDoctorViaAPI(
    tokenB,
    createDoctorPayload(
      "b",
      "Dr. Part4 B1",
      "doctor.part4.b1@isolation.healpoint.test",
      "9200000001",
      "Dermatology",
      "Dermatologist",
      900,
      10,
    ),
  );
  const doctorB2 = await createDoctorViaAPI(
    tokenB,
    createDoctorPayload(
      "b",
      "Dr. Part4 B2",
      "doctor.part4.b2@isolation.healpoint.test",
      "9200000002",
      "Orthopedics",
      "Orthopedic",
      1000,
      15,
    ),
  );

  // Verify doctor.hospitalId is correctly assigned
  assert(
    String(doctorA1.hospitalId) === String(hospitalAId),
    "Doctor A1 has wrong hospitalId",
  );
  assert(
    String(doctorA2.hospitalId) === String(hospitalAId),
    "Doctor A2 has wrong hospitalId",
  );
  assert(
    String(doctorB1.hospitalId) === String(hospitalBId),
    "Doctor B1 has wrong hospitalId",
  );
  assert(
    String(doctorB2.hospitalId) === String(hospitalBId),
    "Doctor B2 has wrong hospitalId",
  );

  // ============================================================
  // 2) HOSPITAL A ADMIN: sees ONLY A1, A2
  // ============================================================
  const doctorsListA = await request("/api/v1/hospital-admin/doctors", {
    headers: auth(tokenA),
  });
  assert(doctorsListA.status === 200, "Hospital A doctors list failed");
  const listA = doctorsListA.body.data || [];
  const listANames = listA.map((d) => d.name);
  assert(listANames.includes("Dr. Part4 A1"), "Hospital A missing A1");
  assert(listANames.includes("Dr. Part4 A2"), "Hospital A missing A2");
  assert(!listANames.includes("Dr. Part4 B1"), "Hospital A sees B1!");
  assert(!listANames.includes("Dr. Part4 B2"), "Hospital A sees B2!");
  assert(
    listA.every((d) => String(d.hospitalId) === String(hospitalAId)),
    "Hospital A sees a doctor from another hospital!",
  );

  // ============================================================
  // 3) HOSPITAL B ADMIN: sees ONLY B1, B2
  // ============================================================
  const doctorsListB = await request("/api/v1/hospital-admin/doctors", {
    headers: auth(tokenB),
  });
  assert(doctorsListB.status === 200, "Hospital B doctors list failed");
  const listB = doctorsListB.body.data || [];
  const listBNames = listB.map((d) => d.name);
  assert(listBNames.includes("Dr. Part4 B1"), "Hospital B missing B1");
  assert(listBNames.includes("Dr. Part4 B2"), "Hospital B missing B2");
  assert(!listBNames.includes("Dr. Part4 A1"), "Hospital B sees A1!");
  assert(!listBNames.includes("Dr. Part4 A2"), "Hospital B sees A2!");
  assert(
    listB.every((d) => String(d.hospitalId) === String(hospitalBId)),
    "Hospital B sees a doctor from another hospital!",
  );

  // ============================================================
  // 4) ADD A3 to Hospital A → appears correctly
  // ============================================================
  const doctorA3 = await createDoctorViaAPI(
    tokenA,
    createDoctorPayload(
      "a",
      "Dr. Part4 A3",
      "doctor.part4.a3@isolation.healpoint.test",
      "9100000003",
      "General Physician",
      "General Physician",
      400,
      5,
    ),
  );
  assert(
    String(doctorA3.hospitalId) === String(hospitalAId),
    "Doctor A3 has wrong hospitalId",
  );
  const listAAfterAdd =
    (await request("/api/v1/hospital-admin/doctors", { headers: auth(tokenA) }))
      .body.data || [];
  assert(
    listAAfterAdd.some((d) => d.name === "Dr. Part4 A3"),
    "A3 not visible to Hospital A after add",
  );
  // Ensure A3 does NOT show up in Hospital B
  const listBAfterAdd =
    (await request("/api/v1/hospital-admin/doctors", { headers: auth(tokenB) }))
      .body.data || [];
  assert(
    !listBAfterAdd.some((d) => d.name === "Dr. Part4 A3"),
    "A3 leaked into Hospital B!",
  );

  // ============================================================
  // 5) EDIT A1 → saves correctly (Hospital A edits own doctor)
  // ============================================================
  const editFormA1 = new FormData();
  editFormA1.append("name", "Dr. Part4 A1 Updated");
  editFormA1.append("fees", "850");
  const editA1Resp = await fetch(
    `${baseUrl}/api/v1/hospital-admin/doctors/${doctorA1._id}`,
    {
      method: "PUT",
      headers: auth(tokenA),
      body: editFormA1,
    },
  );
  const editA1Body = await editA1Resp.json().catch(() => ({}));
  assert(
    editA1Resp.status === 200,
    `Edit A1 failed (${editA1Resp.status}): ${editA1Body.message || JSON.stringify(editA1Body)}`,
  );
  assert(
    editA1Body.data.name === "Dr. Part4 A1 Updated",
    "A1 name not updated",
  );
  assert(
    String(editA1Body.data.hospitalId) === String(hospitalAId),
    "A1 hospitalId changed after edit!",
  );

  // ============================================================
  // 6) DEACTIVATE A2 → unbookable, history intact
  // ============================================================
  const deactivateA2 = await request(
    `/api/v1/hospital-admin/doctors/${doctorA2._id}/status`,
    {
      method: "PUT",
      headers: auth(tokenA),
      body: JSON.stringify({ isActive: false }),
    },
  );
  assert(
    deactivateA2.status === 200,
    `Deactivate A2 failed (${deactivateA2.status}): ${deactivateA2.body.message || JSON.stringify(deactivateA2.body)}`,
  );

  const doctorA2After = await doctorModel.findById(doctorA2._id).lean();
  assert(
    doctorA2After.isActive === false,
    "A2 should be inactive after deactivate",
  );
  assert(
    doctorA2After.available === true,
    "A2 available should remain true (status endpoint only toggles isActive)",
  );
  assert(
    doctorA2After.hospitalId.toString() === hospitalAId,
    "A2 hospitalId changed after deactivate",
  );

  // A2 must NOT be bookable in User Portal
  const patientALogin = await loginUser("patient.a@isolation.healpoint.test");
  assert(patientALogin.status === 200, "Patient A login failed");
  const patientTokenA =
    patientALogin.body.token || patientALogin.body.user?.token;
  assert(patientTokenA, "Patient A token missing");
  const bookDeactivatedA2 = await request("/api/v1/appointment/create", {
    method: "POST",
    headers: auth(patientTokenA),
    body: JSON.stringify({
      doctorId: doctorA2._id,
      slotDate: "10-10-2099",
      slotTime: "10:00 AM",
      paymentMethod: "cash",
      consultationType: "clinic",
    }),
  });
  assert(
    bookDeactivatedA2.status === 400,
    `Deactivated A2 should not be bookable (got ${bookDeactivatedA2.status})`,
  );

  // A2 must not appear in public User Portal directory
  const publicCatalog =
    (await request("/api/v1/doctor/get-all")).body.doctors || [];
  assert(
    !publicCatalog.some((d) => String(d._id) === String(doctorA2._id)),
    "Deactivated A2 appears in public directory!",
  );

  // A2 details must be blocked in User Portal
  const publicA2Details = await request(
    `/api/v1/doctor/get-details/${doctorA2._id}`,
  );
  assert(
    publicA2Details.status === 404,
    `Deactivated A2 details should be 404, got ${publicA2Details.status}`,
  );

  // A2 history intact (record still exists)
  assert(doctorA2After, "A2 record was hard-deleted!");

  // ============================================================
  // 7) SECURITY: Hospital A tries to view/edit/delete B1 or B2 → blocked
  // ============================================================
  // VIEW (getDoctorById) — must be 404 (scoped query returns nothing)
  const viewCrossA = await request(
    `/api/v1/hospital-admin/doctors/${doctorB1._id}`,
    { headers: auth(tokenA) },
  );
  assert(
    viewCrossA.status === 404,
    `Hospital A viewing B1 should be 404, got ${viewCrossA.status}`,
  );

  // EDIT — must be 403
  const editCrossForm = new FormData();
  editCrossForm.append("name", "HACKED B1 Name");
  const editCrossResp = await fetch(
    `${baseUrl}/api/v1/hospital-admin/doctors/${doctorB1._id}`,
    {
      method: "PUT",
      headers: auth(tokenA),
      body: editCrossForm,
    },
  );
  const editCrossBody = await editCrossResp.json().catch(() => ({}));
  assert(
    editCrossResp.status === 403,
    `Hospital A editing B1 should be 403, got ${editCrossResp.status}: ${editCrossBody.message || JSON.stringify(editCrossBody)}`,
  );

  // DELETE — must be 403
  const deleteCrossResp = await request(
    `/api/v1/hospital-admin/doctors/${doctorB2._id}`,
    {
      method: "DELETE",
      headers: auth(tokenA),
    },
  );
  assert(
    deleteCrossResp.status === 403,
    `Hospital A deleting B2 should be 403, got ${deleteCrossResp.status}: ${deleteCrossResp.body.message || JSON.stringify(deleteCrossResp.body)}`,
  );

  // STATUS toggle — must be 403
  const statusCrossResp = await request(
    `/api/v1/hospital-admin/doctors/${doctorB2._id}/status`,
    {
      method: "PUT",
      headers: auth(tokenA),
      body: JSON.stringify({ isActive: false }),
    },
  );
  assert(
    statusCrossResp.status === 403,
    `Hospital A toggling B2 status should be 403, got ${statusCrossResp.status}: ${statusCrossResp.body.message || JSON.stringify(statusCrossResp.body)}`,
  );

  // Verify B1 and B2 were NOT modified by Hospital A's attempts
  const doctorB1After = await doctorModel.findById(doctorB1._id).lean();
  const doctorB2After = await doctorModel.findById(doctorB2._id).lean();
  assert(
    doctorB1After.name === "Dr. Part4 B1",
    "B1 was modified by Hospital A!",
  );
  assert(doctorB2After.isActive !== false, "B2 was deactivated by Hospital A!");

  // ============================================================
  // 8) HOSPITAL B ADMIN: sees ONLY B1, B2 (no trace of A doctors)
  // ============================================================
  const listBFinal =
    (await request("/api/v1/hospital-admin/doctors", { headers: auth(tokenB) }))
      .body.data || [];
  const listBFinalNames = listBFinal.map((d) => d.name);
  assert(listBFinalNames.includes("Dr. Part4 B1"), "Hospital B missing B1");
  assert(listBFinalNames.includes("Dr. Part4 B2"), "Hospital B missing B2");
  assert(
    !listBFinalNames.some((n) => n.includes("Part4 A")),
    "Hospital B sees a Hospital A doctor!",
  );

  // ============================================================
  // 9) USER PORTAL: Hospital A shows only A doctors, Hospital B only B doctors
  // ============================================================
  // Verify doctors so they appear in the public portal (public only shows Verified)
  await doctorModel.updateMany(
    { _id: { $in: [doctorA1._id, doctorA3._id, doctorB1._id, doctorB2._id] } },
    { $set: { verificationStatus: "Verified" } },
  );

  // Public directory filtered by hospitalId query param (public users)
  const publicA = await request(
    `/api/v1/doctor/get-all?hospitalId=${hospitalAId}`,
  );
  const publicADoctors = publicA.body.doctors || [];
  const publicANames = publicADoctors.map((d) => d.name);
  assert(
    publicADoctors.some(
      (d) => String(d.hospitalId?._id || d.hospitalId) === String(hospitalAId),
    ),
    "Public Hospital A filter returned wrong hospital",
  );
  assert(publicANames.includes("Dr. Part4 A1 Updated"), "Public A missing A1");
  assert(publicANames.includes("Dr. Part4 A3"), "Public A missing A3");
  assert(!publicANames.includes("Dr. Part4 B1"), "Public A shows B1!");
  assert(!publicANames.includes("Dr. Part4 B2"), "Public A shows B2!");
  assert(
    !publicANames.includes("Dr. Part4 A2"),
    "Deactivated A2 appears in Hospital A public list!",
  );

  const publicB = await request(
    `/api/v1/doctor/get-all?hospitalId=${hospitalBId}`,
  );
  const publicBDoctors = publicB.body.doctors || [];
  const publicBNames = publicBDoctors.map((d) => d.name);
  assert(
    publicBDoctors.some(
      (d) => String(d.hospitalId?._id || d.hospitalId) === String(hospitalBId),
    ),
    "Public Hospital B filter returned wrong hospital",
  );
  assert(publicBNames.includes("Dr. Part4 B1"), "Public B missing B1");
  assert(publicBNames.includes("Dr. Part4 B2"), "Public B missing B2");
  assert(
    !publicBNames.some((n) => n.includes("Part4 A")),
    "Public B shows a Hospital A doctor!",
  );

  // ============================================================
  // 10) BOOK AN APPOINTMENT with an A doctor → verify scoping
  // ============================================================
  // Ensure A1 is Verified & active so it's bookable
  const doctorA1ForBooking = await doctorModel.findById(doctorA1._id).lean();
  if (doctorA1ForBooking.verificationStatus !== "Verified") {
    await doctorModel.findByIdAndUpdate(doctorA1._id, {
      verificationStatus: "Verified",
    });
  }
  if (doctorA1ForBooking.isActive === false) {
    await doctorModel.findByIdAndUpdate(doctorA1._id, { isActive: true });
  }
  if (doctorA1ForBooking.available === false) {
    await doctorModel.findByIdAndUpdate(doctorA1._id, { available: true });
  }

  const slotDate = "20-12-2099";
  const slotTime = "11:00 AM";
  const bookResp = await request("/api/v1/appointment/create", {
    method: "POST",
    headers: auth(patientTokenA),
    body: JSON.stringify({
      doctorId: doctorA1._id,
      slotDate,
      slotTime,
      paymentMethod: "cash",
      consultationType: "clinic",
    }),
  });
  assert(
    bookResp.status === 201,
    `Booking A1 failed (${bookResp.status}): ${bookResp.body.message || JSON.stringify(bookResp.body)}`,
  );
  const appointment = bookResp.body.appointment;
  assert(
    String(appointment.userId) ===
      String(patientALogin.body.user?._id || patientALogin.body.user?.id),
    "Appointment userId mismatch",
  );
  assert(
    String(appointment.hospitalId) === String(hospitalAId),
    "Appointment hospitalId mismatch — should be Hospital A!",
  );
  assert(
    String(appointment.doctorId) === String(doctorA1._id),
    "Appointment doctorId mismatch",
  );

  // --- Visibility checks ---
  // Patient can see their own appointment
  const patientAppts = await request(
    `/api/v1/appointment/get-user-appointments/${patientALogin.body.user?._id}`,
    { headers: auth(patientTokenA) },
  );
  assert(patientAppts.status === 200, "Patient fetch own appointments failed");
  const patientApptList = patientAppts.body.appoinmtent || [];
  assert(
    patientApptList.some((a) => String(a._id) === String(appointment._id)),
    "Patient cannot see their own appointment!",
  );

  // Hospital A admin can see the appointment
  const hospitalAAppts = await request("/api/v1/appointment/get-all", {
    headers: auth(tokenA),
  });
  assert(hospitalAAppts.status === 200, "Hospital A fetch appointments failed");
  const hospitalAApptList = hospitalAAppts.body.appointments || [];
  assert(
    hospitalAApptList.some((a) => String(a._id) === String(appointment._id)),
    "Hospital A admin cannot see the appointment!",
  );

  // The doctor (A1) can see the appointment
  const doctorA1Login = await request("/api/v1/doctor/login", {
    method: "POST",
    body: JSON.stringify({ email: doctorA1.email, password: "Doctor@123" }),
  });
  assert(doctorA1Login.status === 200, "Doctor A1 login failed");
  const doctorA1Token = doctorA1Login.body.token;
  const doctorAPanel = await request(`/api/v1/doctor/panel/${doctorA1._id}`, {
    headers: auth(doctorA1Token),
  });
  assert(doctorAPanel.status === 200, "Doctor A1 panel fetch failed");
  const doctorA1Appts = doctorAPanel.body.dashboard?.allAppointments || [];
  assert(
    doctorA1Appts.some((a) => String(a._id) === String(appointment._id)),
    "Doctor A1 cannot see the appointment!",
  );

  // --- Negative scoping ---
  // Hospital B admin must NOT see Hospital A's appointment
  const hospitalBAppts = await request("/api/v1/appointment/get-all", {
    headers: auth(tokenB),
  });
  const hospitalBApptList = hospitalBAppts.body.appointments || [];
  assert(
    !hospitalBApptList.some((a) => String(a._id) === String(appointment._id)),
    "Hospital B admin saw Hospital A appointment!",
  );

  // A different patient (Patient B) must NOT see the appointment
  const patientBLogin = await loginUser("patient.b@isolation.healpoint.test");
  assert(patientBLogin.status === 200, "Patient B login failed");
  const patientTokenB =
    patientBLogin.body.token || patientBLogin.body.user?.token;
  const patientBAppts = await request(
    `/api/v1/appointment/get-user-appointments/${patientBLogin.body.user?._id}`,
    { headers: auth(patientTokenB) },
  );
  const patientBApptList = patientBAppts.body.appoinmtent || [];
  assert(
    !patientBApptList.some((a) => String(a._id) === String(appointment._id)),
    "Patient B saw Patient A's appointment!",
  );

  // A doctor from Hospital B must NOT see the appointment
  const doctorB1Login = await request("/api/v1/doctor/login", {
    method: "POST",
    body: JSON.stringify({ email: doctorB1.email, password: "Doctor@123" }),
  });
  assert(doctorB1Login.status === 200, "Doctor B1 login failed");
  const doctorB1Token = doctorB1Login.body.token;
  const doctorBPanel = await request(`/api/v1/doctor/panel/${doctorB1._id}`, {
    headers: auth(doctorB1Token),
  });
  const doctorB1Appts = doctorBPanel.body.dashboard?.allAppointments || [];
  assert(
    !doctorB1Appts.some((a) => String(a._id) === String(appointment._id)),
    "Doctor B1 saw Hospital A appointment!",
  );

  // ============================================================
  // OUTPUT
  // ============================================================
  console.log(
    JSON.stringify(
      {
        passed: true,
        hospitalA: {
          id: hospitalAId,
          doctors: listAAfterAdd.map((d) => ({
            id: String(d._id),
            name: d.name,
            isActive: d.isActive,
          })),
        },
        hospitalB: {
          id: hospitalBId,
          doctors: listBFinal.map((d) => ({
            id: String(d._id),
            name: d.name,
            isActive: d.isActive,
          })),
        },
        appointment: {
          id: String(appointment._id),
          userId: String(appointment.userId),
          hospitalId: String(appointment.hospitalId),
          doctorId: String(appointment.doctorId),
        },
        checks: [
          "Hospital A admin sees ONLY A1, A2 (and A3 after add)",
          "Hospital B admin sees ONLY B1, B2",
          "Add A3 → appears correctly in Hospital A only",
          "Edit A1 → saves correctly, hospitalId unchanged",
          "Deactivate A2 → unbookable, hidden from public, history intact",
          "Hospital A view/edit/delete/toggle B1/B2 → blocked (404/403)",
          "B1 and B2 records unmodified by Hospital A attempts",
          "Hospital B sees no trace of A doctors",
          "User Portal: Hospital A shows only A doctors, Hospital B only B doctors",
          "Appointment stores correct userId, hospitalId, doctorId",
          "Appointment visible to: patient, doctor A1, Hospital A admin",
          "Appointment NOT visible to: Hospital B admin, Patient B, Doctor B1",
        ],
      },
      null,
      2,
    ),
  );

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error(JSON.stringify({ passed: false, message: error.message }));
  await mongoose.disconnect();
  process.exit(1);
});
