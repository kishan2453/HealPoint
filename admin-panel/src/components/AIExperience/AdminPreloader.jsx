import React from "react";

const AdminPreloader = ({ show }) => {
  return (
    <div className={`admin-preloader ${show ? "show" : "hide"}`}>
      <div className="admin-preloader-core">
        <div className="admin-preloader-orbit" />
        <strong>A</strong>
        <span>Anand Appointment Admin</span>
        <div className="admin-preloader-progress"><i /></div>
      </div>
    </div>
  );
};

export default AdminPreloader;
