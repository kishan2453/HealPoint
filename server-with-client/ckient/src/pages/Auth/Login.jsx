import React, { useEffect, useState } from "react";
import "./Auth.css";
import { NavLink, useNavigate } from "react-router";
import toast from "../../utils/notify";
import { useDispatch, useSelector } from "react-redux";
import { reset } from "../../redux/slice/authSlice";
import { login } from "../../redux/actions/authActions";
import { FaEye, FaEyeSlash, FaLock, FaUserShield } from "react-icons/fa";
import ForgotPasswordModal from "../../components/common/ForgotPasswordModal";
import GoogleSignInButton from "../../components/common/GoogleSignInButton";
import { useLanguage } from "../../i18n";

const Login = () => {
  const { t } = useLanguage();
  const [email, setEmail] = useState(localStorage.getItem("patientRememberEmail") || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [remember, setRemember] = useState(Boolean(localStorage.getItem("patientRememberEmail")));
  const [touched, setTouched] = useState({});
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { error, success, user, token } = useSelector((state) => state.auth);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!email || !password) {
      setTouched({ email: true, password: true });
      return toast.error(t("Please provide email and password"));
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setTouched((value) => ({ ...value, email: true }));
      return toast.error(t("Please enter a valid email"));
    }

    if (remember) {
      localStorage.setItem("patientRememberEmail", email);
    } else {
      localStorage.removeItem("patientRememberEmail");
    }

    // Login accepts any existing DB password. Strength checks belong to register/reset only.
    setLoading(true);
    await dispatch(login({ email, password }));
    setLoading(false);
  };

  useEffect(() => {
    if (success) {
      toast.success(t("Login Successfully"));
      if (user?.isAdmin) {
        const adminUrl = import.meta.env.VITE_ADMIN_URL || "http://localhost:5174";
        const adminSession = {
          success: true,
          message: "login Successfully",
          token,
          user,
        };

        window.location.href = `${adminUrl}/?adminData=${encodeURIComponent(
          JSON.stringify(adminSession)
        )}`;
        return;
      }

      navigate("/doctors");
      setEmail("");
      setPassword("");
      dispatch(reset());
    }
    if (error) {
      toast.error(error);
      dispatch(reset());
    }
  }, [dispatch, error, navigate, success, token, user]);

  return (
    <>
      <main className="admin-login-page">
        <div className="login-orb one" />
        <div className="login-orb two" />
        <section className="admin-login-card">
          <div className="login-logo">
            <FaUserShield />
          </div>
          <span className="eyebrow">{t("Secure patient access")}</span>
          <h1>{t("HealPoint Patient Portal")}</h1>
          <p>{t("Sign in to manage your appointments and profile.")}</p>

          <div className="form-group">
            <label className="form-label">{t("Email")}</label>
            <input
              type="email"
              className="form-control"
              value={email}
              onBlur={() => setTouched((value) => ({ ...value, email: true }))}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
            />
            {touched.email && !email && <small>{t("Email is required.")}</small>}
          </div>

          <div className="form-group">
            <label className="form-label">{t("Password")}</label>
            <div className="password-field">
              <FaLock />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onBlur={() => setTouched((value) => ({ ...value, password: true }))}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("Enter your password")}
              />
              <button type="button" onClick={() => setShowPassword((value) => !value)}>
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
            {touched.password && !password && <small>{t("Password is required.")}</small>}
            <small className="login-helper">{t("Use your existing database password.")}</small>
          </div>

          <div className="login-options">
            <label>
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              {t("Remember me")}
            </label>
            <button
              type="button"
              onClick={() => setIsForgotModalOpen(true)}
            >
              {t("Forgot password?")}
            </button>
          </div>

          <button className="btn btn-primary login-submit" onClick={handleSubmit} disabled={loading}>
            {loading ? <span className="spinner" /> : t("Login securely")}
          </button>

          <div className="google-divider">
            <span>{t("or")}</span>
          </div>
          <GoogleSignInButton />

          <p className="mt-3">
            {t("Not a patient ?")}{" "}
            <NavLink to="/register">{t("Register here!")}</NavLink>
          </p>
        </section>
      </main>
      
      <ForgotPasswordModal 
        isOpen={isForgotModalOpen} 
        onClose={() => setIsForgotModalOpen(false)} 
      />
    </>
  );
};

export default Login;
