import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { toast } from "../../utils/notify";
import { FaTimes } from "react-icons/fa";
import "./ForgotPasswordModal.css";

const ForgotPasswordModal = ({ isOpen, onClose }) => {
  const [step, setStep] = useState(1); // 1: Email/Phone, 2: OTP, 3: Reset
  const [identifier, setIdentifier] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(300); // 5 minutes = 300 seconds

  const otpRefs = useRef([]);

  useEffect(() => {
    let interval;
    if (step === 2 && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  const resetModal = () => {
    setStep(1);
    setIdentifier("");
    setOtp(["", "", "", "", "", ""]);
    setResetToken("");
    setNewPassword("");
    setConfirmPassword("");
    setTimer(300);
    onClose();
  };

  const getApiUrl = () => {
    return import.meta.env.VITE_API_URL || "http://localhost:8080";
  };

  const handleSendOTP = async (e) => {
    e?.preventDefault();
    if (!identifier) {
      return toast.error("Please enter email or mobile number");
    }
    try {
      setLoading(true);
      const res = await axios.post(`${getApiUrl()}/api/user/forgot-password`, { identifier });
      if (res.data.success) {
        toast.success(res.data.message);
        setStep(2);
        setTimer(300);
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, value) => {
    if (isNaN(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto focus next
    if (value !== "" && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOTP = async (e) => {
    e?.preventDefault();
    const otpValue = otp.join("");
    if (otpValue.length !== 6) {
      return toast.error("Please enter the 6-digit OTP");
    }
    try {
      setLoading(true);
      const res = await axios.post(`${getApiUrl()}/api/user/verify-otp`, { identifier, otp: otpValue });
      if (res.data.success) {
        toast.success("OTP verified");
        setResetToken(res.data.resetToken);
        setStep(3);
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Invalid or expired OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e?.preventDefault();
    if (!newPassword || !confirmPassword) {
      return toast.error("Please enter and confirm new password");
    }
    if (newPassword !== confirmPassword) {
      return toast.error("Passwords do not match");
    }
    try {
      setLoading(true);
      const res = await axios.post(`${getApiUrl()}/api/v1/user/reset-password`, { resetToken, newPassword });
      if (res.data.success) {
        toast.success("Password reset successfully. You can now login.");
        resetModal();
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fp-modal-overlay">
      <div className="fp-modal-container">
        <button className="fp-close-btn" onClick={resetModal}>
          <FaTimes />
        </button>
        <div className="fp-modal-content">
          {step === 1 && (
            <div className="fp-step">
              <h2>Forgot Password</h2>
              <p>Enter your registered Email or Mobile Number</p>
              <form onSubmit={handleSendOTP}>
                <input
                  type="text"
                  placeholder="Email or Mobile Number"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="fp-input"
                  autoFocus
                />
                <button type="submit" className="fp-btn" disabled={loading}>
                  {loading ? "Sending..." : "Send OTP"}
                </button>
              </form>
            </div>
          )}

          {step === 2 && (
            <div className="fp-step">
              <h2>Verify OTP</h2>
              <p>Enter the 6-digit OTP sent to {identifier}</p>
              <form onSubmit={handleVerifyOTP}>
                <div className="fp-otp-container">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      type="text"
                      maxLength="1"
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      ref={(el) => (otpRefs.current[index] = el)}
                      className="fp-otp-input"
                      autoFocus={index === 0}
                    />
                  ))}
                </div>
                <div className="fp-timer">
                  {timer > 0 ? (
                    <span>Expires in {Math.floor(timer / 60)}:{String(timer % 60).padStart(2, "0")}</span>
                  ) : (
                    <button type="button" className="fp-resend-btn" onClick={handleSendOTP} disabled={loading}>
                      Resend OTP
                    </button>
                  )}
                </div>
                <button type="submit" className="fp-btn" disabled={loading || timer === 0}>
                  {loading ? "Verifying..." : "Verify OTP"}
                </button>
              </form>
            </div>
          )}

          {step === 3 && (
            <div className="fp-step">
              <h2>Reset Password</h2>
              <p>Create a new strong password</p>
              <form onSubmit={handleResetPassword}>
                <input
                  type="password"
                  placeholder="New Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="fp-input"
                  autoFocus
                />
                <input
                  type="password"
                  placeholder="Confirm Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="fp-input"
                />
                <button type="submit" className="fp-btn" disabled={loading}>
                  {loading ? "Resetting..." : "Reset Password"}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordModal;
