import React from "react";
import "./WhyChoose.css";
import Image1 from "../../../assets/images/hospital/personalize.png";
import Image2 from "../../../assets/images/hospital/trust.png";
import Image3 from "../../../assets/images/hospital/empower.png";

const WhyChoose = () => {
  return (
    <>
      <section className="why-section">
        <h1>Why Anand Hospital feels different</h1>
        <div className="why-container">
        <article className="why-card">
          <img src={Image1} alt="image1" width={"150px"} />
          <h2>Personalized Excellence</h2>
          <p>
            Patients get a guided care experience with specialist discovery,
            appointment booking, profile management, and review feedback.
          </p>
        </article>
        <article className="why-card">
          <img src={Image2} alt="image1" width={"150px"} />
          <h2> Trusted Care </h2>
          <p>
            The platform supports secure authentication, admin oversight,
            notification flows, and a reliable patient communication pipeline.
          </p>
        </article>
        <article className="why-card">
          <img src={Image3} alt="image1" width={"150px"} />
          <h2>Easy Appointment Flow</h2>
          <p>
            Patients can move from doctor discovery to slot selection and
            appointment confirmation without unnecessary complexity.
          </p>
        </article>
        </div>
      </section>
    </>
  );
};

export default WhyChoose;
