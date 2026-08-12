import "./App.css";
import Footer from "./components/Layout/Footer/Footer";
import Navbar from "./components/Layout/Navbar/Navbar";
import About from "./pages/About";
import Register from "./pages/Auth/Register";
import Contact from "./pages/Contact";
import GalleryPage from "./pages/Gallaery/GalleryPage";
import Home from "./pages/Home";
import { Routes, Route, useLocation, useNavigate } from "react-router";
import { Toaster } from "react-hot-toast";
import Login from "./pages/Auth/Login";
import AllDoctors from "./pages/Doctors/AllDoctors";
import Appointments from "./pages/Doctors/Appointments";
import DoctorPanel from "./pages/Doctors/DoctorPanel";
import UserProfile from "./pages/User/UserProfile";
import PatientDashboard from "./pages/User/PatientDashboard";
import MyAppointments from "./pages/User/MyAppointments";
import { useDispatch } from "react-redux";
import { useEffect, useState } from "react";
import { reset } from "./redux/slice/authSlice";
import { getLoginUserDetails } from "./redux/actions/authActions";
import AppointmentDetails from "./pages/User/AppointmentDetails";
import ResetPassword from "./pages/User/ResetPassword";
import FavoriteDoctors from "./pages/User/FavoriteDoctors";
import Preloader from "./components/AIExperience/Preloader";
import FloatingAIAssistant from "./components/AIExperience/FloatingAIAssistant";
import PremiumCursor from "./components/AIExperience/PremiumCursor";
import AIAmbientLight from "./components/AIExperience/AIAmbientLight";
import AIScrollProgress from "./components/AIExperience/AIScrollProgress";
import Reviews from "./pages/Reviews";
import AllHospitals from "./pages/Hospitals/AllHospitals";
import HospitalDetails from "./pages/Hospitals/HospitalDetails";
import "./GlobalTheme.css";
import { LuArrowLeft } from "react-icons/lu";
import { AnimatePresence } from "framer-motion";
import PageTransition from "./components/AIExperience/PageTransition";

function App() {
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const [loadingExperience, setLoadingExperience] = useState(true);
  const userInnerPrefixes = [
    "/about",
    "/contact",
    "/reviews",
    "/gallery",
    "/hospitals",
    "/doctors",
    "/user",
  ];
  // Detail pages (e.g. a hospital or doctor profile, appointment details, and
  // the reset-password view) already render their own in-content Back button,
  // so the shared floating back button would duplicate it there. Keep the
  // shared back button everywhere else and let each detail page keep its own
  // visible back control.
  const isDetailPageWithOwnBack =
    /^\/(hospitals|doctors)\/[\w.-]+$/.test(location.pathname) ||
    location.pathname.startsWith("/user/appointments/") ||
    location.pathname.startsWith("/user/reset-password/");

  const showBackButton =
    !isDetailPageWithOwnBack &&
    !["/", "/login", "/register"].includes(location.pathname) &&
    location.pathname !== "/doctors" &&
    userInnerPrefixes.some(
      (path) =>
        location.pathname === path || location.pathname.startsWith(`${path}/`),
    );

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate(location.pathname.startsWith("/user") ? "/user/dashboard" : "/");
  };

  useEffect(() => {
    dispatch(reset());
    const appData = JSON.parse(localStorage.getItem("appData") || "null");
    if (appData?.token && appData?.user?._id) {
      const id = appData.user._id;
      dispatch(getLoginUserDetails(id));
    }
  }, [dispatch]);

  useEffect(() => {
    const savedTheme = localStorage.getItem("siteTheme") || "light";
    document.body.classList.toggle("site-dark", savedTheme === "dark");
    document.body.dataset.theme = savedTheme;
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setLoadingExperience(false), 1450);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <Preloader show={loadingExperience} />
      <AIScrollProgress />
      <AIAmbientLight />
      <Navbar />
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
            fontWeight: "500",
          },
          success: {
            iconTheme: { primary: "#10b981", secondary: "#fff" },
          },
          error: {
            iconTheme: { primary: "#ef4444", secondary: "#fff" },
          },
        }}
      />
      <main className="cinematic-page" key="main-content">
        {showBackButton && (
          <div className="site-back-row" aria-label="Page navigation">
            <button
              className="site-back-button"
              type="button"
              onClick={handleBack}
              aria-label="Go back"
            >
              <span>
                <LuArrowLeft />
              </span>{" "}
              Back
            </button>
          </div>
        )}
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route
              path="/"
              element={
                <PageTransition>
                  <Home />
                </PageTransition>
              }
            />
            <Route
              path="/about"
              element={
                <PageTransition>
                  <About />
                </PageTransition>
              }
            />
            <Route
              path="/contact"
              element={
                <PageTransition>
                  <Contact />
                </PageTransition>
              }
            />
            <Route
              path="/reviews"
              element={
                <PageTransition>
                  <Reviews />
                </PageTransition>
              }
            />
            <Route
              path="/gallery"
              element={
                <PageTransition>
                  <GalleryPage />
                </PageTransition>
              }
            />
            <Route
              path="/register"
              element={
                <PageTransition>
                  <Register />
                </PageTransition>
              }
            />
            <Route
              path="/login"
              element={
                <PageTransition>
                  <Login />
                </PageTransition>
              }
            />
            <Route
              path="/hospitals"
              element={
                <PageTransition>
                  <AllHospitals />
                </PageTransition>
              }
            />
            <Route
              path="/hospitals/:id"
              element={
                <PageTransition>
                  <HospitalDetails />
                </PageTransition>
              }
            />
            <Route
              path="/doctors"
              element={
                <PageTransition>
                  <AllDoctors />
                </PageTransition>
              }
            />
            <Route
              path="/doctors/:id"
              element={
                <PageTransition>
                  <Appointments />
                </PageTransition>
              }
            />
            <Route
              path="/doctor-panel/:doctorId"
              element={
                <PageTransition>
                  <DoctorPanel />
                </PageTransition>
              }
            />
            <Route
              path="/user/dashboard"
              element={
                <PageTransition>
                  <PatientDashboard />
                </PageTransition>
              }
            />
            <Route
              path="/user/profile"
              element={
                <PageTransition>
                  <UserProfile />
                </PageTransition>
              }
            />
            <Route
              path="/user/appointments"
              element={
                <PageTransition>
                  <MyAppointments />
                </PageTransition>
              }
            />
            <Route
              path="/user/appointments/:id"
              element={
                <PageTransition>
                  <AppointmentDetails />
                </PageTransition>
              }
            />
            <Route
              path="/user/favorites"
              element={
                <PageTransition>
                  <FavoriteDoctors />
                </PageTransition>
              }
            />
            <Route
              path="/user/reset-password/:id"
              element={
                <PageTransition>
                  <ResetPassword />
                </PageTransition>
              }
            />
          </Routes>
        </AnimatePresence>
      </main>
      <Footer />
    </>
  );
}

export default App;
