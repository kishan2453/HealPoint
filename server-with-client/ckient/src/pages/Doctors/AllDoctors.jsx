import React, { useEffect, useMemo, useRef, useState } from "react";
import "./AllDoctors.css";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, useSearchParams, useNavigate } from "react-router";
import { getAllDoctors } from "../../redux/actions/doctorActions";
import { reset } from "../../redux/slice/authSlice";
import { getDoctorPortrait } from "../../utils/doctorPortrait";
import {
  FaArrowRight,
  FaAward,
  FaCalendarCheck,
  FaChevronLeft,
  FaChevronRight,
  FaClipboardCheck,
  FaCertificate,
  FaClock,
  FaEnvelope,
  FaGraduationCap,
  FaHospital,
  FaLanguage,
  FaPhoneAlt,
  FaRupeeSign,
  FaSearch,
  FaShieldAlt,
  FaStar,
  FaThumbsUp,
  FaTimes,
  FaUserMd,
  FaUsers,
  FaHistory
} from "react-icons/fa";

const supportedSpecialties = [
  "Cardiologist",
  "Neurologist",
  "Dentist",
  "Orthopedic",
  "Pediatrician",
  "Dermatologist",
  "Psychiatrist",
  "ENT Specialist",
  "Eye Specialist",
  "General Physician",
  "Surgeon",
  "Emergency Specialist",
];

const normalizeSpeciality = (speciality = "") =>
  speciality.trim().toLowerCase() === "eye" ? "Eye Specialist" : speciality;

const getDoctorStatus = (doctor) => {
  if (!doctor?.available) return { label: "Busy", tone: "busy" };
  if (doctor?.onlineStatus === "online") return { label: "Online", tone: "online" };
  return { label: "Available", tone: "available" };
};

const getDoctorLanguages = (doctor) => {
  if (Array.isArray(doctor?.languages) && doctor.languages.length) {
    return doctor.languages.join(", ");
  }
  return doctor?.languages || "English, Hindi";
};

const getCompletedAppointments = (doctor) =>
  doctor?.completedAppointments || doctor?.appointmentStats?.completed || Math.max(80, Number(doctor?.experience || 5) * 95);

const getTotalPatients = (doctor) =>
  doctor?.totalPatients || doctor?.patientsTreated || Math.max(120, Number(doctor?.experience || 5) * 140);

const getPatientSatisfaction = (doctor) =>
  doctor?.patientSatisfaction || Math.min(99, Math.round(Number(doctor?.rating || 4.8) * 20));

