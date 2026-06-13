import React, { useEffect, useMemo, useState } from "react";
import Menus from "./Menus";
import Footer from "./Footer";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { getAnalytics, getStats } from "../../redux/actions/userAction";
import {
  getNotifications,
  markAllNotificationsRead,
  updateNotificationReadStatus,
} from "../../redux/actions/notificationActions";
import {
  FaArrowLeft,
  FaBell,
  FaCalendarTimes,
  FaCheckDouble,
  FaChevronDown,
  FaCog,
  FaEnvelope,
  FaMoneyBillWave,
  FaShieldAlt,
  FaSignOutAlt,
  FaStar,
  FaStethoscope,
  FaUserCircle,
  FaUserPlus,
  FaMoon,
  FaSun
} from "react-icons/fa";
import { logout } from "../../redux/slice/authSlice";
import toast from "../../utils/notify";
import AdminActionButton from "../common/AdminActionButton";
import API from "../../Api/API";

const Layout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem("adminTheme") || "light");
  const { user } = useSelector((state) => state.auth);
  const { notifications, unreadCount } = useSelector((state) => state.notifications);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    document.body.classList.toggle("admin-dark", nextTheme === "dark");
    document.body.dataset.theme = nextTheme;
    localStorage.setItem("adminTheme", nextTheme);
  };

  const notificationIcons = {
    appointment_new: <FaBell />,
    appointment_cancelled: <FaCalendarTimes />,
    payment_success: <FaMoneyBillWave />,
    patient_registered: <FaUserPlus />,
    doctor_added: <FaStethoscope />,
    doctor_updated: <FaStethoscope />,
    doctor_deleted: <FaStethoscope />,
    review_submitted: <FaStar />,
    review_reported: <FaShieldAlt />,
    message_received: <FaEnvelope />,
    admin_action: <FaShieldAlt />,
  };

  const confirmLogout = async () => {
    try {
      await API.post("/user/logout");
    } catch {
      // Local logout should still complete if the session is already expired.
    }
    dispatch(logout());
    setLogoutOpen(false);
    toast.success("Logout Successfully");
    localStorage.removeItem("appData");
    navigate("/", { replace: true });
  };

  const markNotificationRead = (notification) => {
    if (!notification?.isRead) {
      dispatch(updateNotificationReadStatus({ id: notification._id, isRead: true }));
    }
  };

  const markAllRead = () => {
    dispatch(markAllNotificationsRead(true));
  };

  useEffect(() => {
    if (location.pathname !== "/earnings") {
      dispatch(getAnalytics());
      dispatch(getStats());
    }
    if (location.pathname !== "/notifications") {
      dispatch(getNotifications({ limit: 20 }));
    }
    const interval = setInterval(() => {
      if (location.pathname !== "/earnings") {
        dispatch(getAnalytics());
        dispatch(getStats());
      }
      if (location.pathname !== "/notifications") {
        dispatch(getNotifications({ limit: 20 }));
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [dispatch, location.pathname]);

  const pageTitle = useMemo(() => {
    const map = {
      "/home": "Dashboard",
      "/earnings": "Earnings Dashboard",
      "/notifications": "Notifications",
      "/messages": "Messages",
      "/reviews": "Reviews",
      "/all-users": "Patient List",
      "/all-doctors": "Doctor List",
      "/all-appointments": "Appointments",
      "/add-doctor": "Add Doctor",
    };
    return map[location.pathname] || "Admin Workspace";
  }, [location.pathname]);

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
          <Menus onLogoutRequest={() => setLogoutOpen(true)} />
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <AdminActionButton
              className="admin-topbar-back"
              icon={<FaArrowLeft />}
              onClick={() => navigate(-1)}
              title="Go back"
              variant="secondary"
            >
              Back
            </AdminActionButton>
            <div>
              <p>Anand Hospital Admin</p>
              <h1>{pageTitle}</h1>
            </div>
          </div>
          <div className="admin-topbar-actions">
            <AdminActionButton
              className="theme-btn"
              icon={theme === "dark" ? <FaSun /> : <FaMoon />}
              title="Toggle Theme"
              onClick={toggleTheme}
              variant="secondary"
            >
              {theme === "dark" ? "Day" : "Night"}
            </AdminActionButton>
            <div className={`admin-notification-menu ${notificationsOpen ? "open" : ""}`}>
              <AdminActionButton
                className="notify-btn"
                icon={<FaBell />}
                title="Notifications"
                onClick={() => setNotificationsOpen((value) => !value)}
                aria-expanded={notificationsOpen}
                variant="secondary"
              >
                {!!unreadCount && <span>{unreadCount}</span>}
                Notifications
              </AdminActionButton>
              <div className="notification-dropdown">
                <div className="notification-dropdown-head">
                  <div>
                    <strong>Notifications</strong>
                    <small>{unreadCount} unread hospital alerts</small>
                  </div>
                  <AdminActionButton
                    icon={<FaCheckDouble />}
                    onClick={markAllRead}
                    disabled={!unreadCount}
                    variant="primary"
                  >
                    Read all
                  </AdminActionButton>
                </div>
                <div className="notification-dropdown-list">
                  {(notifications || []).slice(0, 6).map((notification) => (
                    <button
                      type="button"
                      className={`notification-dropdown-item ${notification.isRead ? "read" : "unread"}`}
                      key={notification._id}
                      onClick={() => {
                        markNotificationRead(notification);
                        if (notification.link) navigate(notification.link);
                      }}
                    >
                      <span>{notificationIcons[notification.type] || <FaBell />}</span>
                      <div>
                        <strong>{notification.title}</strong>
                        <small>{notification.message}</small>
                        <em>{new Date(notification.createdAt).toLocaleString()}</em>
                      </div>
                    </button>
                  ))}
                  {!notifications?.length && (
                    <div className="notification-dropdown-empty">No notifications yet.</div>
                  )}
                </div>
                <button
                  className="notification-dropdown-footer"
                  type="button"
                  onClick={() => {
                    setNotificationsOpen(false);
                    navigate("/notifications");
                  }}
                >
                  View notification center
                </button>
              </div>
            </div>
            <div className={`admin-profile-menu ${profileOpen ? "open" : ""}`}>
              <AdminActionButton
                className="profile-chip profile-trigger"
                icon={<FaUserCircle />}
                onClick={() => setProfileOpen((value) => !value)}
                aria-expanded={profileOpen}
                variant="secondary"
              >
                <div>
                  <strong>{user?.name || "Admin"}</strong>
                  <small>{user?.email || "admin@doctorcare.com"}</small>
                </div>
                <FaChevronDown className="profile-chevron" />
              </AdminActionButton>
              <div className="profile-dropdown">
                <div className="profile-dropdown-head">
                  <FaUserCircle />
                  <div>
                    <strong>{user?.name || "Admin"}</strong>
                    <small>Appointment administrator</small>
                  </div>
                </div>
                <AdminActionButton
                  icon={<FaUserCircle />}
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/admin-profile");
                  }}
                  variant="primary"
                >
                  View Profile
                </AdminActionButton>
                <AdminActionButton
                  icon={<FaCog />}
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/settings");
                  }}
                  variant="primary"
                >
                  Settings
                </AdminActionButton>
                <AdminActionButton
                  icon={<FaShieldAlt />}
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/manage-account");
                  }}
                  variant="primary"
                >
                  Manage Account
                </AdminActionButton>
                <AdminActionButton
                  icon={<FaSignOutAlt />}
                  onClick={() => {
                    setProfileOpen(false);
                    setLogoutOpen(true);
                  }}
                  variant="primary"
                >
                  Logout
                </AdminActionButton>
              </div>
            </div>
          </div>
        </header>
          <div className="admin-content">
            {children}
          </div>
          <Footer />
      </main>
      {logoutOpen && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-confirm-modal">
            <h3>Are you sure you want to logout?</h3>
            <p>Your current admin session will be closed and the Login Page will open.</p>
            <div className="admin-inline-actions">
              <button type="button" className="btn btn-light" onClick={() => setLogoutOpen(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-danger" onClick={confirmLogout}>
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;
