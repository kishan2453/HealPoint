import React from "react";
import { Link } from "react-router";
import { FaAtom, FaBrain, FaCalendarCheck, FaChartLine, FaDna, FaHeartbeat, FaMicrochip, FaSatelliteDish, FaStethoscope } from "react-icons/fa";
import "./FuturePages.css";

const labSignals = [
  { label: "Care pathways", value: "128", icon: <FaDna /> },
  { label: "Clinical readiness", value: "97%", icon: <FaHeartbeat /> },
  { label: "Signal latency", value: "0.8s", icon: <FaSatelliteDish /> },
];

const AIAssistantPage = () => {
  return (
    <main className="future-page">
      <div className="future-shell">
        <section className="future-hero">
          <div className="future-panel">
            <span className="future-kicker"><FaAtom /> Future Healthcare Lab</span>
            <h1>Medical intelligence designed like a living innovation studio.</h1>
            <p>
              A cinematic command environment for smart care pathways, patient readiness,
              operational experiments, and future-facing hospital intelligence.
            </p>
            <div className="future-cta-row">
              <Link className="btn future-btn" to="/doctors">Start Smart Booking</Link>
              <Link className="btn hero-secondary" to="/analytics-lab">Open Analytics Lab</Link>
            </div>
          </div>
          <div className="future-panel lab-reactor-panel">
            <div className="lab-reactor">
              <span /><span /><span />
              <FaMicrochip />
            </div>
            <div className="lab-signal-stack">
              {labSignals.map((signal) => (
                <div className="lab-signal" key={signal.label}>
                  {signal.icon}
                  <span>{signal.label}</span>
                  <strong>{signal.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="innovation-matrix">
          <div className="innovation-map">
            {["Intake", "Routing", "Capacity", "Follow-up", "Quality"].map((item, index) => (
              <span key={item} style={{ "--index": index }}>{item}</span>
            ))}
          </div>
          <div className="future-grid lab-grid">
            <article className="future-card"><FaBrain /><span>CareVision Studio</span><strong>Predictive journey design</strong><p>Prototype premium care flows that feel guided, fast, and deeply coordinated.</p></article>
            <article className="future-card"><FaChartLine /><span>Innovation model</span><strong>Demand simulation</strong><p>Model patient load, specialist capacity, and operational pressure before it arrives.</p></article>
            <article className="future-card"><FaCalendarCheck /><span>Smart experience</span><strong>Appointment orchestration</strong><p>Shape booking moments into a calm, high-trust digital care experience.</p></article>
          </div>
        </section>

        <section className="future-grid">
          <article className="future-card"><FaStethoscope /><span>Clinical layer</span><strong>Precision department routing</strong><p>Connect patient intent to the right specialist path with a premium operating feel.</p></article>
          <article className="future-card"><FaHeartbeat /><span>Experience layer</span><strong>Readiness scoring</strong><p>Track visit preparation, trust signals, and service momentum in one luminous surface.</p></article>
          <article className="future-card"><FaSatelliteDish /><span>Signal layer</span><strong>Live hospital intelligence</strong><p>Turn every appointment, message, and review into operational awareness.</p></article>
        </section>
      </div>
    </main>
  );
};

export default AIAssistantPage;
