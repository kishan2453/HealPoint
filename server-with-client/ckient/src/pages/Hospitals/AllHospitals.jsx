import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  FaAmbulance,
  FaBed,
  FaBuilding,
  FaCalendarCheck,
  FaHeartbeat,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaSearch,
  FaStar,
  FaStethoscope,
  FaUserMd,
} from "react-icons/fa";
import API from "../../Api/API";
import { imageSrc } from "../../utils/imageSrc";
import PremiumEmptyState from "../../components/common/PremiumEmptyState";
import { HospitalCardSkeletonGrid } from "../../components/common/Skeletons";
import { useLanguage } from "../../i18n";
import "./Hospitals.css";

const AllHospitals = () => {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadHospitals = async () => {
      try {
        setLoading(true);
        setError("");
        const { data } = await API.get("/hospital/public/get-all");
        setHospitals(data.hospitals || []);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load hospitals");
      } finally {
        setLoading(false);
      }
    };
    loadHospitals();
  }, []);

  const filteredHospitals = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return hospitals;
    return hospitals.filter((hospital) =>
      [
        hospital.name,
        hospital.slug,
        hospital.location?.address,
        hospital.location?.city,
        hospital.location?.state,
        ...(hospital.departments || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [hospitals, search]);

  return (
    <main className="hospital-directory-page">
      <section className="hospital-directory-hero">
        <div>
          <span className="directory-eyebrow">
          <FaBuilding /> {t("Trusted hospital network")}
        </span>
          <h1>{t("Browse every hospital on the platform.")}</h1>
          <p>{t("Explore active hospitals, review their departments and doctors, then book an appointment with confidence.")}</p>
        </div>
        <div className="directory-hero-stat">
          <FaHeartbeat />
          <strong>{hospitals.length}</strong>
          <span>{t("hospitals available")}</span>
        </div>
      </section>

      <section
        className="hospital-directory-toolbar"
        aria-label={t("Hospital search")}
      >
        <label className="hospital-search-field">
          <FaSearch />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("Search by hospital name, city, or department")}
            aria-label={t("Search hospitals")}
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
        <span className="directory-result-count">
          {t("Showing {count} of {total} hospitals", {
            count: filteredHospitals.length,
            total: hospitals.length,
          })}
        </span>
      </section>

      {loading && <HospitalCardSkeletonGrid count={6} />}
      {!loading && error && (
        <div className="hospital-directory-state error">
          {t("Unable to load hospitals. Please try again.")}
        </div>
      )}

      {!loading && !error && filteredHospitals.length > 0 && (
        <section className="hospital-directory-grid" aria-label="Hospitals">
          {filteredHospitals.map((hospital) => (
            <article className="hospital-directory-card" key={hospital._id}>
              <div className="hospital-card-image-wrap">
                <img
                  src={imageSrc(hospital.coverImage || hospital.logo)}
                  alt={hospital.name}
                  className="hospital-card-image"
                  loading="lazy"
                />
                <span
                  className={`hospital-status ${hospital.isActive ? "active" : "inactive"}`}
                >
                  {hospital.isActive ? t("Active") : t("Suspended")}
                </span>
              </div>
              <div className="hospital-card-content">
                <div className="hospital-card-heading">
                  <div className="hospital-card-title-row">
                    {hospital.logo && (
                      <img
                        src={imageSrc(hospital.logo)}
                        alt={`${hospital.name} logo`}
                        className="hospital-card-logo"
                        onError={(e) => {
                          e.target.style.display = "none";
                        }}
                      />
                    )}
                    <div className="hospital-card-title-text">
                      <h2>{hospital.name}</h2>
                      <p>{hospital.location?.city || t("City details pending")}</p>
                    </div>
                  </div>
                  <span className="hospital-rating">
                    <FaStar /> {Number(hospital.rating || 0).toFixed(1)}
                  </span>
                </div>
                <div className="hospital-card-details">
                  <span>
                    <FaMapMarkerAlt />{" "}
                    {[
                      hospital.location?.address,
                      hospital.location?.city,
                      hospital.location?.state,
                    ]
                      .filter(Boolean)
                      .join(", ") || t("Address pending")}
                  </span>
                  <span>
                    <FaPhoneAlt />{" "}
                    {hospital.contact?.phone ||
                      hospital.contact?.reception ||
                      t("Contact pending")}
                  </span>
                  <span>
                    <FaUserMd /> {hospital.doctorCount || 0} {t("doctors")}
                  </span>
                  <span>
                    <FaStethoscope /> {hospital.departments?.length || 0}{" "}
                    {t("Departments")}
                  </span>
                </div>
                <div className="hospital-card-badges">
                  {hospital.emergencyFacility && (
                    <span>
                      <FaAmbulance /> {t("Emergency")}
                    </span>
                  )}
                  {hospital.icu && (
                    <span>
                      <FaHeartbeat /> ICU
                    </span>
                  )}
                  {hospital.beds > 0 && (
                    <span>
                      <FaBed /> {hospital.beds} {t("beds")}
                    </span>
                  )}
                </div>
                <div className="hospital-card-actions">
                  <Link
                    className="hospital-profile-button"
                    to={`/hospitals/${hospital._id}`}
                  >
                    {t("View Hospital")}
                  </Link>
                  <Link
                    className="hospital-book-button"
                    to={`/hospitals/${hospital._id}`}
                  >
                    <FaCalendarCheck /> {t("Explore & Book")}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {!loading && !error && filteredHospitals.length === 0 && (
        <PremiumEmptyState
          icon={FaSearch}
          title={t("No hospitals available for this selection.")}
          description={t(
            "Try clearing your search text to see every active hospital on the platform.",
          )}
          actions={[
            {
              text: t("Clear Search"),
              className: "btn btn-light premium-action-btn",
              onClick: () => setSearch(""),
              icon: <FaSearch />,
            },
            {
              text: t("Browse Doctors"),
              className: "btn btn-primary premium-action-btn",
              link: "/doctors",
              icon: <FaCalendarCheck />,
            },
          ]}
        />
      )}
    </main>
  );
};

export default AllHospitals;
