import React from "react";
import { Link } from "react-router";
import {
  FaAngleRight,
  FaEnvelope,
  FaHeartbeat,
  FaMapMarkerAlt,
  FaPhoneAlt,
} from "react-icons/fa";
import { useLanguage } from "../../../i18n";

const Footer = () => {
  const { t } = useLanguage();
  return (
    <footer className="footer-container">
      <div className="footer-inner">
        <div className="footer-brand">
          <span className="footer-brand-mark" aria-hidden="true">
            <FaHeartbeat />
          </span>
          <div>
            <h2 className="footer-brand-title">HealPoint</h2>
            <p className="footer-brand-tagline">
              {t(
                "Providing trusted healthcare services with experienced doctors, smart appointment booking, and modern patient care solutions.",
              )}
            </p>
          </div>
        </div>

        <div className="footer-divider" />

        <div className="footer-column-grid">
          <nav className="footer-column" aria-label={t("Quick Links")}>
            <h3>{t("Quick Links")}</h3>
            <ul>
              <li>
                <Link to="/">
                  <FaAngleRight aria-hidden="true" /> {t("Home")}
                </Link>
              </li>
              <li>
                <Link to="/hospitals">
                  <FaAngleRight aria-hidden="true" /> {t("Hospitals")}
                </Link>
              </li>
              <li>
                <Link to="/doctors">
                  <FaAngleRight aria-hidden="true" /> {t("Doctors")}
                </Link>
              </li>
              <li>
                <Link to="/about">
                  <FaAngleRight aria-hidden="true" /> {t("About")}
                </Link>
              </li>
              <li>
                <Link to="/reviews">
                  <FaAngleRight aria-hidden="true" /> {t("Reviews")}
                </Link>
              </li>
              <li>
                <Link to="/gallery">
                  <FaAngleRight aria-hidden="true" /> {t("Gallery")}
                </Link>
              </li>
            </ul>
          </nav>

          <nav className="footer-column" aria-label={t("For Patients")}>
            <h3>{t("For Patients")}</h3>
            <ul>
              <li>
                <Link to="/doctors">
                  <FaAngleRight aria-hidden="true" /> {t("Book Appointment")}
                </Link>
              </li>
              <li>
                <Link to="/user/appointments">
                  <FaAngleRight aria-hidden="true" /> {t("My Appointments")}
                </Link>
              </li>
              <li>
                <Link to="/user/favorites">
                  <FaAngleRight aria-hidden="true" /> {t("My Favorites")}
                </Link>
              </li>
              <li>
                <Link to="/user/dashboard">
                  <FaAngleRight aria-hidden="true" /> {t("My Account")}
                </Link>
              </li>
            </ul>
          </nav>

          <nav className="footer-column" aria-label={t("For Doctors")}>
            <h3>{t("For Doctors")}</h3>
            <ul>
              <li>
                <Link to="/doctors">
                  <FaAngleRight aria-hidden="true" /> {t("Doctor Directory")}
                </Link>
              </li>
              <li>
                <Link to="/doctors?panel=true">
                  <FaAngleRight aria-hidden="true" /> {t("Doctor Panel")}
                </Link>
              </li>
            </ul>
          </nav>

          <div
            className="footer-column footer-contact-column"
            aria-label={t("Contact")}
          >
            <h3>{t("Contact")}</h3>
            <ul>
              <li>
                <FaMapMarkerAlt aria-hidden="true" />{" "}
                {t("Ahmedabad, Gujarat, India")}
              </li>
              <li>
                <a href="tel:+919876543210">
                  <FaPhoneAlt aria-hidden="true" /> +91 9876543210
                </a>
              </li>
              <li>
                <a href="mailto:support@healpoint.health">
                  <FaEnvelope aria-hidden="true" /> support@healpoint.health
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom" data-no-translate>
          <span>(c) 2026 HealPoint Platform. Designed by Kishan.</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
