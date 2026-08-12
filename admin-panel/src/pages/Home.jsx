import React, { useEffect, useMemo } from "react";
import Layout from "../components/Layout/Layout";
import { useDispatch, useSelector } from "react-redux";
import { getUserData } from "../redux/actions/authActions";
import { getAnalytics, getStats } from "../redux/actions/userAction";
import { getNotifications } from "../redux/actions/notificationActions";
import {
  FaBell,
  FaCalendarCheck,
  FaComments,
  FaRupeeSign,
  FaUserCog,
  FaStethoscope,
  FaUserInjured,
  FaChartLine,
  FaChartPie,
  FaHospital,
  FaUsers,
  FaPlus,
  FaVideo,
  FaCog,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import CountUp from "react-countup";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from "recharts";

const formatMoney = (value) => `Rs ${Number(value || 0).toLocaleString("en-IN")}`;

const hasChartData = (data, key) =>
  Array.isArray(data) && data.some((item) => Number(item?.[key] || 0) > 0);

const notificationIcons = {
  appointment_new: <FaBell />,
  appointment_cancelled: <FaCalendarCheck />,
  payment_success: <FaRupeeSign />,
  patient_registered: <FaUsers />,
  doctor_added: <FaStethoscope />,
  doctor_updated: <FaStethoscope />,
  doctor_deleted: <FaStethoscope />,
  review_submitted: <FaBell />,
  review_reported: <FaBell />,
  message_received: <FaBell />,
  admin_action: <FaBell />,
};

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 18) return "Good Afternoon";
  return "Good Evening";
};