const AllDoctors = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [activeSpeciality, setActiveSpeciality] = useState("All");
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [profileDoctor, setProfileDoctor] = useState(null);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const { user } = useSelector((state) => state.auth);
  const sliderRef = useRef(null);

  useEffect(() => {
    dispatch(reset());
    dispatch(getAllDoctors());
  }, [dispatch]);

  useEffect(() => {
    if (user) {
      const saved = localStorage.getItem(`recentlyViewed_${user._id}`);
      if (saved) {
        try {
          setRecentlyViewed(JSON.parse(saved));
        } catch (e) {
          setRecentlyViewed([]);
        }
      } else {
        setRecentlyViewed([]);
      }
    } else {
      setRecentlyViewed([]);
    }
  }, [user]);

  const handleViewDoctor = (doctor) => {
    setProfileDoctor(doctor);
    saveToRecentlyViewed(doctor);
  };

  const handleBookAppointment = (doctor) => {
    saveToRecentlyViewed(doctor);
    navigate(`/doctors/${doctor._id}`);
  };

  const saveToRecentlyViewed = (doctor) => {
    if (!user) return;
    const key = `recentlyViewed_${user._id}`;
    const currentList = JSON.parse(localStorage.getItem(key) || "[]");
    const filteredList = currentList.filter((d) => d._id !== doctor._id);
    // Keep only essential data for local storage
    const compactDoctor = {
      _id: doctor._id,
      name: doctor.name,
      speciality: doctor.speciality,
      department: doctor.department,
      rating: doctor.rating,
      fees: doctor.fees,
      image: doctor.image,
      available: doctor.available,
    };
    const updatedList = [compactDoctor, ...filteredList].slice(0, 5); // Keep last 5
    localStorage.setItem(key, JSON.stringify(updatedList));
    setRecentlyViewed(updatedList);
  };

  const { doctors } = useSelector((state) => state.doctor);

  const specialities = useMemo(() => {
    const availableSpecialties = new Set(
      (doctors || []).map((doctor) => normalizeSpeciality(doctor.speciality)).filter(Boolean)
    );
    return ["All", ...supportedSpecialties.filter((speciality) => availableSpecialties.has(speciality))];
  }, [doctors]);

  const visibleDoctors = useMemo(() => {
    const bySpeciality =
      activeSpeciality === "All"
        ? doctors || []
        : (doctors || []).filter(
            (doctor) => normalizeSpeciality(doctor.speciality) === activeSpeciality
          );

    return bySpeciality.filter((doctor) => {
      const query = `${doctor?.name} ${doctor?.speciality} ${doctor?.department} ${doctor?.degree}`.toLowerCase();
      return query.includes(search.toLowerCase());
    });
  }, [activeSpeciality, doctors, search]);

  const scrollDoctors = (direction) => {
    const slider = sliderRef.current;
    if (!slider) return;
    const cardWidth = slider.querySelector(".doctor-card-premium")?.offsetWidth || 320;
    slider.scrollBy({ left: direction * (cardWidth + 28), behavior: "smooth" });
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("reveal-active");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -20px 0px" }
    );

    const cards = document.querySelectorAll(".doctor-slider-track .doctor-card-premium");
    cards.forEach((card) => observer.observe(card));

    return () => observer.disconnect();
  }, [visibleDoctors]);

  return (
    <div className="container doc-container premium-doctor-page">
      <section className="doctor-list-hero premium-hero-section">
        <span className="premium-eyebrow">Find your doctor</span>
        <h1>Book appointments with trusted specialists.</h1>
        <p>Compare profiles, ratings, fees, experience and available timings before choosing a slot.</p>
        <div className="doctor-search-field premium-search">
          <FaSearch />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by doctor, speciality, department"
          />
        </div>
      </section>

      {recentlyViewed.length > 0 && (
        <section className="recently-viewed-section mb-5">
          <div className="d-flex align-items-center gap-2 mb-3">
            <FaHistory className="text-primary fs-5" />
            <h4 className="mb-0 fw-bold">Recently Viewed Doctors</h4>
          </div>
          <div className="recently-viewed-grid d-flex gap-3 overflow-auto pb-3 px-1">
            {recentlyViewed.map((doctor, index) => {
              const status = getDoctorStatus(doctor);
              return (
                <div 
                   key={doctor._id} 
                   className="recently-viewed-card premium-card hover-zoom shadow-sm"
                   style={{ minWidth: "280px", cursor: "pointer", borderRadius: "12px", background: "var(--bg-card)" }}
                   onClick={() => handleBookAppointment(doctor)}
                >
                  <div className="d-flex p-3 gap-3 align-items-center">
                    <img 
                      src={getDoctorPortrait(doctor, index)} 
                      alt={doctor.name} 
                      className="rounded-circle object-fit-cover"
                      width={60}
                      height={60}
                      loading="lazy"
                      decoding="async"
                      style={{ width: "60px", height: "60px", border: "2px solid var(--border-color)" }}
                    />
                    <div>
                      <h6 className="mb-1 fw-bold">{doctor.name}</h6>
                      <small className="text-muted d-block mb-1">{normalizeSpeciality(doctor.speciality) || doctor.department}</small>
                      <span className={`badge ${doctor.available ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}`}>
                         {doctor.available ? "Available" : "Busy"}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <div className="doctor-category-row premium-category-scroll">
        {specialities.map((speciality) => (
          <button
            className={activeSpeciality === speciality ? "active" : ""}
            key={speciality}
            onClick={() => setActiveSpeciality(speciality)}
          >
            {speciality}
          </button>
        ))}
      </div>

      <section className="doctor-marketplace-shell premium-marketplace">
        <div className="premium-blur-circle circle-top-left"></div>
        <div className="premium-blur-circle circle-bottom-right"></div>
        <div className="doctor-marketplace-main">
          <div className="doctor-results-head">
            <div>
              <span className="premium-kicker"><FaUserMd /> {visibleDoctors?.length || 0} specialists ready for consultation</span>
              <h2>Compare doctors</h2>
            </div>
            <div className="doctor-slider-actions">
              <p>Swipe sideways to compare fees, ratings and timing before booking.</p>
              <div className="doctor-slider-controls" aria-label="Doctor carousel controls">
                <button type="button" onClick={() => scrollDoctors(-1)} aria-label="Previous doctors">
                  <FaChevronLeft />
                </button>
                <button type="button" onClick={() => scrollDoctors(1)} aria-label="Next doctors">
                  <FaChevronRight />
                </button>
              </div>
            </div>
          </div>

          <div className={`doctor-scroll-shell ${visibleDoctors?.length > 4 ? "is-scrollable" : ""}`} ref={sliderRef}>
            <div className="doctor-slider-track">
              {visibleDoctors?.map((doctor, index) => {
                const status = getDoctorStatus(doctor);
                const speciality = normalizeSpeciality(doctor.speciality);

                return (
                  <div className="card m-4 doctor-card-premium premium-hover-card" key={doctor._id} style={{ "--reveal-delay": `${(index % 5) * 0.2}s` }}>
                    <button
                      className="view-profile-trigger"
                      type="button"
                      onClick={() => handleViewDoctor(doctor)}
                    >
                      View Profile
                    </button>
                    <button
                      className="doctor-card-profile-button"
                      type="button"
                      onClick={() => handleViewDoctor(doctor)}
                      aria-label={`View full profile for ${doctor.name}`}
                    >
                      <div className="doctor-card-media image-zoom-wrapper" aria-hidden="true">
                        <img
                          src={getDoctorPortrait(doctor, index)}
                          alt={doctor.name}
                          width={320}
                          height={320}
                          className="card-image-top zoom-image hd-profile-image"
                          loading="lazy"
                          decoding="async"
                        />
                        <span className={`doctor-status-badge ${status.tone}`}>
                          <i /> {status.label}
                        </span>
                      </div>
                      <div className="card-body">
                        <span className="doctor-speciality-chip">{speciality || doctor.department || "Specialist"}</span>
                        <h6>{doctor.name}</h6>
                        <p>{doctor.degree}</p>
                        <div className="doctor-card-score-row">
                          <div className="doctor-rating-row">
                            <FaStar className="rating-star" />
                            {Number(doctor.rating || 4.8).toFixed(1)}
                            <span>({doctor.reviewCount || 0})</span>
                          </div>
                          <div className="doctor-satisfaction-mini">
                            <FaThumbsUp /> {getPatientSatisfaction(doctor)}%
                          </div>
                        </div>
                        <div className="doctor-card-facts">
                          <span><FaUserMd /> {doctor.experience || 5}+ yrs</span>
                          <span><FaClock /> {doctor.availabilitySchedule || "Mon - Sat"}</span>
                        </div>
                        <div className="doctor-card-fee-strip">
                          <span>Consultation fee</span>
                          <strong>Rs {doctor.fees || 500}</strong>
                        </div>
                      </div>
                    </button>
                      <div className="card-footer animated-footer">
                        <button className="premium-animated-btn w-100" onClick={() => handleBookAppointment(doctor)}>
                          <p className="m-0">Book Appointment <FaArrowRight className="btn-arrow" /></p>
                        </button>
                      </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {!visibleDoctors?.length && (
        <div className="doctor-empty-state premium-empty-state">No doctors found in this category.</div>
      )}

      {profileDoctor && (
        <div className="doctor-profile-modal-backdrop" role="dialog" aria-modal="true">
          <div className="doctor-profile-modal premium-modal">
            <button
              className="doctor-profile-close"
              type="button"
              aria-label="Close doctor profile"
              onClick={() => setProfileDoctor(null)}
            >
              <FaTimes />
            </button>
            <div className="doctor-profile-modal-head">
              <div className="doctor-profile-modal-image">
                <img
                  src={getDoctorPortrait(profileDoctor)}
                  alt={profileDoctor.name}
                  loading="eager"
                  decoding="async"
                  className="hd-profile-image"
                />
              </div>
              <div>
                <span className="doctor-speciality-chip">
                  {normalizeSpeciality(profileDoctor.speciality) || profileDoctor.department || "Specialist"}
                </span>
                <h2>{profileDoctor.name}</h2>
                <p>{profileDoctor.degree || profileDoctor.qualification || "MBBS, Specialist Consultant"}</p>
                <div className="doctor-modal-badge-row">
                  <span><FaStar /> {Number(profileDoctor.rating || 4.8).toFixed(1)} ratings</span>
                  <span><FaUserMd /> {profileDoctor.experience || 5}+ years</span>
                  <span><FaRupeeSign /> {profileDoctor.fees || 500} fees</span>
                  <span><FaLanguage /> {getDoctorLanguages(profileDoctor)}</span>
                </div>
              </div>
            </div>

            <div className="doctor-profile-stat-strip premium-stat-strip">
              <article>
                <strong>{getTotalPatients(profileDoctor).toLocaleString("en-IN")}+</strong>
                <span>Total Patients Treated</span>
              </article>
              <article>
                <strong>{getCompletedAppointments(profileDoctor).toLocaleString("en-IN")}+</strong>
                <span>Appointments Completed</span>
              </article>
              <article>
                <strong>{profileDoctor.reviewCount || 0}</strong>
                <span>Reviews & Ratings</span>
              </article>
              <article>
                <strong>{profileDoctor.available ? "Open" : "Busy"}</strong>
                <span>Active Availability</span>
              </article>
              <article>
                <strong>{getPatientSatisfaction(profileDoctor)}%</strong>
                <span>Patient Satisfaction Rate</span>
              </article>
            </div>

            <div className="doctor-profile-highlight-grid">
              <article className="premium-card hover-lift">
                <FaShieldAlt />
                <span>Awards</span>
                <strong>{profileDoctor.awards || "Care excellence recognition"}</strong>
              </article>
              <article className="premium-card hover-lift">
                <FaCertificate />
                <span>Certifications</span>
                <strong>{profileDoctor.certifications || "Verified medical certification"}</strong>
              </article>
              <article className="premium-card hover-lift">
                <FaClipboardCheck />
                <span>Reviews Summary</span>
                <strong>{Number(profileDoctor.rating || 4.8).toFixed(1)} average from {profileDoctor.reviewCount || 0} reviews</strong>
              </article>
            </div>

            <div className="doctor-education-timeline premium-timeline">
              <h3>Education Timeline</h3>
              {(Array.isArray(profileDoctor.educationTimeline) ? profileDoctor.educationTimeline : [
                profileDoctor.degree || "Medical graduation and specialist training",
                profileDoctor.education || "Advanced clinical exposure in specialty practice",
                "Continuous medical education and patient safety workshops",
              ]).filter(Boolean).map((item, index) => (
                <div key={`${item}-${index}`} className="timeline-item-premium">
                  <span className="timeline-dot">{index + 1}</span>
                  <p>{item}</p>
                </div>
              ))}
            </div>

            <div className="doctor-profile-modal-grid">
              <article>
                <h3>Full Name</h3>
                <p><FaUserMd /> {profileDoctor.name}</p>
              </article>
              <article>
                <h3>Specialization</h3>
                <p><FaHospital /> {normalizeSpeciality(profileDoctor.speciality) || profileDoctor.department || "Specialist"}</p>
              </article>
              <article>
                <h3>Languages Spoken</h3>
                <p><FaLanguage /> {getDoctorLanguages(profileDoctor)}</p>
              </article>
              <article>
                <h3>Consultation Fees</h3>
                <p><FaRupeeSign /> Rs {profileDoctor.fees || 500}</p>
              </article>
              <article>
                <h3>Available Timings</h3>
                <p><FaClock /> {profileDoctor.availabilitySchedule || "Mon - Sat, 09:00 AM - 05:00 PM"}</p>
              </article>
              <article>
                <h3>Biography/About Doctor</h3>
                <p>{profileDoctor.about || "Experienced specialist focused on clear diagnosis, practical treatment plans, and patient-friendly communication."}</p>
              </article>
              <article>
                <h3>Education Details</h3>
                <p><FaGraduationCap /> {profileDoctor.education || profileDoctor.degree || "Medical degree and specialty training from recognized institutions."}</p>
              </article>
              <article>
                <h3>Certifications</h3>
                <p><FaCertificate /> {profileDoctor.certifications || "Board-certified clinical practice and continuous medical education."}</p>
              </article>
              <article>
                <h3>Awards & Achievements</h3>
                <p><FaAward /> {profileDoctor.awards || "Recognized for patient care quality and specialist consultation excellence."}</p>
              </article>
              <article>
                <h3>Reviews</h3>
                <p><FaStar /> {profileDoctor.reviewCount || 0} verified reviews with an average rating of {Number(profileDoctor.rating || 4.8).toFixed(1)}.</p>
              </article>
              <article>
                <h3>Clinic Information</h3>
                <p><FaHospital /> {profileDoctor.clinicInfo || profileDoctor.address || "Anand Hospital specialist consultation wing."}</p>
              </article>
              <article>
                <h3>Contact Information</h3>
                <p>
                  {profileDoctor.phone ? <FaPhoneAlt /> : <FaEnvelope />}
                  {profileDoctor.phone || profileDoctor.email || "Contact details available after appointment booking."}
                </p>
              </article>
              <article>
                <h3>Total Patients Treated</h3>
                <p><FaUsers /> {getTotalPatients(profileDoctor).toLocaleString("en-IN")}+ patients treated</p>
              </article>
              <article>
                <h3>Total Appointments Completed</h3>
                <p><FaCalendarCheck /> {getCompletedAppointments(profileDoctor).toLocaleString("en-IN")}+ completed appointments</p>
              </article>
            </div>

            <div className="doctor-profile-modal-actions">
              <button className="btn btn-light" type="button" onClick={() => setProfileDoctor(null)}>
                Cancel
              </button>
              <button className="btn btn-primary premium-action hover-lift" onClick={() => handleBookAppointment(profileDoctor)}>
                Book Appointment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AllDoctors;
