import React from "react";

const Footer = () => {
  return (
    <footer className="footer-container">
      <div className="footer-inner">
        <h1>HealPoint</h1>
        <p>
          Providing trusted healthcare services with experienced doctors, smart
          appointment booking, and modern patient care solutions.
        </p>
        <div className="footer-divider" />
        <div className="footer-card-grid">
          <div className="footer-card">
            <h3>Location</h3>
            <p>Ahmedabad, Gujarat, India</p>
          </div>
          <div className="footer-card">
            <h3>Contact</h3>
            <p>+91 9876543210</p>
          </div>
          <div className="footer-card">
            <h3>Email</h3>
            <p>support@healpoint.health</p>
          </div>
        </div>
        <div className="footer-bottom">(c) 2026 HealPoint Platform. Designed by Kishan.</div>
      </div>
    </footer>
  );
};

export default Footer;
