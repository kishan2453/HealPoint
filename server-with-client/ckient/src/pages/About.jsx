import React from "react";
import { Link } from "react-router";
import { FaAward, FaHeartbeat, FaShieldAlt, FaUserMd } from "react-icons/fa";
import ShortIntro from "../components/Static/ShortIntro/ShortIntro";
import hospitalImage from "../assets/images/hospital/hos.jpg";
import trustImage from "../assets/images/hospital/trust.png";
import empowerImage from "../assets/images/hospital/empower.png";
import personalizeImage from "../assets/images/hospital/personalize.png";
import "./About.css";

const pillars = [
  {
    icon: <FaShieldAlt />,
    title: "Trusted Digital Care",
    text: "Secure patient access, appointment history, reviews, and hospital communication in one calm platform.",
  },
  {
    icon: <FaUserMd />,
    title: "Specialist-Led Experience",
    text: "Patients can discover doctors clearly and move from intent to booking with less friction.",
  },
  {
    icon: <FaHeartbeat />,
    title: "Human First Operations",
    text: "The technology supports care teams without making the experience feel cold or crowded.",
  },
];

const stats = [
  { value: "40+", label: "Specialist network" },
  { value: "98%", label: "Patient confidence" },
  { value: "24K+", label: "Care interactions" },
];

const About = () => {
  return (
    <div className="about-page">
      <section className="about-hero">
        <div className="about-hero-copy">
          <span className="about-kicker"><FaAward /> About Anand Hospital</span>
          <h1>Premium healthcare booking with a calm digital experience.</h1>
          <p>
            Anand Hospital combines trusted medical care with modern patient journeys,
            giving families a clearer way to book, communicate, review, and stay connected
            with the right specialists.
          </p>
          <div className="about-actions">
            <Link className="btn btn-primary" to="/doctors">Book Appointment</Link>
            <Link className="btn btn-outline-success" to="/contact">Contact Hospital</Link>
          </div>
        </div>
        <div className="about-hero-media">
          <img src={hospitalImage} alt="Anand Hospital care environment" />
          <div className="about-media-note">
            <strong>Modern appointment booking experience</strong>
            <span>Built for clarity, trust, and fast patient action.</span>
          </div>
        </div>
      </section>

      <section className="about-stat-strip">
        {stats.map((item) => (
          <article key={item.label}>
            <strong>{item.value}</strong>
            <span>{item.label}</span>
          </article>
        ))}
      </section>

      <section className="about-story">
        <div>
          <span className="about-kicker">Our care philosophy</span>
          <h2>Technology should make healthcare feel more personal, not more complicated.</h2>
          <p>
            The platform is designed around the moments that matter most: finding the
            right doctor, choosing a slot, understanding next steps, and feeling confident
            that the hospital team is reachable.
          </p>
        </div>
        <div className="about-story-grid">
          {pillars.map((pillar) => (
            <article className="about-pillar" key={pillar.title}>
              <span>{pillar.icon}</span>
              <h3>{pillar.title}</h3>
              <p>{pillar.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="about-values">
        <article>
          <img src={trustImage} alt="Trust in patient care" />
          <h3>Trust</h3>
          <p>Clear information and consistent communication help patients make care decisions confidently.</p>
        </article>
        <article>
          <img src={personalizeImage} alt="Personalized healthcare support" />
          <h3>Personalization</h3>
          <p>Every patient journey should feel guided, relevant, and respectful of time.</p>
        </article>
        <article>
          <img src={empowerImage} alt="Empowered care teams" />
          <h3>Empowerment</h3>
          <p>Doctors and teams get cleaner visibility into appointments, messages, and feedback.</p>
        </article>
      </section>

      <ShortIntro />
    </div>
  );
};

export default About;
