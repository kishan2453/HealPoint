import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FaBell,
  FaBars,
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaCog,
  FaFileMedical,
  FaHistory,
  FaLock,
  FaMoneyBillWave,
  FaNotesMedical,
  FaSignOutAlt,
  FaSearch,
  FaStar,
  FaStethoscope,
  FaUpload,
  FaUserInjured,
  FaUserMd,
  FaTimes,
  FaPrint,
  FaFilePdf,
} from "react-icons/fa";
import api from "../services/api";
import { jsPDF } from "jspdf";

/* ---------- Shared Print / PDF report helpers (no new files) ---------- */
const writePdfLines = (doc, lines) => {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(50);
  let y = 52;
  const pageHeight = 285;
  lines.forEach((line) => {
    const wrapped = doc.splitTextToSize(line, 182);
    wrapped.forEach((piece) => {
      if (y > pageHeight) {
        doc.addPage();
        y = 20;
      }
      doc.text(piece, 14, y);
      y += 5;
    });
  });
};

const buildPdf = (title, lines, filename) => {
  const doc = new jsPDF();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(13, 148, 136);
  doc.text("HealPoint", 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text("Healing made human · Healthcare report", 14, 24);
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(title, 14, 33);
  doc.setTextColor(110);
  doc.setFontSize(9);
  doc.text(`Generated on ${new Date().toLocaleString("en-IN")}`, 14, 39);
  writePdfLines(doc, lines);
  doc.save(filename);
};

const openPrintWindow = (title, lines, meta = "") => {
  const printWindow = window.open("", "_blank", "width=820,height=620");
  if (!printWindow) return;
  printWindow.document.write(`<!doctype html><html><head><title>${title}</title>
    <style>
      body{font-family:Arial,Helvetica,sans-serif;color:#0f172a;padding:28px;}
      .hp-brand{color:#0d9488;font-size:22px;font-weight:800;}
      .hp-sub{color:#64748b;font-size:12px;margin-top:2px;}
      h1{font-size:17px;margin:22px 0 4px;}
      .hp-meta{color:#64748b;font-size:11px;margin-bottom:14px;}
      pre{font-family:inherit;font-size:12px;line-height:1.7;white-space:pre-wrap;}
      ${meta}
      @media print{body{padding:10px;}}
    </style></head><body>
    <div class="hp-brand">HealPoint</div>
    <div class="hp-sub">Healing made human · Healthcare report</div>
    <h1>${title}</h1>
    <div class="hp-meta">Generated on ${new Date().toLocaleString("en-IN")}</div>
    <pre>${lines.join("\n")}</pre>
    </body></html>`);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => printWindow.print(), 250);
};

const appointmentToReportLine = (item) => {
  const patient = item.patient || item.userId || {};
  const phoneEmail = [patient.phone, patient.email].filter(Boolean).join(" · ");
  return [
    `Patient: ${patient.name || "Patient"}`,
    `Contact: ${phoneEmail || "Not available"}`,
    `Date/Time: ${item.slotDate || "—"} at ${item.slotTime || "—"} | Type: ${item.consultationType || "clinic"}`,
    `Status: ${statusLabel[item.status] || item.status} | Payment: ${item.paymentStatus || "cash_pending"} | Rs ${item.amount || 0}`,
    `Diagnosis: ${item.diagnosis || "Not recorded"} | Notes: ${item.medicalNotes || "—"}`,
    "------------------------------------------------",
  ];
};

const appointmentReportTitle = (viewTitle) =>
  viewTitle ? `${viewTitle} — HealPoint` : "Appointments — HealPoint";

const appointmentLines = (appointments) => {
  const lines = [`Total appointments: ${(appointments || []).length}`];
  (appointments || []).forEach((item, index) => {
    lines.push(`\n#${index + 1}`, ...appointmentToReportLine(item));
  });
  return lines;
};

const patientReportLines = (patient) => {
  const appointments = patient?.appointments || [];
  const totalSpent = appointments.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0,
  );
  const lines = [
    `Patient: ${patient.name || "Patient"}`,
    `Email: ${patient.email || "Not available"} | Phone: ${patient.phone || "Not available"}`,
    `Age / Gender: ${
      patient.dob
        ? new Date().getFullYear() - new Date(patient.dob).getFullYear()
        : "Not available"
    } / ${patient.gender || "Not available"}`,
    `Total appointments: ${appointments.length} | Lifetime spend: Rs ${totalSpent || 0}`,
    "",
  ];
  appointments.forEach((item, index) => {
    lines.push(
      `#${index + 1} ${item.slotDate || "—"} at ${item.slotTime || "—"}`,
      `Status: ${statusLabel[item.status] || item.status} | Doctor: ${item.doctorId?.name || "Self"}`,
      `Diagnosis: ${item.diagnosis || "Not recorded"} | Prescription: ${item.prescription || "—"}`,
      "------------------------------------------------",
    );
  });
  if (!appointments.length) lines.push("No appointment history yet.");
  return lines;
};


const menuItems = [
  ["dashboard", "Dashboard", <FaStethoscope />],
  ["today", "Today's Appointments", <FaCalendarAlt />],
  ["upcoming", "Upcoming Appointments", <FaClock />],
  ["pending", "Pending Appointments", <FaClock />],
  ["completed", "Completed Appointments", <FaCheckCircle />],
  ["patients", "Patients", <FaUserInjured />],
  ["medical-history", "Medical History", <FaHistory />],
  ["prescriptions", "Prescriptions", <FaNotesMedical />],
  ["upload-reports", "Upload Reports", <FaUpload />],
  ["availability", "Availability", <FaCalendarAlt />],
  ["earnings", "Earnings", <FaMoneyBillWave />],
  ["notifications", "Notifications", <FaBell />],
  ["reviews", "Reviews", <FaStar />],
  ["verification", "Verification", <FaFileMedical />],
  ["profile", "Profile", <FaUserMd />],
  ["settings", "Settings", <FaCog />],
];

const emptyPanel = { dashboard: {}, doctor: {} };

const toDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const imageSource = (value) => {
  if (!value) return "";
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  const text = String(value).trim();
  const mime = text.startsWith("iVBOR")
    ? "image/png"
    : text.startsWith("R0lG")
      ? "image/gif"
      : "image/jpeg";
  return `data:${mime};base64,${text}`;
};

const statusLabel = {
  pending: "Pending",
  confirmed: "Accepted",
  completed: "Completed",
  cancel: "Cancelled",
  rescheduled: "Rescheduled",
  missed: "Missed",
};

const EmptyState = ({
  title = "No data found",
  text = "When data is available, it will appear here.",
}) => (
  <div className="dp-empty">
    <FaFileMedical />
    <strong>{title}</strong>
    <p>{text}</p>
  </div>
);

