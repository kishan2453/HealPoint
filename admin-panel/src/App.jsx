import { Route, Routes } from "react-router-dom";
import "./App.css";
import Login from "./pages/user/Login";
import ResetPassword from "./pages/user/ResetPassword";
import { Toaster } from "react-hot-toast";
import Home from "./pages/Home";
import Allusers from "./pages/user/Allusers";
import AllDoctors from "./pages/doctors/AllDoctors";
import DoctorDetails from "./pages/doctors/DoctorDetails";
import AllAppointments from "./pages/appointments/AllAppointments";
import AppontementDetails from "./pages/appointments/AppontementDetails";
import UserDetails from "./pages/user/UserDetails";
import AddDoctor from "./pages/doctors/AddDoctor";
import EarningsDashboard from "./pages/EarningsDashboard";
import MessagesPage from "./pages/MessagesPage";
import ReviewsManagement from "./pages/ReviewsManagement";
import NotificationsPage from "./pages/NotificationsPage";
import AdminAccount from "./pages/AdminAccount";
import GalleryManagement from "./pages/GalleryManagement";
import { Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import AdminPreloader from "./components/AIExperience/AdminPreloader";
import DoctorVerification from "./pages/doctors/DoctorVerification";
import DoctorVerificationDetails from "./pages/doctors/DoctorVerificationDetails";

const ProtectedRoute = ({ children }) => {
  const appData = JSON.parse(localStorage.getItem("appData") || "null");
  if (!appData?.token || !appData?.user?.isAdmin) {
    return <Navigate to="/" replace />;
  }
  return children;
};


function App() {
  const [loadingExperience, setLoadingExperience] = useState(true);

  useEffect(() => {
    document.body.classList.remove("admin-dark");
    document.body.dataset.theme = "light";
    localStorage.removeItem("adminTheme");
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setLoadingExperience(false), 1250);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <AdminPreloader show={loadingExperience} />
      <Toaster 
        position="top-right"
        toastOptions={{
          className: "premium-toast",
          style: {
            borderRadius: "12px",
            background: "var(--bg-card, #ffffff)",
            color: "var(--text-primary, #1e293b)",
            boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
            padding: "16px",
            fontWeight: "500"
          },
          success: {
            iconTheme: { primary: "#10b981", secondary: "#fff" },
          },
          error: {
            iconTheme: { primary: "#ef4444", secondary: "#fff" },
          }
        }} 
      />
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/home" element={<ProtectedRoute><Home /></ProtectedRoute>} />
        <Route path="/earnings" element={<ProtectedRoute><EarningsDashboard /></ProtectedRoute>} />
        <Route path="/messages" element={<ProtectedRoute><MessagesPage /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
        <Route path="/reset-password" element={<ProtectedRoute><ResetPassword /></ProtectedRoute>} />
        <Route path="/admin-profile" element={<ProtectedRoute><AdminAccount defaultTab="profile" /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><AdminAccount defaultTab="settings" /></ProtectedRoute>} />
        <Route path="/manage-account" element={<ProtectedRoute><AdminAccount defaultTab="security" /></ProtectedRoute>} />
        <Route path="/admin-management" element={<ProtectedRoute><AdminAccount defaultTab="admins" /></ProtectedRoute>} />
        <Route path="/gallery-management" element={<ProtectedRoute><GalleryManagement /></ProtectedRoute>} />
        <Route path="/reviews" element={<ProtectedRoute><ReviewsManagement /></ProtectedRoute>} />
        <Route path="/all-users" element={<ProtectedRoute><Allusers /></ProtectedRoute>} />
        <Route path="/user-details/:id" element={<ProtectedRoute><UserDetails /></ProtectedRoute>} />
        <Route path="/patient-profile/:id" element={<ProtectedRoute><UserDetails /></ProtectedRoute>} />
        <Route path="/all-doctors" element={<ProtectedRoute><AllDoctors /></ProtectedRoute>} />
        <Route path="/add-doctor" element={<ProtectedRoute><AddDoctor /></ProtectedRoute>} />
        <Route path="/doctor-details/:id" element={<ProtectedRoute><DoctorDetails /></ProtectedRoute>} />
        <Route path="/doctors/verification" element={<ProtectedRoute><DoctorVerification /></ProtectedRoute>} />
        <Route path="/doctors/verification/:id" element={<ProtectedRoute><DoctorVerificationDetails /></ProtectedRoute>} />
        <Route path="/all-appointments" element={<ProtectedRoute><AllAppointments /></ProtectedRoute>} />
       

        {/* <Route path="/appointment-details" element={<AppontementDetails />} /> */}
        <Route
          path="/appointment-details/:id"
          element={<ProtectedRoute><AppontementDetails /></ProtectedRoute>}
        />
      </Routes>
    </>
  );
}


export default App;
