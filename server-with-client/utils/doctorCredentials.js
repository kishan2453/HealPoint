export const doctorNameSlug = (name = "") => {
  const cleaned = String(name)
    .replace(/^dr\.?\s+/i, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "");

  return cleaned || "doctor";
};

export const buildDoctorPortalCredentials = (doctor, suffix = "") => {
  const baseSlug = doctorNameSlug(doctor?.name);
  const slug = suffix ? `${baseSlug}.${suffix}` : baseSlug;
  return {
    email: `${slug}@healpoint.doctor`,
    password: `${baseSlug}@123`,
  };
};
