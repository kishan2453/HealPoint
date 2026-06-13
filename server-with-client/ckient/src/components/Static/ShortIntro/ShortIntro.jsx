import React from "react";
import { Link } from "react-router";
import "./ShortIntro.css";
import ImageHos from "../../../assets/images/hospital/hos.jpg";

const ShortIntro = () => {
  return (
    <>
      <div className="intro-container">
        <div className="row">
          <div className="col-md-6 img-container">
            <img src={ImageHos} alt="hosimage" className="hos-image" />
          </div>
          <div className="col-md-5 info-container">
            <h1>Healthcare booking made simple</h1>
            <h6>A modern appointment platform for patients and doctors</h6>
            <p>
              Anand Hospital helps patients discover specialists, check doctor
              availability, compare consultation fees, and book appointments quickly.
            </p>
            <p>
              Every profile is designed for clarity, trust, and a smoother
              consultation journey from first search to follow-up.
            </p>
            <Link className="btn btn-primary" to="/doctors">Book Appointment Now</Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default ShortIntro;
