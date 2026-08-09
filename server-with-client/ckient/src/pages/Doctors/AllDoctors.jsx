import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router";
import {
  FaCalendarCheck,
  FaCheckCircle,
  FaHospital,
  FaMapMarkerAlt,
  FaSearch,
  FaShieldAlt,
  FaStar,
  FaStethoscope,
  FaUserMd,
} from "react-icons/fa";
import { getAllDoctors } from "../../redux/actions/doctorActions";
import { getDoctorPortrait } from "../../utils/doctorPortrait";
import { imageSrc } from "../../utils/imageSrc";
import "./AllDoctors.css";

const hospitalName = (doctor) =>
  doctor?.hospitalId?.name || doctor?.hospitalName || doctor?.clinicInfo?.name || "Hospital details pending";

const specialtyName = (doctor) =>
  doctor?.speciality || doctor?.specialization || doctor?.department || "General physician";

const doctorImage = (doctor) => imageSrc(
  doctor?.hdProfilePicture || doctor?.image,
  getDoctorPortrait(doctor)
);

const AllDoctors = () => {
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const hospitalId = searchParams.get("hospitalId") || "";
  const { doctors: doctorRecords, loading, error } = useSelector((state) => state.doctor);
  const doctors = useMemo(() => doctorRecords || [], [doctorRecords]);

  useEffect(() => {
    // One unfiltered request keeps the catalog complete. Search is intentionally
    // simple and runs over the real records returned by the API.
    dispatch(getAllDoctors({ limit: 200, ...(hospitalId ? { hospitalId } : {}) }));
  }, [dispatch, hospitalId]);

  const filteredDoctors = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return doctors;
    return doctors.filter((doctor) =>
      [doctor?.name, specialtyName(doctor), doctor?.department, hospitalName(doctor)]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [doctors, search]);

  return (
    <main className="doctor-directory-page">
      <section className="doctor-directory-hero">
        <div>
          <span className="directory-eyebrow"><FaStethoscope /> Trusted care directory</span>
          <h1>Find the right doctor for your care.</h1>
          <p>Browse every verified doctor available in the database, then open a profile to review availability and book an appointment.</p>
        </div>
        <div className="directory-hero-stat">
          <FaUserMd />
          <strong>{doctors.length}</strong>
          <span>doctors available</span>
        </div>
      </section>

      <section className="doctor-directory-toolbar" aria-label="Doctor search">
        <label className="doctor-search-field">
          <FaSearch />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by doctor name, specialization, or hospital"
            aria-label="Search doctors"
          />
          {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search">×</button>}
        </label>
        <span className="directory-result-count">Showing {filteredDoctors.length} of {doctors.length} doctors</span>
      </section>

      {loading && <div className="doctor-directory-state">Loading doctors from the database…</div>}
      {!loading && error && <div className="doctor-directory-state error">Unable to load doctors. Please try again.</div>}

      {!loading && !error && filteredDoctors.length > 0 && (
        <section className="doctor-directory-grid" aria-label="Doctors">
          {filteredDoctors.map((doctor) => (
            <article className="doctor-directory-card" key={doctor._id}>
              <div className="doctor-card-image-wrap">
                <img src={doctorImage(doctor)} alt={doctor.name} className="doctor-card-image" loading="lazy" />
                <span className={`doctor-availability ${doctor.available ? "available" : "unavailable"}`}>
                  {doctor.available ? "Available" : "Currently unavailable"}
                </span>
              </div>
              <div className="doctor-card-content">
                <div className="doctor-card-heading">
                  <div>
                    <h2>{doctor.name}</h2>
                    <p>{specialtyName(doctor)}</p>
                  </div>
                  {doctor.verificationStatus === "Verified" && (
                    <FaCheckCircle className="doctor-verified-icon" title="Verified doctor" />
                  )}
                </div>
                <div className="doctor-card-details">
                  <span><FaHospital /> {hospitalName(doctor)}</span>
                  <span><FaCalendarCheck /> {doctor.experience || 0}+ years experience</span>
                  <span><FaStar /> {Number(doctor.rating || 0).toFixed(1)} ({doctor.reviewCount || 0} reviews)</span>
                </div>
                <div className="doctor-card-badges">
                  <span><FaShieldAlt /> {doctor.verificationStatus || "Verified"}</span>
                  {doctor.address && <span><FaMapMarkerAlt /> {doctor.address.split(",").slice(-1)[0].trim()}</span>}
                </div>
                <div className="doctor-card-actions">
                  <Link className="doctor-profile-button" to={`/doctors/${doctor._id}`}>View Profile</Link>
                  <Link className="doctor-book-button" to={`/doctors/${doctor._id}`}><FaCalendarCheck /> Book Appointment</Link>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {!loading && !error && filteredDoctors.length === 0 && (
        <div className="doctor-directory-state">
          <FaSearch />
          <strong>No doctors match your search.</strong>
          <span>Try a doctor name, specialization, or hospital name.</span>
        </div>
      )}
    </main>
  );
};

export default AllDoctors;
