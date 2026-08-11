import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import {
  getAllAppointments,
  getLoginUserDetails,
  getMyWebMessages,
} from "../../redux/actions/authActions";
import {
  FaArrowRight,
  FaBell,
  FaCalendarCheck,
  FaClipboardList,
  FaComments,
  FaEnvelopeOpenText,
  FaHeart,
  FaHeartbeat,
  FaIdCard,
  FaMoneyBillWave,
  FaShieldAlt,
  FaStethoscope,
  FaUserCircle,
} from "react-icons/fa";
import CountUp from "react-countup";
import API from "../../Api/API";
import "./User.css";

const formatMoney = (value) => `Rs ${Number(value || 0).toLocaleString("en-IN")}`;
const prettyStatus = (value) => (value || "pending").replace("_", " ");

const getDoctorName = (appointment) =>
  appointment?.doctorName || appointment?.doctorId?.name || "Doctor details";

const getAppointmentDate = (appointment) =>
  appointment?.slotDate || appointment?.bookingDate || "Date pending";

const getAppointmentTime = (appointment) =>
  appointment?.slotTime || appointment?.bookingTime || "Time pending";

const formatReminderTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 18) return "Good Afternoon";
  return "Good Evening";
};

const PatientDashboard = () => {
  const dispatch = useDispatch();
  const { user, appointments, webMessages } = useSelector((state) => state.auth);
  const appointmentList = appointments || [];
  const messages = webMessages || [];
  const [reminderNotifications, setReminderNotifications] = useState([]);

  useEffect(() => {
    const appData = JSON.parse(localStorage.getItem("appData") || "null");
    const userId = appData?.user?._id;

    if (userId) {
      dispatch(getLoginUserDetails(userId));
      dispatch(getAllAppointments(userId));
      dispatch(getMyWebMessages());
    }
  }, [dispatch]);

  useEffect(() => {
    const loadReminderNotifications = async () => {
      try {
        const { data } = await API.get(
          "/notification/get-all?type=appointment_reminder&limit=10",
        );
        setReminderNotifications(data.notifications || []);
      } catch {
        // Reminders are non-critical; the dashboard still renders from
        // appointment data even if the notification feed fails.
      }
    };
    loadReminderNotifications();
  }, []);

  const nextAppointment = useMemo(
    () =>
      appointmentList.find((appointment) =>
        ["pending", "confirmed"].includes(appointment?.status)
      ) || appointmentList[0],
    [appointmentList]
  );

  const remindersToShow = useMemo(() => {
    const fromNotifications = (reminderNotifications || []).map((item) => ({
      _id: item._id,
      title: item.title || "Appointment reminder",
      message: item.message,
      at: item.createdAt,
      link: item.link || "/user/appointments",
    }));
    const fromAppointment = (nextAppointment?.reminders || []).map(
      (reminder, index) => ({
        _id: `${nextAppointment?._id}-${index}`,
        title: (reminder.type || "reminder").replace(/_/g, " "),
        message: reminder.message,
        at: reminder.remindAt,
        link: `/user/appointments/${nextAppointment?._id}`,
      }),
    );
    return [...fromNotifications, ...fromAppointment];
  }, [reminderNotifications, nextAppointment]);

  const dashboardStats = useMemo(
    () => [
      {
        label: "Appointments",
        value: appointmentList.length,
        icon: <FaCalendarCheck />,
        color: "#3b82f6"
      },
      {
        label: "Confirmed",
        value: appointmentList.filter((item) => item?.status === "confirmed").length,
        icon: <FaClipboardList />,
        color: "#10b981"
      },
      {
        label: "Care Spend",
        value: appointmentList.reduce((sum, item) => sum + Number(item?.amount || 0), 0),
        isCurrency: true,
        icon: <FaMoneyBillWave />,
        color: "#f59e0b"
      },
      {
        label: "Contact Replies",
        value: messages.filter((message) => message?.adminReply).length,
        icon: <FaEnvelopeOpenText />,
        color: "#8b5cf6"
      },
    ],
    [appointmentList, messages]
  );

  const profileCompletion = useMemo(() => {
    const fields = [user?.name, user?.email, user?.phone, user?.gender, user?.dob, user?.address];
    return Math.round((fields.filter(Boolean).length / fields.length) * 100);
  }, [user]);

  const latestReply = messages.find((message) => message?.adminReply);
  const waitingMessages = messages.filter((message) => !message?.adminReply).length;

  return (
    <main className="patient-dashboard-page">
      <section className="patient-dashboard-hero premium-patient-banner">
        <div>
          <span className="eyebrow dynamic-greeting">{getGreeting()}, {user?.name || "Patient"} ??</span>
          <h1>Welcome to your personalized care command center.</h1>
          <p>Your appointments, replies, payments, and profile readiness in one premium workspace.</p>
        </div>
        <div className="patient-dashboard-actions">
          <Link className="btn btn-primary premium-action hover-lift" to="/doctors">
            <FaStethoscope /> Book Doctor
          </Link>
          <Link className="btn btn-light premium-action hover-lift" to="/user/profile">
            <FaUserCircle /> Profile
          </Link>
        </div>
      </section>

      <section className="patient-dashboard-stats premium-metric-grid">
        {dashboardStats.map((item) => (
          <article className="metric-card premium-card hover-lift" key={item.label}>
            <div className="metric-icon" style={{ backgroundColor: `${item.color}20`, color: item.color }}>
              {item.icon}
            </div>
            <div className="metric-info">
              <p>{item.label}</p>
              <strong>
                {item.isCurrency ? "Rs " : ""}
                <CountUp end={item.value || 0} duration={2.5} separator="," />
              </strong>
            </div>
          </article>
        ))}
      </section>

      <section className="patient-dashboard-grid">
        <article className="patient-care-card premium-card next-appointment-card">
          <div className="patient-card-head">
            <div>
              <span>Next care step</span>
              <h2>Upcoming Appointment</h2>
            </div>
            <div className="icon-badge" style={{ backgroundColor: "#3b82f620", color: "#3b82f6" }}>
               <FaCalendarCheck />
            </div>
          </div>

          {nextAppointment ? (
            <>
              <h3>{getDoctorName(nextAppointment)}</h3>
              <div className="patient-care-detail-grid">
                <span>{getAppointmentDate(nextAppointment)}</span>
                <span>{getAppointmentTime(nextAppointment)}</span>
                <span className={`status-pill ${nextAppointment?.status}`}>{prettyStatus(nextAppointment?.status)}</span>
                <span>{formatMoney(nextAppointment?.amount)}</span>
              </div>
              
              {nextAppointment?.reminders && nextAppointment.reminders.length > 0 && (
                <div className="patient-reminders-panel mt-3 mb-2 p-3 bg-light rounded premium-reminder-box">
                  <h6 className="mb-2 d-flex align-items-center gap-2"><FaEnvelopeOpenText className="text-primary"/> Upcoming Reminders</h6>
                  <ul className="list-unstyled mb-0">
                    {nextAppointment.reminders.map((reminder, idx) => (
                      <li key={idx} className="small text-muted mb-1 d-flex align-items-center gap-2">
                        <span className="dot"></span>
                        <span><strong>{(reminder.type || "").replace(/_/g, " ")}:</strong> {reminder.message}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <Link className="patient-card-link premium-link-btn mt-3" to="/user/appointments">
                View appointments <FaArrowRight />
              </Link>
            </>
          ) : (
            <div className="patient-empty-mini text-center py-4">
              <div className="empty-icon text-muted mb-2 fs-3"><FaCalendarCheck /></div>
              <p className="text-muted">No upcoming appointment yet.</p>
              <Link className="btn btn-outline-primary btn-sm mt-2" to="/doctors">Find a doctor <FaArrowRight /></Link>
            </div>
          )}
        </article>

        <article className="patient-care-card premium-card reminders-card">
          <div className="patient-card-head">
            <div>
              <span>Stay on schedule</span>
              <h2>Appointment Reminders</h2>
            </div>
            <div className="icon-badge" style={{ backgroundColor: "#f59e0b20", color: "#f59e0b" }}>
              <FaBell />
            </div>
          </div>
          {remindersToShow.length > 0 ? (
            <ul className="patient-reminder-list">
              {remindersToShow.slice(0, 5).map((reminder) => (
                <li key={reminder._id}>
                  <Link to={reminder.link || "/user/appointments"} className="patient-reminder-item">
                    <FaBell className="reminder-item-icon" />
                    <div>
                      <strong>{reminder.title}</strong>
                      <p>{reminder.message}</p>
                      <small>{formatReminderTime(reminder.at)}</small>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="patient-reply-preview muted text-center py-3">
              <strong>No reminders yet</strong>
              <p className="small text-muted">
                Reminders appear here a day before your appointment.
              </p>
            </div>
          )}
          <Link className="patient-card-link premium-link-btn" to="/user/appointments">
            View appointments <FaArrowRight />
          </Link>
        </article>

        <article className="patient-care-card premium-card">
          <div className="patient-card-head">
            <div>
              <span>Message desk</span>
              <h2>Contact Replies</h2>
            </div>
            <div className="icon-badge" style={{ backgroundColor: "#8b5cf620", color: "#8b5cf6" }}>
              <FaComments />
            </div>
          </div>
          {latestReply ? (
            <div className="patient-reply-preview premium-reply-box">
              <strong>{latestReply.subject || "General inquiry"}</strong>
              <p>{latestReply.adminReply}</p>
            </div>
          ) : (
            <div className="patient-reply-preview muted text-center py-3">
              <strong>{waitingMessages ? `${waitingMessages} waiting` : "No replies yet"}</strong>
              <p className="small text-muted">Admin replies from the contact page will appear here.</p>
            </div>
          )}
          <Link className="patient-card-link premium-link-btn" to="/contact">
            Open contact center <FaArrowRight />
          </Link>
        </article>

        <article className="patient-care-card premium-card profile-readiness-card">
          <div className="patient-card-head">
            <div>
              <span>Account trust</span>
              <h2>Profile Readiness</h2>
            </div>
            <div className="icon-badge" style={{ backgroundColor: "#10b98120", color: "#10b981" }}>
              <FaShieldAlt />
            </div>
          </div>
          <div className="patient-profile-meter premium-meter">
            <strong><CountUp end={profileCompletion} />%</strong>
            <div className="progress-bar-wrapper">
              <div className="progress-bar-fill" style={{ width: `${profileCompletion}%` }}></div>
            </div>
          </div>
          <p className="small text-muted mt-3">Complete phone, address, date of birth, and gender details for smoother appointment handling.</p>
          
          {profileCompletion < 100 && (
             <div className="profile-suggestions mt-2">
                <span className="text-warning small d-block mb-1"><strong>Action needed:</strong> Please complete missing fields</span>
             </div>
          )}

          <Link className="patient-card-link premium-link-btn" to="/user/profile">
            Update profile <FaArrowRight />
          </Link>
        </article>

        <article className="patient-care-card premium-card patient-quick-card">
          <div className="patient-card-head">
            <div>
              <span>Quick actions</span>
              <h2>Care Shortcuts</h2>
            </div>
            <div className="icon-badge" style={{ backgroundColor: "#f59e0b20", color: "#f59e0b" }}>
              <FaIdCard />
            </div>
          </div>
          <div className="patient-shortcut-list premium-shortcuts">
            <Link to="/doctors" className="hover-lift"><FaStethoscope /> Find specialist</Link>
            <Link to="/user/appointments" className="hover-lift"><FaCalendarCheck /> My appointments</Link>
            <Link to="/user/favorites" className="hover-lift"><FaHeart /> My favorites</Link>
            <Link to="/contact" className="hover-lift"><FaEnvelopeOpenText /> Message replies</Link>
            <Link to="/reviews" className="hover-lift"><FaComments /> Patient reviews</Link>
          </div>
        </article>
      </section>
    </main>
  );
};

export default PatientDashboard;
