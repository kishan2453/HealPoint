import React, { useState } from "react";
import { FaBolt, FaChartArea, FaChartLine, FaHeartbeat, FaRupeeSign, FaSignal, FaUserMd, FaWaveSquare } from "react-icons/fa";
import "./FuturePages.css";

const filters = ["7D", "30D", "90D", "AI Forecast"];
const bars = [42, 78, 54, 88, 66, 94, 72, 86, 58, 98, 76, 90];
const insightRows = [
  { label: "Appointment conversion", value: "74%", trend: "+12.8" },
  { label: "Revenue velocity", value: "₹8.4L", trend: "+18.1" },
  { label: "Review sentiment", value: "96%", trend: "+7.4" },
  { label: "No-show reduction", value: "31%", trend: "-9.2" },
];

const AnalyticsLab = () => {
  const [active, setActive] = useState("AI Forecast");

  return (
    <main className="future-page">
      <div className="future-shell">
        <section className="future-hero">
          <div className="future-panel">
            <span className="future-kicker"><FaChartArea /> Medical Analytics Lab</span>
            <h1>Predictive intelligence for patient growth and hospital performance.</h1>
            <p>
              A billion-dollar dashboard inspired lab for forecasting revenue, patient flow,
              doctor performance, and smart hospital growth signals.
            </p>
            <div className="future-cta-row">
              {filters.map((filter) => (
                <button className={`btn ${active === filter ? "future-btn" : "hero-secondary"}`} onClick={() => setActive(filter)} key={filter}>
                  {filter}
                </button>
              ))}
            </div>
          </div>
          <div className="future-panel analytics-orbit-panel">
            <div className="future-orb"><FaChartLine /></div>
            <p className="live-pill">{active} model active</p>
            <div className="analytics-mini-grid">
              <span><FaBolt /> Fast signal</span>
              <span><FaSignal /> Live data</span>
              <span><FaWaveSquare /> Forecasting</span>
            </div>
          </div>
        </section>

        <section className="analytics-control-grid">
          <div className="future-lab-chart" aria-label="Animated medical analytics chart">
            {bars.map((height, index) => (
              <span key={index} style={{ height: `${height}%` }} />
            ))}
          </div>
          <div className="analytics-insight-panel">
            {insightRows.map((row) => (
              <article key={row.label}>
                <span>{row.label}</span>
                <strong>{row.value}</strong>
                <em>{row.trend}%</em>
              </article>
            ))}
          </div>
        </section>

        <section className="future-section-heading">
          <span className="future-kicker"><FaHeartbeat /> AI prediction cards</span>
          <h2>Healthcare metrics that feel intelligent before they are clicked.</h2>
        </section>

        <section className="future-grid">
          <article className="future-card"><FaRupeeSign /><span>Revenue forecast</span><strong>+18%</strong><p>Projected revenue growth from optimized booking and completed visits.</p></article>
          <article className="future-card"><FaHeartbeat /><span>Patient growth</span><strong>2.4x</strong><p>Patient engagement trend based on appointments, messages, and reviews.</p></article>
          <article className="future-card"><FaUserMd /><span>Doctor performance</span><strong>Elite</strong><p>Specialist utilization and availability signals for hospital operations.</p></article>
        </section>
      </div>
    </main>
  );
};

export default AnalyticsLab;
