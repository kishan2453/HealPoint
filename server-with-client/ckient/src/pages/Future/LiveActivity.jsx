import React from "react";
import { FaBell, FaCalendarCheck, FaChartLine, FaExclamationTriangle, FaRobot, FaStar, FaUserPlus, FaUserMd } from "react-icons/fa";
import "./FuturePages.css";

const events = [
  { icon: <FaUserPlus />, title: "New patient registered", text: "A patient profile entered the smart care pipeline.", tag: "Now" },
  { icon: <FaCalendarCheck />, title: "Appointment booked", text: "AI matched the patient to the nearest specialist slot.", tag: "18s" },
  { icon: <FaUserMd />, title: "Doctor online", text: "Cardiology desk is available for priority consultations.", tag: "42s" },
  { icon: <FaStar />, title: "Review submitted", text: "Patient sentiment queued for admin quality approval.", tag: "01m" },
  { icon: <FaExclamationTriangle />, title: "Emergency alert", text: "Response signal elevated and reception team notified.", tag: "02m" },
  { icon: <FaChartLine />, title: "Revenue update", text: "Weekly earnings forecast improved by 11%.", tag: "03m" },
  { icon: <FaRobot />, title: "AI recommendation", text: "Prioritize follow-ups before evening appointment load.", tag: "Live" },
];

const LiveActivity = () => {
  return (
    <main className="future-page">
      <div className="future-shell">
        <section className="future-hero">
          <div className="future-panel">
            <span className="future-kicker"><FaBell /> Live Hospital Activity</span>
            <h1>A real-time command feed for intelligent hospital movement.</h1>
            <p>
              Watch Anand Hospital breathe through animated operational signals:
              patient registrations, appointments, doctors, reviews, emergency alerts, revenue, and AI recommendations.
            </p>
          </div>
          <div className="future-panel">
            <div className="future-orb"><FaBell /></div>
            <p className="live-pill">Activity stream refreshing</p>
          </div>
        </section>

        <section className="future-feed">
          {events.map((event) => (
            <article className="future-feed-row" key={event.title}>
              <span className="feed-dot">{event.icon}</span>
              <div>
                <strong>{event.title}</strong>
                <p>{event.text}</p>
              </div>
              <span className="live-pill">{event.tag}</span>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
};

export default LiveActivity;
