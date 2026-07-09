const getAppointmentYear = (appointment) => {
  const createdAt = appointment?.createdAt ? new Date(appointment.createdAt) : null;
  if (createdAt && !Number.isNaN(createdAt.getTime())) return createdAt.getFullYear();

  const rawId = String(appointment?._id || appointment?.id || appointment || "");
  const timestampHex = rawId.slice(0, 8);
  const timestamp = Number.parseInt(timestampHex, 16);
  if (Number.isFinite(timestamp)) return new Date(timestamp * 1000).getFullYear();

  return new Date().getFullYear();
};

export const buildAppointmentDisplayId = (appointment) => {
  if (appointment?.appointmentId) return appointment.appointmentId;

  const rawId = String(appointment?._id || appointment?.id || appointment || "")
    .replace(/[^a-f0-9]/gi, "")
    .toLowerCase();
  const suffix = (rawId.slice(-8) || String(Date.now()).slice(-8))
    .toUpperCase()
    .padStart(8, "0");

  return `APT-${getAppointmentYear(appointment)}-${suffix}`;
};
