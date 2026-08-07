import React, { useEffect, useState } from "react";
import api from "../services/api";
import { useParams } from "react-router-dom";

export default function AppointmentDetails() {
  const { id } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [patient, setPatient] = useState(null);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const stored = JSON.parse(localStorage.getItem("doctorApp") || "null");
  const doctorId = stored?.doctor?._id;

  const fetchAppointment = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/api/v1/doctor/panel/${doctorId}`);
      const found = (res.data.dashboard?.allAppointments || []).find((item) => item._id === id);
      if (!found) throw new Error("Appointment not found");
      setAppointment(found);
      setPatient(found.patient || found.userId);
      if (found.patient?._id || found.userId?._id) {
        try {
          const historyRes = await api.get(`/api/v1/doctor/panel/${doctorId}/patient/${found.patient?._id || found.userId?._id}/history`);
          setHistory(historyRes.data.history);
        } catch {
          setHistory(null);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointment();
    // eslint-disable-next-line
  }, [id]);

  const saveNotes = async () => {
    const medicalNotes = prompt("Enter notes:");
    if (medicalNotes === null) return;
    try {
      const res = await api.post(`/api/v1/doctor/panel/${doctorId}/appointment/${id}/prescription`, { medicalNotes });
      alert(res.data.message || "Saved");
      fetchAppointment();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const savePrescription = async () => {
    const prescription = prompt("Enter prescription:");
    if (prescription === null) return;
    const diagnosis = prompt("Enter diagnosis:") || appointment.diagnosis || "";
    const followUpAdvice = prompt("Follow-up advice:") || appointment.followUpAdvice || "";
    try {
      const res = await api.post(`/api/v1/doctor/panel/${doctorId}/appointment/${id}/prescription`, {
        diagnosis,
        prescription,
        followUpAdvice,
      });
      alert(res.data.message || "Prescription saved");
      fetchAppointment();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const uploadReports = async (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    if (!selectedFiles.length) return;
    const reports = await Promise.all(
      selectedFiles.map(
        (file) =>
          new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({
                name: file.name,
                url: reader.result,
                type: "doctor_report",
                filename: file.name,
                mimeType: file.type,
                size: file.size,
              });
            reader.onerror = reject;
            reader.readAsDataURL(file);
          })
      )
    );

    try {
      const res = await api.post(`/api/v1/doctor/panel/${doctorId}/appointment/${id}/prescription`, { reports });
      alert(res.data.message || "Reports uploaded");
      event.target.value = "";
      fetchAppointment();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!appointment) return <div>No appointment found</div>;

  return (
    <div>
      <h2>Appointment Details</h2>
      <div>
        <strong>Patient:</strong> {patient?.name || appointment.userId?.name}
      </div>
      <div>
        <strong>Date/Time:</strong> {appointment.slotDate} {appointment.slotTime}
      </div>
      <div>
        <strong>Status:</strong> {appointment.status}
      </div>
      <div>
        <strong>Amount:</strong> {appointment.amount}
      </div>
      <div>
        <strong>Payment:</strong> {appointment.paymentStatus || "cash_pending"} ({appointment.paymentMethod || "cash"})
      </div>
      <div>
        <strong>Diagnosis:</strong>
        <p>{appointment.diagnosis || "-"}</p>
      </div>
      <div>
        <strong>Prescription:</strong>
        <p>{appointment.prescription || "-"}</p>
      </div>

      <div style={{ marginTop: 12 }}>
        <button onClick={saveNotes}>Add / Edit Notes</button>
        {" "}
        <button onClick={savePrescription}>Upload Prescription</button>
        {" "}
        <label className="btn btn-light" style={{ display: "inline-flex", cursor: "pointer" }}>
          Upload Reports
          <input type="file" multiple accept="application/pdf,image/png,image/jpeg" onChange={uploadReports} style={{ display: "none" }} />
        </label>
      </div>

      <div style={{ marginTop: 12 }}>
        <h3>Medical Reports</h3>
        {appointment.medicalReports?.length ? (
          <ul>
            {appointment.medicalReports.map((r) => (
              <li key={r._id}><a href={r.url} target="_blank" rel="noreferrer">{r.name}</a> ({r.type})</li>
            ))}
          </ul>
        ) : (
          <div>No reports</div>
        )}
      </div>

      <div style={{ marginTop: 12 }}>
        <h3>Patient History</h3>
        {history?.appointments?.length ? (
          <ul>
            {history.appointments.map((item) => (
              <li key={item._id}>
                {item.slotDate} {item.slotTime} - {item.status} with {item.doctorId?.name || "Doctor"}
              </li>
            ))}
          </ul>
        ) : (
          <div>No previous patient history</div>
        )}
      </div>
    </div>
  );
}
