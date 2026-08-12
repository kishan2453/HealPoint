import React from "react";
import { NavLink } from "react-router-dom";
import {
  FaBell,
  FaHome,
  FaImages,
  FaSignOutAlt,
  FaHospital,
  FaChartLine,
  FaCog,
  FaUserCog,
  FaVideo,
} from "react-icons/fa";
import AdminActionButton from "../common/AdminActionButton";

const Menus = ({ onLogoutRequest }) => {
  return (
    <div className="admin-menu-wrap">
      <div className="admin-brand">
        <div className="admin-brand-icon">H</div>
        <div>
          <h4>HealPoint</h4>
          <span>Super Admin Portal</span>
        </div>
      </div>
      <ul className="nav admin-nav-list">
        <li className="nav-item">
          <NavLink className="nav-link" to={"/home"}>
            <FaHome /> Dashboard
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink className="nav-link" to={"/hospitals"}>
            <FaHospital /> Hospitals
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink className="nav-link" to={"/hospital-admins"}>
            <FaUserCog /> Hospital Admins
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink className="nav-link" to={"/home"}>
            <FaChartLine /> Platform Analytics
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink className="nav-link" to={"/settings"}>
            <FaCog /> Settings
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink className="nav-link" to={"/gallery-management"}>
            <FaImages /> Gallery
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink className="nav-link" to={"/video-guide"}>
            <FaVideo /> Video Guide
          </NavLink>
        </li>

        <li className="nav-item">
          <NavLink className="nav-link" to={"/notifications"}>
            <FaBell /> Notifications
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
