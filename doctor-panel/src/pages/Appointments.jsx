import React, { useEffect, useState } from "react";
import api from "../services/api";
import { Link, useLocation, useNavigate } from "react-router-dom";

function useQuery() {
  return new URLSearchParams(useLocation().search);
}

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const query = useQuery();
  const filter = query.get("filter") || "";
  const stored = JSON.parse(localStorage.getItem("doctorApp") || "null");
  const doctorId = stored?.doctor?._id;
  const navigate = useNavigate();

  const fetchAppointments = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/api/v1/doctor/panel/${doctorId}`);
      const dashboard = res.data.dashboard || {};
      const source =
        filter === "today"
          ? dashboard.todayAppointments
          : filter === "upcoming"
            ? dashboard.upcomingAppointments
            : filter === "pending"
              ? dashboard.pendingAppointments
              : dashboard.allAppointments;
      setAppointments(source || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, doctorId]);

  const updateStatus = async (id, status, label = status) => {
    if (!window.confirm(`Confirm to ${label}?`)) return;
    try {
      if (status === "rescheduled") {
        const slotDate = prompt("Enter new date (DD-MM-YYYY):");
        const slotTime = prompt("Enter new time (HH:MM AM/PM):");
        if (!slotDate || !slotTime) return alert("Reschedule cancelled");
        const reason = prompt("Reason for reschedule:") || "";
        const res = await api.patch(
          `/api/v1/doctor/panel/${doctorId}/appointment/${id}/reschedule`,
          {
            slotDate,
            slotTime,
            reason,
          },
        );
        alert(res.data.message || "Updated");
        fetchAppointments();
        return;
      }
      const reason = ["cancel", "rejected"].includes(status)
        ? prompt("Reason:") || ""
        : "";
      const res = await api.patch(
        `/api/v1/doctor/panel/${doctorId}/appointment/${id}/status`,
        { status, reason },
      );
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
          <li
            key={a._id}
            style={{ border: "1px solid #ddd", margin: 8, padding: 8 }}
          >
            <div>
              <strong>{a.userId?.name || "Patient"}</strong> - {a.slotDate}{" "}
              {a.slotTime}
            </div>
            <div>Status: {a.status}</div>
            <div>Amount: {a.amount || 0}</div>
            <div style={{ marginTop: 8 }}>
              <Link to={`/appointments/${a._id}`}>Details</Link>
              {" | "}
              {a.userId?._id && (
                <button onClick={() => navigate(`/patients/${a.userId._id}`)}>
                  Patient Profile
                </button>
              )}{" "}
              {" | "}
              {a.status !== "confirmed" && (
                <button
                  onClick={() =>
                    updateStatus(a._id, "confirmed", "accept this appointment")
                  }
                >
                  Accept
                </button>
              )}{" "}
              {a.status !== "cancel" && (
                <button
                  onClick={() =>
                    updateStatus(a._id, "rejected", "reject this appointment")
                  }
                >
                  Reject
                </button>
              )}{" "}
              {a.status !== "cancel" && (
                <button
                  onClick={() =>
                    updateStatus(a._id, "cancel", "cancel this appointment")
                  }
                >
                  Cancel
                </button>
              )}{" "}
              <button
                onClick={() =>
                  updateStatus(
                    a._id,
                    "rescheduled",
                    "reschedule this appointment",
                  )
                }
              >
                Reschedule
              </button>{" "}
              {a.status !== "completed" && (
                <button
                  onClick={() =>
                    updateStatus(
                      a._id,
                      "completed",
                      "complete this appointment",
                    )
                  }
                >
                  Complete
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
