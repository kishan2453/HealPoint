import React from "react";
import Logo from "../../assets/healpoint-mark.svg";

const Preloader = ({ show }) => {
  return (
    <div className={`ai-preloader ${show ? "show" : "hide"}`}>
      <div className="preloader-core">
        <div className="preloader-ring" />
        <img src={Logo} alt="HealPoint" />
        <span>Loading appointments</span>
        <div className="preloader-progress"><i /></div>
      </div>
    </div>
  );
};

export default Preloader;
