import React, { useEffect, useState } from "react";
import "./Auth.css";
import { NavLink, useNavigate } from "react-router";
import toast from "../../utils/notify";
import { useDispatch, useSelector } from "react-redux";
import { register } from "../../redux/actions/authActions";
import { reset } from "../../redux/slice/authSlice";
import { FaEye, FaEyeSlash, FaLock, FaUserPlus } from "react-icons/fa";
import GoogleSignInButton from "../../components/common/GoogleSignInButton";
import { useLanguage } from "../../i18n";

const Register = () => {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const passwordRegex = /^(?=.*[A-Z])(?=.*[0-9])(?=.*[a-z]).{8,}$/;
  const passwordError =
    "Password must be 8+ characters with uppercase, lowercase, and number. Special characters are supported.";

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { error, success, loading, user, token } = useSelector((state) => state.auth);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const name = formData.name.trim();
    const email = formData.email.trim();
    const password = formData.password;

    if (!name || !email || !password) {
      setTouched({ name: true, email: true, password: true });
      return toast.error(t("Please provide all fields"));
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setTouched((value) => ({ ...value, email: true }));
      return toast.error(t("Please enter a valid email"));
    }
    if (!passwordRegex.test(password)) {
      setTouched((value) => ({ ...value, password: true }));
      return toast.error(t(passwordError));
    }

    dispatch(register({ name, email, password }));
  };

  useEffect(() => {
    if (success) {
      if (user && token) {
        // Account was created/linked via Google Sign-In — user is logged in.
        toast.success("Logged in with Google");
        navigate("/doctors");
      } else {
        toast.success(t("Register successfully"));
        setFormData({ name: "", email: "", password: "" });
        navigate("/login");
      }
      dispatch(reset());
    }
    if (error) {
      toast.error(error);
      dispatch(reset());
    }
  }, [dispatch, error, success, navigate, user, token]);

  return (
    <main className="admin-login-page">
      <div className="login-orb one" />
      <div className="login-orb two" />
      <section className="admin-login-card register-card">
        <div className="login-logo">
          <FaUserPlus />
        </div>
        <span className="eyebrow">{t("New patient access")}</span>
        <h1>{t("Create HealPoint Account")}</h1>
        <p>{t("Register once to book appointments, manage visits, and access your profile.")}</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">{t("Full name")}</label>
            <input
              type="text"
              name="name"
              className="form-control"
              value={formData.name}
              onBlur={() => setTouched((value) => ({ ...value, name: true }))}
              onChange={handleChange}
              placeholder={t("Enter your name")}
            />
            {touched.name && !formData.name && <small>{t("Name is required.")}</small>}
          </div>

          <div className="form-group">
            <label className="form-label">{t("Email")}</label>
            <input
              type="email"
              name="email"
              className="form-control"
              value={formData.email}
              onBlur={() => setTouched((value) => ({ ...value, email: true }))}
              onChange={handleChange}
              placeholder="you@domain.com"
            />
            {touched.email && !formData.email && <small>{t("Email is required.")}</small>}
          </div>

          <div className="form-group">
            <label className="form-label">{t("Password")}</label>
            <div className="password-field">
              <FaLock />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onBlur={() => setTouched((value) => ({ ...value, password: true }))}
                onChange={handleChange}
                placeholder={t("Create a strong password")}
              />
              <button type="button" onClick={() => setShowPassword((value) => !value)}>
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
            {formData.password && (
              <small className={passwordRegex.test(formData.password) ? "valid-text" : "error-text"}>
                {passwordRegex.test(formData.password)
                  ? t("Strong password. Numbers and special characters are allowed.")
                  : t(passwordError)}
              </small>
            )}
            {touched.password && !formData.password && <small>{t("Password is required.")}</small>}
          </div>

          <button className="btn btn-primary login-submit" type="submit" disabled={loading}>
            {loading ? <span className="spinner" /> : t("Create account")}
          </button>
        </form>

        <div className="google-divider">
          <span>{t("or")}</span>
        </div>
        <GoogleSignInButton />

        <p className="mt-3">
          {t("Already a patient ?")}{" "}
          <NavLink to="/login">{t("Login here!")}</NavLink>
        </p>
      </section>
    </main>
  );
};

export default Register;
