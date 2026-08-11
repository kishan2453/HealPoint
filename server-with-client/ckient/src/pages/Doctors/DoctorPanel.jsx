import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import API from "../../Api/API";
import toast from "../../utils/notify";
import { getDoctorPortrait } from "../../utils/doctorPortrait";
import { imageSrc } from "../../utils/imageSrc";
import "./DoctorPanel.css";
import {
  FaBell,
  FaCalendarAlt,
  FaCalendarCheck,
  FaCertificate,
  FaCheck,
  FaClock,
  FaDownload,
  FaHospital,
  FaLock,
  FaNotesMedical,
  FaPrescription,
  FaRupeeSign,
  FaStar,
  FaTimes,
  FaUpload,
  FaUser,
  FaUserMd,
} from "react-icons/fa";

const tabs = [
  "Dashboard",
  "Appointments",
  "Patients",
  "Availability",
  "Earnings",
  "Messages",
  "Reviews",
  "Profile",
];

const statusConfig = {
  pending: { label: "Pending", icon: <FaClock /> },
  confirmed: { label: "Accepted", icon: <FaCheck /> },
  rescheduled: { label: "Rescheduled", icon: <FaCalendarAlt /> },
  completed: { label: "Completed", icon: <FaCalendarCheck /> },
  cancel: { label: "Cancelled", icon: <FaTimes /> },
};

const emptyForm = {
  slotDate: "",
  slotTime: "",
  reason: "",
  diagnosis: "",
  prescription: "",
  medicalNotes: "",
  followUpAdvice: "",
  reportName: "",
  reportUrl: "",
};

