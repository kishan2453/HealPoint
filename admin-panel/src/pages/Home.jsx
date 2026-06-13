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
  FaStar,
  FaStethoscope,
  FaUserInjured,
  FaChartLine,
  FaChartPie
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
        label: "Total Doctors",
        value: stats?.totalDoctors || analytics?.totalDoctors || 0,
        icon: <FaStethoscope />,
        note: "Manage specialist profiles",
        color: "#3b82f6"
      },
      {
        label: "Appointments",
        value: analytics?.totalAppointments || 0,
        icon: <FaCalendarCheck />,
        note: `${analytics?.pendingAppointments || 0} pending confirmations`,
        color: "#10b981"
      },
      {
        label: "Total Patients",
        value: stats?.totalUsers || analytics?.totalPatients || 0,
        icon: <FaUserInjured />,
        note: "Patient records and visits",
        color: "#8b5cf6"
      },
      {
        label: "Total Earnings",
        value: stats?.earnings || analytics?.totalRevenue || 0,
        isCurrency: true,
        icon: <FaRupeeSign />,
        note: `${formatMoney(analytics?.todayRevenue)} today`,
        color: "#f59e0b"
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

  // Realistic mock data for UI enhancement presentation
  const monthlyData = [
    { name: "Jan", appointments: 120 },
    { name: "Feb", appointments: 150 },
    { name: "Mar", appointments: 200 },
    { name: "Apr", appointments: 180 },
    { name: "May", appointments: 250 },
    { name: "Jun", appointments: Math.max(260, analytics?.totalAppointments || 0) },
  ];

  const patientGrowthData = [
    { name: "W1", patients: 20 },
    { name: "W2", patients: 45 },
    { name: "W3", patients: 85 },
    { name: "W4", patients: Math.max(120, stats?.totalUsers || 0) },
  ];

  return (
    <Layout>
      <section className="dashboard-hero appointment-admin-hero premium-banner">
        <div>
          <span className="eyebrow dynamic-greeting">{getGreeting()}, {user?.name || "Admin"} 👋</span>
          <h2>Here is what's happening with your clinic today.</h2>
          <div className="banner-stats">
            <div className="banner-stat">
              <strong><CountUp end={analytics?.todayAppointments || 0} /></strong>
              <span>Today's Appointments</span>
            </div>
            <div className="banner-stat">
              <strong><CountUp end={analytics?.pendingAppointments || 0} /></strong>
              <span>Pending Approvals</span>
            </div>
          </div>
        </div>
        <button className="btn btn-primary premium-action" onClick={() => navigate("/all-appointments")}>
          View Appointments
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
            <span>6-month growth</span>
          </div>
          <div className="chart-wrapper" style={{ height: "300px", marginTop: "1rem" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: "transparent" }} contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 15px rgba(0,0,0,0.1)" }} />
                <Bar dataKey="appointments" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="panel-card premium-card chart-card">
          <div className="panel-heading">
            <h3><FaChartPie /> Appointment Status</h3>
            <span>Distribution overview</span>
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
            <span>Weekly patient acquisition</span>
          </div>
          <div className="chart-wrapper" style={{ height: "250px", marginTop: "1rem" }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={patientGrowthData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 15px rgba(0,0,0,0.1)" }} />
                <Line type="monotone" dataKey="patients" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4, fill: "#8b5cf6", strokeWidth: 2 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="panel-card premium-card quick-actions-panel">
          <div className="panel-heading">
            <h3><FaComments /> Quick Links</h3>
            <span>Fast navigation</span>
          </div>
          <div className="quick-action-grid premium-action-grid">
            <button className="btn btn-light premium-hover" onClick={() => navigate("/add-doctor")}>Add Doctor</button>
            <button className="btn btn-light premium-hover" onClick={() => navigate("/all-doctors")}>Manage Doctors</button>
            <button className="btn btn-light premium-hover" onClick={() => navigate("/all-users")}>View Patients</button>
            <button className="btn btn-light premium-hover" onClick={() => navigate("/reviews")}><FaStar /> Reviews</button>
            <button className="btn btn-light premium-hover" onClick={() => navigate("/messages")}><FaComments /> Messages</button>
            <button className="btn btn-light premium-hover" onClick={() => navigate("/earnings")}><FaRupeeSign /> Earnings</button>
          </div>
        </article>
      </section>
    </Layout>
  );
};

export default Home;
