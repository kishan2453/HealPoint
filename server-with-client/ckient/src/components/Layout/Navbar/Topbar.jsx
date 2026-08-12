import React from "react";
import {
  FaCalendarCheck,
  FaClock,
  FaEnvelope,
  FaPhoneAlt,
} from "react-icons/fa";
import { useLanguage } from "../../../i18n";

const Topbar = () => {
  const { t } = useLanguage();
  return (
    <div className="topbar-container">
      <div className="topbar-inner">
        <span className="topbar-emergency">
          <FaPhoneAlt aria-hidden="true" />
          <span className="topbar-emergency-label">{t("Emergency:")}</span>
          <a className="topbar-emergency-number" href="tel:+919876543210">
            +91 98765 43210
          </a>
        </span>
        <span className="topbar-separator" aria-hidden="true" />
        <span className="topbar-item topbar-hours">
          <FaClock aria-hidden="true" /> {t("OPD Hours:")} 10:00 AM - 10:00 PM
        </span>
        <span className="topbar-item topbar-email">
          <FaEnvelope aria-hidden="true" /> support@healpoint.health
        </span>
        <span className="topbar-item topbar-tagline">
          <FaCalendarCheck aria-hidden="true" /> {t("Book trusted care online")}
        </span>
      </div>
    </div>
  );
};

export default Topbar;
