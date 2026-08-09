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

const loginPatient = async (key) => request("/api/v1/user/login", {
  method: "POST",
  body: JSON.stringify({ email: `patient.${key}@isolation.healpoint.test`, password }),
});

const loginHospital = async (key, name) => request("/api/v1/hospital-admin/login", {
  method: "POST",
  body: JSON.stringify({ hospital: name, email: `admin.${key}@isolation.healpoint.test`, password }),
});

const loginDoctor = async (key) => request("/api/v1/doctor/login", {
  method: "POST",
  body: JSON.stringify({ email: `doctor.${key}@isolation.healpoint.test`, password }),
});

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const run = async () => {
  const patientA = await loginPatient("a");
  const patientB = await loginPatient("b");
  const hospitalA = await loginHospital("a", "HealPoint Isolation Hospital A");
  const hospitalB = await loginHospital("b", "HealPoint Isolation Hospital B");
  const doctorA = await loginDoctor("a");
  const doctorB = await loginDoctor("b");
  assert(patientA.status === 200 && patientB.status === 200, "Patient fixture login failed");
  assert(hospitalA.status === 200 && hospitalB.status === 200, "Hospital fixture login failed");
  assert(doctorA.status === 200 && doctorB.status === 200, "Doctor fixture login failed");

  const appointmentA = (await request(`/api/v1/appointment/get-user-appointments/${patientA.body.user._id}`, { headers: auth(patientA.body.token) })).body;
  const appointmentB = (await request(`/api/v1/appointment/get-user-appointments/${patientB.body.user._id}`, { headers: auth(patientB.body.token) })).body;
  const dashboardA = (await request("/api/v1/hospital-admin/dashboard", { headers: auth(hospitalA.body.token) })).body;
  const dashboardB = (await request("/api/v1/hospital-admin/dashboard", { headers: auth(hospitalB.body.token) })).body;
  const doctorPanelA = (await request(`/api/v1/doctor/panel/${doctorA.body.doctor._id}`, { headers: auth(doctorA.body.token) })).body;
  const doctorPanelB = (await request(`/api/v1/doctor/panel/${doctorB.body.doctor._id}`, { headers: auth(doctorB.body.token) })).body;

  const appointmentAId = appointmentA.appoinmtent?.[0]?._id;
  assert(appointmentAId, "Patient A cannot see own appointment");
  assert(!(appointmentB.appoinmtent || []).some((item) => String(item._id) === String(appointmentAId)), "Patient B can see Patient A appointment");
  assert((dashboardA.appointments || []).some((item) => String(item._id) === String(appointmentAId)), "Hospital A cannot see own appointment");
  assert(!(dashboardB.appointments || []).some((item) => String(item._id) === String(appointmentAId)), "Hospital B can see Hospital A appointment");
  assert((doctorPanelA.dashboard?.allAppointments || []).some((item) => String(item._id) === String(appointmentAId)), "Doctor A cannot see own appointment");
  assert(!(doctorPanelB.dashboard?.allAppointments || []).some((item) => String(item._id) === String(appointmentAId)), "Doctor B can see Doctor A appointment");

  const duplicate = await request("/api/v1/appointment/create", {
    method: "POST",
    headers: auth(patientA.body.token),
    body: JSON.stringify({ doctorId: doctorA.body.doctor._id, slotDate: "31-12-2099", slotTime: "10:00 AM", paymentMethod: "cash", consultationType: "clinic" }),
  });
  assert(duplicate.status === 409, `Double booking was not rejected: ${duplicate.status}`);

  console.log(JSON.stringify({
    passed: true,
    checks: [
      "Patient isolation",
      "Hospital isolation",
      "Doctor isolation",
      "Backend double-booking protection",
    ],
  }, null, 2));
};

run().catch((error) => {
  console.error(JSON.stringify({ passed: false, message: error.message }));
  process.exit(1);
});