const DoctorPanel = () => {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const [panel, setPanel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [patientHistory, setPatientHistory] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [availability, setAvailability] = useState({
    available: true,
    availabilitySchedule: "",
    slotDurationMinutes: 30,
    leaveDates: "",
  });
  const [profile, setProfile] = useState({
    phone: "",
    address: "",
    about: "",
    clinicName: "",
    clinicAddress: "",
    certificateName: "",
    certificateUrl: "",
  });

  const fetchPanel = async () => {
    try {
      const res = await API.get(`/doctor/panel/${doctorId}`);
      setPanel(res.data);
      const doctor = res.data?.doctor || {};
      setAvailability({
        available: Boolean(doctor.available),
        availabilitySchedule: doctor.availabilitySchedule || "",
        slotDurationMinutes: doctor.slotDurationMinutes || 30,
        leaveDates: (doctor.leaveDates || []).join(", "),
      });
      setProfile({
        phone: doctor.phone || "",
        address: doctor.address || "",
        about: doctor.about || "",
        clinicName: doctor.clinicInfo?.name || doctor.hospitalName || "",
        clinicAddress: doctor.clinicInfo?.address || doctor.address || "",
        certificateName: "",
        certificateUrl: "",
      });
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Unable to load doctor panel",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPanel();
  }, [doctorId]);

  const doctor = panel?.doctor;
  const dashboard = panel?.dashboard || {};
  const allAppointments = dashboard.allAppointments || [];
  const currentAppointment = selectedAppointment || allAppointments[0];

  const uniquePatients = useMemo(() => {
    const map = new Map();
    allAppointments.forEach((appointment) => {
      const patient = appointment.patient;
      if (patient?._id && !map.has(patient._id)) {
        map.set(patient._id, {
          ...patient,
          lastAppointment: appointment.slotDate,
          appointmentCount: allAppointments.filter(
            (item) => item.patient?._id === patient._id,
          ).length,
        });
      }
    });
    return Array.from(map.values());
  }, [allAppointments]);

  const updateStatus = async (appointment, status) => {
    try {
      await API.patch(
        `/doctor/panel/${doctorId}/appointment/${appointment._id}/status`,
        {
          status,
          reason: form.reason,
        },
      );
      toast.success("Appointment updated");
      setForm(emptyForm);
      fetchPanel();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Action failed");
    }
  };

  const reschedule = async () => {
    if (!currentAppointment) return;
    try {
      await API.patch(
        `/doctor/panel/${doctorId}/appointment/${currentAppointment._id}/reschedule`,
        {
          slotDate: form.slotDate,
          slotTime: form.slotTime,
          reason: form.reason,
        },
      );
      toast.success("Appointment rescheduled");
      setForm(emptyForm);
      fetchPanel();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Reschedule failed");
    }
  };

  const savePrescription = async () => {
    if (!currentAppointment) return;
    try {
      const reports =
        form.reportName && form.reportUrl
          ? [
              {
                name: form.reportName,
                url: form.reportUrl,
                type: "doctor_report",
              },
            ]
          : [];
      await API.post(
        `/doctor/panel/${doctorId}/appointment/${currentAppointment._id}/prescription`,
        {
          diagnosis: form.diagnosis,
          prescription: form.prescription,
          medicalNotes: form.medicalNotes,
          followUpAdvice: form.followUpAdvice,
          reports,
        },
      );
      toast.success("Prescription saved");
      setForm(emptyForm);
      fetchPanel();
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Unable to save prescription",
      );
    }
  };

  const loadPatientHistory = async (patientId) => {
    try {
      const res = await API.get(
        `/doctor/panel/${doctorId}/patient/${patientId}/history`,
      );
      setPatientHistory(res.data?.history);
      setActiveTab("Patients");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Unable to load patient history",
      );
    }
  };

  const saveAvailability = async () => {
    try {
      await API.patch(`/doctor/panel/${doctorId}/availability`, {
        available: availability.available,
        availabilitySchedule: availability.availabilitySchedule,
        slotDurationMinutes: availability.slotDurationMinutes,
        leaveDates: availability.leaveDates
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      });
      toast.success("Availability updated");
      fetchPanel();
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Availability update failed",
      );
    }
  };

  const saveProfile = async () => {
    try {
      const certificates =
        profile.certificateName && profile.certificateUrl
          ? [
              ...(doctor.certificates || []),
              {
                name: profile.certificateName,
                fileUrl: profile.certificateUrl,
              },
            ]
          : doctor.certificates || [];
      await API.patch(`/doctor/panel/${doctorId}/profile`, {
        phone: profile.phone,
        address: profile.address,
        about: profile.about,
        clinicInfo: {
          name: profile.clinicName,
          address: profile.clinicAddress,
          phone: profile.phone,
        },
        certificates,
      });
      toast.success("Profile updated");
      fetchPanel();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Profile update failed");
    }
  };

  if (loading) {
    return (
      <div className="doctor-panel-loading">
        Loading doctor dashboard from MongoDB...
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="doctor-panel-loading">
        Doctor panel not found.
        <button type="button" onClick={() => navigate("/doctors")}>
          Choose doctor
        </button>
      </div>
    );
  }

  return (
    <div className="doctor-panel-page">
      <section className="doctor-panel-hero">
        <img
          src={imageSrc(
            doctor?.hdProfilePicture || doctor?.image,
            getDoctorPortrait(doctor),
          )}
          alt={doctor.name}
        />
        <div>
          <span>
            <FaUserMd /> Doctor Panel
          </span>
          <h1>{doctor.name}</h1>
          <p>
            {doctor.speciality} |{" "}
            {doctor.hospitalId?.name || doctor.hospitalName}
          </p>
          <div className="doctor-panel-meta">
            <strong>
              <FaStar /> {Number(doctor.rating || 4.8).toFixed(1)}
            </strong>
            <strong>
              <FaRupeeSign /> {doctor.fees}
            </strong>
            <strong>
              <FaHospital /> {doctor.department || "Department"}
            </strong>
          </div>
        </div>
        <button type="button" onClick={() => navigate("/")}>
          Logout
        </button>
      </section>

      <nav className="doctor-panel-tabs">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={activeTab === tab ? "active" : ""}
            type="button"
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </nav>

      {activeTab === "Dashboard" && (
        <>
          <section className="doctor-stat-grid">
            <article>
              <FaCalendarCheck />
              <span>Today</span>
              <strong>{dashboard.totals?.today || 0}</strong>
            </article>
            <article>
              <FaClock />
              <span>Upcoming</span>
              <strong>{dashboard.totals?.upcoming || 0}</strong>
            </article>
            <article>
              <FaNotesMedical />
              <span>Pending</span>
              <strong>{dashboard.totals?.pending || 0}</strong>
            </article>
            <article>
              <FaCheck />
              <span>Completed</span>
              <strong>{dashboard.totals?.completed || 0}</strong>
            </article>
            <article>
              <FaTimes />
              <span>Cancelled</span>
              <strong>{dashboard.totals?.cancelled || 0}</strong>
            </article>
            <article>
              <FaRupeeSign />
              <span>Earnings</span>
              <strong>Rs {dashboard.totals?.earnings || 0}</strong>
            </article>
          </section>
          <section className="doctor-panel-grid">
            <PanelList
              title="Today's Appointments"
              items={dashboard.todayAppointments}
              onSelect={setSelectedAppointment}
            />
            <PanelList
              title="Notifications"
              items={dashboard.notifications}
              renderItem={(item) => `${item.title} - ${item.message}`}
            />
          </section>
        </>
      )}

      {activeTab === "Appointments" && (
        <section className="doctor-panel-grid appointments-grid">
          <PanelList
            title="Pending Appointments"
            items={dashboard.pendingAppointments}
            onSelect={setSelectedAppointment}
          />
          <PanelList
            title="Upcoming Appointments"
            items={dashboard.upcomingAppointments}
            onSelect={setSelectedAppointment}
          />
          <PanelList
            title="Completed Appointments"
            items={dashboard.completedAppointments}
            onSelect={setSelectedAppointment}
          />
          <PanelList
            title="Cancelled Appointments"
            items={dashboard.cancelledAppointments}
            onSelect={setSelectedAppointment}
          />
          <article className="doctor-panel-card action-card">
            <h2>Appointment Actions</h2>
            <strong>
              {currentAppointment?.patient?.name || "Select appointment"}
            </strong>
            <p>
              {currentAppointment?.slotDate} at {currentAppointment?.slotTime}
            </p>
            <input
              placeholder="Reason or note"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
            />
            <div className="action-row">
              <button
                onClick={() => updateStatus(currentAppointment, "confirmed")}
                disabled={!currentAppointment}
              >
                Accept
              </button>
              <button
                onClick={() => updateStatus(currentAppointment, "cancel")}
                disabled={!currentAppointment}
              >
                Reject
              </button>
              <button
                onClick={() => updateStatus(currentAppointment, "completed")}
                disabled={!currentAppointment}
              >
                Complete
              </button>
            </div>
            <div className="inline-form">
              <input
                placeholder="DD-MM-YYYY"
                value={form.slotDate}
                onChange={(e) => setForm({ ...form, slotDate: e.target.value })}
              />
              <input
                placeholder="10:30 AM"
                value={form.slotTime}
                onChange={(e) => setForm({ ...form, slotTime: e.target.value })}
              />
              <button onClick={reschedule} disabled={!currentAppointment}>
                Reschedule
              </button>
            </div>
            <textarea
              placeholder="Diagnosis"
              value={form.diagnosis}
              onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
            />
            <textarea
              placeholder="Prescription"
              value={form.prescription}
              onChange={(e) =>
                setForm({ ...form, prescription: e.target.value })
              }
            />
            <textarea
              placeholder="Medical notes"
              value={form.medicalNotes}
              onChange={(e) =>
                setForm({ ...form, medicalNotes: e.target.value })
              }
            />
            <textarea
              placeholder="Follow-up advice"
              value={form.followUpAdvice}
              onChange={(e) =>
                setForm({ ...form, followUpAdvice: e.target.value })
              }
            />
            <div className="inline-form">
              <input
                placeholder="Report name"
                value={form.reportName}
                onChange={(e) =>
                  setForm({ ...form, reportName: e.target.value })
                }
              />
              <input
                placeholder="Report URL / data URL"
                value={form.reportUrl}
                onChange={(e) =>
                  setForm({ ...form, reportUrl: e.target.value })
                }
              />
            </div>
            <button onClick={savePrescription} disabled={!currentAppointment}>
              <FaPrescription /> Upload Prescription / Reports
            </button>
          </article>
        </section>
      )}

      {activeTab === "Patients" && (
        <section className="doctor-panel-grid">
          <article className="doctor-panel-card">
            <h2>Patient Details</h2>
            {uniquePatients.map((patient) => (
              <button
                className="patient-row"
                key={patient._id}
                type="button"
                onClick={() => loadPatientHistory(patient._id)}
              >
                <FaUser /> <span>{patient.name}</span>
                <small>{patient.appointmentCount} visits</small>
              </button>
            ))}
          </article>
          <article className="doctor-panel-card">
            <h2>Patient History</h2>
            {patientHistory ? (
              <>
                <strong>{patientHistory.patient?.name}</strong>
                <p>
                  {patientHistory.patient?.email} |{" "}
                  {patientHistory.patient?.phone}
                </p>
                <div className="history-list">
                  {patientHistory.appointments?.map((item) => (
                    <span key={item._id}>
                      {item.slotDate} - {item.doctorId?.name} - {item.status}
                    </span>
                  ))}
                </div>
                <h3>Previous Reports</h3>
                {patientHistory.previousReports?.map((report) => (
                  <a
                    key={`${report.appointmentId}-${report.name}`}
                    href={report.url}
                    download
                    target="_blank"
                    rel="noreferrer"
                  >
                    <FaDownload /> {report.name}
                  </a>
                ))}
              </>
            ) : (
              <p>Select a patient to view history and previous reports.</p>
            )}
          </article>
        </section>
      )}

      {activeTab === "Availability" && (
        <section className="doctor-panel-card wide-card">
          <h2>Manage Availability, Weekly Schedule, Time Slots, Holidays</h2>
          <label>
            <input
              type="checkbox"
              checked={availability.available}
              onChange={(e) =>
                setAvailability({
                  ...availability,
                  available: e.target.checked,
                })
              }
            />{" "}
            Available for appointments
          </label>
          <input
            value={availability.availabilitySchedule}
            onChange={(e) =>
              setAvailability({
                ...availability,
                availabilitySchedule: e.target.value,
              })
            }
            placeholder="Mon - Sat, 09:00 AM - 05:00 PM"
          />
          <input
            type="number"
            value={availability.slotDurationMinutes}
            onChange={(e) =>
              setAvailability({
                ...availability,
                slotDurationMinutes: e.target.value,
              })
            }
            placeholder="Slot duration minutes"
          />
          <input
            value={availability.leaveDates}
            onChange={(e) =>
              setAvailability({ ...availability, leaveDates: e.target.value })
            }
            placeholder="Blocked holidays: 10-08-2026, 15-08-2026"
          />
          <button onClick={saveAvailability}>
            <FaCalendarAlt /> Save Availability
          </button>
        </section>
      )}

      {activeTab === "Earnings" && (
        <section className="doctor-panel-card wide-card">
          <h2>Monthly Earnings</h2>
          <strong className="earnings-total">
            Rs {dashboard.earnings?.total || 0}
          </strong>
          <div className="earnings-bars">
            {(dashboard.earnings?.monthly || []).map((item) => (
              <span key={item.month}>
                <small>{item.month}</small>
                <strong>Rs {item.amount}</strong>
              </span>
            ))}
          </div>
        </section>
      )}

      {activeTab === "Messages" && (
        <PanelList
          title="Messages"
          items={dashboard.messages}
          renderItem={(item) => `${item.name}: ${item.message}`}
        />
      )}

      {activeTab === "Reviews" && (
        <PanelList
          title="Reviews"
          items={dashboard.reviews}
          renderItem={(item) =>
            `${item.rating} stars - ${item.name}: ${item.comment}`
          }
        />
      )}

      {activeTab === "Profile" && (
        <section className="doctor-panel-card wide-card">
          <h2>Update Profile, Certificates, Clinic / Hospital</h2>
          <input
            value={profile.phone}
            onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
            placeholder="Phone"
          />
          <input
            value={profile.address}
            onChange={(e) =>
              setProfile({ ...profile, address: e.target.value })
            }
            placeholder="Address"
          />
          <textarea
            value={profile.about}
            onChange={(e) => setProfile({ ...profile, about: e.target.value })}
            placeholder="About"
          />
          <input
            value={profile.clinicName}
            onChange={(e) =>
              setProfile({ ...profile, clinicName: e.target.value })
            }
            placeholder="Clinic / Hospital name"
          />
          <input
            value={profile.clinicAddress}
            onChange={(e) =>
              setProfile({ ...profile, clinicAddress: e.target.value })
            }
            placeholder="Clinic address"
          />
          <div className="inline-form">
            <input
              value={profile.certificateName}
              onChange={(e) =>
                setProfile({ ...profile, certificateName: e.target.value })
              }
              placeholder="Certificate name"
            />
            <input
              value={profile.certificateUrl}
              onChange={(e) =>
                setProfile({ ...profile, certificateUrl: e.target.value })
              }
              placeholder="Certificate file URL"
            />
          </div>
          <button onClick={saveProfile}>
            <FaUpload /> Save Profile
          </button>
          <div className="certificate-list">
            {(doctor.certificates || []).map((certificate) => (
              <a
                key={certificate._id || certificate.name}
                href={certificate.fileUrl}
                target="_blank"
                rel="noreferrer"
              >
                <FaCertificate /> {certificate.name}
              </a>
            ))}
          </div>
          <p className="password-note">
            <FaLock /> Change password requires a dedicated doctor login
            account. Existing admin/user password APIs remain unchanged.
          </p>
        </section>
      )}
    </div>
  );
};

const PanelList = ({ title, items = [], onSelect, renderItem }) => (
  <article className="doctor-panel-card">
    <h2>{title}</h2>
    <div className="panel-list">
      {items.length ? (
        items.map((item) => {
          const status = statusConfig[item.status] || {};
          return (
            <button
              key={item._id}
              type="button"
              onClick={() => onSelect?.(item)}
            >
              <span>{status.icon || <FaBell />}</span>
              <strong>
                {renderItem
                  ? renderItem(item)
                  : `${item.patient?.name || item.title || "Patient"} - ${item.slotDate || ""} ${item.slotTime || ""}`}
              </strong>
              {item.status && <small>{status.label || item.status}</small>}
            </button>
          );
        })
      ) : (
        <p>No records found.</p>
      )}
    </div>
  </article>
);

export default DoctorPanel;
