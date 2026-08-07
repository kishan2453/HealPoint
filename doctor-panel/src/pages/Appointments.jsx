import React, { useEffect, useState } from "react";
import api from "../services/api";
import { Link, useLocation } from "react-router-dom";

function useQuery() {
  return new URLSearchParams(useLocation().search);
}

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const query = useQuery();
  const filter = query.get("filter") || "";

  const fetchAppointments = async () => {
      setLoading(true);
      setError(null);
      try {
        const q = filter ? `?status=${filter}` : "";
        const res = await api.get(`/api/v1/doctor-panel/appointments${q}`);
        setAppointments(res.data.appointments || []);
      } catch (err) {
        setError(err.response?.data?.message || err.message);
      } finally {
        setLoading(false);
      }
    };

  useEffect(() => {
    fetchAppointments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const updateStatus = async (id, status) => {
      if (!window.confirm(`Confirm to set status to ${status}?`)) return;
      try {
        const body = { status };
        if (status === "rescheduled") {
          const toDate = prompt("Enter new date (YYYY-MM-DD):");
          const toTime = prompt("Enter new time (HH:MM):");
          if (!toDate || !toTime) return alert("Reschedule cancelled");
          body.toDate = toDate;
          body.toTime = toTime;
        }
        const res = await api.patch(`/api/v1/doctor-panel/appointment/${id}/status`, body);
        alert(res.data.message || "Updated");
        fetchAppointments();
      } catch (err) {
        alert(err.response?.data?.message || err.message);
      }
    };

  return (
    <div className="appointments-page">
      <h2>Appointments {filter ? `- ${filter}` : ""}</h2>
      {loading && <div>Loading...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && !appointments.length && <div>No appointments found</div>}
      <ul>
        {appointments.map((a) => (
          <li key={a._id} style={{ border: "1px solid #ddd", margin: 8, padding: 8 }}>
            <div>
              <strong>{a.userId?.name || "Patient"}</strong> - {a.slotDate} {a.slotTime}
            </div>
            <div>Status: {a.status}</div>
            <div>Amount: {a.amount || 0}</div>
            <div style={{ marginTop: 8 }}>
              <Link to={`/appointments/${a._id}`}>Details</Link>
              {" | "}
              {a.status !== "confirmed" && <button onClick={() => updateStatus(a._id, "confirmed")}>Accept</button>}
              {" "}
              {a.status !== "cancel" && <button onClick={() => updateStatus(a._id, "cancel")}>Reject</button>}
              {" "}
              <button onClick={() => updateStatus(a._id, "rescheduled")}>Reschedule</button>
              {" "}
              {a.status !== "completed" && <button onClick={() => updateStatus(a._id, "completed")}>Complete</button>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
