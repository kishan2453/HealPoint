import React from "react";
import { Link } from "react-router";
import { FaBrain, FaChartLine, FaHeartbeat, FaMicrochip, FaProcedures, FaRobot, FaSatelliteDish, FaShieldAlt, FaUserMd } from "react-icons/fa";
import "./FuturePages.css";

const cards = [
  { icon: <FaHeartbeat />, label: "Patient Pulse", value: "98.7%", text: "Continuous care readiness across appointments, messages, and specialist availability." },
  { icon: <FaSatelliteDish />, label: "Hospital Signal", value: "Live", text: "Operational intelligence monitors patient movement, reviews, alerts, and doctor capacity." },
  { icon: <FaShieldAlt />, label: "Trust Layer", value: "Secure", text: "A protected digital care environment for patients, admins, doctors, and hospital data." },
];

const commandRows = [
  { icon: <FaProcedures />, title: "Patient Flow", value: "186 active", bar: "82%" },
  { icon: <FaUserMd />, title: "Doctor Capacity", value: "41 specialists", bar: "68%" },
  { icon: <FaChartLine />, title: "Care Velocity", value: "+24%", bar: "91%" },
];

const CareOS = () => {
  return (
    <main className="future-page">
      <div className="future-shell">
        <section className="future-hero">
          <div className="future-panel">
            <span className="future-kicker"><FaMicrochip /> CareOS Intelligence Center</span>
            <h1>The AI operating system for future-ready hospital care.</h1>
            <p>
              CareOS turns Anand Hospital into a cinematic command layer where patient experience,
              appointments, care signals, communication, and admin intelligence feel connected in real time.
            </p>
            <div className="future-cta-row">
              <Link className="btn future-btn" to="/doctors">Start Smart Booking</Link>
              <Link className="btn hero-secondary" to="/live-activity">View Live Signals</Link>
            </div>
          </div>
          <div className="future-panel careos-command">
            <div className="future-orb"><FaBrain /></div>
            <div className="future-feed">
              <div className="future-feed-row"><span className="feed-dot"><FaRobot /></span><div><strong>AI Care Kernel</strong><p>Predictive care routing active.</p></div><span className="live-pill">Online</span></div>
              <div className="future-feed-row"><span className="feed-dot"><FaHeartbeat /></span><div><strong>Patient Monitoring</strong><p>Smart readiness index stabilized.</p></div><span className="live-pill">Live</span></div>
            </div>
          </div>
        </section>

        <section className="careos-dashboard">
          <div className="careos-radar">
            <div className="radar-core"><FaMicrochip /></div>
            <span className="radar-ring ring-a" />
            <span className="radar-ring ring-b" />
            <span className="radar-sweep" />
          </div>
          <div className="careos-stack">
            {commandRows.map((row) => (
              <article className="careos-row" key={row.title}>
                <div className="feed-dot">{row.icon}</div>
                <div>
                  <span>{row.title}</span>
                  <strong>{row.value}</strong>
                  <i><b style={{ width: row.bar }} /></i>
                </div>
              </article>
            ))}
          </div>
          <div className="careos-floating">
            <span>System confidence</span>
            <strong>99.2%</strong>
            <p>CareOS synchronizing appointments, capacity, and trust signals.</p>
          </div>
        </section>

        <section className="future-grid">
          {cards.map((card) => (
            <article className="future-card" key={card.label}>
              {card.icon}
              <span>{card.label}</span>
              <strong>{card.value}</strong>
              <p>{card.text}</p>
            </article>
          ))}
        </section>

        <section className="future-section-heading">
          <span className="future-kicker"><FaBrain /> AI health cockpit</span>
          <h2>Floating intelligence panels built for high-trust medical operations.</h2>
          <p>Every surface is designed to make the hospital feel intelligent, responsive, and ready for modern digital care.</p>
        </section>
        <div className="future-grid">
          {["Smart diagnostics routing", "Doctor capacity forecast", "Emergency escalation radar"].map((item) => (
            <article className="future-card" key={item}>
              <FaMicrochip />
              <span>Hologram module</span>
              <strong>{item}</strong>
              <p>Premium visual intelligence that communicates speed, safety, and operational control.</p>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
};

export default CareOS;
