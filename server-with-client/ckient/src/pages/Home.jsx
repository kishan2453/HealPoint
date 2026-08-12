import React, { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  FaAmbulance,
  FaCalendarCheck,
  FaChevronDown,
  FaChevronLeft,
  FaChevronRight,
  FaCreditCard,
  FaHeartbeat,
  FaLock,
  FaMobileAlt,
  FaRobot,
  FaSearch,
  FaShieldAlt,
  FaStar,
  FaStethoscope,
  FaUserCheck,
  FaUserMd,
  FaVideo,
} from "react-icons/fa";
import hospitalImage from "../assets/images/hospital/hos.jpg";
import bannerOne from "../assets/images/banner1.png";
import bannerTwo from "../assets/images/banner2.jpg";
import bannerThree from "../assets/images/banner3.png";
import { useLanguage } from "../i18n";
import "./Home.css";

/* Background video for the hero banner — replace this single value with your
   hospital/doctor MP4 URL. Leave empty to use the static light fallback
   (mobile always uses the static fallback for performance). */
const HOME_HERO_VIDEO_URL = "";

const heroSlides = [
  {
    eyebrow: "AI powered booking",
    title: "Find the right doctor faster with a smarter appointment flow.",
    text: "Search specialists, compare availability, and book a verified doctor without confusion.",
    cta: "Book Appointment",
    image: hospitalImage,
  },
  {
    eyebrow: "Instant care routing",
    title: "Choose urgent care, clinic visits, or online consultation easily.",
    text: "Patients can move from symptoms to the right care path with clear timings and fees.",
    cta: "Find Doctors",
    image: bannerTwo,
  },
  {
    eyebrow: "Verified specialists",
    title: "Explore trusted doctors across major departments in one place.",
    text: "Cardiology, child care, dental, skin, neuro, ortho and more are available for booking.",
    cta: "Explore Specialists",
    image: bannerThree,
  },
];

const specialities = [
  { label: "Cardiology", query: "Cardiologist" },
  { label: "Dermatology", query: "Dermatologist" },
  { label: "Pediatrics", query: "Pediatrician" },
  { label: "Dental", query: "Dentist" },
  { label: "Neurology", query: "Neurologist" },
  { label: "Orthopedic", query: "Orthopedic" },
  { label: "Psychiatry", query: "Psychiatrist" },
  { label: "ENT Specialist", query: "ENT Specialist" },
  { label: "Eye Specialist", query: "Eye Specialist" },
  { label: "General Physician", query: "General Physician" },
  { label: "Surgeon", query: "Surgeon" },
  { label: "Emergency Specialist", query: "Emergency Specialist" },
];

const reasons = [
  { icon: <FaCalendarCheck />, title: "Fast booking", text: "Reserve a doctor slot in a few simple steps." },
  { icon: <FaUserCheck />, title: "Verified doctors", text: "Clear profiles, speciality, fees and availability." },
  { icon: <FaLock />, title: "Secure details", text: "Your account, appointment and payment details stay protected." },
  { icon: <FaHeartbeat />, title: "Care support", text: "Emergency and contact support are always easy to reach." },
  { icon: <FaCreditCard />, title: "Payment choice", text: "Pay online or confirm cash at hospital where available." },
  { icon: <FaRobot />, title: "Smart guidance", text: "Search by doctor, speciality or symptoms from the home page." },
];

const steps = [
  { title: "Search", text: "Find doctors by speciality, name or care need." },
  { title: "Select", text: "Choose a suitable date, time and consultation type." },
  { title: "Confirm", text: "Review fees and appointment details before booking." },
  { title: "Consult", text: "Visit the hospital with your confirmed appointment." },
];

const featuredDoctors = [
  { name: "Heart Care", meta: "Cardiology specialists", image: bannerThree },
  { name: "Child Care", meta: "Pediatric doctors", image: bannerOne },
  { name: "Online Visit", meta: "Video consultation", image: hospitalImage },
];

