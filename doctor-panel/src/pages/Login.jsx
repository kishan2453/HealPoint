import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FaUserMd, FaLock, FaEye, FaEyeSlash } from "react-icons/fa";
import api from "../services/api";
import "./DoctorLogin.css";

const HospitalLogo = () => (
  <svg className="hospital-logo" viewBox="0 0 100 100">
    <path
      fill="#00796B"
      d="M50,10A40,40,0,1,0,90,50,40,40,0,0,0,50,10Zm0,72A32,32,0,1,1,82,50,32,32,0,0,1,50,82Z"
    />
    <path
      fill="#004D40"
      d="M68,46H54V32a4,4,0,0,0-8,0V46H32a4,4,0,0,0,0,8H46V68a4,4,0,0,0,8,0V54H68a4,4,0,0,0,0-8Z"
    />
  </svg>
);

export default function Login() {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const validate = () => {
    const newErrors = {};
    if (!formData.email) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Email address is invalid";
    }
    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) {
      setErrors({ ...errors, [name]: null });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      return;
    }
    setLoading(true);
    try {
      const res = await api.post("/api/v1/doctor/login", formData);
      const { token, doctor } = res.data;
      localStorage.setItem("doctorApp", JSON.stringify({ token, doctor }));
      toast.success("Login successful! Redirecting...");
      setTimeout(() => {
        navigate("/");
      }, 1500);
    } catch (err) {
      const errorMessage =
        err.response?.data?.message || "Login failed. Please try again.";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page-container">
      <form className="login-card" onSubmit={handleSubmit} noValidate>
        <HospitalLogo />
        <h2>Doctor Portal</h2>
        <p>Securely access your dashboard</p>

        <div className="input-group">
          <FaUserMd className="input-icon" />
          <input
            type="email"
            name="email"
            className="input-field"
            placeholder="Email Address"
            value={formData.email}
            onChange={handleChange}
            required
          />
        </div>
        {errors.email && <div className="validation-error">{errors.email}</div>}

        <div className="input-group">
          <FaLock className="input-icon" />
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            className="input-field"
            placeholder="Password"
            value={formData.password}
            onChange={handleChange}
            required
          />
          <div
            className="password-toggle-icon"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? <FaEyeSlash /> : <FaEye />}
          </div>
        </div>
        {errors.password && (
          <div className="validation-error">{errors.password}</div>
        )}

        <button type="submit" className="login-button" disabled={loading}>
          {loading ? (
            <>
              <span className="spinner"></span>
              Signing In...
            </>
          ) : (
            "Sign In"
          )}
        </button>
      </form>
    </div>
  );
}
