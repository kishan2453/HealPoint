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

const run = async () => {
  // Login both hospital admins
  const hospitalA = await loginHospital("a", "HealPoint Isolation Hospital A");
  const hospitalB = await loginHospital("b", "HealPoint Isolation Hospital B");
  assert(hospitalA.status === 200, "Hospital A admin login failed");
  assert(hospitalB.status === 200, "Hospital B admin login failed");

  // Fetch doctors for each hospital
  const doctorsA = await request("/api/v1/hospital-admin/doctors", { headers: auth(hospitalA.body.token) });
  const doctorsB = await request("/api/v1/hospital-admin/doctors", { headers: auth(hospitalB.body.token) });
  assert(doctorsA.status === 200, "Hospital A doctors list failed");
  assert(doctorsB.status === 200, "Hospital B doctors list failed");

  const listA = doctorsA.body.data || [];
  const listB = doctorsB.body.data || [];

  // Verify Hospital A sees ONLY its own doctors
  const hospitalAId = hospitalA.body.hospital._id;
  const hospitalBId = hospitalB.body.hospital._id;
  assert(listA.length >= 3, `Hospital A should see at least 3 doctors, got ${listA.length}`);
  assert(listB.length >= 3, `Hospital B should see at least 3 doctors, got ${listB.length}`);
  assert(listA.every((d) => String(d.hospitalId) === String(hospitalAId)), "Hospital A sees a doctor from another hospital!");
  assert(listB.every((d) => String(d.hospitalId) === String(hospitalBId)), "Hospital B sees a doctor from another hospital!");

  // Verify no cross-contamination
  const namesA = listA.map((d) => d.name);
  const namesB = listB.map((d) => d.name);
  assert(!namesA.some((name) => namesB.includes(name)), "Doctor names overlap between hospitals!");

  // Verify Hospital A doctors are the expected ones
  assert(namesA.includes("Dr. Aarav Sharma"), "Hospital A missing Dr. Aarav Sharma");
  assert(namesA.includes("Dr. Priya Patel"), "Hospital A missing Dr. Priya Patel");
  assert(namesA.includes("Dr. Rohan Gupta"), "Hospital A missing Dr. Rohan Gupta");

  // Verify Hospital B doctors are the expected ones
  assert(namesB.includes("Dr. Meera Iyer"), "Hospital B missing Dr. Meera Iyer");
  assert(namesB.includes("Dr. Vikram Singh"), "Hospital B missing Dr. Vikram Singh");
  assert(namesB.includes("Dr. Ananya Reddy"), "Hospital B missing Dr. Ananya Reddy");

  // Test search filter (backend enforced)
  const searchA = await request("/api/v1/hospital-admin/doctors?search=Aarav", { headers: auth(hospitalA.body.token) });
  const searchAResult = searchA.body.data || [];
  assert(searchAResult.length === 1 && searchAResult[0].name === "Dr. Aarav Sharma", "Search by name failed for Hospital A");

  // Test department filter (backend enforced)
  const deptA = await request("/api/v1/hospital-admin/doctors?department=Cardiology", { headers: auth(hospitalA.body.token) });
  const deptAResult = deptA.body.data || [];
  assert(deptAResult.length === 1 && deptAResult[0].department === "Cardiology", "Department filter failed for Hospital A");

  // Test status filter (backend enforced)
  const statusA = await request("/api/v1/hospital-admin/doctors?status=inactive", { headers: auth(hospitalA.body.token) });
  const statusAResult = statusA.body.data || [];
  assert(statusAResult.length === 1 && statusAResult[0].name === "Dr. Rohan Gupta", "Status filter failed for Hospital A");

  // Test cross-hospital ID access is blocked
  const crossHospitalDoctorId = listB[0]._id;
  const crossAccess = await request(`/api/v1/hospital-admin/doctors/${crossHospitalDoctorId}`, { headers: auth(hospitalA.body.token) });
  assert(crossAccess.status === 404, `Hospital A should NOT access Hospital B doctor (got ${crossAccess.status})`);

  console.log(JSON.stringify({
    passed: true,
    checks: [
      "Hospital A sees ONLY Hospital A doctors",
      "Hospital B sees ONLY Hospital B doctors",
      "No cross-hospital doctor leakage",
      "Search by name works (backend)",
      "Filter by department works (backend)",
      "Filter by status works (backend)",
      "Cross-hospital doctor ID access blocked (404)",
    ],
    hospitalA_doctors: namesA,
    hospitalB_doctors: namesB,
  }, null, 2));
};

run().catch((error) => {
  console.error(JSON.stringify({ passed: false, message: error.message }));
  process.exit(1);
});