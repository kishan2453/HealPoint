import React, { useEffect, useState } from "react";
import api from "../services/api";
import { useParams } from "react-router-dom";

export default function AppointmentDetails() {
  const { id } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchAppointment = async () => {
    setLoading(true);
    setError(null);
    try {
      // Try doctor-panel appointment GET
      const res = await api.get(`/api/v1/doctor-panel/appointment/${id}`);
      setAppointment(res.data.appointment);
      // fetch patient details + history
      const pres = await api.get(`/api/v1/doctor-panel/appointment/${id}/patient`);
      setPatient(pres.data.patient);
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
      const res = await api.post(`/api/v1/doctor-panel/appointment/${id}/notes`, { medicalNotes });
      alert(res.data.message || "Saved");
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
        <strong>Diagnosis:</strong>
        <p>{appointment.diagnosis || "-"}</p>
      </div>
      <div>
        <strong>Prescription:</strong>
        <p>{appointment.prescription || "-"}</p>
      </div>

      <div style={{ marginTop: 12 }}>
        <button onClick={saveNotes}>Add / Edit Notes</button>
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
        <h3>Prescriptions</h3>
        {appointment.prescriptions?.length ? (
          <ul>
            {appointment.prescriptions.map((p) => (
              <li key={p._id}><a href={p.url} target="_blank" rel="noreferrer">{p.name}</a></li>
            ))}
          </ul>
        ) : (
          <div>No prescriptions</div>
        )}
      </div>
    </div>
  );
}
