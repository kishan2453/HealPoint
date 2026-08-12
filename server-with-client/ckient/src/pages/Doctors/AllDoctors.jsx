import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router";
import {
  FaCalendarCheck,
  FaCheckCircle,
  FaHospital,
  FaMapMarkerAlt,
  FaRupeeSign,
  FaSearch,
  FaShieldAlt,
  FaStar,
  FaStethoscope,
  FaTimes,
  FaUserMd,
} from "react-icons/fa";
import { getAllDoctors } from "../../redux/actions/doctorActions";
import { getMyFavorites } from "../../redux/actions/favoriteActions";
import API from "../../Api/API";
import { getDoctorPortrait } from "../../utils/doctorPortrait";
import { imageSrc } from "../../utils/imageSrc";
import FavoriteButton from "../../components/common/FavoriteButton";
import PremiumEmptyState from "../../components/common/PremiumEmptyState";
import HowToBookGuide from "../../components/common/HowToBookModal";
import { useLanguage } from "../../i18n";
import { DoctorCardSkeletonGrid } from "../../components/common/Skeletons";
import "./AllDoctors.css";

const hospitalName = (doctor) =>
  doctor?.hospitalId?.name ||
  doctor?.hospitalName ||
  doctor?.clinicInfo?.name ||
  "Hospital details pending";

const specialtyName = (doctor) =>
  doctor?.speciality ||
  doctor?.specialization ||
  doctor?.department ||
  "General physician";

const doctorImage = (doctor) =>
  imageSrc(
    doctor?.hdProfilePicture || doctor?.image,
    getDoctorPortrait(doctor),
  );

