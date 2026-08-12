import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
  FaBell,
  FaCalendarCheck,
  FaCheckDouble,
  FaChevronRight,
  FaComments,
  FaCreditCard,
  FaFileMedical,
  FaShieldAlt,
} from "react-icons/fa";
import { formatDistanceToNow } from "date-fns";
import API from "../../../Api/API";
import toast from "../../../utils/notify";
import { useLanguage } from "../../../i18n";
import "./NotificationsBell.css";

const typeMeta = {
  appointment_reminder: { icon: <FaBell />, color: "#f59e0b" },
  appointment_new: { icon: <FaCalendarCheck />, color: "#2563eb" },
  appointment_booked: { icon: <FaCalendarCheck />, color: "#059669" },
  appointment_accepted: { icon: <FaCalendarCheck />, color: "#059669" },
  appointment_rejected: { icon: <FaCalendarCheck />, color: "#dc2626" },
  appointment_cancelled: { icon: <FaCalendarCheck />, color: "#dc2626" },
  appointment_rescheduled: { icon: <FaCalendarCheck />, color: "#7c3aed" },
  appointment_completed: { icon: <FaCheckDouble />, color: "#059669" },
  payment_success: { icon: <FaCreditCard />, color: "#059669" },
  review_received: { icon: <FaComments />, color: "#8b5cf6" },
  review_submitted: { icon: <FaComments />, color: "#8b5cf6" },
  message_received: { icon: <FaComments />, color: "#0891b2" },
  prescription_uploaded: { icon: <FaFileMedical />, color: "#2563eb" },
  report_uploaded: { icon: <FaFileMedical />, color: "#2563eb" },
  doctor_verified: { icon: <FaShieldAlt />, color: "#059669" },
  admin_action: { icon: <FaShieldAlt />, color: "#64748b" },
};

const defaultMeta = { icon: <FaBell />, color: "#64748b" };

const notifLink = (item) => {
  if (item?.link) return item.link;
  if (item?.type?.startsWith("appointment")) {
    return item.refModel === "appointment" && item.refId
      ? `/user/appointments/${item.refId}`
      : "/user/appointments";
  }
  if (item?.type?.startsWith("review")) return "/reviews";
  if (item?.type?.startsWith("message")) return "/contact";
  return "/user/dashboard";
};

const NotificationsBell = () => {
  const [open, setOpen] = useState(false);
  const { t } = useLanguage();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const rootRef = useRef(null);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/notification/get-all?limit=20");
      setNotifications(data.notifications || []);
    } catch {
      // silently fail – the bell just stays empty
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    loadNotifications();
  }, [open]);

  useEffect(() => {
    const onDocumentClick = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocumentClick);
    return () => document.removeEventListener("mousedown", onDocumentClick);
  }, []);

  const unreadCount = notifications.filter((item) => !item.isRead).length;

  const markAllRead = async () => {
    if (markingAll) return;
    setMarkingAll(true);
    try {
      await API.patch("/notification/mark-all", { isRead: true });
      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true })),
      );
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Could not update notifications",
      );
    } finally {
      setMarkingAll(false);
    }
  };

  const markOneRead = async (item) => {
    if (item.isRead) return;
    setNotifications((current) =>
      current.map((n) => (n._id === item._id ? { ...n, isRead: true } : n)),
    );
    try {
      await API.patch(`/notification/read/${item._id}`, { isRead: true });
    } catch {
      // ignored – optimistic update is acceptable here
    }
  };

  return (
    <div className="notifications-bell-wrap" ref={rootRef}>
      <button
        type="button"
        className={`notifications-bell ${open ? "open" : ""}`}
        onClick={() => setOpen((value) => !value)}
        aria-label={`${t("Notifications")}${unreadCount ? ` (${unreadCount} ${t("unread")})` : ""}`}
        aria-expanded={open}
      >
        <FaBell />
        {unreadCount > 0 && (
          <span className="notifications-bell-badge">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>
{open && (
        <div className="notifications-dropdown">
          <div className="notifications-dropdown-header">
            <strong>{t("Notifications")}</strong>
            {unreadCount > 0 && (
              <button type="button" onClick={markAllRead} disabled={markingAll}>
                <FaCheckDouble />{" "}
                {markingAll ? t("Marking...") : t("Mark all read")}
              </button>
            )}
          </div>

          <div className="notifications-list">
            {loading && notifications.length === 0 && (
              <div className="notifications-empty">
                {t("Loading notifications…")}
              </div>
            )}
            {!loading && notifications.length === 0 && (
              <div className="notifications-empty">
                <FaBell /> {t("No notifications yet")}
              </div>
            )}
            {notifications.map((item) => {
              const meta = typeMeta[item?.type] || defaultMeta;
              return (
                <Link
                  key={item._id}
                  to={notifLink(item)}
                  className={`notifications-item ${item.isRead ? "read" : "unread"}`}
                  onClick={() => {
                    markOneRead(item);
                    setOpen(false);
                  }}
                >
                  <span
                    className="notifications-item-icon"
                    style={{
                      color: meta.color,
                      backgroundColor: `${meta.color}1a`,
                    }}
                  >
                    {meta.icon}
                  </span>
                  <span className="notifications-item-body">
                    <strong>{item.title}</strong>
                    <span>{item.message}</span>
                    {item.createdAt && (
                      <small>
                        {formatDistanceToNow(new Date(item.createdAt), {
                          addSuffix: true,
                        })}
                      </small>
                    )}
                  </span>
                  {!item.isRead && <span className="notifications-unread-dot" />}
                  <FaChevronRight className="notifications-item-chevron" />
                </Link>
              );
            })}
          </div>

          <Link
            to="/user/dashboard"
            className="notifications-dropdown-footer"
            onClick={() => setOpen(false)}
          >
            {t("Open account dashboard")}
          </Link>
        </div>
      )}
    </div>
  );
};

export default NotificationsBell;