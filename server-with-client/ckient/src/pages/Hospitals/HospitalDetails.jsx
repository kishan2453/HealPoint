import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import {
  FaAmbulance,
  FaArrowLeft,
  FaBed,
  FaBuilding,
  FaCalendarCheck,
  FaCheckCircle,
  FaClock,
  FaEnvelope,
  FaHeartbeat,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaSearch,
  FaShieldAlt,
  FaStar,
  FaStethoscope,
  FaUserMd,
} from "react-icons/fa";
import API from "../../Api/API";
import { imageSrc } from "../../utils/imageSrc";
import { getDoctorPortrait } from "../../utils/doctorPortrait";
import PremiumEmptyState from "../../components/common/PremiumEmptyState";
import { HospitalDetailSkeleton } from "../../components/common/Skeletons";
import { useLanguage } from "../../i18n";
import "./Hospitals.css";

const HospitalDetails = () => {
  const { id } = useParams();
  const { t } = useLanguage();
  const [hospital, setHospital] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeDepartment, setActiveDepartment] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const loadHospital = async () => {
      try {
        setLoading(true);
        setError("");
        const { data } = await API.get(`/hospital/public/get-details/${id}`);
        setHospital(data.hospital);
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load hospital details",
        );
      } finally {
        setLoading(false);
      }
    };
    loadHospital();
  }, [id]);

  const departments = useMemo(() => hospital?.departments || [], [hospital]);
  const doctors = useMemo(() => hospital?.doctors || [], [hospital]);

  const filteredDoctors = useMemo(() => {
    const query = search.trim().toLowerCase();
    return doctors.filter((doctor) => {
      const matchesDepartment =
        activeDepartment === "all" ||
        doctor.speciality === activeDepartment ||
        doctor.department === activeDepartment;
      const matchesSearch =
        !query ||
        [doctor.name, doctor.speciality, doctor.department]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query);
      return matchesDepartment && matchesSearch;
    });
  }, [doctors, activeDepartment, search]);

  if (loading) {
    return (
      <main className="hospital-detail-page">
        <HospitalDetailSkeleton />
      </main>
    );
  }

  if (error || !hospital) {
    return (
      <main className="hospital-detail-page">
        <div className="hospital-directory-state error">
          {error || "Hospital not found"}
        </div>
        <div className="hospital-detail-back-row">
          <Link
            className="hospital-profile-button healpoint-back-button"
            to="/hospitals"
          >
            <FaArrowLeft /> Back to Hospitals
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="hospital-detail-page">
      <div className="hospital-detail-back-row">
        <Link
          className="hospital-profile-button healpoint-back-button"
          to="/hospitals"
        >
          <FaArrowLeft /> Back to Hospitals
        </Link>
      </div>

      <section className="hospital-detail-hero">
        <div className="hospital-detail-hero-media">
          <img
            src={imageSrc(hospital.coverImage || hospital.logo)}
            alt={hospital.name}
            className="hospital-detail-cover"
          />
          <div className="hospital-detail-logo-wrap">
            <img
              src={imageSrc(hospital.logo)}
              alt={`${hospital.name} logo`}
              className="hospital-detail-logo"
            />
          </div>
        </div>
        <div className="hospital-detail-hero-copy">
          <span className="directory-eyebrow">
            <FaBuilding /> {t("Hospital profile")}
          </span>
          <h1>{hospital.name}</h1>
          <p className="hospital-detail-about">
            {hospital.about || `Welcome to ${hospital.name}.`}
          </p>
          <div className="hospital-detail-facts">
            <span>
              <FaStar /> {Number(hospital.rating || 0).toFixed(1)} (
              {hospital.reviewCount || 0} {t("reviews")})
            </span>
            <span>
              <FaUserMd /> {hospital.doctorCount || 0} {t("doctors")}
            </span>
            <span>
              <FaCheckCircle /> {hospital.availableDoctorCount ?? hospital.doctorCount ?? 0}{" "}
              {t("available")}
            </span>
            <span>
              <FaStethoscope /> {departments.length} {t("Departments")}
            </span>
            <span>
              <FaBed /> {hospital.beds || 0} {t("beds")}
            </span>
            <span>
              <FaHeartbeat /> {hospital.icuBeds || 0} {t("ICU beds")}
            </span>
          </div>
          <div className="hospital-detail-contact">
            <span>
              <FaMapMarkerAlt />{" "}
              {[
                hospital.location?.address,
                hospital.location?.city,
                hospital.location?.state,
                hospital.location?.pincode,
              ]
                .filter(Boolean)
                .join(", ") || "Address pending"}
            </span>
            <span>
              <FaPhoneAlt />{" "}
              {hospital.contact?.phone ||
                hospital.contact?.reception ||
                hospital.contact?.emergency ||
                "Contact pending"}
            </span>
            <span>
              <FaEnvelope /> {hospital.contact?.email || "Email pending"}
            </span>
            <span>
              <FaClock />{" "}
              {hospital.opdTimings || "Mon - Sat, 09:00 AM - 06:00 PM"}
            </span>
          </div>
          <div className="hospital-detail-badges">
            {hospital.emergencyFacility && (
              <span>
                <FaAmbulance /> {t("24x7 Emergency")}
              </span>
            )}
            {hospital.icu && (
              <span>
                <FaHeartbeat /> {t("ICU Available")}
              </span>
            )}
            {(hospital.facilitiesInfo?.facilities || []).map((facility) => (
              <span key={facility}>
                <FaCheckCircle /> {facility}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="hospital-departments-section">
        <div className="hospital-section-heading">
          <span className="directory-eyebrow">
            <FaStethoscope /> {t("Departments")}
          </span>
          <h2>
            {t("Care departments at {name}.", { name: hospital.name })}
          </h2>
          <p>
            {t(
              "Select a department to see its doctors, or search across all doctors.",
            )}
          </p>
        </div>

        <div className="hospital-department-toolbar">
          <div className="hospital-department-chips">
            <button
              type="button"
              className={activeDepartment === "all" ? "active" : ""}
              onClick={() => setActiveDepartment("all")}
            >
              {t("All Departments")}
            </button>
            {departments.map((department) => (
              <button
                type="button"
                key={department}
                className={activeDepartment === department ? "active" : ""}
                onClick={() => setActiveDepartment(department)}
              >
                {department}
              </button>
            ))}
          </div>
          <div className="hospital-department-toolbar-extra">
            <label className="hospital-department-select-field">
              <FaStethoscope />
              <select
                value={activeDepartment}
                onChange={(event) => setActiveDepartment(event.target.value)}
                aria-label="Select department"
              >
                <option value="all">{t("All Departments")}</option>
                {departments.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
            </label>
            {(activeDepartment !== "all" || search) && (
              <button
                type="button"
                className="hospital-clear-filters"
                onClick={() => {
                  setActiveDepartment("all");
                  setSearch("");
                }}
              >
                Clear Filters
              </button>
            )}
          </div>
          <label className="hospital-search-field compact">
            <FaSearch />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("Search doctors at this hospital")}
              aria-label="Search doctors at this hospital"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </label>
        </div>

        {filteredDoctors.length > 0 ? (
          <div className="hospital-doctor-grid">
            {filteredDoctors.map((doctor) => (
              <article className="hospital-doctor-card" key={doctor._id}>
                <div className="hospital-doctor-card-image-wrap">
                  <img
                    src={imageSrc(
                      doctor.hdProfilePicture || doctor.image,
                      getDoctorPortrait(doctor),
                    )}
                    alt={doctor.name}
                    className="hospital-doctor-card-image"
                    loading="lazy"
                  />
                  <span
                    className={`hospital-doctor-availability ${
                      doctor.available ? "available" : "unavailable"
                    }`}
                  >
                    {doctor.available ? t("Available") : t("Unavailable")}
                  </span>
                </div>
                <div className="hospital-doctor-card-content">
                  <div className="hospital-doctor-card-heading">
                    <div>
                      <h3>{doctor.name}</h3>
                      <p>
                        {doctor.speciality || doctor.department || t("Specialist")}
                      </p>
                    </div>
                    {doctor.verificationStatus === "Verified" && (
                      <FaCheckCircle
                        className="hospital-doctor-verified"
                        title={t("Verified doctor")}
                      />
                    )}
                  </div>
                  <div className="hospital-doctor-card-meta">
                    <span>
                      <FaStar /> {Number(doctor.rating || 0).toFixed(1)}
                    </span>
                    <span>
                      <FaUserMd /> {doctor.experience || 0}+ {t("yrs")}
                    </span>
                    <span>
                      <FaShieldAlt /> {doctor.verificationStatus || t("Verified")}
                    </span>
                  </div>
                  <div className="hospital-doctor-card-actions">
                    <Link
                      className="hospital-doctor-profile-link"
                      to={`/doctors/${doctor._id}`}
                    >
                      {t("View Profile")}
                    </Link>
                    <Link
                      className="hospital-doctor-book-link"
                      to={`/doctors/${doctor._id}`}
                    >
                      <FaCalendarCheck /> {t("Book")}
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <PremiumEmptyState
            icon={FaSearch}
            title={t("No doctors available for this selection.")}
            description={t(
              "Try another department, clear the search, or browse another hospital.",
            )}
            actions={[
              {
                text: t("Change Hospital"),
                className: "btn btn-primary premium-action-btn",
                link: "/hospitals",
                icon: <FaBuilding />,
              },
              {
                text: t("Change Department"),
                className: "btn btn-light premium-action-btn",
                onClick: () => setActiveDepartment("all"),
                icon: <FaStethoscope />,
              },
              {
                text: t("Clear Filters"),
                className: "btn btn-light premium-action-btn",
                onClick: () => {
                  setActiveDepartment("all");
                  setSearch("");
                },
                icon: <FaSearch />,
              },
            ]}
          />
        )}
      </section>
    </main>
  );
};

export default HospitalDetails;
