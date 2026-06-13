import React, { useEffect, useMemo, useState } from "react";
import Layout from "../components/Layout/Layout";
import { useDispatch, useSelector } from "react-redux";
import toast from "../utils/notify";
import {
  deleteNotification,
  getNotifications,
  markAllNotificationsRead,
  updateNotificationReadStatus,
} from "../redux/actions/notificationActions";
import {
  FaBell,
  FaCalendarTimes,
  FaCheckDouble,
  FaEnvelope,
  FaMoneyBillWave,
  FaRegBell,
  FaShieldAlt,
  FaStar,
  FaStethoscope,
  FaTrash,
  FaUserPlus,
} from "react-icons/fa";
import ConfirmDialog from "../components/common/ConfirmDialog";

const typeMeta = {
  appointment_new: { label: "New appointment", icon: <FaBell /> },
  appointment_cancelled: { label: "Cancelled", icon: <FaCalendarTimes /> },
  payment_success: { label: "Payment", icon: <FaMoneyBillWave /> },
  patient_registered: { label: "Patient", icon: <FaUserPlus /> },
  doctor_added: { label: "New doctor", icon: <FaStethoscope /> },
  doctor_updated: { label: "Doctor", icon: <FaStethoscope /> },
  doctor_deleted: { label: "Doctor removed", icon: <FaStethoscope /> },
  review_submitted: { label: "Review", icon: <FaStar /> },
  review_reported: { label: "Review flagged", icon: <FaShieldAlt /> },
  message_received: { label: "Message", icon: <FaEnvelope /> },
  admin_action: { label: "Admin action", icon: <FaShieldAlt /> },
};

const NotificationsPage = () => {
  const dispatch = useDispatch();
  const { notifications, unreadCount, loading } = useSelector((state) => state.notifications);
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    dispatch(getNotifications({ status, type }));
    const interval = setInterval(() => {
      dispatch(getNotifications({ status, type }));
    }, 8000);
    return () => clearInterval(interval);
  }, [dispatch, status, type]);

  const stats = useMemo(() => {
    const high = notifications.filter((item) => item.priority === "high").length;
    return [
      { label: "Unread", value: unreadCount },
      { label: "Total visible", value: notifications.length },
      { label: "High priority", value: high },
    ];
  }, [notifications, unreadCount]);

  const toggleRead = async (notification) => {
    try {
      await dispatch(
        updateNotificationReadStatus({
          id: notification._id,
          isRead: !notification.isRead,
        })
      ).unwrap();
    } catch (error) {
      toast.error(error);
    }
  };

  const markAll = async () => {
    try {
      await dispatch(markAllNotificationsRead(true)).unwrap();
      dispatch(getNotifications({ status, type }));
      toast.success("Notifications marked as read");
    } catch (error) {
      toast.error(error);
    }
  };

  const removeNotification = async () => {
    if (!deleteTarget?._id) return;

    try {
      await dispatch(deleteNotification(deleteTarget._id)).unwrap();
      toast.success("Notification deleted");
      setDeleteTarget(null);
    } catch (error) {
      toast.error(error);
    }
  };

  return (
    <Layout>
      <section className="page-intro notifications-hero">
        <div>
          <span className="eyebrow">Hospital signal center</span>
          <h2>Notifications</h2>
          <p>Live operational alerts from appointments, patients, doctors, reviews, and messages.</p>
        </div>
        <button className="btn btn-primary" onClick={markAll} disabled={!unreadCount}>
          <FaCheckDouble /> Mark all read
        </button>
      </section>

      <div className="notification-stats">
        {stats.map((item) => (
          <article className="metric-card" key={item.label}>
            <div className="metric-icon"><FaRegBell /></div>
            <p>{item.label}</p>
            <strong>{item.value}</strong>
          </article>
        ))}
      </div>

      <div className="filters-row">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All status</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="all">All types</option>
          {Object.entries(typeMeta).map(([value, meta]) => (
            <option value={value} key={value}>{meta.label}</option>
          ))}
        </select>
      </div>

      <div className="notification-list">
        {notifications.map((notification) => {
          const meta = typeMeta[notification.type] || { label: "Alert", icon: <FaBell /> };
          return (
            <article
              className={`notification-card ${notification.isRead ? "read" : "unread"}`}
              key={notification._id}
            >
              <div className="notification-icon">{meta.icon}</div>
              <div>
                <div className="notification-title-row">
                  <h3>{notification.title}</h3>
                  <span>{new Date(notification.createdAt).toLocaleString()}</span>
                </div>
                <p>{notification.message}</p>
                <div className="notification-meta">
                  <span>{meta.label}</span>
                  <span>{notification.priority}</span>
                  {notification.actorName && <span>{notification.actorName}</span>}
                </div>
              </div>
              <div className="notification-actions">
                <button className="btn btn-light" onClick={() => toggleRead(notification)}>
                  {notification.isRead ? "Mark unread" : "Mark read"}
                </button>
                <button className="icon-btn danger-icon" onClick={() => setDeleteTarget(notification)} title="Delete">
                  <FaTrash />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {!notifications.length && (
        <div className="empty-state">{loading ? "Loading notifications..." : "No notifications found."}</div>
      )}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Notification"
        message={`Are you sure you want to delete "${deleteTarget?.title || "this notification"}"?`}
        details="This notification will be removed from the admin notification center."
        confirmLabel="Delete Notification"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={removeNotification}
        loading={loading}
      />
    </Layout>
  );
};

export default NotificationsPage;