const AllDoctors = () => {
  const dispatch = useDispatch();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const hospitalId = searchParams.get("hospitalId") || "";
  const department = searchParams.get("department") || "";
  const {
    doctors: doctorRecords,
    loading,
    error,
  } = useSelector((state) => state.doctor);
  const doctors = useMemo(() => doctorRecords || [], [doctorRecords]);
  const [hospitals, setHospitals] = useState([]);

  // Load the active platform hospitals so patients can change the hospital
  // filter directly from the directory (not only from the Hospitals page).
  useEffect(() => {
    let mounted = true;
    const loadHospitals = async () => {
      try {
        const { data } = await API.get("/hospital/public/get-all");
        if (mounted) setHospitals(data.hospitals || []);
      } catch (err) {
        // The directory still works without the hospital dropdown; only the
        // selector is hidden behind "All hospitals" on failure.
        if (mounted) setHospitals([]);
      }
    };
    loadHospitals();
    return () => {
      mounted = false;
    };
  }, []);

  // Prime the user's database-backed favorites when logged in so the heart
  // buttons on this page reflect the saved state right after a refresh.
  useEffect(() => {
    const appData = JSON.parse(localStorage.getItem("appData") || "null");
    if (appData?.token) dispatch(getMyFavorites());
  }, [dispatch]);

  // Drop a stale hospitalId from the URL when it does not belong to any active
  // platform hospital (e.g. from an old link) — avoids a confusing empty view.
  useEffect(() => {
    if (!hospitals.length) return;
    if (
      hospitalId &&
      !hospitals.some(
        (hospital) => String(hospital._id) === String(hospitalId),
      )
    ) {
      const next = new URLSearchParams(searchParams);
      next.delete("hospitalId");
      setSearchParams(next, { replace: true });
    }
  }, [hospitalId, hospitals, searchParams, setSearchParams]);

  // Debounce the search box so the real backend search query is re-run only
  // after the user pauses typing, while the local filter below still gives
  // instant feedback on the current (already loaded) records.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    // One request per hospital/department/search combination keeps the catalog
    // honest. Search runs on the backend against the real doctor collection and
    // is combined with the selected hospital and department filters server-side.
    dispatch(
      getAllDoctors({
        limit: 500,
        ...(hospitalId ? { hospitalId } : {}),
        ...(department ? { department } : {}),
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      }),
    );
  }, [dispatch, hospitalId, department, debouncedSearch]);

  const departmentOptions = useMemo(() => {
    const all = doctors.map((doctor) => specialtyName(doctor)).filter(Boolean);
    return [...new Set(all)].sort();
  }, [doctors]);

  const hasActiveFilters = Boolean(search.trim() || department || hospitalId);

  const filteredDoctors = useMemo(() => {
    const query = search.trim().toLowerCase();
    return doctors.filter((doctor) => {
      const matchesDepartment =
        !department ||
        doctor?.speciality === department ||
        doctor?.department === department ||
        doctor?.specialization === department;
      const matchesHospital =
        !hospitalId ||
        String(doctor?.hospitalId?._id || doctor?.hospitalId || "") ===
          String(hospitalId);
      const matchesSearch =
        !query ||
        [doctor?.name, specialtyName(doctor), doctor?.department, hospitalName(doctor)]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query);
      return matchesDepartment && matchesHospital && matchesSearch;
    });
  }, [doctors, search, department, hospitalId]);

  const updateFilterParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const changeHospital = (event) => {
    const value = event.target.value;
    // A changed hospital always starts from that hospital's full list — never
    // carry a department that belongs to the previously selected hospital.
    const next = new URLSearchParams(searchParams);
    if (value) next.set("hospitalId", value);
    else next.delete("hospitalId");
    next.delete("department");
    setSearchParams(next);
  };

  const changeDepartment = (event) => {
    updateFilterParam("department", event.target.value);
  };

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setSearchParams(new URLSearchParams());
  };

  return (
    <main className="doctor-directory-page">
      <section className="doctor-directory-hero">
        <div>
          <span className="directory-eyebrow">
            <FaStethoscope /> {t("Trusted care directory")}
          </span>
          <h1>{t("Find the right doctor for your care.")}</h1>
          <p>
            {t(
              "Browse every available doctor in a hospital of your choice, then search by name, specialty or department and book an appointment.",
            )}
          </p>
          <div className="home-guide-row">
            <HowToBookGuide />
          </div>
        </div>
        <div className="directory-hero-stat">
          <FaUserMd />
          <strong>{doctors.length}</strong>
          <span>{t("doctors available")}</span>
        </div>
      </section>

      <section
        className="doctor-directory-toolbar"
        aria-label={t("Doctor search")}
      >
        <label className="doctor-search-field">
          <FaSearch />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("Search by doctor name, specialization, or hospital")}
            aria-label={t("Search doctors")}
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
        <label className="doctor-department-field" title="Change hospital">
          <FaHospital />
          <select
            value={hospitalId}
            onChange={changeHospital}
            aria-label={t("Change hospital")}
          >
            <option value="">{t("All hospitals")}</option>
            {(hospitals || []).map((hospital) => (
              <option key={hospital._id} value={hospital._id}>
                {hospital.name}
              </option>
            ))}
          </select>
        </label>
        <label className="doctor-department-field">
          <FaStethoscope />
          <select
            value={department}
            onChange={changeDepartment}
            aria-label="Filter by department"
          >
            <option value="">{t("All Departments")}</option>
            {departmentOptions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        {hasActiveFilters && (
          <button
            type="button"
            className="doctor-clear-filters"
            onClick={clearFilters}
          >
            <FaTimes /> {t("Clear Filters")}
          </button>
        )}
        <span className="directory-result-count">
          {t("Showing {count} of {total} doctors", {
            count: filteredDoctors.length,
            total: doctors.length,
          })}
        </span>
      </section>

      {loading && <DoctorCardSkeletonGrid count={6} />}
      {!loading && error && (
        <div className="doctor-directory-state error">
          {t("Unable to load doctors. Please try again.")}
        </div>
      )}

      {!loading && !error && filteredDoctors.length > 0 && (
        <section className="doctor-directory-grid" aria-label="Doctors">
          {filteredDoctors.map((doctor) => (
            <article className="doctor-directory-card" key={doctor._id}>
              <div className="doctor-card-image-wrap">
                <img
                  src={doctorImage(doctor)}
                  alt={doctor.name}
                  className="doctor-card-image"
                  loading="lazy"
                />
                <span
                  className={`doctor-availability ${doctor.available ? "available" : "unavailable"}`}
                >
                  {doctor.available ? t("Available") : t("Currently unavailable")}
                </span>
              </div>
              <div className="doctor-card-content">
                <div className="doctor-card-heading">
                  <div>
                    <h2>{doctor.name}</h2>
                    <p>{specialtyName(doctor)}</p>
                  </div>
                  <div className="doctor-card-heading-actions">
                    {doctor.verificationStatus === "Verified" && (
                      <FaCheckCircle
                        className="doctor-verified-icon"
                        title={t("Verified doctor")}
                      />
                    )}
                    <FavoriteButton doctorId={doctor._id} variant="icon" />
                  </div>
                </div>
                <div className="doctor-card-details">
                  <span>
                    <FaHospital /> {hospitalName(doctor)}
                  </span>
                  <span>
                    <FaCalendarCheck /> {doctor.experience || 0}+{" "}
                    {t("years experience")}
                  </span>
                  <span>
                    <FaStar /> {Number(doctor.rating || 0).toFixed(1)} (
                    {doctor.reviewCount || 0} {t("reviews")})
                  </span>
                  <span>
                    <FaRupeeSign /> {doctor.fees || 500} {t("consultation fee")}
                  </span>
                </div>
                <div className="doctor-card-badges">
                  <span>
                    <FaShieldAlt /> {doctor.verificationStatus || t("Verified")}
                  </span>
                  {doctor.address && (
                    <span>
                      <FaMapMarkerAlt />{" "}
                      {doctor.address.split(",").slice(-1)[0].trim()}
                    </span>
                  )}
                </div>
                <div className="doctor-card-actions">
                  <Link
                    className="doctor-profile-button"
                    to={`/doctors/${doctor._id}`}
                  >
                    {t("View Profile")}
                  </Link>
                  <Link
                    className="doctor-book-button"
                    to={`/doctors/${doctor._id}`}
                  >
                    <FaCalendarCheck /> {t("Book Appointment")}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {!loading && !error && filteredDoctors.length === 0 && (
        <PremiumEmptyState
          icon={FaSearch}
          title="No doctors available for this selection."
          description="Try changing the hospital or department, or clear the filters to see every verified doctor."
          actions={[
            {
              text: "Change Hospital",
              link: "/hospitals",
              icon: <FaHospital />,
            },
            {
              text: "Change Department",
              className: "btn btn-light premium-action-btn",
              onClick: () => updateFilterParam("department", ""),
              icon: <FaStethoscope />,
            },
            {
              text: "Clear Filters",
              className: "btn btn-light premium-action-btn",
              onClick: clearFilters,
              icon: <FaTimes />,
            },
          ]}
        />
      )}
    </main>
  );
};

export default AllDoctors;
