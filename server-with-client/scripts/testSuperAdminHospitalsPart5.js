import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import userModel from "../models/userModel.js";
import hospitalModel from "../models/hospitalModel.js";
import doctorModel from "../models/doctorModel.js";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:8080";
const suffix = Date.now();
const superEmail = `part5-super-${suffix}@healpoint.test`;
const superPassword = "Part5Super@123";
const hospitalCName = `HealPoint Hospital C ${suffix}`;
const hospitalDName = `HealPoint Hospital D ${suffix}`;
const hospitalCAdminEmail = `part5-admin-c-${suffix}@healpoint.test`;
const hospitalDAdminEmail = `part5-admin-d-${suffix}@healpoint.test`;
const hospitalCAdminPassword = "Part5AdminC@123";
const hospitalDAdminPassword = "Part5AdminD@123";

let hospitalCId = null;
let hospitalDId = null;

const request = async (path, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body };
};

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const run = async () => {
  await mongoose.connect(`${process.env.MONGO_LOCAL_URI}/doctorapp`);
  const passwordHash = await bcrypt.hash(superPassword, 10);
  await userModel.findOneAndUpdate(
    { email: superEmail },
    {
      name: "Part 5 Super Admin",
      email: superEmail,
      password: passwordHash,
      isAdmin: true,
      role: "Super Admin",
      isActive: true,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  try {
    // ============================================================
    // 1) LOGIN AS SUPER ADMIN
    // ============================================================
    const login = await request("/api/v1/user/login", {
      method: "POST",
      body: JSON.stringify({ email: superEmail, password: superPassword }),
    });
    assert(
      login.status === 200 && login.body.token,
      "Super Admin login failed",
    );
    const superToken = login.body.token;
    const superAuth = auth(superToken);

    // ============================================================
    // 2) CREATE HOSPITAL C AND HOSPITAL D AS SUPER ADMIN
    // ============================================================
    const createHospital = async (
      name,
      adminName,
      adminEmail,
      adminPassword,
    ) => {
      const response = await request("/api/v1/hospital/create-with-admin", {
        method: "POST",
        headers: superAuth,
        body: JSON.stringify({
          name,
          address: "500 Integration Avenue",
          city: "Ahmedabad",
          state: "Gujarat",
          pincode: "380015",
          phone: "9000000055",
          email: `hospital-${suffix}@healpoint.test`,
          adminName,
          adminEmail,
          adminPassword,
        }),
      });
      assert(
        response.status === 201,
        `Hospital creation failed (${response.status}): ${response.body.message || JSON.stringify(response.body)}`,
      );
      return response.body.hospital;
    };

    const hospitalC = await createHospital(
      hospitalCName,
      "Part5 Admin C",
      hospitalCAdminEmail,
      hospitalCAdminPassword,
    );
    const hospitalD = await createHospital(
      hospitalDName,
      "Part5 Admin D",
      hospitalDAdminEmail,
      hospitalDAdminPassword,
    );
    hospitalCId = hospitalC._id;
    hospitalDId = hospitalD._id;

    // ============================================================
    // 3) SUPER ADMIN SEES BOTH HOSPITALS IN PLATFORM LIST
    // ============================================================
    const superList = await request("/api/v1/hospital/get-all", {
      headers: superAuth,
    });
    assert(superList.status === 200, "Super Admin hospital list failed");
    const superHospitalNames = (superList.body.hospitals || []).map(
      (h) => h.name,
    );
    assert(
      superHospitalNames.includes(hospitalCName),
      "Hospital C missing from Super Admin list",
    );
    assert(
      superHospitalNames.includes(hospitalDName),
      "Hospital D missing from Super Admin list",
    );

    // ============================================================
    // 4) USER SIDE: BOTH HOSPITALS APPEAR IN PUBLIC CATALOG
    // ============================================================
    const publicList = await request("/api/v1/hospital/public/get-all");
    assert(publicList.status === 200, "Public hospital catalog failed");
    const publicHospitalNames = (publicList.body.hospitals || []).map(
      (h) => h.name,
    );
    assert(
      publicHospitalNames.includes(hospitalCName),
      "Hospital C missing from public catalog",
    );
    assert(
      publicHospitalNames.includes(hospitalDName),
      "Hospital D missing from public catalog",
    );

    // Public details endpoint works for both
    const publicDetailC = await request(
      `/api/v1/hospital/public/get-details/${hospitalCId}`,
    );
    assert(
      publicDetailC.status === 200 &&
        publicDetailC.body.hospital?.name === hospitalCName,
      "Public details for Hospital C failed",
    );
    const publicDetailD = await request(
      `/api/v1/hospital/public/get-details/${hospitalDId}`,
    );
    assert(
      publicDetailD.status === 200 &&
        publicDetailD.body.hospital?.name === hospitalDName,
      "Public details for Hospital D failed",
    );

    // ============================================================
    // 5) HOSPITAL C ADMIN LOGIN AND SCOPE CHECK
    // ============================================================
    const loginC = await request("/api/v1/hospital-admin/login", {
      method: "POST",
      body: JSON.stringify({
        hospital: hospitalCName,
        email: hospitalCAdminEmail,
        password: hospitalCAdminPassword,
      }),
    });
    assert(
      loginC.status === 200 && loginC.body.token,
      "Hospital C admin login failed",
    );
    const tokenC = loginC.body.token;

    const loginD = await request("/api/v1/hospital-admin/login", {
      method: "POST",
      body: JSON.stringify({
        hospital: hospitalDName,
        email: hospitalDAdminEmail,
        password: hospitalDAdminPassword,
      }),
    });
    assert(
      loginD.status === 200 && loginD.body.token,
      "Hospital D admin login failed",
    );
    const tokenD = loginD.body.token;

    // ============================================================
    // 6) HOSPITAL C ADMIN CANNOT EDIT HOSPITAL C CORE DETAILS
    // ============================================================
    // Hospital Admin routes do not expose hospital edit endpoints.
    // Attempt to use the Super Admin-only hospital PATCH route with Hospital Admin token.
    const forbiddenEdit = await request(`/api/v1/hospital/${hospitalCId}`, {
      method: "PATCH",
      headers: auth(tokenC),
      body: JSON.stringify({
        name: hospitalCName,
        address: "Hacked Address",
        city: "Ahmedabad",
        state: "Gujarat",
        pincode: "380015",
        phone: "9000000055",
        email: `hospital-${suffix}@healpoint.test`,
      }),
    });
    assert(
      forbiddenEdit.status === 403 || forbiddenEdit.status === 402,
      `Hospital Admin was able to edit hospital core details (status ${forbiddenEdit.status})`,
    );

    // Hospital Admin cannot toggle hospital status
    const forbiddenStatus = await request(
      `/api/v1/hospital/${hospitalCId}/status`,
      {
        method: "PATCH",
        headers: auth(tokenC),
        body: JSON.stringify({ isActive: false }),
      },
    );
    assert(
      forbiddenStatus.status === 403 || forbiddenStatus.status === 402,
      `Hospital Admin was able to change hospital status (status ${forbiddenStatus.status})`,
    );

    // ============================================================
    // 7) HOSPITAL C ADMIN CAN ONLY MANAGE HOSPITAL C DOCTORS
    // ============================================================
    // Create a doctor for Hospital C via Hospital C admin
    const doctorFormData = new FormData();
    doctorFormData.append("name", "Dr. Part5 C1");
    doctorFormData.append("email", `doctor.part5.c1.${suffix}@healpoint.test`);
    doctorFormData.append("password", "Doctor@123");
    doctorFormData.append("phone", "9100000001");
    doctorFormData.append("speciality", "Cardiologist");
    doctorFormData.append("specialization", "Cardiology");
    doctorFormData.append("department", "Cardiac Sciences");
    doctorFormData.append("qualification", "MD");
    doctorFormData.append("experience", "12");
    doctorFormData.append("fees", "800");
    doctorFormData.append("registrationNumber", `PART5-C1-${suffix}`);
    doctorFormData.append(
      "availabilitySchedule",
      "Mon - Sat, 09:00 AM - 05:00 PM",
    );

    const createDoctorC = await fetch(
      `${baseUrl}/api/v1/hospital-admin/doctors`,
      {
        method: "POST",
        headers: auth(tokenC),
        body: doctorFormData,
      },
    );
    const createDoctorCBody = await createDoctorC.json().catch(() => ({}));
    assert(
      createDoctorC.status === 201,
      `Hospital C doctor creation failed (${createDoctorC.status}): ${createDoctorCBody.message || JSON.stringify(createDoctorCBody)}`,
    );

    // Hospital C admin sees only Hospital C doctors
    const doctorsListC = await request("/api/v1/hospital-admin/doctors", {
      headers: auth(tokenC),
    });
    assert(doctorsListC.status === 200, "Hospital C doctors list failed");
    const listCNames = (doctorsListC.body.data || []).map((d) => d.name);
    assert(
      listCNames.includes("Dr. Part5 C1"),
      "Hospital C missing its own doctor",
    );
    assert(
      (doctorsListC.body.data || []).every(
        (d) => String(d.hospitalId) === String(hospitalCId),
      ),
      "Hospital C sees a doctor from another hospital!",
    );

    // Hospital D admin does NOT see Hospital C's doctor
    const doctorsListD = await request("/api/v1/hospital-admin/doctors", {
      headers: auth(tokenD),
    });
    assert(doctorsListD.status === 200, "Hospital D doctors list failed");
    const listDNames = (doctorsListD.body.data || []).map((d) => d.name);
    assert(
      !listDNames.includes("Dr. Part5 C1"),
      "Hospital D admin sees Hospital C's doctor!",
    );

    // ============================================================
    // 8) DEACTIVATE HOSPITAL D → DISAPPEARS FROM USER SIDE, DATA INTACT
    // ============================================================
    const deactivateD = await request(
      `/api/v1/hospital/${hospitalDId}/status`,
      {
        method: "PATCH",
        headers: superAuth,
        body: JSON.stringify({ isActive: false }),
      },
    );
    assert(
      deactivateD.status === 200 &&
        deactivateD.body.hospital.isActive === false,
      "Hospital D deactivation failed",
    );

    // Public catalog no longer shows Hospital D
    const publicListAfter = await request("/api/v1/hospital/public/get-all");
    const publicNamesAfter = (publicListAfter.body.hospitals || []).map(
      (h) => h.name,
    );
    assert(
      !publicNamesAfter.includes(hospitalDName),
      "Deactivated Hospital D still appears in public catalog",
    );
    assert(
      publicNamesAfter.includes(hospitalCName),
      "Hospital C disappeared from public catalog after D deactivation",
    );

    // Public details for Hospital D returns 404
    const publicDetailDAfter = await request(
      `/api/v1/hospital/public/get-details/${hospitalDId}`,
    );
    assert(
      publicDetailDAfter.status === 404,
      "Deactivated Hospital D still accessible via public details",
    );

    // Hospital D still exists in database (soft delete / deactivation)
    const hospitalDInDb = await hospitalModel.findById(hospitalDId);
    assert(
      hospitalDInDb,
      "Hospital D was deleted from database instead of deactivated",
    );
    assert(
      hospitalDInDb.isActive === false,
      "Hospital D isActive flag not preserved",
    );

    // Hospital D admin can still log in (historical data intact)
    const loginDAfter = await request("/api/v1/hospital-admin/login", {
      method: "POST",
      body: JSON.stringify({
        hospital: hospitalDName,
        email: hospitalDAdminEmail,
        password: hospitalDAdminPassword,
      }),
    });
    assert(
      loginDAfter.status === 403,
      "Deactivated Hospital D admin should not be able to log in",
    );

    // Super Admin still sees Hospital D in platform list (with isActive: false)
    const superListAfter = await request("/api/v1/hospital/get-all", {
      headers: superAuth,
    });
    const hospitalDInSuperList = (superListAfter.body.hospitals || []).find(
      (h) => String(h._id) === String(hospitalDId),
    );
    assert(
      hospitalDInSuperList && hospitalDInSuperList.isActive === false,
      "Super Admin lost visibility of deactivated Hospital D",
    );

    // ============================================================
    // 9) REACTIVATE HOSPITAL D → APPEARS AGAIN FOR USERS
    // ============================================================
    const reactivateD = await request(
      `/api/v1/hospital/${hospitalDId}/status`,
      {
        method: "PATCH",
        headers: superAuth,
        body: JSON.stringify({ isActive: true }),
      },
    );
    assert(
      reactivateD.status === 200 && reactivateD.body.hospital.isActive === true,
      "Hospital D reactivation failed",
    );

    const publicListReactivated = await request(
      "/api/v1/hospital/public/get-all",
    );
    const publicNamesReactivated = (
      publicListReactivated.body.hospitals || []
    ).map((h) => h.name);
    assert(
      publicNamesReactivated.includes(hospitalDName),
      "Reactivated Hospital D did not reappear in public catalog",
    );

    // ============================================================
    // 10) DELETE HOSPITAL WITH DOCTORS → BLOCKED (SOFT DELETE RULE)
    // ============================================================
    // Hospital C has a doctor, so hard delete must be blocked
    const deleteC = await request(`/api/v1/hospital/${hospitalCId}`, {
      method: "DELETE",
      headers: superAuth,
    });
    assert(
      deleteC.status === 409,
      `Hospital C with doctors should not be hard-deleted (status ${deleteC.status})`,
    );

    // Hospital D has no doctors → hard delete allowed
    const deleteD = await request(`/api/v1/hospital/${hospitalDId}`, {
      method: "DELETE",
      headers: superAuth,
    });
    assert(
      deleteD.status === 200,
      `Hospital D without doctors should be deletable (status ${deleteD.status})`,
    );

    console.log(
      JSON.stringify(
        {
          passed: true,
          checks: [
            "Super Admin creates Hospital C and Hospital D",
            "Both hospitals appear in Super Admin platform list",
            "Both hospitals appear in public user catalog",
            "Public hospital details work for both",
            "Hospital Admin cannot edit hospital core details",
            "Hospital Admin cannot toggle hospital status",
            "Hospital C admin only sees Hospital C doctors",
            "Hospital D admin does not see Hospital C doctors",
            "Deactivating Hospital D removes it from user side",
            "Deactivated Hospital D data remains in database",
            "Reactivating Hospital D restores user visibility",
            "Hospital with doctors cannot be hard-deleted",
            "Hospital without doctors can be hard-deleted",
          ],
        },
        null,
        2,
      ),
    );
  } finally {
    // Cleanup
    if (hospitalCId) {
      await doctorModel.deleteMany({ hospitalId: hospitalCId });
      await userModel.deleteMany({ hospitalId: hospitalCId });
      await hospitalModel.deleteOne({ _id: hospitalCId });
    }
    if (hospitalDId) {
      await userModel.deleteMany({ hospitalId: hospitalDId });
      await hospitalModel.deleteOne({ _id: hospitalDId });
    }
    await userModel.deleteOne({ email: superEmail });
  }
};

run()
  .catch((error) => {
    console.error(JSON.stringify({ passed: false, message: error.message }));
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState) await mongoose.disconnect();
  });
