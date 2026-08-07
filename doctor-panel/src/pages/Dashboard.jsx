import React from "react";
import { Link } from "react-router-dom";

export default function Dashboard() {
  // Basic placeholder dashboard — frontend will call protected APIs with stored token
  const data = JSON.parse(localStorage.getItem("doctorApp") || "null");
  const doctorName = data?.doctor?.name || "Doctor";

  return (
    <div className="doctor-dashboard">
      <aside className="sidebar">
        <h3>Menu</h3>
        <ul>
          <li><Link to="/">Dashboard</Link></li>
          <li><Link to="/appointments?filter=today">Today's Appointments</Link></li>
          <li><Link to="/appointments?filter=upcoming">Upcoming Appointments</Link></li>
          <li><Link to="/appointments?filter=pending">Pending Appointments</Link></li>
          <li><Link to="/appointments">Appointment Management</Link></li>
          <li><Link to="/patients">Patients</Link></li>
          <li><Link to="/profile">Profile</Link></li>
          <li><Link to="/availability">Availability</Link></li>
          <li><Link to="/notifications">Notifications</Link></li>
        </ul>
      </aside>
      <main className="content">
        <header>
          <h1>Welcome, {doctorName}</h1>
        </header>
        <section>
          <p>This is the Doctor Dashboard. Use the left menu to manage appointments and patients.</p>
        </section>
      </main>
    </div>
  );
}
