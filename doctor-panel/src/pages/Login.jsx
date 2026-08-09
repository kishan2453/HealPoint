import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FaBuilding,
  FaEnvelope,
  FaEye,
  FaEyeSlash,
  FaHeartbeat,
  FaLock,
  FaPhoneAlt,
  FaStethoscope,
  FaUserMd,
} from "react-icons/fa";
import api from "../services/api";
import "./DoctorLogin.css";
import "../PremiumAuth.css";

const departments = [
  "Cardiology",
  "Orthopedic",
  "Dentist",
  "Neurology",
  "Dermatology",
  "Pediatrics",
  "Psychiatry",
  "ENT Specialist",
  "Eye Specialist",
  "General Physician",
  "Surgeon",
];

const initialSignup = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  phone: "",
  hospitalId: "",
  department: "",
  specialization: "",
  experience: "",
};

export default function Login() {
  const [mode, setMode] = useState("login");
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [signupData, setSignupData] = useState(initialSignup);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get("/api/v1/hospital/get-all")
      .then((res) => {
        const list = res.data?.hospitals || [];
        setHospitals(list);
        if (list[0]?._id) {
          setSignupData((item) => ({ ...item, hospitalId: item.hospitalId || list[0]._id }));
        }
      })
      .catch(() => toast.error("Unable to load hospitals"));
  }, []);

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const res = await api.post("/api/v1/doctor/login", loginData);
      const { token, doctor } = res.data;
      localStorage.setItem("doctorApp", JSON.stringify({ token, doctor }));
      toast.success("Login successful");
      navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const res = await api.post("/api/v1/doctor/signup", signupData);
      toast.success(res.data?.message || "Signup successful. Please login.");
      setLoginData({ email: signupData.email, password: "" });
      setSignupData(initialSignup);
      setMode("login");
    } catch (err) {
      toast.error(err.response?.data?.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  const syncDepartment = (value) => {
    setSignupData((item) => ({
      ...item,
      department: value,
      specialization: item.specialization || value,
    }));
  };

  return (
    <div className="login-page-container hp-auth-page hp-auth-page-doctor">
      <div className="hp-auth-visual" aria-hidden="true">
        <div className="hp-auth-visual-mark"><FaHeartbeat /></div>
        <span>HealPoint clinical workspace</span>
        <strong>Manage your appointments<br />and patients.</strong>
        <small>Focused tools for better consultations and calmer care.</small>
      </div>
      <section className="login-card doctor-auth-card hp-auth-card">
        <div className="doctor-auth-brand hp-auth-brand">
          <span><FaUserMd /></span>
          <div>
            <h2>HealPoint Doctor Portal</h2>
            <p>{mode === "login" ? "Login with your registered doctor account." : "Create your doctor account for admin verification."}</p>
          </div>
        </div>

        <div className="doctor-auth-tabs">
          <button type="button" className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>
            Login
          </button>
          <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => setMode("signup")}>
            Sign Up
          </button>
        </div>

        {mode === "login" ? (
          <form onSubmit={handleLogin} noValidate>
            <label className="input-group">
              <FaEnvelope className="input-icon" />
              <input
                type="email"
                name="email"
                className="input-field"
                placeholder="doctor@gmail.com"
                value={loginData.email}
                onChange={(event) => setLoginData({ ...loginData, email: event.target.value })}
                required
              />
            </label>
            <label className="input-group">
              <FaLock className="input-icon" />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                className="input-field"
                placeholder="Password"
                value={loginData.password}
                onChange={(event) => setLoginData({ ...loginData, password: event.target.value })}
                required
              />
              <button type="button" className="password-toggle-icon" onClick={() => setShowPassword((item) => !item)}>
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </label>
            <button type="submit" className="login-button" disabled={loading}>
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>
        ) : (
          <form className="doctor-signup-form" onSubmit={handleSignup} noValidate>
            <label className="input-group">
              <FaUserMd className="input-icon" />
              <input className="input-field" placeholder="Full Name" value={signupData.name} onChange={(event) => setSignupData({ ...signupData, name: event.target.value })} />
            </label>
            <label className="input-group">
              <FaEnvelope className="input-icon" />
              <input type="email" className="input-field" placeholder="doctor@gmail.com" value={signupData.email} onChange={(event) => setSignupData({ ...signupData, email: event.target.value })} />
            </label>
            <label className="input-group">
              <FaPhoneAlt className="input-icon" />
              <input className="input-field" placeholder="Mobile Number" value={signupData.phone} onChange={(event) => setSignupData({ ...signupData, phone: event.target.value })} />
            </label>
            <label className="input-group">
              <FaBuilding className="input-icon" />
              <select className="input-field" value={signupData.hospitalId} onChange={(event) => setSignupData({ ...signupData, hospitalId: event.target.value })}>
                <option value="">Select Hospital</option>
                {hospitals.map((hospital) => (
                  <option value={hospital._id} key={hospital._id}>{hospital.name}</option>
                ))}
              </select>
            </label>
            <label className="input-group">
              <FaStethoscope className="input-icon" />
              <select className="input-field" value={signupData.department} onChange={(event) => syncDepartment(event.target.value)}>
                <option value="">Department / Category</option>
                {departments.map((item) => (
                  <option value={item} key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="input-group">
              <FaStethoscope className="input-icon" />
              <input className="input-field" placeholder="Specialization" value={signupData.specialization} onChange={(event) => setSignupData({ ...signupData, specialization: event.target.value })} />
            </label>
            <label className="input-group">
              <FaStethoscope className="input-icon" />
              <input type="number" min="1" max="60" className="input-field" placeholder="Years of Experience" value={signupData.experience} onChange={(event) => setSignupData({ ...signupData, experience: event.target.value })} />
            </label>
            <label className="input-group">
              <FaLock className="input-icon" />
              <input type={showPassword ? "text" : "password"} className="input-field" placeholder="Password" value={signupData.password} onChange={(event) => setSignupData({ ...signupData, password: event.target.value })} />
            </label>
            <label className="input-group">
              <FaLock className="input-icon" />
              <input type={showPassword ? "text" : "password"} className="input-field" placeholder="Confirm Password" value={signupData.confirmPassword} onChange={(event) => setSignupData({ ...signupData, confirmPassword: event.target.value })} />
              <button type="button" className="password-toggle-icon" onClick={() => setShowPassword((item) => !item)}>
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </label>
            <button type="submit" className="login-button" disabled={loading}>
              {loading ? "Creating Account..." : "Create Doctor Account"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
