import React from "react";
import Logo from "../../assets/logo.png";

const Preloader = ({ show }) => {
  return (
    <div className={`ai-preloader ${show ? "show" : "hide"}`}>
      <div className="preloader-core">
        <div className="preloader-ring" />
        <img src={Logo} alt="Anand Hospital" />
        <span>Loading appointments</span>
        <div className="preloader-progress"><i /></div>
      </div>
    </div>
  );
};

export default Preloader;
