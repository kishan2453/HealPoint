import React from "react";
import { NavLink } from "react-router-dom";
import {
  FaBell,
  FaCalendarCheck,
  FaChartLine,
  FaComments,
  FaHome,
  FaImages,
  FaStar,
  FaSignOutAlt,
  FaStethoscope,
  FaUserInjured,
  FaUserCheck,
} from "react-icons/fa";
import AdminActionButton from "../common/AdminActionButton";

const Menus = ({ onLogoutRequest }) => {
  return (
    <div className="admin-menu-wrap">
      <div className="admin-brand">
        <div className="admin-brand-icon">A</div>
        <div>
          <h4>Anand Hospital</h4>
          <span>Appointment Admin</span>
        </div>
      </div>
      <ul className="nav admin-nav-list">
        <li className="nav-item">
          <NavLink className="nav-link" to={"/home"}>
            <FaHome /> Dashboard
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink className="nav-link" to={"/all-appointments"}>
            <FaCalendarCheck /> Appointments
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink className="nav-link" to={"/all-doctors"}>
            <FaStethoscope /> Doctors
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink className="nav-link" to={"/doctors/verification"}>
            <FaUserCheck /> Verify Doctors
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink className="nav-link" to={"/earnings"}>
            <FaChartLine /> Earnings
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink className="nav-link" to={"/gallery-management"}>
            <FaImages /> Gallery
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink className="nav-link" to={"/messages"}>
            <FaComments /> Messages
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink className="nav-link" to={"/notifications"}>
            <FaBell /> Notifications
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink className="nav-link" to={"/all-users"}>
            <FaUserInjured /> Patients
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink className="nav-link" to={"/reviews"}>
            <FaStar /> Reviews
          </NavLink>
        </li>
        <li className="nav-item admin-logout-item">
          <AdminActionButton
            className="admin-logout"
            icon={<FaSignOutAlt />}
            onClick={onLogoutRequest}
            variant="primary"
          >
            Logout
          </AdminActionButton>
        </li>
      </ul>
    </div>
  );
};

export default Menus;
