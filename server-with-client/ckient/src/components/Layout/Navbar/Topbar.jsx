import React from "react";
import { FaCalendarCheck, FaClock, FaEnvelope, FaPhoneAlt } from "react-icons/fa";

const Topbar = () => {
  return (
    <div className="topbar-container">
      <h6 className="topbar-highlight">
        <FaPhoneAlt /> Emergency: +91 98765 43210
      </h6>
      <h6>
        <FaClock /> OPD Hours: 10:00 AM - 10:00 PM
      </h6>
      <h6>
        <FaEnvelope /> support@healpoint.health
      </h6>
      <h6>
        <FaCalendarCheck /> Book trusted care online
      </h6>
    </div>
  );
};

export default Topbar;
