import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Link, NavLink } from "react-router";
import { getUserData } from "../../../redux/actions/authActions";
import NotificationsBell from "./NotificationsBell";
import {
  FaBuilding,
  FaHeart,
  FaLock,
  FaMoon,
  FaSun,
  FaUserCircle,
} from "react-icons/fa";

const NavMenu = () => {
  const dispatch = useDispatch();
  const [theme, setTheme] = useState("light");
  const navClass = ({ isActive }) =>
    isActive ? "nav-link active" : "nav-link";

  useEffect(() => {
    dispatch(getUserData());
  }, [dispatch]);

  useEffect(() => {
    const savedTheme = localStorage.getItem("siteTheme") || "light";
    setTheme(savedTheme);
    document.body.classList.toggle("site-dark", savedTheme === "dark");
    document.body.dataset.theme = savedTheme;
  }, []);

  const { user } = useSelector((state) => state.auth);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    document.body.classList.toggle("site-dark", nextTheme === "dark");
    document.body.dataset.theme = nextTheme;
    localStorage.setItem("siteTheme", nextTheme);
  };

  return (
    <>
      <nav className="navbar navbar-expand-lg ">
        <div className="container-fluid">
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarTogglerDemo01"
            aria-controls="navbarTogglerDemo01"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon" />
          </button>
          <div className="collapse navbar-collapse" id="navbarTogglerDemo01">
            <ul className="navbar-nav me-auto mb-2 mb-lg-0">
              <li className="nav-item">
                <NavLink className={navClass} aria-current="page" to="/">
                  Home
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className={navClass} to="/hospitals">
                  <FaBuilding /> Hospitals
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className={navClass} to="/doctors">
                  Doctors
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className={navClass} to="/doctors?panel=true">
                  Doctor Panel
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className={navClass} to="/contact">
                  Contact
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className={navClass} to="/reviews">
                  Reviews
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className={navClass} to="/gallery">
                  Gallery
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className={navClass} to="/about">
                  About
                </NavLink>
              </li>
            </ul>
            <div className="navbar-actions">
              {user && <NotificationsBell />}
              <button
                className="theme-toggle"
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === "dark" ? "day" : "night"} theme`}
                title={theme === "dark" ? "Day mode" : "Night mode"}
              >
                {theme === "dark" ? <FaSun /> : <FaMoon />}
                <span>{theme === "dark" ? "Day" : "Night"}</span>
              </button>
              <Link to={"/doctors"} className="btn nav-cta">
                Book Appointment
              </Link>
            </div>
            {/* login user */}
            <ul className="navbar-nav ms-auto mb-2 mb-lg-0">
              {user ? (
                <>
                  <li className="nav-item">
                    <NavLink
                      className="nav-login-pill account-favorites-pill"
                      to="/user/favorites"
                    >
                      <FaHeart />
                      Favorites
                    </NavLink>
                  </li>
                  <li className="nav-item">
                    <NavLink
                      className="nav-login-pill account-pill"
                      to="/user/dashboard"
                    >
                      <FaUserCircle />
                      My Account
                    </NavLink>
                  </li>
                </>
              ) : (
                <li className="nav-item">
                  <NavLink className="nav-login-pill" to="/login">
                    <FaLock />
                    Login
                  </NavLink>
                </li>
              )}
            </ul>
          </div>
        </div>
      </nav>
    </>
  );
};

export default NavMenu;