const reviews = [
  {
    text: "Booking was simple and the appointment details were clear from start to finish.",
    name: "Rohit Sharma",
  },
  {
    text: "The doctor search and profile pages helped me choose the right specialist quickly.",
    name: "Priya Mehta",
  },
  {
    text: "A clean hospital appointment experience with useful reminders and support.",
    name: "Amit Verma",
  },
];

const faqs = [
  {
    question: "How do I book an appointment?",
    answer: "Open doctors, choose a doctor profile, select a date and time, then confirm the booking.",
  },
  {
    question: "Can I manage my appointments?",
    answer: "Yes. Your account has appointment history, status, payment details and profile settings.",
  },
  {
    question: "Can I contact the hospital?",
    answer: "Yes. Use the contact page and admin replies will be visible from your patient dashboard.",
  },
];

const Home = () => {
  const [searchTerm] = useState("");
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeReview, setActiveReview] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const { t } = useLanguage();

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((value) => (value + 1) % heroSlides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const slide = heroSlides[activeSlide];
  const review = reviews[activeReview];
  const doctorsPath = searchTerm ? `/doctors?q=${encodeURIComponent(searchTerm)}` : "/doctors";

  return (
    <main className="home-redesign">
      <section className="home-hero">
        {HOME_HERO_VIDEO_URL && (
          <video
            className="home-hero-video"
            src={HOME_HERO_VIDEO_URL}
            autoPlay
            muted
            loop
            playsInline
            poster={slide.image}
            aria-hidden="true"
          />
        )}
        <div className="home-hero-overlay" aria-hidden="true" />
        <div className="home-hero-copy" key={slide.title}>
          <span className="home-eyebrow">
            <FaRobot /> {t(slide.eyebrow)}
          </span>
          <h1>{t(slide.title)}</h1>
          <p>{t(slide.text)}</p>

          <div className="home-actions">
            <Link className="home-btn magnetic" to={doctorsPath}>
              <FaSearch /> {t(slide.cta)}
            </Link>
            <Link className="home-btn secondary magnetic" to="/contact">
              <FaAmbulance /> {t("Emergency Help")}
            </Link>
          </div>

          <div className="home-trust-row">
            <span><FaShieldAlt /> {t("Verified doctors")}</span>
            <span><FaCreditCard /> {t("Secure booking")}</span>
            <span><FaVideo /> {t("Online consult")}</span>
          </div>
        </div>

        <div className="home-hero-media">
          <img src={slide.image} alt={slide.eyebrow} key={slide.image} />
          <div className="home-media-card">
            <span>{t("Live availability")}</span>
            <strong>18 doctors matched</strong>
            <small>{t("Based on speciality and open slots")}</small>
          </div>
          <div className="home-slider-controls">
            <button
              type="button"
              className="home-slider-arrow"
              aria-label={t("Previous slide")}
              onClick={() =>
                setActiveSlide(
                  (value) => (value - 1 + heroSlides.length) % heroSlides.length,
                )
              }
            >
              <FaChevronLeft aria-hidden="true" />
            </button>
            <div className="home-slider-dots">
              {heroSlides.map((item, index) => (
                <button
                  className={index === activeSlide ? "active" : ""}
                  key={item.title}
                  type="button"
                  aria-label={`Show ${t(item.eyebrow)}`}
                  onClick={() => setActiveSlide(index)}
                />
              ))}
            </div>
            <button
              type="button"
              className="home-slider-arrow"
              aria-label={t("Next slide")}
              onClick={() =>
                setActiveSlide((value) => (value + 1) % heroSlides.length)
              }
            >
              <FaChevronRight aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="home-section-heading center">
          <span><FaStethoscope /> {t("Popular specialities")}</span>
          <h2>{t("Start with the care department you need.")}</h2>
          <p>{t("Quick links help patients reach the doctors page without searching through the whole site.")}</p>
        </div>
        <div className="speciality-clean-grid">
          {specialities.map((speciality) => (
            <Link className="speciality-clean-card magnetic" to={`/doctors?q=${encodeURIComponent(speciality.query)}`} key={speciality.query}>
              <FaUserMd />
              <strong>{speciality.label}</strong>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-section split-section">
        <div className="home-section-heading">
          <span><FaShieldAlt /> {t("Why choose us")}</span>
          <h2>{t("Clear booking, trusted doctors and simple follow-up.")}</h2>
          <p>{t("HealPoint keeps the appointment journey focused, patient-friendly and reliable.")}</p>
        </div>
        <div className="reason-grid">
          {reasons.map((item) => (
            <article className="reason-card" key={item.title}>
              <div>{item.icon}</div>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-section">
        <div className="home-section-heading center">
          <span><FaCalendarCheck /> {t("Appointment process")}</span>
          <h2>{t("Four steps from search to consultation.")}</h2>
        </div>
        <div className="steps-clean-grid">
          {steps.map((step, index) => (
            <article className="step-clean-card" key={step.title}>
              <span>Step {index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-section trusted-section">
        <div className="home-section-heading">
          <span><FaUserMd /> {t("Featured care")}</span>
          <h2>{t("Preview common care paths before booking.")}</h2>
          <p>{t("Browse specialists, review fees and select the appointment slot that works best.")}</p>
          <div className="home-actions">
            <Link className="home-btn" to="/doctors">{t("View All Doctors")}</Link>
          </div>
        </div>
        <div className="doctor-clean-grid">
          {featuredDoctors.map((doctor) => (
            <Link className="doctor-clean-card" to="/doctors" key={doctor.name}>
              <img src={doctor.image} alt={doctor.name} width={320} height={320} loading="lazy" decoding="async" className="hd-profile-image" />
              <div>
                <h3>{doctor.name}</h3>
                <p>{doctor.meta}</p>
                <span><FaStar /> Trusted care</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-section review-slider-section">
        <article className="review-clean-card">
          <div className="home-section-heading center">
            <span><FaStar /> {t("Patient reviews")}</span>
            <h2>{t("Patients feel confident booking here.")}</h2>
          </div>
          <p className="review-text">"{review.text}"</p>
          <strong>{review.name}</strong>
          <div className="review-dots">
            {reviews.map((item, index) => (
              <button
                className={index === activeReview ? "active" : ""}
                key={item.name}
                type="button"
                aria-label={`Show review from ${item.name}`}
                onClick={() => setActiveReview(index)}
              />
            ))}
          </div>
        </article>
      </section>

      <section className="emergency-clean-banner">
        <div>
          <span><FaAmbulance /> {t("24/7 emergency support")}</span>
          <h2>{t("Need urgent medical guidance?")}</h2>
          <p>{t("Reach the hospital desk for emergency support, contact replies and appointment guidance.")}</p>
        </div>
        <Link className="home-btn" to="/contact">{t("Contact Hospital")}</Link>
      </section>

      <section className="home-section faq-clean-section">
        <div className="home-section-heading">
          <span><FaShieldAlt /> FAQ</span>
          <h2>{t("Common appointment questions.")}</h2>
        </div>
        <div className="faq-clean-list">
          {faqs.map((item, index) => (
            <article className={openFaq === index ? "open" : ""} key={item.question}>
              <button type="button" onClick={() => setOpenFaq(openFaq === index ? -1 : index)}>
                <span>{item.question}</span>
                <FaChevronDown />
              </button>
              <p>{item.answer}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-footer-strip">
        <div>
          <h2>{t("Ready to book your next appointment?")}</h2>
          <p>{t("Find the right specialist, confirm a slot and manage everything from your account.")}</p>
        </div>
        <Link className="home-btn" to="/doctors">
          <FaMobileAlt /> {t("Book Now")}
        </Link>
      </section>
    </main>
  );
};

export default Home;
