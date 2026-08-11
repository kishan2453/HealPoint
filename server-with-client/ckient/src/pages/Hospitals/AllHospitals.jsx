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
import "./Hospitals.css";

const AllHospitals = () => {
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
            <FaBuilding /> Trusted hospital network
          </span>
          <h1>Browse every hospital on the platform.</h1>
          <p>
            Explore active hospitals, review their departments and doctors, then
            book an appointment with confidence.
          </p>
        </div>
        <div className="directory-hero-stat">
          <FaHeartbeat />
          <strong>{hospitals.length}</strong>
          <span>hospitals available</span>
        </div>
      </section>

      <section
        className="hospital-directory-toolbar"
        aria-label="Hospital search"
      >
        <label className="hospital-search-field">
          <FaSearch />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by hospital name, city, or department"
            aria-label="Search hospitals"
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
          Showing {filteredHospitals.length} of {hospitals.length} hospitals
        </span>
      </section>

      {loading && <HospitalCardSkeletonGrid count={6} />}
      {!loading && error && (
        <div className="hospital-directory-state error">
          Unable to load hospitals. Please try again.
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
                  {hospital.isActive ? "Active" : "Suspended"}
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
                      <p>{hospital.location?.city || "City details pending"}</p>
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
                      .join(", ") || "Address pending"}
                  </span>
                  <span>
                    <FaPhoneAlt />{" "}
                    {hospital.contact?.phone ||
                      hospital.contact?.reception ||
                      "Contact pending"}
                  </span>
                  <span>
                    <FaUserMd /> {hospital.doctorCount || 0} doctors
                  </span>
                  <span>
                    <FaStethoscope /> {hospital.departments?.length || 0}{" "}
                    departments
                  </span>
                </div>
                <div className="hospital-card-badges">
                  {hospital.emergencyFacility && (
                    <span>
                      <FaAmbulance /> Emergency
                    </span>
                  )}
                  {hospital.icu && (
                    <span>
                      <FaHeartbeat /> ICU
                    </span>
                  )}
                  {hospital.beds > 0 && (
                    <span>
                      <FaBed /> {hospital.beds} beds
                    </span>
                  )}
                </div>
                <div className="hospital-card-actions">
                  <Link
                    className="hospital-profile-button"
                    to={`/hospitals/${hospital._id}`}
                  >
                    View Hospital
                  </Link>
                  <Link
                    className="hospital-book-button"
                    to={`/hospitals/${hospital._id}`}
                  >
                    <FaCalendarCheck /> Explore & Book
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
          title="No hospitals available for this selection."
          description="Try clearing your search text to see every active hospital on the platform."
          actions={[
            {
              text: "Clear Search",
              className: "btn btn-light premium-action-btn",
              onClick: () => setSearch(""),
              icon: <FaSearch />,
            },
            {
              text: "Browse Doctors",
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