const Loading = () => (
  <div className="dp-loading">Loading doctor portal...</div>
);

export default function DoctorPortal() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = useParams();
  const stored = JSON.parse(localStorage.getItem("doctorApp") || "null");
  const doctorId = stored?.doctor?._id;
  const [panel, setPanel] = useState(emptyPanel);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeView = useMemo(() => {
    const first =
      location.pathname.split("/").filter(Boolean)[0] || "dashboard";
    if (first === "appointments" && params.id) return "appointments";
    return first;
  }, [location.pathname]);

  const loadPanel = async () => {
    if (!doctorId) {
      navigate("/login", { replace: true });
      return;
    }
    setError("");
    try {
      const res = await api.get(`/api/v1/doctor/panel/${doctorId}`);
      setPanel(res.data || emptyPanel);
      const current = JSON.parse(localStorage.getItem("doctorApp") || "null");
      localStorage.setItem(
        "doctorApp",
        JSON.stringify({ ...current, doctor: res.data.doctor }),
      );
    } catch (err) {
      const message =
        err.response?.data?.message || "Unable to load doctor portal";
      setError(message);
      toast.error(message);
      if (err.response?.status === 401) navigate("/login", { replace: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPanel();
  }, [doctorId]);

  const doctor = panel.doctor || stored?.doctor || {};
  const dashboard = panel.dashboard || {};
  const allAppointments = dashboard.allAppointments || [];
  const appointmentById = allAppointments.find(
    (item) => item._id === params.id,
  );

  const patients = useMemo(() => {
    const map = new Map();
    allAppointments.forEach((appointment) => {
      const patient = appointment.patient || appointment.userId;
      if (!patient?._id) return;
      const current = map.get(patient._id) || { ...patient, appointments: [] };
      current.appointments.push(appointment);
      map.set(patient._id, current);
    });
    return [...map.values()];
  }, [allAppointments]);

  const selectedPatient = params.patientId
    ? patients.find((item) => item._id === params.patientId)
    : null;

  const logout = () => {
    localStorage.removeItem("doctorApp");
    navigate("/login", { replace: true });
  };

  const updateAppointmentStatus = async (appointmentId, status) => {
    const reason = ["cancel", "rejected"].includes(status)
      ? window.prompt("Reason") || ""
      : "";
    setSaving(true);
    try {
      await api.patch(
        `/api/v1/doctor/panel/${doctorId}/appointment/${appointmentId}/status`,
        { status, reason },
      );
      toast.success("Appointment updated");
      await loadPanel();
    } catch (err) {
      toast.error(err.response?.data?.message || "Appointment update failed");
    } finally {
      setSaving(false);
    }
  };

  const rescheduleAppointment = async (appointmentId) => {
    const slotDate = window.prompt("New date (DD-MM-YYYY)");
    const slotTime = window.prompt("New time (HH:MM AM/PM)");
    if (!slotDate || !slotTime) return;
    const reason = window.prompt("Reason") || "";
    setSaving(true);
    try {
      await api.patch(
        `/api/v1/doctor/panel/${doctorId}/appointment/${appointmentId}/reschedule`,
        { slotDate, slotTime, reason },
      );
      toast.success("Appointment rescheduled");
      await loadPanel();
    } catch (err) {
      toast.error(err.response?.data?.message || "Reschedule failed");
    } finally {
      setSaving(false);
    }
  };

  const savePrescription = async (appointmentId, payload) => {
    setSaving(true);
    try {
      await api.post(
        `/api/v1/doctor/panel/${doctorId}/appointment/${appointmentId}/prescription`,
        payload,
      );
      toast.success("Medical record saved");
      await loadPanel();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Unable to save medical record",
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteReport = async (appointmentId, reportId) => {
    if (!window.confirm("Delete this medical report?")) return;
    setSaving(true);
    try {
      await api.delete(
        `/api/v1/doctor/panel/${doctorId}/appointment/${appointmentId}/report/${reportId}`,
      );
      toast.success("Report deleted");
      await loadPanel();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to delete report");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;

  const doctorAvatar = imageSource(doctor.hdProfilePicture || doctor.image);
  const doctorInitials = (doctor.name || "Doctor")
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className={`dp-shell${sidebarOpen ? " menu-open" : ""}`}>
      <aside className="dp-sidebar">
        <div className="dp-brand">
          <span>
            <FaStethoscope />
          </span>
          <div>
            <strong>HealPoint</strong>
            <small>Doctor Portal</small>
          </div>
        </div>
        <div className="dp-doctor-identity">
          {doctorAvatar ? (
            <img src={doctorAvatar} alt={doctor.name || "Doctor"} />
          ) : (
            <span>{doctorInitials}</span>
          )}
          <div>
            <strong>{doctor.name || "Doctor"}</strong>
            <small>
              {doctor.speciality || doctor.department || "Specialist"}
            </small>
            <em>
              <i /> Online
            </em>
          </div>
        </div>
        <nav>
          {menuItems.map(([key, label, icon]) => (
            <Link
              key={key}
              className={activeView === key ? "active" : ""}
              to={`/${key}`}
              onClick={() => setSidebarOpen(false)}
            >
              {icon}
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <button type="button" className="dp-logout" onClick={logout}>
          <FaSignOutAlt /> Logout
        </button>
      </aside>
      {sidebarOpen && (
        <button
          type="button"
          className="dp-sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="dp-main">
        <div className="dp-topbar">
          <button
            type="button"
            className="dp-menu-toggle"
            aria-label="Toggle navigation"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((value) => !value)}
          >
            {sidebarOpen ? <FaTimes /> : <FaBars />}
          </button>
          <label className="dp-global-search">
            <FaSearch />
            <input
              placeholder="Search patients, appointments..."
              aria-label="Search portal"
            />
          </label>
          <div className="dp-topbar-actions">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => navigate("/notifications")}
            >
              <FaBell />
              <i />
            </button>
            <div className="dp-topbar-profile">
              {doctorAvatar ? (
                <img src={doctorAvatar} alt="" />
              ) : (
                <span>{doctorInitials}</span>
              )}
              <div>
                <strong>{doctor.name || "Doctor"}</strong>
                <small>{doctor.speciality || "Specialist"}</small>
              </div>
            </div>
          </div>
        </div>
        <header className="dp-header">
          <div>
            <small className="dp-date-chip">
              {new Date().toLocaleDateString("en-IN", {
                weekday: "long",
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </small>
            <span>{doctor.verificationStatus || "Pending"} Verification</span>
            <h1>{doctor.name || "Doctor"}</h1>
            <p>
              {doctor.speciality || doctor.department || "Specialist"} at{" "}
              {doctor.hospitalId?.name || doctor.hospitalName || "Hospital"}
            </p>
          </div>
          <button type="button" onClick={loadPanel} className="dp-light-btn">
            Refresh
          </button>
        </header>

        {error && <div className="dp-alert">{error}</div>}

        {activeView === "dashboard" && (
          <DashboardView
            dashboard={dashboard}
            appointments={allAppointments}
            patientCount={patients.length}
          />
        )}
        {["today", "upcoming", "pending", "completed"].includes(activeView) && (
          <AppointmentsView
            title={menuItems.find(([key]) => key === activeView)?.[1]}
            appointments={getAppointmentsForView(activeView, dashboard)}
            saving={saving}
            onStatus={updateAppointmentStatus}
            onReschedule={rescheduleAppointment}
          />
        )}
        {activeView === "appointments" && appointmentById && (
          <AppointmentDetailsView
            appointment={appointmentById}
            doctor={doctor}
            onSave={savePrescription}
            onDeleteReport={deleteReport}
            saving={saving}
          />
        )}
        {activeView === "patients" && !params.patientId && (
          <PatientsView patients={patients} />
        )}
        {activeView === "patients" && selectedPatient && (
          <PatientDetailsView patient={selectedPatient} />
        )}
        {activeView === "medical-history" && (
          <MedicalHistoryView appointments={allAppointments} />
        )}
        {activeView === "prescriptions" && (
          <PrescriptionsView
            appointments={allAppointments}
            onSave={savePrescription}
            saving={saving}
          />
        )}
        {activeView === "upload-reports" && (
          <UploadReportsView
            appointments={allAppointments}
            onSave={savePrescription}
            saving={saving}
          />
        )}
        {activeView === "availability" && (
          <AvailabilityView
            doctor={doctor}
            doctorId={doctorId}
            onSaved={loadPanel}
          />
        )}
        {activeView === "earnings" && <EarningsView dashboard={dashboard} />}
        {activeView === "notifications" && (
          <NotificationsView notifications={dashboard.notifications || []} />
        )}
        {activeView === "reviews" && (
          <ReviewsView reviews={dashboard.reviews || []} />
        )}
        {activeView === "verification" && (
          <VerificationView
            doctor={doctor}
            doctorId={doctorId}
            onSaved={loadPanel}
          />
        )}
        {activeView === "profile" && (
          <ProfileView
            doctor={doctor}
            doctorId={doctorId}
            onSaved={loadPanel}
          />
        )}
        {activeView === "settings" && (
          <SettingsView doctor={doctor} doctorId={doctorId} />
        )}
      </main>
    </div>
  );
}

function getAppointmentsForView(view, dashboard) {
  if (view === "today") return dashboard.todayAppointments || [];
  if (view === "upcoming") return dashboard.upcomingAppointments || [];
  if (view === "pending") return dashboard.pendingAppointments || [];
  if (view === "completed") return dashboard.completedAppointments || [];
  return dashboard.allAppointments || [];
}

function DashboardView({ dashboard, appointments, patientCount }) {
  const totals = dashboard.totals || {};
  const weekly = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + index);
    const key = `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${date.getFullYear()}`;
    return {
      label: date.toLocaleDateString("en-IN", { weekday: "short" }),
      value: appointments.filter((item) => item.slotDate === key).length,
    };
  });
  const monthly = (dashboard.earnings?.monthly || [])
    .slice(-6)
    .map((item) => ({ label: item.month.split(" ")[0], value: item.amount }));
  const recent = [...appointments]
    .sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt) -
        new Date(a.updatedAt || a.createdAt),
    )
    .slice(0, 5);
  return (
    <>
      <section className="dp-stats">
        {[
          ["Today's Appointments", totals.today || 0],
          ["Upcoming", totals.upcoming || 0],
          ["Pending", totals.pending || 0],
          ["Completed", totals.completed || 0],
          ["Total Patients", patientCount || 0],
          ["Notifications", (dashboard.notifications || []).length],
        ].map(([label, value]) => (
          <article key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </section>
      <section className="dp-grid two">
        <Panel title="Weekly Appointment Chart">
          <MiniChart data={weekly} />
        </Panel>
        <Panel title="Monthly Revenue Chart">
          <MiniChart data={monthly} money />
        </Panel>
        <Panel title="Today's Schedule">
          <AppointmentList
            appointments={dashboard.todayAppointments || []}
            compact
          />
        </Panel>
        <Panel title="Notifications">
          <NotificationList
            notifications={(dashboard.notifications || []).slice(0, 6)}
          />
        </Panel>
        <Panel title="Recent Activities">
          <AppointmentList appointments={recent} compact />
        </Panel>
      </section>
    </>
  );
}

function MiniChart({ data, money = false }) {
  const max = Math.max(...data.map((item) => item.value), 1);
  if (!data.length)
    return (
      <EmptyState
        title="No chart data yet"
        text="Completed appointments will appear here."
      />
    );
  return (
    <div className="dp-chart">
      {data.map((item) => (
        <div className="dp-chart-item" key={item.label}>
          <span
            style={{ height: `${Math.max(8, (item.value / max) * 100)}%` }}
            title={`${money ? "Rs " : ""}${item.value}`}
          />
          <small>{item.label}</small>
          <b>{money ? `₹${item.value}` : item.value}</b>
        </div>
      ))}
    </div>
  );
}

function AppointmentsView({
  title,
  appointments,
  saving,
  onStatus,
  onReschedule,
}) {
  const reportTitle = appointmentReportTitle(title);
  return (
    <Panel title={title}>
      <div className="dp-report-toolbar">
        <button
          type="button"
          className="dp-report-btn"
          onClick={() =>
            openPrintWindow(reportTitle, appointmentLines(appointments))
          }
        >
          <FaPrint /> Print
        </button>
        <button
          type="button"
          className="dp-report-btn"
          onClick={() =>
            buildPdf(
              reportTitle,
              appointmentLines(appointments),
              `${String(title || "appointments")
                .toLowerCase()
                .replace(/\W+/g, "-") || "appointments"}-${Date.now()}.pdf`,
            )
          }
        >
          <FaFilePdf /> Download PDF
        </button>
      </div>
      <AppointmentList
        appointments={appointments}
        onStatus={onStatus}
        onReschedule={onReschedule}
        saving={saving}
      />
    </Panel>
  );
}

function AppointmentList({
  appointments,
  compact = false,
  onStatus,
  onReschedule,
  saving,
}) {
  if (!appointments?.length)
    return (
      <EmptyState
        title="No appointments"
        text="There are no appointments in this section."
      />
    );
  return (
    <div className="dp-list">
      {appointments.map((item) => (
        <article className="dp-appointment-row" key={item._id}>
          {item.patient?.image || item.userId?.image ? (
            <img
              className="dp-avatar"
              src={imageSource(item.patient?.image || item.userId?.image)}
              alt="Patient"
            />
          ) : (
            <div className="dp-avatar dp-avatar-fallback">
              {(item.patient?.name || item.userId?.name || "P").slice(0, 1)}
            </div>
          )}
          <div>
            <strong>
              {item.patient?.name || item.userId?.name || "Patient"}
            </strong>
            <span>
              {item.slotDate} at {item.slotTime} |{" "}
              {item.consultationType || "clinic"} |{" "}
              {item.patient?.gender ||
                item.userId?.gender ||
                "Gender unavailable"}
            </span>
            <small>
              Payment: {item.paymentStatus || "cash_pending"} | Rs{" "}
              {item.amount || 0}
            </small>
          </div>
          <em className={`dp-status ${item.status}`}>
            {statusLabel[item.status] || item.status}
          </em>
          {!compact && (
            <div className="dp-actions">
              <Link to={`/appointments/${item._id}`}>Details</Link>
              {item.status !== "confirmed" && (
                <button
                  disabled={saving}
                  onClick={() => onStatus(item._id, "confirmed")}
                >
                  Accept
                </button>
              )}
              {item.status !== "cancel" && (
                <button
                  disabled={saving}
                  onClick={() => onStatus(item._id, "cancel")}
                >
                  Reject
                </button>
              )}
              {item.status !== "completed" && (
                <button
                  disabled={saving}
                  onClick={() => onStatus(item._id, "completed")}
                >
                  Complete
                </button>
              )}
              <button disabled={saving} onClick={() => onReschedule(item._id)}>
                Reschedule
              </button>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

function AppointmentDetailsView({
  appointment,
  doctor,
  onSave,
  onDeleteReport,
  saving,
}) {
  const [form, setForm] = useState({
    diagnosis: appointment.diagnosis || "",
    prescription: appointment.prescription || "",
    medicalNotes: appointment.medicalNotes || "",
    followUpAdvice: appointment.followUpAdvice || "",
  });

  const patient = appointment.patient || appointment.userId || {};
  const patientName =
    appointment.patientName ||
    patient.name ||
    appointment.userId?.name ||
    "Patient";
  const patientEmail = patient.email || appointment.userId?.email || "";
  const patientPhone =
    patient.phone ||
    appointment.userId?.phone ||
    patient.contact ||
    appointment.userId?.contact ||
    "";
  const patientAge = patient.dob
    ? `${Math.max(0, new Date().getFullYear() - new Date(patient.dob).getFullYear())} yrs`
    : "—";
  const patientGender = patient.gender || "Not specified";
  const doctorName = doctor.name || "Doctor";
  const doctorSpeciality =
    doctor.speciality ||
    doctor.specialization ||
    doctor.department ||
    "Specialist";
  const hospitalName =
    doctor.hospitalId?.name ||
    doctor.hospitalName ||
    appointment.hospital?.name ||
    appointment.hospitalName ||
    "HealPoint Hospital";
  const reportEntries = appointment.medicalReports || [];

  const downloadText = () => {
    const lines = [
      "==============================================",
      "        HEALPOINT MEDICAL PRESCRIPTION",
      "==============================================",
      `Doctor        : ${doctorName} (${doctorSpeciality})`,
      `Hospital      : ${hospitalName}`,
      "",
      "----------------------------------------------",
      "PATIENT DETAILS",
      "----------------------------------------------",
      `Patient       : ${patientName}`,
      `${patientEmail ? `Email         : ${patientEmail}` : ""}`,
      `${patientPhone ? `Phone         : ${patientPhone}` : ""}`,
      `Age / Gender  : ${patientAge} / ${patientGender}`,
      "",
      "----------------------------------------------",
      "APPOINTMENT",
      "----------------------------------------------",
      `Date          : ${appointment.slotDate || "—"}`,
      `Time          : ${appointment.slotTime || "—"}`,
      `Status        : ${statusLabel[appointment.status] || appointment.status || "—"}`,
      `Payment       : ${appointment.paymentStatus || "cash_pending"} | Rs ${appointment.amount || 0}`,
      "",
      "----------------------------------------------",
      "DIAGNOSIS",
      "----------------------------------------------",
      appointment.diagnosis || "Not recorded",
      "",
      "----------------------------------------------",
      "PRESCRIPTION",
      "----------------------------------------------",
      appointment.prescription || "Not recorded",
      "",
      "----------------------------------------------",
      "MEDICAL NOTES",
      "----------------------------------------------",
      appointment.medicalNotes || "Not recorded",
      "",
      "----------------------------------------------",
      "FOLLOW-UP ADVICE",
      "----------------------------------------------",
      appointment.followUpAdvice || "Not recorded",
    ].filter(Boolean);

    if (reportEntries.length) {
      lines.push(
        "",
        "----------------------------------------------",
        "ATTACHED REPORTS",
        "----------------------------------------------",
        ...reportEntries.map(
          (report) =>
            `- ${report.name} (${(report.type || "report").replace(/_/g, " ")})`,
        ),
      );
    }

    lines.push(
      "",
      "----------------------------------------------",
      `Generated electronically by HealPoint on ${new Date().toLocaleString("en-IN")}`,
      `Doctor signature: ${doctorName}`,
      "==============================================",
    );

    const url = URL.createObjectURL(
      new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `prescription-${appointment._id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadPrescriptionPdf = () => {
    const pdfLines = [
      `Doctor        : ${doctorName} (${doctorSpeciality})`,
      `Hospital      : ${hospitalName}`,
      "",
      "PATIENT DETAILS",
      `Patient       : ${patientName}`,
      `Email         : ${patientEmail || "—"}`,
      `Phone         : ${patientPhone || "—"}`,
      `Age / Gender  : ${patientAge} / ${patientGender}`,
      "",
      "APPOINTMENT",
      `Date / Time   : ${appointment.slotDate || "—"} at ${appointment.slotTime || "—"}`,
      `Status        : ${statusLabel[appointment.status] || appointment.status || "—"}`,
      `Payment       : ${appointment.paymentStatus || "cash_pending"} | Rs ${appointment.amount || 0}`,
      "",
      "DIAGNOSIS",
      appointment.diagnosis || "Not recorded",
      "",
      "PRESCRIPTION",
      appointment.prescription || "Not recorded",
      "",
      "MEDICAL NOTES",
      appointment.medicalNotes || "Not recorded",
      "",
      "FOLLOW-UP ADVICE",
      appointment.followUpAdvice || "Not recorded",
    ];

    if (reportEntries.length) {
      pdfLines.push("", "ATTACHED REPORTS");
      reportEntries.forEach((report) =>
        pdfLines.push(
          `- ${report.name} (${(report.type || "report").replace(/_/g, " ")})`,
        ),
      );
    }

    pdfLines.push(
      "",
      "----------------------------------------------",
      `Generated electronically by HealPoint on ${new Date().toLocaleString("en-IN")}`,
      `Doctor signature: ${doctorName}`,
    );

    buildPdf(
      `Medical Prescription — ${patientName}`,
      pdfLines,
      `prescription-${appointment._id}.pdf`,
    );
  };

  return (
    <Panel title="Appointment Details">
      <div className="dp-actions">
        <button type="button" onClick={() => window.print()}>
          Print Prescription
        </button>
        <button type="button" onClick={downloadPrescriptionPdf}>
          Download PDF
        </button>
        <button type="button" onClick={downloadText}>
          Download Prescription
        </button>
      </div>
      <p className="dp-hint">
        Print or save as PDF from the browser print dialog — only the
        prescription sheet is printed.
      </p>

      {/* Screen-only workspace (hidden when printing) */}
      <div className="dp-screen-only">
        <div className="dp-detail-grid">
          <Info label="Patient" value={patientName} />
          <Info label="Email" value={patientEmail || "Not available"} />
          <Info
            label="Age / Gender"
            value={`${patientAge} / ${patientGender}`}
          />
          <Info label="Hospital" value={hospitalName} />
          <Info
            label="Disease / Concern"
            value={
              appointment.diagnosis ||
              appointment.medicalNotes ||
              "Not recorded"
            }
          />
          <Info
            label="Date & Time"
            value={`${appointment.slotDate} ${appointment.slotTime}`}
          />
          <Info
            label="Status"
            value={statusLabel[appointment.status] || appointment.status}
          />
          <Info
            label="Payment"
            value={`${appointment.paymentStatus || "cash_pending"} | Rs ${appointment.amount || 0}`}
          />
        </div>
        <MedicalForm
          form={form}
          setForm={setForm}
          onSubmit={() => onSave(appointment._id, form)}
          saving={saving}
        />
        <ReportsList
          reports={reportEntries}
          appointmentId={appointment._id}
          onDelete={onDeleteReport}
        />
      </div>

      {/* Print-only professional prescription sheet */}
      <div className="dp-print-sheet">
        <header className="dp-print-head">
          <div className="dp-print-brand">
            <FaStethoscope aria-hidden="true" />
            <div>
              <strong>HealPoint</strong>
              <small>Healing made human · Patient-centric care</small>
            </div>
          </div>
          <div className="dp-print-clinic">
            <strong>{doctorName}</strong>
            <span>{doctorSpeciality}</span>
            <small>{hospitalName}</small>
          </div>
        </header>

        <div className="dp-print-title">
          <h3>Medical Prescription</h3>
          <span>Appointment ID: {appointment._id}</span>
        </div>

        <div className="dp-print-patient">
          <div>
            <span>Patient</span>
            <strong>{patientName}</strong>
          </div>
          <div>
            <span>Age / Gender</span>
            <strong>
              {patientAge} / {patientGender}
            </strong>
          </div>
          <div>
            <span>Appointment Date</span>
            <strong>{appointment.slotDate || "—"}</strong>
          </div>
          <div>
            <span>Appointment Time</span>
            <strong>{appointment.slotTime || "—"}</strong>
          </div>
          <div>
            <span>Status</span>
            <strong>
              {statusLabel[appointment.status] || appointment.status}
            </strong>
          </div>
          <div>
            <span>Payment</span>
            <strong>
              {appointment.paymentStatus || "cash_pending"} · Rs{" "}
              {appointment.amount || 0}
            </strong>
          </div>
        </div>

        <div className="dp-print-body">
          <section>
            <h4>Diagnosis</h4>
            <p>{appointment.diagnosis || "Not recorded"}</p>
          </section>
          <section>
            <h4>Prescription</h4>
            <p className="dp-rx-lines">
              {appointment.prescription || "Not recorded"}
            </p>
          </section>
          <section>
            <h4>Medical Notes</h4>
            <p>{appointment.medicalNotes || "Not recorded"}</p>
          </section>
          <section>
            <h4>Follow-up Advice</h4>
            <p>{appointment.followUpAdvice || "Not recorded"}</p>
          </section>
          {reportEntries.length > 0 && (
            <section>
              <h4>Attached Reports</h4>
              <ul>
                {reportEntries.map((report) => (
                  <li key={report._id || report.url}>
                    {report.name} ({report.type || "report"})
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <footer className="dp-print-foot">
          <div className="dp-print-sign">
            <span>Authorized Doctor Signature</span>
            <strong>{doctorName}</strong>
            <em>{doctorSpeciality}</em>
          </div>
          <div className="dp-print-stamp">
            <strong>HealPoint</strong>
            <span>Official Prescription</span>
            <small>Verified Medical Document</small>
          </div>
          <small className="dp-print-generated">
            Generated electronically by HealPoint on{" "}
            {new Date().toLocaleString("en-IN")}
          </small>
        </footer>
      </div>
    </Panel>
  );
}

function PatientsView({ patients }) {
  if (!patients.length)
    return (
      <Panel title="Patients">
        <EmptyState
          title="No patients yet"
          text="Patients appear after appointments are booked."
        />
      </Panel>
    );
  return (
    <Panel title="Patients">
      <div className="dp-card-grid">
        {patients.map((patient) => (
          <Link
            className="dp-patient-card"
            to={`/patients/${patient._id}`}
            key={patient._id}
          >
            <strong>{patient.name || "Patient"}</strong>
            <span>
              {patient.email || patient.phone || "Contact unavailable"}
            </span>
            <small>{patient.appointments.length} appointments</small>
          </Link>
        ))}
      </div>
    </Panel>
  );
}

function PatientDetailsView({ patient }) {
  const patientImage = imageSource(
    patient.image || patient.hdProfilePicture || "",
  );
  const patientInitials = (patient.name || "Patient")
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const age = patient.dob
    ? new Date().getFullYear() - new Date(patient.dob).getFullYear()
    : null;
  const totalSpent = patient.appointments.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0,
  );
  const completedCount = patient.appointments.filter(
    (item) => item.status === "completed",
  ).length;
  return (
    <Panel title="Patient Details">
      <div className="dp-report-toolbar">
        <button
          type="button"
          className="dp-report-btn"
          onClick={() =>
            openPrintWindow(
              `Patient: ${patient.name || "Patient"} — HealPoint`,
              patientReportLines(patient),
            )
          }
        >
          <FaPrint /> Print
        </button>
        <button
          type="button"
          className="dp-report-btn"
          onClick={() =>
            buildPdf(
              `Patient Report — ${patient.name || "Patient"}`,
              patientReportLines(patient),
              `patient-${patient._id || Date.now()}.pdf`,
            )
          }
        >
          <FaFilePdf /> Download PDF
        </button>
      </div>
      <div className="dp-patient-profile">
        {patientImage ? (
          <img
            className="dp-patient-avatar-lg"
            src={patientImage}
            alt={patient.name || "Patient"}
          />
        ) : (
          <div className="dp-patient-avatar-lg dp-patient-avatar-fallback">
            {patientInitials}
          </div>
        )}
        <div className="dp-patient-profile-info">
          <h3>{patient.name || "Patient"}</h3>
          <span>{patient.email || patient.phone || "Contact unavailable"}</span>
          <small>
            {patient.gender || "Gender unavailable"}
            {age ? ` · ${age} yrs` : ""}
          </small>
        </div>
      </div>
      <div className="dp-detail-grid">
        <Info label="Name" value={patient.name} />
        <Info label="Email" value={patient.email} />
        <Info label="Phone" value={patient.phone} />
        <Info label="Gender" value={patient.gender || "Not specified"} />
        {age ? <Info label="Age" value={`${age} yrs`} /> : null}
        <Info label="Appointments" value={patient.appointments.length} />
        <Info label="Completed" value={completedCount} />
        <Info label="Total spent" value={`₹${totalSpent}`} />
      </div>
      <h3>Appointment History</h3>
      <AppointmentList appointments={patient.appointments} compact />
      <ReportsList
        reports={patient.appointments.flatMap(
          (item) => item.medicalReports || [],
        )}
      />
    </Panel>
  );
}

function MedicalHistoryView({ appointments }) {
  const history = appointments.filter(
    (item) =>
      item.medicalNotes ||
      item.diagnosis ||
      item.prescription ||
      item.medicalReports?.length,
  );
  return (
    <Panel title="Medical History">
      <AppointmentList appointments={history} compact />
    </Panel>
  );
}

function PrescriptionsView({ appointments, onSave, saving }) {
  const [selected, setSelected] = useState(appointments[0]?._id || "");
  const appointment = appointments.find((item) => item._id === selected);
  const [form, setForm] = useState({
    diagnosis: "",
    prescription: "",
    medicalNotes: "",
    followUpAdvice: "",
  });
  useEffect(() => {
    if (appointment)
      setForm({
        diagnosis: appointment.diagnosis || "",
        prescription: appointment.prescription || "",
        medicalNotes: appointment.medicalNotes || "",
        followUpAdvice: appointment.followUpAdvice || "",
      });
  }, [selected]);
  if (!appointments.length)
    return (
      <Panel title="Prescriptions">
        <EmptyState />
      </Panel>
    );
  return (
    <Panel title="Prescriptions">
      <select
        value={selected}
        onChange={(event) => setSelected(event.target.value)}
      >
        {appointments.map((item) => (
          <option value={item._id} key={item._id}>
            {item.patient?.name || "Patient"} - {item.slotDate}
          </option>
        ))}
      </select>
      {appointment && (
        <MedicalForm
          form={form}
          setForm={setForm}
          onSubmit={() => onSave(appointment._id, form)}
          saving={saving}
        />
      )}
    </Panel>
  );
}

function UploadReportsView({ appointments, onSave, saving }) {
  const [selected, setSelected] = useState(appointments[0]?._id || "");
  const upload = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length || !selected) return;
    const reports = await Promise.all(
      files.map(async (file) => ({
        name: file.name,
        filename: file.name,
        mimeType: file.type,
        size: file.size,
        type: "doctor_report",
        url: await toDataUrl(file),
      })),
    );
    await onSave(selected, { reports });
    event.target.value = "";
  };
  return (
    <Panel title="Upload Reports">
      {!appointments.length ? (
        <EmptyState />
      ) : (
        <>
          <select
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
          >
            {appointments.map((item) => (
              <option value={item._id} key={item._id}>
                {item.patient?.name || "Patient"} - {item.slotDate}
              </option>
            ))}
          </select>
          <label className="dp-upload">
            <FaUpload />
            <span>Upload PDF/JPG/PNG reports</span>
            <input
              type="file"
              multiple
              accept="application/pdf,image/jpeg,image/png"
              onChange={upload}
              disabled={saving}
            />
          </label>
        </>
      )}
    </Panel>
  );
}

function AvailabilityView({ doctor, doctorId, onSaved }) {
  const [form, setForm] = useState({
    available: Boolean(doctor.available),
    availabilitySchedule:
      doctor.availabilitySchedule || "Mon - Sat, 09:00 AM - 05:00 PM",
    slotDurationMinutes: doctor.slotDurationMinutes || 30,
    weeklySchedule: doctor.weeklySchedule?.length
      ? doctor.weeklySchedule
      : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => ({
          day,
          enabled: true,
          startTime: "09:00 AM",
          endTime: "05:00 PM",
        })),
    breakTimes: doctor.breakTimes || [],
    blockedHolidays: doctor.blockedHolidays || [],
    leaveDates: doctor.leaveDates || [],
  });
  const updateDay = (index, key, value) =>
    setForm({
      ...form,
      weeklySchedule: form.weeklySchedule.map((day, i) =>
        i === index ? { ...day, [key]: value } : day,
      ),
    });
  const save = async (event) => {
    event.preventDefault();
    try {
      await api.patch(`/api/v1/doctor/panel/${doctorId}/availability`, form);
      toast.success("Availability updated");
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || "Availability update failed");
    }
  };
  return (
    <Panel title="Availability Management">
      <form className="dp-form" onSubmit={save}>
        <label>
          <span>Available for appointments</span>
          <input
            type="checkbox"
            checked={form.available}
            onChange={(e) => setForm({ ...form, available: e.target.checked })}
          />
        </label>
        <label>
          <span>Slot Duration Minutes</span>
          <input
            type="number"
            min="15"
            max="90"
            value={form.slotDurationMinutes}
            onChange={(e) =>
              setForm({ ...form, slotDurationMinutes: Number(e.target.value) })
            }
          />
        </label>
        <div className="dp-schedule">
          <h3>Working Days & Time Slots</h3>
          {form.weeklySchedule.map((day, index) => (
            <div className="dp-schedule-row" key={day.day}>
              <input
                type="checkbox"
                checked={day.enabled}
                onChange={(e) => updateDay(index, "enabled", e.target.checked)}
              />
              <strong>{day.day}</strong>
              <input
                value={day.startTime}
                onChange={(e) => updateDay(index, "startTime", e.target.value)}
                disabled={!day.enabled}
              />
              <span>to</span>
              <input
                value={day.endTime}
                onChange={(e) => updateDay(index, "endTime", e.target.value)}
                disabled={!day.enabled}
              />
            </div>
          ))}
        </div>
        <label>
          <span>Break times (one per line: Day, start, end)</span>
          <textarea
            value={form.breakTimes
              .map((item) => `${item.day}, ${item.startTime}, ${item.endTime}`)
              .join("\n")}
            onChange={(e) =>
              setForm({
                ...form,
                breakTimes: e.target.value
                  .split("\n")
                  .filter(Boolean)
                  .map((line) => {
                    const [day = "", startTime = "", endTime = ""] = line
                      .split(",")
                      .map((part) => part.trim());
                    return { day, startTime, endTime };
                  }),
              })
            }
          />
        </label>
        <label>
          <span>Leave dates (DD-MM-YYYY, comma separated)</span>
          <input
            value={form.leaveDates.join(", ")}
            onChange={(e) =>
              setForm({
                ...form,
                leaveDates: e.target.value
                  .split(",")
                  .map((date) => date.trim())
                  .filter(Boolean),
              })
            }
          />
        </label>
        <label>
          <span>Holidays (date: reason, one per line)</span>
          <textarea
            value={form.blockedHolidays
              .map((item) => `${item.date}: ${item.reason || "Holiday"}`)
              .join("\n")}
            onChange={(e) =>
              setForm({
                ...form,
                blockedHolidays: e.target.value
                  .split("\n")
                  .filter(Boolean)
                  .map((line) => {
                    const [date, reason] = line.split(":");
                    return {
                      date: date?.trim(),
                      reason: reason?.trim() || "Holiday",
                    };
                  }),
              })
            }
          />
        </label>
        <button>Save Availability</button>
      </form>
      <p className="dp-hint">
        Booked appointment slots are protected by the server and cannot be
        double-booked.
      </p>
    </Panel>
  );
}

function EarningsView({ dashboard }) {
  const earnings = dashboard.earnings || {};
  return (
    <Panel title="Earnings">
      <section className="dp-stats">
        <article>
          <span>Total Earnings</span>
          <strong>Rs {earnings.total || 0}</strong>
        </article>
        <article>
          <span>Completed Appointments</span>
          <strong>{dashboard.totals?.completed || 0}</strong>
        </article>
      </section>
      <div className="dp-list">
        {(earnings.monthly || []).map((item) => (
          <article className="dp-simple-row" key={item.month}>
            <strong>{item.month}</strong>
            <span>Rs {item.amount}</span>
          </article>
        ))}
      </div>
    </Panel>
  );
}

function NotificationsView({ notifications }) {
  return (
    <Panel title="Notifications">
      <NotificationList notifications={notifications} />
    </Panel>
  );
}

function NotificationList({ notifications }) {
  if (!notifications?.length) return <EmptyState title="No notifications" />;
  return (
    <div className="dp-list">
      {notifications.map((item) => (
        <article className="dp-simple-row" key={item._id}>
          <strong>{item.title}</strong>
          <span>{item.message}</span>
        </article>
      ))}
    </div>
  );
}

function ReviewsView({ reviews }) {
  if (!reviews.length)
    return (
      <Panel title="Reviews">
        <EmptyState title="No reviews yet" />
      </Panel>
    );
  return (
    <Panel title="Reviews">
      <div className="dp-list">
        {reviews.map((review) => (
          <article className="dp-simple-row" key={review._id}>
            <strong>
              {review.name || review.patientId?.name || "Patient"} -{" "}
              {review.rating} stars
            </strong>
            <span>{review.comment}</span>
          </article>
        ))}
      </div>
    </Panel>
  );
}

function VerificationView({ doctor, doctorId, onSaved }) {
  const [files, setFiles] = useState([]);
  const submit = async (event) => {
    event.preventDefault();
    if (!files.length) return toast.error("Please select documents");
    const formData = new FormData();
    files.forEach((file) =>
      formData.append(
        file.name.includes("license") ? "medicalLicenseUrl" : "documents",
        file,
      ),
    );
    try {
      await api.post(`/api/v1/doctor/upload-documents/${doctorId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Documents uploaded");
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || "Document upload failed");
    }
  };
  return (
    <Panel title="Verification">
      <div className="dp-alert">
        Current status: {doctor.verificationStatus || "Pending"}
      </div>
      <form className="dp-form" onSubmit={submit}>
        <label>
          <span>Upload required documents</span>
          <input
            type="file"
            multiple
            accept="application/pdf,image/jpeg,image/png"
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
          />
        </label>
        <button>Upload Documents</button>
      </form>
    </Panel>
  );
}

function ProfileView({ doctor, doctorId, onSaved }) {
  const [form, setForm] = useState({
    name: doctor.name || "",
    phone: doctor.phone || "",
    address: doctor.address || "",
    speciality: doctor.speciality || "",
    department: doctor.department || "",
    experience: doctor.experience || "",
    fees: doctor.fees || "",
    about: doctor.about || "",
    image: doctor.image || "",
    hdProfilePicture: doctor.hdProfilePicture || doctor.image || "",
    biography: doctor.biography || "",
    languages: (doctor.languages || []).join(", "),
    clinicInfo: doctor.clinicInfo || {
      name: doctor.hospitalName || "",
      address: "",
      phone: "",
      roomNo: "",
    },
  });
  const save = async (event) => {
    event.preventDefault();
    if (!form.name || !form.phone || !form.speciality)
      return toast.error("Name, phone and speciality are required");
    try {
      await api.patch(`/api/v1/doctor/panel/${doctorId}/profile`, {
        ...form,
        languages: form.languages
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      });
      toast.success("Profile updated");
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || "Profile update failed");
    }
  };
  const imageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (file) {
      const highResolutionSource = await toDataUrl(file);
      setForm({
        ...form,
        image: highResolutionSource,
        hdProfilePicture: highResolutionSource,
      });
    }
  };
  return (
    <Panel title="Profile">
      <form className="dp-form grid" onSubmit={save}>
        <label>
          <span>Profile Photo (HD upload)</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={imageUpload}
          />
        </label>
        {imageSource(form.hdProfilePicture || form.image) && (
          <img
            className="dp-profile-preview"
            src={imageSource(form.hdProfilePicture || form.image)}
            alt="Doctor profile preview"
            width="220"
            height="220"
          />
        )}
        <label>
          <span>Name</span>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </label>
        <label>
          <span>Phone</span>
          <input
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </label>
        <label>
          <span>Speciality</span>
          <input
            value={form.speciality}
            onChange={(e) => setForm({ ...form, speciality: e.target.value })}
          />
        </label>
        <label>
          <span>Department</span>
          <input
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
          />
        </label>
        <label>
          <span>Experience</span>
          <input
            type="number"
            value={form.experience}
            onChange={(e) => setForm({ ...form, experience: e.target.value })}
          />
        </label>
        <label>
          <span>Fees</span>
          <input
            type="number"
            value={form.fees}
            onChange={(e) => setForm({ ...form, fees: e.target.value })}
          />
        </label>
        <label className="wide">
          <span>Address</span>
          <input
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </label>
        <label className="wide">
          <span>About</span>
          <textarea
            value={form.about}
            onChange={(e) => setForm({ ...form, about: e.target.value })}
          />
        </label>
        <label className="wide">
          <span>Biography</span>
          <textarea
            value={form.biography}
            onChange={(e) => setForm({ ...form, biography: e.target.value })}
          />
        </label>
        <label>
          <span>Languages</span>
          <input
            value={form.languages}
            placeholder="English, Hindi"
            onChange={(e) => setForm({ ...form, languages: e.target.value })}
          />
        </label>
        <label>
          <span>Hospital / Clinic</span>
          <input
            value={form.clinicInfo.name || ""}
            onChange={(e) =>
              setForm({
                ...form,
                clinicInfo: { ...form.clinicInfo, name: e.target.value },
              })
            }
          />
        </label>
        <label className="wide">
          <span>Hospital / Clinic Address</span>
          <input
            value={form.clinicInfo.address || ""}
            onChange={(e) =>
              setForm({
                ...form,
                clinicInfo: { ...form.clinicInfo, address: e.target.value },
              })
            }
          />
        </label>
        <button>Save Profile</button>
      </form>
    </Panel>
  );
}

function SettingsView({ doctor, doctorId }) {
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [settings, setSettings] = useState({
    appointmentAlerts: true,
    cancellationAlerts: true,
    rescheduleAlerts: true,
    completionAlerts: true,
    securityAlerts: true,
    ...(doctor.notificationSettings || {}),
  });
  const changePassword = async (event) => {
    event.preventDefault();
    if (
      !passwords.currentPassword ||
      !passwords.newPassword ||
      !passwords.confirmPassword
    )
      return toast.error("Please fill all password fields");
    try {
      await api.patch(
        `/api/v1/doctor/panel/${doctorId}/change-password`,
        passwords,
      );
      toast.success("Password changed");
      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      toast.error(err.response?.data?.message || "Password change failed");
    }
  };
  const saveSettings = async () => {
    try {
      await api.patch(
        `/api/v1/doctor/panel/${doctorId}/notification-settings`,
        settings,
      );
      toast.success("Notification settings saved");
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to save settings");
    }
  };
  return (
    <section className="dp-grid two">
      <Panel title="Change Password">
        <form className="dp-form" onSubmit={changePassword}>
          <label>
            <span>Current Password</span>
            <input
              type="password"
              value={passwords.currentPassword}
              onChange={(e) =>
                setPasswords({ ...passwords, currentPassword: e.target.value })
              }
            />
          </label>
          <label>
            <span>New Password</span>
            <input
              type="password"
              value={passwords.newPassword}
              onChange={(e) =>
                setPasswords({ ...passwords, newPassword: e.target.value })
              }
            />
          </label>
          <label>
            <span>Confirm Password</span>
            <input
              type="password"
              value={passwords.confirmPassword}
              onChange={(e) =>
                setPasswords({ ...passwords, confirmPassword: e.target.value })
              }
            />
          </label>
          <button>
            <FaLock /> Update Password
          </button>
        </form>
      </Panel>
      <Panel title="Notification & Security Settings">
        <div className="dp-form">
          {Object.entries(settings).map(([key, value]) => (
            <label key={key}>
              <span>{key.replace(/([A-Z])/g, " $1")}</span>
              <input
                type="checkbox"
                checked={value}
                onChange={(e) =>
                  setSettings({ ...settings, [key]: e.target.checked })
                }
              />
            </label>
          ))}
          <button type="button" onClick={saveSettings}>
            Save Notification Settings
          </button>
        </div>
      </Panel>
      <Panel title="Login History">
        <div className="dp-list">
          {(doctor.loginHistory || []).map((item) => (
            <article
              className="dp-simple-row"
              key={item._id || item.loggedInAt}
            >
              <strong>
                {new Date(item.loggedInAt).toLocaleString("en-IN")}
              </strong>
              <span>
                {item.status} | {item.ip || "IP unavailable"}
              </span>
            </article>
          ))}
          {!doctor.loginHistory?.length && (
            <EmptyState title="No login history" />
          )}
        </div>
      </Panel>
    </section>
  );
}

function MedicalForm({ form, setForm, onSubmit, saving }) {
  return (
    <form
      className="dp-form grid"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label>
        <span>Diagnosis</span>
        <input
          value={form.diagnosis}
          onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
        />
      </label>
      <label>
        <span>Follow-up Advice</span>
        <input
          value={form.followUpAdvice}
          onChange={(e) => setForm({ ...form, followUpAdvice: e.target.value })}
        />
      </label>
      <label className="wide">
        <span>Prescription</span>
        <textarea
          value={form.prescription}
          onChange={(e) => setForm({ ...form, prescription: e.target.value })}
        />
      </label>
      <label className="wide">
        <span>Medical Notes</span>
        <textarea
          value={form.medicalNotes}
          onChange={(e) => setForm({ ...form, medicalNotes: e.target.value })}
        />
      </label>
      <button disabled={saving}>Save Medical Record</button>
    </form>
  );
}

function ReportsList({ reports, appointmentId, onDelete }) {
  return (
    <div className="dp-report-list">
      <h3>Reports</h3>
      {reports?.length ? (
        reports.map((report) => (
          <div className="dp-report-row" key={report._id || report.url}>
            <a href={report.url} target="_blank" rel="noreferrer">
              Download {report.name}
            </a>
            {onDelete && report._id && (
              <button
                type="button"
                className="dp-danger"
                onClick={() => onDelete(appointmentId, report._id)}
              >
                Delete
              </button>
            )}
          </div>
        ))
      ) : (
        <p>No reports uploaded.</p>
      )}
    </div>
  );
}

function Info({ label, value }) {
  return (
    <article className="dp-info">
      <span>{label}</span>
      <strong>{value || "Not available"}</strong>
    </article>
  );
}

function Panel({ title, children }) {
  return (
    <section className="dp-panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
