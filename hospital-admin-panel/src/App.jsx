import React, { useEffect, useMemo, useState } from "react";
import "./PremiumWorkspace.css";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import {
  FaBell,
  FaCalendarAlt,
  FaChartLine,
  FaCheck,
  FaChevronLeft,
  FaChevronRight,
  FaClipboardList,
  FaEye,
  FaHospital,
  FaImages,
  FaLock,
  FaSearch,
  FaSignOutAlt,
  FaStethoscope,
  FaTimes,
  FaUserInjured,
  FaUserMd,
  FaPrint,
  FaFilePdf,
} from "react-icons/fa";
import api from "./services/api";
import { jsPDF } from "jspdf";
import HospitalLogin from "./pages/HospitalLogin";
import Doctors from "./pages/Doctors";

const session = () =>
  JSON.parse(localStorage.getItem("hospitalAdminApp") || "null");
const pageSize = 8;
const menu = [
  ["dashboard", "Dashboard", FaChartLine],
  ["appointments", "Appointments", FaClipboardList],
  ["doctors", "Doctors", FaUserMd],
  ["patients", "Patients", FaUserInjured],
  ["verification", "Doctor Verification", FaStethoscope],
  ["reviews", "Reviews", FaBell],
  ["reports", "Reports", FaClipboardList],
  ["gallery", "Gallery", FaImages],
  ["notifications", "Notifications", FaBell],
  ["earnings", "Earnings", FaChartLine],
  ["profile", "Hospital Profile", FaHospital],
  ["settings", "Settings", FaLock],
];

const dateValue = (value) => {
  const parts = String(value || "").match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  return parts
    ? new Date(Number(parts[3]), Number(parts[2]) - 1, Number(parts[1]))
    : null;
};
const inRange = (value, range) => {
  if (range === "all") return true;
  const date = dateValue(value);
  if (!date) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(today);
  if (range === "today") return date.getTime() === today.getTime();
  if (range === "tomorrow") {
    end.setDate(end.getDate() + 1);
    return date.getTime() === end.getTime();
  }
  end.setDate(end.getDate() + (range === "week" ? 7 : 30));
  return date >= today && date <= end;
};
const formatMoney = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const statusLabel = (value) => String(value || "pending").replace("_", " ");
const statusClass = (value) =>
  `status-badge ${String(value || "pending").toLowerCase()}`;
const toInputDate = (value) => {
  const date = dateValue(value);
  return date ? date.toISOString().slice(0, 10) : "";
};
const toSlotDate = (value) => {
  const [year, month, day] = String(value || "").split("-");
  return year ? `${day}-${month}-${year}` : "";
};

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

