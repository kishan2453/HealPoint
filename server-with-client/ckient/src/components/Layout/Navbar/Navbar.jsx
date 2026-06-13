import React from "react";
import Topbar from "./Topbar";
import NavMenu from "./NavMenu";
import { NavLink } from "react-router";
import Logo from "../../../assets/logo.png";

const Navbar = () => {
  return (
    <>
      <div className="navbar-container sticky-top">
        <Topbar />
        <div className="navbar-main">
          <div className="brand-area">
            <NavLink to="/">
              <img src={Logo} alt="logo" className="brand-logo" />
            </NavLink>
          </div>
          <div className="menu-area">
            <NavMenu />
          </div>
        </div>
      </div>
    </>
  );
};

export default Navbar;
