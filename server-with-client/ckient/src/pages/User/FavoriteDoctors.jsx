import React, { useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import {
  FaCalendarCheck,
  FaCheckCircle,
  FaHeart,
  FaHeartBroken,
  FaHospital,
  FaRupeeSign,
  FaStar,
  FaUserMd,
} from "react-icons/fa";
import { getMyFavorites } from "../../redux/actions/favoriteActions";
import FavoriteButton from "../../components/common/FavoriteButton";
import PremiumEmptyState from "../../components/common/PremiumEmptyState";
import { DoctorCardSkeletonGrid } from "../../components/common/Skeletons";
import { getDoctorPortrait } from "../../utils/doctorPortrait";
import { imageSrc } from "../../utils/imageSrc";
import "../Doctors/AllDoctors.css";
import "./FavoriteDoctors.css";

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
  imageSrc(doctor?.hdProfilePicture || doctor?.image, getDoctorPortrait(doctor));

const FavoriteDoctors = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { favorites, loading, error } = useSelector((state) => state.favorite);
  const favoriteList = favorites || [];

  useEffect(() => {
    const appData = JSON.parse(localStorage.getItem("appData") || "null");
    if (!appData?.token) {
      navigate("/login");
      return;
    }
    dispatch(getMyFavorites());
  }, [dispatch, navigate]);

  return (
    <main className="favorite-doctors-page">
      <section className="favorite-doctors-hero">
        <div>
          <span className="directory-eyebrow">
            <FaHeart /> Saved care providers
          </span>
          <h1>My Favorite Doctors</h1>
          <p>
            Your saved doctors are stored securely with your account so they
            are always available here after refresh or re-login.
          </p>
        </div>
        <div className="directory-hero-stat">
          <FaHeart />
          <strong>{favoriteList.length}</strong>
          <span>saved doctors</span>
        </div>
      </section>

      {loading && favoriteList.length === 0 && (
        <DoctorCardSkeletonGrid count={6} />
      )}

      {!loading && error && favoriteList.length === 0 && (
        <div className="doctor-directory-state error">
          {error || "Unable to load your favorite doctors. Please try again."}
        </div>
      )}

      {!loading && favoriteList.length === 0 && !error && (
        <PremiumEmptyState
          icon={FaHeartBroken}
          title="No favorite doctors yet"
          description="Tap the heart on any doctor profile to save them here for quick access and booking."
          actionText="Find Doctors"
          actionLink="/doctors"
        />
      )}

      {favoriteList.length > 0 && !loading && (
        <section
          className="doctor-directory-grid favorite-doctors-grid"
          aria-label="Favorite doctors"
        >
          {favoriteList.map((doctor) => (
            <article className="doctor-directory-card" key={doctor._id}>
              <div className="doctor-card-image-wrap">
                <img
                  src={doctorImage(doctor)}
                  alt={doctor.name}
                  className="doctor-card-image"
                  loading="lazy"
                />
                <span
                  className={`doctor-availability ${
                    doctor.available ? "available" : "unavailable"
                  }`}
                >
                  {doctor.available ? "Available" : "Currently unavailable"}
                </span>
              </div>
              <div className="doctor-card-content">
                <div className="doctor-card-heading">
                  <div>
                    <h2>{doctor.name}</h2>
                    <p>{specialtyName(doctor)}</p>
                  </div>
                  <FavoriteButton doctorId={doctor._id} variant="icon" />
                </div>
                <div className="doctor-card-details">
                  <span>
                    <FaHospital /> {hospitalName(doctor)}
                  </span>
                  <span>
                    <FaUserMd /> {doctor.experience || 0}+ years experience
                  </span>
                  <span>
                    <FaStar /> {Number(doctor.rating || 0).toFixed(1)} (
                    {doctor.reviewCount || 0} reviews)
                  </span>
                  <span>
                    <FaRupeeSign /> {doctor.fees || 500} consultation fee
                  </span>
                </div>
                {doctor.verificationStatus === "Verified" && (
                  <div className="doctor-card-badges">
                    <span>
                      <FaCheckCircle /> Verified doctor
                    </span>
                  </div>
                )}
                <div className="doctor-card-actions favorite-card-actions">
                  <Link
                    className="doctor-profile-button"
                    to={`/doctors/${doctor._id}`}
                  >
                    View Profile
                  </Link>
                  <Link
                    className="doctor-book-button"
                    to={`/doctors/${doctor._id}`}
                  >
                    <FaCalendarCheck /> Book Appointment
                  </Link>
                </div>
                <div className="favorite-remove-row">
                  <FavoriteButton
                    doctorId={doctor._id}
                    variant="default"
                    labelOn="Remove from Favorites"
                    labelOff="Remove from Favorites"
                  />
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
};

export default FavoriteDoctors;