const openPrintWindow = (title, lines) => {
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

const appointmentReportLines = (list) => {
  const lines = [`Total appointments: ${(list || []).length}`];
  (list || []).forEach((item, index) => {
    lines.push(
      `\n#${index + 1}`,
      `Patient: ${item.userId?.name || "Patient"} | ${item.userId?.phone || ""}`,
      `Doctor: ${item.doctorId?.name ? `Dr. ${item.doctorId.name}` : "Doctor"} | ${item.doctorId?.speciality || ""}`,
      `Date/Time: ${item.slotDate || "—"} at ${item.slotTime || "—"} | Type: ${item.consultationType || "clinic"}`,
      `Status: ${statusLabel(item.status)} | Payment: ${item.paymentStatus || "pending"} | ${formatMoney(item.amount)}`,
      "------------------------------------------------",
    );
  });
  return lines;
};

const patientReportLines = (list) => {
  const lines = [`Total patients: ${(list || []).length}`];
  (list || []).forEach((patient, index) => {
    lines.push(
      `\n#${index + 1}`,
      `Name: ${patient.name || "Patient"} | ${patient.email || ""}`,
      `Phone: ${patient.phone || "—"} | Gender: ${patient.gender || "—"}`,
      `Registered: ${patient.createdAt
        ? new Date(patient.createdAt).toLocaleDateString("en-IN")
        : "—"}`,
      "------------------------------------------------",
    );
  });
  return lines;
};

const doctorReportLines = (list) => {
  const lines = [`Total doctors: ${(list || []).length}`];
  (list || []).forEach((doctor, index) => {
    lines.push(
      `\n#${index + 1}`,
      `Name: ${doctor.name} | ${doctor.email}`,
      `Phone: ${doctor.phone || "—"} | Speciality: ${doctor.speciality || doctor.department || "General care"}`,
      `Availability: ${doctor.available ? "Available" : "Unavailable"} | Verification: ${doctor.verificationStatus || "Pending"}`,
      "------------------------------------------------",
    );
  });
  return lines;
};

function Protected({ children }) {
  return session()?.token ? children : <Navigate to="/login" replace />;
}

function Pagination({ page, count, onChange }) {
  if (count <= 1) return null;
  return (
    <div className="pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <FaChevronLeft /> Previous
      </button>
      <span>
        Page {page} of {count}
      </span>
      <button
        type="button"
        disabled={page >= count}
        onClick={() => onChange(page + 1)}
      >
        Next <FaChevronRight />
      </button>
    </div>
  );
}

function DataTable({
  columns,
  rows,
  empty = "No records available for this hospital.",
}) {
  return rows.length ? (
    <div className="data-table">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  ) : (
    <div className="empty-state">
      <FaClipboardList />
      <strong>{empty}</strong>
      <span>Data remains securely limited to your assigned hospital.</span>
    </div>
  );
}

function Portal() {
  const navigate = useNavigate();
  const app = session();
  const [view, setView] = useState("dashboard");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [reschedule, setReschedule] = useState(null);
  const [busyId, setBusyId] = useState("");
  const [logoutOpen, setLogoutOpen] = useState(false);

  const confirmLogout = () => {
    localStorage.removeItem("hospitalAdminApp");
    sessionStorage.removeItem("hospitalAdminApp");
    setLogoutOpen(false);
    navigate("/login", { replace: true });
  };

  const load = async () => {
    setLoading(true);
    try {
      const response = await api.get("/api/v1/hospital-admin/dashboard");
      setData(response.data);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to load your hospital workspace",
      );
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    setPage(1);
  }, [view, range, search]);

  const appointments = useMemo(
    () =>
      (data?.appointments || []).filter((item) => {
        const text =
          `${item.userId?.name || ""} ${item.doctorId?.name || ""} ${item.slotDate || ""} ${item.status || ""}`.toLowerCase();
        return (
          inRange(item.slotDate, range) && text.includes(search.toLowerCase())
        );
      }),
    [data, range, search],
  );
  const visibleAppointments = useMemo(
    () => appointments.slice((page - 1) * pageSize, page * pageSize),
    [appointments, page],
  );

  const changeAppointment = async (appointment, status) => {
    setBusyId(appointment._id);
    try {
      await api.patch(`/api/v1/appointment/update-status/${appointment._id}`, {
        appoinmtentStatus: status,
        reason: `Updated by ${app?.admin?.name || "Hospital Admin"}`,
      });
      toast.success(`Appointment ${statusLabel(status)}`);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Appointment update failed");
    } finally {
      setBusyId("");
    }
  };
  const submitReschedule = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusyId(reschedule._id);
    try {
      await api.patch(`/api/v1/appointment/reschedule/${reschedule._id}`, {
        slotDate: toSlotDate(form.get("date")),
        slotTime: form.get("time"),
        reason: form.get("reason") || "Rescheduled by Hospital Admin",
      });
      toast.success("Appointment rescheduled");
      setReschedule(null);
      await load();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to reschedule appointment",
      );
    } finally {
      setBusyId("");
    }
  };
  const updateDoctor = async (doctor, payload, message) => {
    setBusyId(doctor._id);
    try {
      await api.patch(
        `/api/v1/doctor/${payload.status ? "update-verification-status" : "update-status"}/${doctor._id}`,
        payload,
      );
      toast.success(message);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Doctor update failed");
    } finally {
      setBusyId("");
    }
  };

  if (loading)
    return (
      <div className="portal-loading">
        <span /> Loading your secure hospital workspace…
      </div>
    );
  const hospital = data?.hospital || app?.hospital || {};
  const pageTitle = menu.find(([key]) => key === view)?.[1] || "Dashboard";
  return (
    <div className="hospital-shell">
      <aside className="hospital-sidebar">
        <div className="hospital-brand">
          {hospital.logo ? (
            <img
              src={hospital.logo}
              alt={`${hospital.name} logo`}
              className="hospital-brand-logo"
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
          ) : (
            <span>
              <FaHospital />
            </span>
          )}
          <div>
            <strong>{hospital.name || "HealPoint"}</strong>
            <small>Hospital Admin</small>
          </div>
        </div>
        <nav aria-label="Hospital admin navigation">
          {menu.map(([key, label, Icon]) => (
            <button
              type="button"
              className={view === key ? "active" : ""}
              onClick={() => setView(key)}
              key={key}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <button
          type="button"
          className="logout"
          onClick={() => setLogoutOpen(true)}
        >
          <FaSignOutAlt />
          <span>Logout</span>
        </button>
      </aside>
      <main className="hospital-main">
        <header className="hospital-header">
          <div>
            <span
              className={
                hospital.isActive
                  ? "hospital-state active"
                  : "hospital-state suspended"
              }
            >
              {hospital.isActive ? "Active hospital" : "Suspended hospital"}
            </span>
            <h1>{pageTitle}</h1>
            <p>
              {hospital.name} · Welcome, {app?.admin?.name || "Hospital Admin"}
            </p>
          </div>
          <button className="refresh-button" type="button" onClick={load}>
            Refresh data
          </button>
        </header>
        {view === "dashboard" && <Dashboard data={data} setView={setView} />}
        {view === "appointments" && (
          <AppointmentsView
            appointments={visibleAppointments}
            total={appointments.length}
            range={range}
            setRange={setRange}
            search={search}
            setSearch={setSearch}
            page={page}
            setPage={setPage}
            selected={setSelected}
            reschedule={setReschedule}
            changeStatus={changeAppointment}
            busyId={busyId}
            reportData={appointments}
          />
        )}
        {view === "doctors" && <Doctors />}
        {view === "patients" && (
          <PatientsView patients={data?.patients || []} />
        )}
        {view === "verification" && (
          <VerificationView
            doctors={(data?.doctors || []).filter(
              (doctor) => doctor.verificationStatus !== "Verified",
            )}
            onUpdate={updateDoctor}
            busyId={busyId}
          />
        )}
        {view === "reviews" && <ReviewsView reviews={data?.reviews || []} />}
        {view === "reports" && (
          <ReportsView appointments={data?.appointments || []} />
        )}
        {view === "gallery" && (
          <GalleryView hospital={hospital} reload={load} />
        )}
        {view === "notifications" && (
          <NotificationsView notifications={data?.notifications || []} />
        )}
        {view === "earnings" && <EarningsView data={data} />}
        {view === "profile" && (
          <ProfileView hospital={hospital} reload={load} />
        )}
        {view === "settings" && (
          <SettingsView admin={app?.admin} hospital={hospital} />
        )}
      </main>
      {selected && (
        <AppointmentModal
          appointment={selected}
          onClose={() => setSelected(null)}
        />
      )}
      {reschedule && (
        <RescheduleModal
          appointment={reschedule}
          onClose={() => setReschedule(null)}
          onSubmit={submitReschedule}
          busy={busyId === reschedule._id}
        />
      )}
      {logoutOpen && (
        <div
          className="portal-logout-backdrop"
          role="presentation"
          onMouseDown={() => setLogoutOpen(false)}
        >
          <div
            className="portal-logout-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hospital-logout-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="portal-logout-icon">
              <FaSignOutAlt />
            </div>
            <h3 id="hospital-logout-title">Are you sure you want to logout?</h3>
            <p>Your Hospital Admin session will be closed securely.</p>
            <div className="portal-logout-actions">
              <button type="button" onClick={() => setLogoutOpen(false)}>
                Cancel
              </button>
              <button type="button" className="confirm" onClick={confirmLogout}>
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Dashboard({ data, setView }) {
  const totals = data?.dashboard?.totals || {};
  const cards = [
    ["Doctors", totals.doctors, "doctors"],
    ["Patients", totals.patients, "patients"],
    ["Today", totals.today, "appointments"],
    ["Pending", totals.pending, "appointments"],
    ["Completed", totals.completed, "appointments"],
    ["Revenue", formatMoney(totals.revenue), "earnings"],
  ];
  return (
    <>
      <section className="stat-grid">
        {cards.map(([label, value, target]) => (
          <button type="button" key={label} onClick={() => setView(target)}>
            <span>{label}</span>
            <strong>{value || 0}</strong>
            <small>View details →</small>
          </button>
        ))}
      </section>
      <section className="content-grid">
        <Panel title="Weekly appointments">
          <BarChart data={data?.dashboard?.weekly || []} />
        </Panel>
        <Panel title="Monthly revenue">
          <BarChart data={data?.dashboard?.monthly || []} money />
        </Panel>
        <Panel title="Recent appointments">
          <CompactAppointments
            appointments={(data?.appointments || []).slice(0, 5)}
          />
        </Panel>
        <Panel title="Recent notifications">
          <NotificationsView
            notifications={(data?.notifications || []).slice(0, 5)}
            compact
          />
        </Panel>
      </section>
    </>
  );
}
const Panel = ({ title, children, action }) => (
  <section className="panel">
    <div className="panel-heading">
      <h2>{title}</h2>
      {action}
    </div>
    {children}
  </section>
);
function BarChart({ data, money }) {
  const max = Math.max(...data.map((item) => item.value), 1);
  return (
    <div className="bar-chart">
      {data.map((item) => (
        <div key={item.label}>
          <span
            style={{ height: `${Math.max(8, (item.value / max) * 100)}%` }}
          />
          <strong>{money ? formatMoney(item.value) : item.value}</strong>
          <small>{item.label}</small>
        </div>
      ))}
    </div>
  );
}
function CompactAppointments({ appointments }) {
  return appointments.length ? (
    <div className="compact-list">
      {appointments.map((item) => (
        <div key={item._id}>
          <span>
            <strong>{item.userId?.name || "Patient"}</strong>
            <small>
              Dr. {item.doctorId?.name || "Doctor"} · {item.slotDate}{" "}
              {item.slotTime}
            </small>
          </span>
          <em className={statusClass(item.status)}>
            {statusLabel(item.status)}
          </em>
        </div>
      ))}
    </div>
  ) : (
    <div className="empty-state small">
      <strong>No recent appointments</strong>
    </div>
  );
}

function AppointmentFilters({ range, setRange, search, setSearch }) {
  return (
    <div className="table-toolbar">
      <div className="range-tabs">
        {[
          ["all", "All"],
          ["today", "Today"],
          ["tomorrow", "Tomorrow"],
          ["week", "This week"],
          ["month", "This month"],
        ].map(([value, label]) => (
          <button
            type="button"
            className={range === value ? "selected" : ""}
            onClick={() => setRange(value)}
            key={value}
          >
            {label}
          </button>
        ))}
      </div>
      <label className="search-field">
        <FaSearch />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search patient, doctor, date…"
        />
      </label>
    </div>
  );
}
function AppointmentsView({
  appointments,
  total,
  range,
  setRange,
  search,
  setSearch,
  page,
  setPage,
  selected,
  reschedule,
  changeStatus,
  busyId,
  reportData,
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const reportList = reportData || appointments;
  const reportTitle = "Appointments — HealPoint";
  return (
    <Panel
      title="Appointment management"
      action={<span className="record-count">{total} records</span>}
    >
      <div className="report-toolbar">
        <button
          type="button"
          className="report-btn"
          onClick={() => openPrintWindow(reportTitle, appointmentReportLines(reportList))}
        >
          <FaPrint /> Print
        </button>
        <button
          type="button"
          className="report-btn"
          onClick={() =>
            buildPdf(reportTitle, appointmentReportLines(reportList), `appointments-${Date.now()}.pdf`)
          }
        >
          <FaFilePdf /> Download PDF
        </button>
      </div>
      <AppointmentFilters {...{ range, setRange, search, setSearch }} />
      <DataTable
        columns={[
          "Patient",
          "Doctor",
          "Date & time",
          "Status",
          "Amount",
          "Actions",
        ]}
        rows={appointments.map((item) => (
          <tr key={item._id}>
            <td>
              <strong>{item.userId?.name || "Patient"}</strong>
              <small>{item.userId?.phone || item.userId?.email || ""}</small>
            </td>
            <td>
              Dr. {item.doctorId?.name || "Doctor"}
              <small>{item.doctorId?.speciality || ""}</small>
            </td>
            <td>
              {item.slotDate}
              <small>{item.slotTime}</small>
            </td>
            <td>
              <span className={statusClass(item.status)}>
                {statusLabel(item.status)}
              </span>
            </td>
            <td>{formatMoney(item.amount)}</td>
            <td>
              <div className="row-actions">
                <button
                  type="button"
                  onClick={() => selected(item)}
                  aria-label="View appointment"
                >
                  <FaEye />
                </button>
                {["pending", "rescheduled"].includes(item.status) && (
                  <button
                    type="button"
                    disabled={busyId === item._id}
                    className="accept"
                    onClick={() => changeStatus(item, "confirmed")}
                    title="Confirm"
                  >
                    <FaCheck />
                  </button>
                )}
                {!["completed", "cancel", "missed"].includes(item.status) && (
                  <button
                    type="button"
                    disabled={busyId === item._id}
                    onClick={() => reschedule(item)}
                    title="Reschedule"
                  >
                    <FaCalendarAlt />
                  </button>
                )}
                {!["completed", "cancel", "missed"].includes(item.status) && (
                  <button
                    type="button"
                    disabled={busyId === item._id}
                    className="reject"
                    onClick={() => changeStatus(item, "cancel")}
                    title="Cancel"
                  >
                    <FaTimes />
                  </button>
                )}
              </div>
            </td>
          </tr>
        ))}
      />{" "}
      <Pagination page={page} count={pageCount} onChange={setPage} />
    </Panel>
  );
}
function DoctorsView({ doctors, onUpdate, busyId }) {
  return (
    <Panel title="Doctors">
      <div className="report-toolbar">
        <button
          type="button"
          className="report-btn"
          onClick={() => openPrintWindow("Doctors — HealPoint", doctorReportLines(doctors))}
        >
          <FaPrint /> Print
        </button>
        <button
          type="button"
          className="report-btn"
          onClick={() =>
            buildPdf("Doctors — HealPoint", doctorReportLines(doctors), `doctors-${Date.now()}.pdf`)
          }
        >
          <FaFilePdf /> Download PDF
        </button>
      </div>
      <DataTable
        columns={[
          "Doctor",
          "Speciality",
          "Contact",
          "Availability",
          "Verification",
          "Actions",
        ]}
        rows={doctors.map((doctor) => (
          <tr key={doctor._id}>
            <td>
              <strong>{doctor.name}</strong>
            </td>
            <td>{doctor.speciality || doctor.department || "General care"}</td>
            <td>
              <small>
                {doctor.email}
                <br />
                {doctor.phone || "—"}
              </small>
            </td>
            <td>
              <span
                className={
                  doctor.available
                    ? "status-badge confirmed"
                    : "status-badge cancel"
                }
              >
                {doctor.available ? "Available" : "Unavailable"}
              </span>
            </td>
            <td>
              <span className={statusClass(doctor.verificationStatus)}>
                {doctor.verificationStatus || "Pending"}
              </span>
            </td>
            <td>
              <div className="row-actions">
                <button
                  type="button"
                  disabled={busyId === doctor._id}
                  onClick={() =>
                    onUpdate(
                      doctor,
                      { available: !doctor.available },
                      `Doctor marked ${doctor.available ? "unavailable" : "available"}`,
                    )
                  }
                >
                  {doctor.available ? "Pause" : "Enable"}
                </button>
              </div>
            </td>
          </tr>
        ))}
      />
    </Panel>
  );
}
function PatientsView({ patients }) {
  return (
    <Panel title="Patients">
      <div className="report-toolbar">
        <button
          type="button"
          className="report-btn"
          onClick={() => openPrintWindow("Patients — HealPoint", patientReportLines(patients))}
        >
          <FaPrint /> Print
        </button>
        <button
          type="button"
          className="report-btn"
          onClick={() =>
            buildPdf("Patients — HealPoint", patientReportLines(patients), `patients-${Date.now()}.pdf`)
          }
        >
          <FaFilePdf /> Download PDF
        </button>
      </div>
      <DataTable
        columns={["Patient", "Contact", "Gender", "Joined"]}
        rows={patients.map((patient) => (
          <tr key={patient._id}>
            <td>
              <strong>{patient.name}</strong>
            </td>
            <td>
              <small>
                {patient.email}
                <br />
                {patient.phone || "—"}
              </small>
            </td>
            <td>{patient.gender || "—"}</td>
            <td>
              {patient.createdAt
                ? new Date(patient.createdAt).toLocaleDateString("en-IN")
                : "—"}
            </td>
          </tr>
        ))}
      />
    </Panel>
  );
}
function VerificationView({ doctors, onUpdate, busyId }) {
  return (
    <Panel title="Doctor verification">
      <DataTable
        columns={["Doctor", "Speciality", "Current status", "Review action"]}
        rows={doctors.map((doctor) => (
          <tr key={doctor._id}>
            <td>
              <strong>{doctor.name}</strong>
              <small>{doctor.email}</small>
            </td>
            <td>{doctor.speciality || doctor.department || "—"}</td>
            <td>
              <span className={statusClass(doctor.verificationStatus)}>
                {doctor.verificationStatus || "Pending"}
              </span>
            </td>
            <td>
              <div className="row-actions">
                <button
                  type="button"
                  className="accept"
                  disabled={busyId === doctor._id}
                  onClick={() =>
                    onUpdate(
                      doctor,
                      {
                        status: "Verified",
                        note: "Verified by assigned Hospital Admin",
                      },
                      "Doctor verified",
                    )
                  }
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="reject"
                  disabled={busyId === doctor._id}
                  onClick={() =>
                    onUpdate(
                      doctor,
                      {
                        status: "Rejected",
                        note: "Rejected by assigned Hospital Admin",
                      },
                      "Doctor rejected",
                    )
                  }
                >
                  Reject
                </button>
              </div>
            </td>
          </tr>
        ))}
        empty="No doctors are awaiting verification."
      />
    </Panel>
  );
}
function ReviewsView({ reviews }) {
  return (
    <Panel title="Hospital reviews">
      <DataTable
        columns={["Patient", "Doctor", "Rating", "Comment"]}
        rows={reviews.map((review) => (
          <tr key={review._id}>
            <td>{review.patientId?.name || review.name || "Patient"}</td>
            <td>Dr. {review.doctorId?.name || "Doctor"}</td>
            <td>
              <strong>{review.rating || 0}/5</strong>
            </td>
            <td>{review.comment || review.review || "—"}</td>
          </tr>
        ))}
        empty="No reviews for this hospital yet."
      />
    </Panel>
  );
}
function ReportsView({ appointments }) {
  const reports = appointments.flatMap((appointment) =>
    (appointment.medicalReports || []).map((report) => ({
      ...report,
      patient: appointment.userId?.name || "Patient",
      doctor: appointment.doctorId?.name || "Doctor",
    })),
  );
  return (
    <Panel title="Medical reports">
      <DataTable
        columns={["Patient", "Doctor", "Report", "File"]}
        rows={reports.map((report, index) => (
          <tr key={report._id || index}>
            <td>{report.patient}</td>
            <td>Dr. {report.doctor}</td>
            <td>{report.name || report.title || "Medical report"}</td>
            <td>
              {report.url ? (
                <a
                  className="file-link"
                  href={report.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open file
                </a>
              ) : (
                "Not attached"
              )}
            </td>
          </tr>
        ))}
        empty="No medical reports have been shared with this hospital."
      />
    </Panel>
  );
}
function NotificationsView({ notifications, compact }) {
  const content = notifications.length ? (
    <div className="notification-list">
      {notifications.map((item) => (
        <article key={item._id}>
          <span className={`priority ${item.priority || "normal"}`}>
            <FaBell />
          </span>
          <div>
            <strong>{item.title}</strong>
            <p>{item.message}</p>
            <small>
              {item.createdAt
                ? new Date(item.createdAt).toLocaleString("en-IN")
                : "Just now"}
            </small>
          </div>
          {!item.isRead && <i />}
        </article>
      ))}
    </div>
  ) : (
    <div className="empty-state small">
      <FaBell />
      <strong>No hospital notifications yet.</strong>
    </div>
  );
  return compact ? content : <Panel title="Notifications">{content}</Panel>;
}
function EarningsView({ data }) {
  return (
    <>
      <section className="earnings-hero">
        <span>Paid and completed hospital appointments</span>
        <strong>{formatMoney(data?.dashboard?.totals?.revenue)}</strong>
        <p>
          Revenue is calculated only from this hospital’s authorized appointment
          records.
        </p>
      </section>
      <Panel title="Monthly revenue">
        <BarChart data={data?.dashboard?.monthly || []} money />
      </Panel>
    </>
  );
}
function ProfileView({ hospital, reload }) {
  const [form, setForm] = useState(() => ({
    name: hospital.name || "",
    about: hospital.about || "",
    opdTimings: hospital.opdTimings || "",
    logo: hospital.logo || "",
    address: hospital.location?.address || "",
    city: hospital.location?.city || "",
    state: hospital.location?.state || "",
    pincode: hospital.location?.pincode || "",
    mapsUrl: hospital.location?.mapsUrl || "",
    email: hospital.contact?.email || "",
    reception: hospital.contact?.reception || "",
    emergency: hospital.contact?.emergency || "",
    website: hospital.contact?.website || "",
  }));
  const save = async (event) => {
    event.preventDefault();
    try {
      await api.patch("/api/v1/hospital-admin/profile", {
        name: form.name,
        about: form.about,
        opdTimings: form.opdTimings,
        logo: form.logo,
        location: {
          ...hospital.location,
          address: form.address,
          city: form.city,
          state: form.state,
          pincode: form.pincode,
          mapsUrl: form.mapsUrl,
        },
        contact: {
          ...hospital.contact,
          email: form.email,
          reception: form.reception,
          emergency: form.emergency,
          website: form.website,
        },
      });
      toast.success("Hospital profile updated");
      reload();
    } catch (error) {
      toast.error(error.response?.data?.message || "Profile update failed");
    }
  };
  return (
    <Panel title="Hospital profile">
      <div className="profile-logo-preview">
        {hospital.logo ? (
          <img src={hospital.logo} alt={`${hospital.name} logo`} />
        ) : (
          <FaHospital />
        )}
      </div>
      <form className="profile-form" onSubmit={save}>
        {Object.entries(form).map(([key, value]) => (
          <label key={key}>
            {key.replace(/([A-Z])/g, " $1")}
            <input
              value={value}
              onChange={(event) =>
                setForm({ ...form, [key]: event.target.value })
              }
            />
          </label>
        ))}
        <button type="submit">Save hospital profile</button>
      </form>
    </Panel>
  );
}
function GalleryView({ hospital, reload }) {
  const [url, setUrl] = useState("");
  const images = hospital.gallery || hospital.hospitalImages || [];
  const save = async (next) => {
    try {
      await api.patch("/api/v1/hospital-admin/profile", {
        gallery: next,
        hospitalImages: next,
      });
      toast.success("Hospital gallery updated");
      reload();
    } catch (error) {
      toast.error(error.response?.data?.message || "Gallery update failed");
    }
  };
  return (
    <Panel title="Hospital gallery">
      <form
        className="gallery-add"
        onSubmit={(event) => {
          event.preventDefault();
          if (!url.trim()) return;
          save([...images, url.trim()]);
          setUrl("");
        }}
      >
        <input
          type="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="Paste a secure image URL"
        />
        <button type="submit">Add image</button>
      </form>
      {images.length ? (
        <div className="gallery-grid">
          {images.map((image, index) => (
            <figure key={`${image}-${index}`}>
              <img src={image} alt={`Hospital gallery ${index + 1}`} />
              <button
                type="button"
                onClick={() =>
                  save(images.filter((_, itemIndex) => itemIndex !== index))
                }
              >
                Remove
              </button>
            </figure>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <FaImages />
          <strong>No gallery images yet</strong>
          <span>
            Add an approved hospital image URL to display it in this hospital
            workspace.
          </span>
        </div>
      )}
    </Panel>
  );
}
function SettingsView({ admin, hospital }) {
  return (
    <Panel title="Workspace settings">
      <div className="settings-summary">
        <div>
          <span>Signed in as</span>
          <strong>{admin?.name || "Hospital Admin"}</strong>
          <small>{admin?.email || ""}</small>
        </div>
        <div>
          <span>Assigned hospital</span>
          <strong>{hospital.name}</strong>
          <small>All operational data is isolated to this hospital.</small>
        </div>
        <div>
          <span>Access policy</span>
          <strong>Hospital-scoped</strong>
          <small>
            Private patient and appointment records are never shared with other
            hospitals.
          </small>
        </div>
      </div>
    </Panel>
  );
}
function AppointmentModal({ appointment, onClose }) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="detail-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button type="button" className="modal-close" onClick={onClose}>
          <FaTimes />
        </button>
        <div className="report-toolbar">
          <button
            type="button"
            className="report-btn"
            onClick={() =>
              openPrintWindow(
                `Appointment — ${appointment.userId?.name || "Patient"}`,
                appointmentReportLines([appointment]),
              )
            }
          >
            <FaPrint /> Print
          </button>
          <button
            type="button"
            className="report-btn"
            onClick={() =>
              buildPdf(
                `Appointment — ${appointment.userId?.name || "Patient"}`,
                appointmentReportLines([appointment]),
                `appointment-${appointment._id}.pdf`,
              )
            }
          >
            <FaFilePdf /> Download PDF
          </button>
        </div>
        <span className={statusClass(appointment.status)}>
          {statusLabel(appointment.status)}
        </span>
        <h2>Appointment details</h2>
        <div className="detail-grid">
          <div>
            <small>Patient</small>
            <strong>{appointment.userId?.name || "Patient"}</strong>
            <span>
              {appointment.userId?.email || ""}
              <br />
              {appointment.userId?.phone || ""}
            </span>
          </div>
          <div>
            <small>Doctor</small>
            <strong>Dr. {appointment.doctorId?.name || "Doctor"}</strong>
            <span>{appointment.doctorId?.speciality || ""}</span>
          </div>
          <div>
            <small>Schedule</small>
            <strong>
              {appointment.slotDate} · {appointment.slotTime}
            </strong>
            <span>{appointment.appointmentType || "Clinic appointment"}</span>
          </div>
          <div>
            <small>Payment</small>
            <strong>{formatMoney(appointment.amount)}</strong>
            <span>{appointment.paymentStatus || "Pending"}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
function RescheduleModal({ appointment, onClose, onSubmit, busy }) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form
        className="detail-modal reschedule-form"
        onSubmit={onSubmit}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button type="button" className="modal-close" onClick={onClose}>
          <FaTimes />
        </button>
        <h2>Reschedule appointment</h2>
        <p>
          {appointment.userId?.name || "Patient"} with Dr.{" "}
          {appointment.doctorId?.name || "Doctor"}
        </p>
        <label>
          New date
          <input
            required
            type="date"
            name="date"
            defaultValue={toInputDate(appointment.slotDate)}
          />
        </label>
        <label>
          New time
          <input required type="time" name="time" />
        </label>
        <label>
          Reason
          <input name="reason" placeholder="Optional reason for the patient" />
        </label>
        <button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Confirm reschedule"}
        </button>
      </form>
    </div>
  );
}

export default function App() {
  return (
    <>
      <ToastContainer position="top-right" />
      <Routes>
        <Route path="/login" element={<HospitalLogin />} />
        <Route
          path="/*"
          element={
            <Protected>
              <Portal />
            </Protected>
          }
        />
      </Routes>
    </>
  );
}
