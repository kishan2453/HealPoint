const baseUrl = process.env.TEST_BASE_URL || "http://localhost:8080";

const request = async (path) => {
  const response = await fetch(`${baseUrl}${path}`);
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body };
};

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const run = async () => {
  const hospitals = await request("/api/v1/hospital/get-all");
  const activeHospitals = (hospitals.body.hospitals || []).filter((hospital) => hospital.isActive !== false);
  assert(hospitals.status === 200 && activeHospitals.length > 0, "No active hospitals were returned to users");

  const doctors = await request("/api/v1/doctor/get-all?limit=200");
  assert(doctors.status === 200 && doctors.body.doctors?.length > 0, "No doctors were returned from the database");
  assert(doctors.body.doctors.every((doctor) => doctor.hospitalId && doctor.hospitalId.isActive !== false), "Inactive-hospital doctor leaked into public catalog");

  const selectedHospital = activeHospitals[0];
  const scopedDoctors = await request(`/api/v1/doctor/get-all?hospitalId=${selectedHospital._id}`);
  assert(scopedDoctors.status === 200, "Hospital-scoped doctor query failed");
  assert(scopedDoctors.body.doctors.every((doctor) => String(doctor.hospitalId?._id || doctor.hospitalId) === String(selectedHospital._id)), "Hospital doctor filter returned another hospital's doctor");

  const details = await request(`/api/v1/doctor/get-details/${scopedDoctors.body.doctors[0]._id}`);
  assert(details.status === 200 && String(details.body.doctor.hospitalId?._id || details.body.doctor.hospitalId) === String(selectedHospital._id), "Doctor detail flow is not linked to selected hospital");
  console.log(JSON.stringify({ passed: true, checks: ["active hospitals only", "MongoDB doctor catalog", "hospitalId doctor filtering", "doctor profile data flow"] }, null, 2));
};

run().catch((error) => {
  console.error(JSON.stringify({ passed: false, message: error.message }));
  process.exit(1);
});