const Home = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    dispatch(getUserData());
    dispatch(getStats());
    dispatch(getAnalytics());
    dispatch(getNotifications({ limit: 8 }));
  }, [dispatch]);

  const { user } = useSelector((state) => state.auth);
  const { stats, analytics } = useSelector((state) => state.user);
  const { notifications, unreadCount } = useSelector((state) => state.notifications);

  const metricCards = useMemo(
    () => [
      {
        label: "Total Hospitals",
        value: stats?.totalHospitals || analytics?.totalHospitals || 0,
        icon: <FaHospital />,
        note: `${analytics?.activeHospitals || 0} active on the platform`,
        color: "#0d9488"
      },
      {
        label: "Total Doctors",
        value: stats?.totalDoctors || analytics?.totalDoctors || 0,
        icon: <FaStethoscope />,
        note: "Manage specialist profiles",
        color: "#3b82f6"
      },
      {
        label: "Total Users",
        value: stats?.totalUsers || analytics?.totalPatients || 0,
        icon: <FaUsers />,
        note: "Registered patient accounts",
        color: "#8b5cf6"
      },
      {
        label: "Total Appointments",
        value: stats?.totalAppointments || analytics?.totalAppointments || 0,
        icon: <FaCalendarCheck />,
        note: "All-time bookings",
        color: "#10b981"
      },
      {
        label: "This Month",
        value: analytics?.currentMonthAppointments || analytics?.liveMonthlyStatistics?.appointments || 0,
        icon: <FaChartLine />,
        note: `${analytics?.previousMonthComparison || analytics?.liveMonthlyStatistics?.appointmentChange || 0}% vs previous month`,
        color: "#f59e0b"
      },
      {
        label: "Month Revenue",
        value: analytics?.currentMonthRevenue || analytics?.liveMonthlyStatistics?.revenue || 0,
        isCurrency: true,
        icon: <FaRupeeSign />,
        note: `${formatMoney(analytics?.previousMonthRevenue || analytics?.liveMonthlyStatistics?.previousRevenue)} previous month`,
        color: "#ef4444"
      },
    ],
    [analytics, stats]
  );

  const appointmentStatus = [
    { name: "Pending", value: analytics?.pendingAppointments || 0, color: "#f59e0b" },
    { name: "Confirmed", value: analytics?.confirmedAppointments || 0, color: "#3b82f6" },
    { name: "Completed", value: analytics?.completedAppointments || 0, color: "#10b981" },
    { name: "Missed", value: analytics?.missedAppointments || stats?.missedAppointments || 0, color: "#ef4444" },
  ];

  const monthlyData = (analytics?.monthlyAppointmentComparison || []).map((item) => ({
    name: item.label,
    appointments: item.appointments || 0,
    revenue: item.revenue || 0,
  }));

  const patientGrowthData = (analytics?.currentMonthPatientGrowthChart || []).map((item) => ({
    name: item.label,
    patients: item.patients || 0,
  }));

  const hasMonthlyAppointments = hasChartData(monthlyData, "appointments");
  const hasPatientGrowth = hasChartData(patientGrowthData, "patients");
  const liveMonthlyStats = analytics?.liveMonthlyStatistics || {};

  return (
    <Layout>
      <section className="dashboard-hero appointment-admin-hero premium-banner">
        <div>
          <span className="eyebrow dynamic-greeting">{getGreeting()}, {user?.name || "Admin"} ??</span>
          <h2>Here is what's happening across the HealPoint platform.</h2>
          <div className="banner-stats">
            <div className="banner-stat">
              <strong><CountUp end={analytics?.currentMonthAppointments || liveMonthlyStats.appointments || 0} /></strong>
              <span>Current Month Appointments</span>
            </div>
            <div className="banner-stat">
              <strong>{formatMoney(analytics?.currentMonthRevenue || liveMonthlyStats.revenue || 0)}</strong>
              <span>Current Month Revenue</span>
            </div>
          </div>
        </div>
        <button className="btn btn-primary premium-action" onClick={() => navigate("/hospitals")}>
          Manage Hospitals
        </button>
      </section>

      <div className="metric-grid premium-metric-grid">
        {metricCards.map((card) => (
        <article className="metric-card premium-card hover-lift" key={card.label}>
            <div className="metric-icon" style={{ backgroundColor: `${card.color}20`, color: card.color }}>
              {card.icon}
            </div>
            <div className="metric-info">
              <p>{card.label}</p>
              <strong>
                {card.isCurrency ? "Rs " : ""}
                <CountUp end={card.value || 0} duration={2.5} separator="," />
              </strong>
              <span>{card.note}</span>
            </div>
          </article>
        ))}
      </div>

      <section className="ai-admin-grid appointment-admin-grid premium-charts-grid">
        <article className="panel-card premium-card chart-card">
          <div className="panel-heading">
            <h3><FaChartLine /> Monthly Appointments</h3>
            <span>
              {analytics?.currentMonthAppointments || liveMonthlyStats.appointments || 0} this month,{" "}
              {analytics?.previousMonthAppointments || liveMonthlyStats.previousAppointments || 0} previous
            </span>
          </div>
          <div className="chart-wrapper" style={{ height: "300px", marginTop: "1rem" }}>
            {hasMonthlyAppointments ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip cursor={{ fill: "transparent" }} contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 15px rgba(0,0,0,0.1)" }} />
                  <Bar dataKey="appointments" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state h-100 d-flex align-items-center justify-content-center">
                No Data Available
              </div>
            )}
          </div>
        </article>

        <article className="panel-card premium-card chart-card">
          <div className="panel-heading">
            <h3><FaChartPie /> Appointment Status</h3>
            <span>Live distribution from database</span>
          </div>
          <div className="chart-wrapper d-flex align-items-center justify-content-center" style={{ height: "300px", marginTop: "1rem" }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={appointmentStatus.filter(s => s.value > 0).length ? appointmentStatus.filter(s => s.value > 0) : [{ name: 'No Data', value: 1, color: '#e2e8f0' }]}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {appointmentStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 15px rgba(0,0,0,0.1)" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-legend d-flex justify-content-center gap-3 flex-wrap mt-2">
            {appointmentStatus.map((item) => (
               <div key={item.name} className="d-flex align-items-center gap-1 small text-muted">
                 <span style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: item.color, display: "inline-block" }}></span>
                 {item.name}
               </div>
            ))}
          </div>
        </article>
      </section>

      <section className="ai-admin-grid appointment-admin-grid premium-charts-grid mt-4">
        <article className="panel-card premium-card chart-card">
           <div className="panel-heading">
            <h3><FaChartLine /> Patient Growth</h3>
            <span>{analytics?.currentMonthPatientGrowth || liveMonthlyStats.patients || 0} new patients this month</span>
          </div>
          <div className="chart-wrapper" style={{ height: "250px", marginTop: "1rem" }}>
            {hasPatientGrowth ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={patientGrowthData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 15px rgba(0,0,0,0.1)" }} />
                  <Line type="monotone" dataKey="patients" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4, fill: "#8b5cf6", strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state h-100 d-flex align-items-center justify-content-center">
                No Data Available
              </div>
            )}
          </div>
        </article>

        <article className="panel-card premium-card quick-actions-panel">
          <div className="panel-heading">
            <h3><FaComments /> Quick Links</h3>
            <span>Fast navigation</span>
          </div>
          <div className="quick-action-grid premium-action-grid">
            <button className="btn btn-light premium-hover" onClick={() => navigate("/hospitals")}><FaPlus /> Add Hospital</button>
            <button className="btn btn-light premium-hover" onClick={() => navigate("/hospitals")}><FaHospital /> Manage Hospitals</button>
            <button className="btn btn-light premium-hover" onClick={() => navigate("/admin-management")}><FaUserCog /> Manage Hospital Admins</button>
            <button className="btn btn-light premium-hover" onClick={() => navigate("/video-guide")}><FaVideo /> Manage Video Guide</button>
            <button className="btn btn-light premium-hover" onClick={() => navigate("/settings")}><FaCog /> Platform Settings</button>
            <button className="btn btn-light premium-hover" onClick={() => navigate("/notifications")}><FaBell /> Notifications</button>
          </div>
        </article>
      </section>

      <section className="panel-card premium-card mt-4">
        <div className="panel-heading">
          <h3><FaBell /> Recent Activity</h3>
          <span>Latest platform alerts</span>
        </div>
        {(notifications || []).length ? (
          <div className="recent-activity-list">
            {(notifications || []).slice(0, 6).map((notification) => (
              <div className="recent-activity-item" key={notification._id}>
                <span className="recent-activity-icon">{notificationIcons[notification.type] || <FaBell />}</span>
                <div>
                  <strong>{notification.title}</strong>
                  <p>{notification.message}</p>
                  <small>{new Date(notification.createdAt).toLocaleString()}</small>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">No recent activity yet.</div>
        )}
      </section>
    </Layout>
  );
};

export default Home;
