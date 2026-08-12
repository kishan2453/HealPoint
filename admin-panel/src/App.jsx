import { Route, Routes } from "react-router-dom";
import "./App.css";
import Login from "./pages/user/Login";
import ResetPassword from "./pages/user/ResetPassword";
import { Toaster } from "react-hot-toast";
import Home from "./pages/Home";
import NotificationsPage from "./pages/NotificationsPage";
import AdminAccount from "./pages/AdminAccount";
import GalleryManagement from "./pages/GalleryManagement";
import { Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import AdminPreloader from "./components/AIExperience/AdminPreloader";
import HospitalManagement from "./pages/HospitalManagement";
import HospitalAdminManagement from "./pages/HospitalAdminManagement";
import VideoManagement from "./pages/VideoManagement";

const ProtectedRoute = ({ children }) => {
  const appData = JSON.parse(localStorage.getItem("appData") || "null");
  const isSuperAdmin = appData?.user?.isAdmin && appData.user.role === "Super Admin";
  if (!appData?.token || !isSuperAdmin) {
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
        <Route path="/hospitals" element={<ProtectedRoute><HospitalManagement /></ProtectedRoute>} />
        <Route path="/hospital-admins" element={<ProtectedRoute><HospitalAdminManagement /></ProtectedRoute>} />
        <Route path="/earnings" element={<Navigate to="/home" replace />} />
        <Route path="/messages" element={<Navigate to="/home" replace />} />
        <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
        <Route path="/reset-password" element={<ProtectedRoute><ResetPassword /></ProtectedRoute>} />
        <Route path="/admin-profile" element={<ProtectedRoute><AdminAccount defaultTab="profile" /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><AdminAccount defaultTab="settings" /></ProtectedRoute>} />
        <Route path="/manage-account" element={<ProtectedRoute><AdminAccount defaultTab="security" /></ProtectedRoute>} />
        <Route path="/admin-management" element={<ProtectedRoute><HospitalAdminManagement /></ProtectedRoute>} />
        <Route path="/gallery-management" element={<ProtectedRoute><GalleryManagement /></ProtectedRoute>} />
        <Route path="/video-guide" element={<ProtectedRoute><VideoManagement /></ProtectedRoute>} />
        <Route path="/reviews" element={<Navigate to="/home" replace />} />
        <Route path="/all-users" element={<Navigate to="/home" replace />} />
        <Route path="/all-doctors" element={<Navigate to="/home" replace />} />
        <Route path="/all-appointments" element={<Navigate to="/home" replace />} />
        <Route path="/appointment-details/:id" element={<Navigate to="/home" replace />} />
      </Routes>
    </>
  );
}


export default App;
