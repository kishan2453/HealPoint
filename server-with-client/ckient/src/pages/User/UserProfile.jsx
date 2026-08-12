import React, { useEffect, useMemo, useState } from "react";
import toast from "../../utils/notify";
import { Link, useNavigate } from "react-router";
import EditUserProfile from "./EditUserProfile";
import { useDispatch, useSelector } from "react-redux";
import { logout, reset } from "../../redux/slice/authSlice";
import { getLoginUserDetails } from "../../redux/actions/authActions";
import { imageSrc } from "../../utils/imageSrc";
import { openPrintReport } from "../../utils/printReport";
import API from "../../Api/API";
import {
  FaBirthdayCake,
  FaCalendarCheck,
  FaEnvelope,
  FaEnvelopeOpenText,
  FaFilePdf,
  FaHistory,
  FaLock,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaPowerOff,
  FaPrint,
  FaRegEdit,
  FaSignInAlt,
  FaSignOutAlt,
  FaShieldAlt,
  FaUserClock,
  FaUser,
  FaVenusMars,
} from "react-icons/fa";

const displayValue = (value) => value || "Not added";

const getInitials = (name = "Patient") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "Not recorded";

const UserProfile = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const avatarSrc = imageFailed ? "" : imageSrc(user?.image);

  useEffect(() => {
    dispatch(reset());
    const appData = JSON.parse(localStorage.getItem("appData") || "null");
    if (appData?.user?._id) {
      dispatch(getLoginUserDetails(appData.user._id));
    }
  }, [dispatch]);

  useEffect(() => {
    setImageFailed(false);
  }, [user?.image]);

  const profileItems = useMemo(
    () => [
      { label: "Full Name", value: displayValue(user?.name), icon: <FaUser /> },
      { label: "Gender", value: displayValue(user?.gender), icon: <FaVenusMars /> },
      { label: "Date of Birth", value: displayValue(user?.dob), icon: <FaBirthdayCake /> },
      { label: "Email", value: displayValue(user?.email), icon: <FaEnvelope /> },
      { label: "Phone", value: displayValue(user?.phone), icon: <FaPhoneAlt /> },
      { label: "Address", value: displayValue(user?.address), icon: <FaMapMarkerAlt /> },
    ],
    [user]
  );

  const profileCompletion = useMemo(() => {
    const fields = [user?.name, user?.gender, user?.dob, user?.email, user?.phone, user?.address];
    const completed = fields.filter(Boolean).length;
    return Math.round((completed / fields.length) * 100);
  }, [user]);

  const loginHistory = useMemo(() => user?.loginHistory || [], [user]);
  const successfulLogins = useMemo(
    () => loginHistory.filter((item) => item.status === "success"),
    [loginHistory]
  );
  const lastLogin = successfulLogins[0];
  const activeSessions = useMemo(
    () => loginHistory.filter((item) => item.active && item.status === "success"),
    [loginHistory]
  );
  const securityActivity = useMemo(() => user?.securityActivity || [], [user]);

  const handleGenerateReport = () => {
    openPrintReport({
      title: "Patient Profile",
      docTitle: "HealPoint — Patient Profile",
      owner: user?.name || "Patient",
      blocks: [
        {
          heading: "Personal Information",
          fields: [
            { label: "Full Name", value: displayValue(user?.name) },
            { label: "Gender", value: displayValue(user?.gender) },
            { label: "Date of Birth", value: displayValue(user?.dob) },
            { label: "Email", value: displayValue(user?.email) },
            { label: "Phone", value: displayValue(user?.phone) },
            { label: "Address", value: displayValue(user?.address) },
            { label: "Profile Completion", value: `${profileCompletion}%` },
            { label: "Member Since", value: formatDateTime(user?.createdAt) },
          ],
        },
      ],
      footNote:
        "This report contains only the account details you are authorised to view.",
    });
  };

  const confirmLogout = async () => {
    try {
      await API.post("/user/logout");
    } catch {
      // Complete local logout even when the server session is already gone.
    }
    dispatch(logout());
    dispatch(reset());
    setLogoutOpen(false);
    localStorage.removeItem("appData");
    navigate("/login", { replace: true });
    toast.success("Logout Successfully");
  };

  return (
    <>
      <main className="profile-dashboard-page">
        <section className="profile-dashboard-hero">
          <div>
            <span><FaShieldAlt /> Patient account</span>
            <h1>Manage Your Account</h1>
            <p>Keep your personal details current and jump quickly into appointments, password settings, or profile updates.</p>
          </div>
          <div className="profile-hero-actions">
            <button
              className="btn btn-light"
              type="button"
              onClick={handleGenerateReport}
            >
              <FaPrint /> Print
            </button>
            <button
              className="btn btn-light"
              type="button"
              onClick={handleGenerateReport}
            >
              <FaFilePdf /> Download PDF
            </button>
            <button className="btn btn-primary" type="button" onClick={() => setIsOpen(true)}>
              <FaRegEdit /> Edit Profile
            </button>
          </div>
        </section>

        <section className="profile-dashboard-shell">
          <aside className="profile-summary-card">
            <div className="profile-avatar-frame">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={user?.name || "Patient"}
                    width={240}
                    height={240}
                    loading="eager"
                    decoding="async"
                    className="hd-profile-image"
                    onError={() => setImageFailed(true)}
                  />
              ) : (
                <div className="profile-avatar-fallback">{getInitials(user?.name)}</div>
              )}
            </div>
            <h2>{user?.name || "Patient"}</h2>
            <p>{user?.email || "Email not added"}</p>
            <div className="profile-completion">
              <div>
                <span>Profile completion</span>
                <strong>{profileCompletion}%</strong>
              </div>
              <progress value={profileCompletion} max="100" />
            </div>
            <div className="profile-quick-stack">
              <Link to="/user/appointments">
                <FaCalendarCheck /> My Appointments
              </Link>
              <Link to="/contact">
                <FaEnvelopeOpenText /> Contact Replies
              </Link>
              <Link to={`/user/reset-password/${user?._id}`}>
                <FaLock /> Reset Password
              </Link>
            </div>
          </aside>

          <div className="profile-info-card">
            <div className="profile-card-heading">
              <div>
                <span>Personal information</span>
                <h3>Account Details</h3>
              </div>
              <button className="btn btn-light" type="button" onClick={() => setIsOpen(true)}>
                <FaRegEdit /> Update
              </button>
            </div>

            <div className="profile-info-grid">
              {profileItems.map((item) => (
                <article key={item.label}>
                  <span>{item.icon}</span>
                  <div>
                    <small>{item.label}</small>
                    <strong>{item.value}</strong>
                  </div>
                </article>
              ))}
            </div>

            <div className="profile-action-row">
              <button className="btn btn-primary" type="button" onClick={() => navigate("/user/appointments")}>
                <FaCalendarCheck /> Appointments
              </button>
              <Link className="btn btn-light" to="/contact">
                <FaEnvelopeOpenText /> Contact Replies
              </Link>
              <button className="btn btn-light" type="button" onClick={() => setHistoryModalOpen(true)}>
                <FaHistory /> Activity History
              </button>
              <button className="btn btn-danger" type="button" onClick={() => setLogoutOpen(true)}>
                <FaPowerOff /> Logout
              </button>
            </div>
          </div>
        </section>
      </main>

      {isOpen && <EditUserProfile isOpen={isOpen} onClose={() => setIsOpen(false)} />}
      
      {historyModalOpen && (
        <>
          <style>{`
            @keyframes secFadeIn {
              from { opacity: 0; }
              to { opacity: 1; }
            }
            @keyframes secSlideUp {
              from { opacity: 0; transform: translateY(30px) scale(0.98); }
              to { opacity: 1; transform: translateY(0) scale(1); }
            }
            .sec-dashboard-backdrop {
              position: fixed; top: 0; left: 0; right: 0; bottom: 0;
              display: flex; justify-content: center; align-items: center;
              background-color: rgba(15, 23, 42, 0.7);
              backdrop-filter: blur(8px);
              z-index: 9999;
              padding: 2rem;
              animation: secFadeIn 0.3s ease-out;
            }
            .sec-dashboard-modal {
              width: 100%;
              max-width: 1100px;
              height: 85vh;
              max-height: 900px;
              background-color: #ffffff;
              border-radius: 20px;
              box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(15, 23, 42, 0.05);
              display: flex;
              flex-direction: column;
              overflow: hidden;
              animation: secSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);
            }
            .sec-dashboard-header {
              display: flex; justify-content: space-between; align-items: center;
              padding: 1.75rem 2.5rem;
              border-bottom: 1px solid #e2e8f0;
              background-color: #f8fafc;
            }
            .sec-dashboard-content {
              padding: 2.5rem;
              overflow-y: auto;
              flex: 1;
              background-color: #f8fafc;
            }
            .sec-dashboard-content::-webkit-scrollbar {
              width: 8px;
            }
            .sec-dashboard-content::-webkit-scrollbar-track {
              background: #f1f5f9;
            }
            .sec-dashboard-content::-webkit-scrollbar-thumb {
              background: #cbd5e1;
              border-radius: 4px;
            }
            .sec-dashboard-content::-webkit-scrollbar-thumb:hover {
              background: #94a3b8;
            }
            .sec-card-row {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 1.5rem;
              margin-bottom: 2.5rem;
            }
            .sec-summary-card {
              padding: 1.5rem;
              border-radius: 16px;
              border: 1px solid #e2e8f0;
              background-color: #ffffff;
              display: flex;
              align-items: flex-start;
              gap: 1.25rem;
              box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.02);
              transition: transform 0.2s, box-shadow 0.2s;
            }
            .sec-summary-card:hover {
              transform: translateY(-2px);
              box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05);
            }
            .sec-section {
              background-color: #ffffff;
              border: 1px solid #e2e8f0;
              border-radius: 16px;
              overflow: hidden;
              box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.02);
              margin-bottom: 2.5rem;
            }
            .sec-section-header {
              padding: 1.25rem 2rem;
              background-color: #ffffff;
              border-bottom: 1px solid #e2e8f0;
            }
            .sec-table th {
              padding: 1.25rem 2rem;
              font-size: 0.75rem;
              font-weight: 600;
              color: #64748b;
              text-transform: uppercase;
              letter-spacing: 0.05em;
              background-color: #f8fafc;
            }
            .sec-table td {
              padding: 1.25rem 2rem;
              color: #0f172a;
              font-size: 0.875rem;
              border-bottom: 1px solid #f1f5f9;
            }
            .sec-table tr:hover td {
              background-color: #f8fafc;
            }
            .sec-timeline-item {
              display: flex; gap: 1.25rem; align-items: flex-start;
              padding: 1rem 0;
            }
            @media (max-width: 992px) {
              .sec-card-row { grid-template-columns: repeat(2, 1fr); }
            }
            @media (max-width: 768px) {
              .sec-card-row { grid-template-columns: 1fr; }
              .sec-dashboard-content { padding: 1.5rem; }
              .sec-dashboard-header { padding: 1.25rem 1.5rem; }
              .sec-dashboard-modal { height: 95vh; max-height: none; }
              .sec-dashboard-backdrop { padding: 0.5rem; }
            }
          `}</style>
          <div className="sec-dashboard-backdrop" role="dialog" aria-modal="true">
            <div className="sec-dashboard-modal">
              {/* Header */}
              <div className="sec-dashboard-header">
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <FaShieldAlt style={{ color: '#3b82f6', fontSize: '1.75rem' }} /> Security & Activity Dashboard
                  </h2>
                  <p style={{ margin: '0.5rem 0 0 0', color: '#64748b', fontSize: '0.95rem' }}>
                    Monitor your account security, recent logins, and active sessions.
                  </p>
                </div>
                <button 
                  type="button" 
                  onClick={() => setHistoryModalOpen(false)}
                  style={{
                    background: '#f1f5f9', border: 'none', borderRadius: '10px',
                    width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', color: '#64748b', transition: 'all 0.2s',
                    fontSize: '1.5rem'
                  }}
                  onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#e2e8f0'; e.currentTarget.style.color = '#0f172a'; }}
                  onMouseOut={(e) => { e.currentTarget.style.backgroundColor = '#f1f5f9'; e.currentTarget.style.color = '#64748b'; }}
                  aria-label="Close"
                >
                  &times;
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="sec-dashboard-content">

                {/* Summary Cards */}
                <div className="sec-card-row">
                  <div className="sec-summary-card">
                    <div style={{ padding: '1rem', borderRadius: '12px', backgroundColor: '#e0e7ff', color: '#4f46e5' }}>
                      <FaUserClock size={28} />
                    </div>
                    <div>
                      <p style={{ margin: 0, fontSize: '0.9rem', color: '#64748b', fontWeight: 500 }}>Last Login</p>
                      <h3 style={{ margin: '0.3rem 0 0 0', fontSize: '1.25rem', color: '#0f172a', fontWeight: 600 }}>
                        {lastLogin ? formatDateTime(lastLogin.loggedInAt).split(',')[0] : "None"}
                      </h3>
                      <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                        {lastLogin ? lastLogin.device || "Unknown Device" : "No recent activity"}
                      </p>
                    </div>
                  </div>

                  <div className="sec-summary-card">
                    <div style={{ padding: '1rem', borderRadius: '12px', backgroundColor: '#dcfce7', color: '#16a34a' }}>
                      <FaSignInAlt size={28} />
                    </div>
                    <div>
                      <p style={{ margin: 0, fontSize: '0.9rem', color: '#64748b', fontWeight: 500 }}>Active Sessions</p>
                      <h3 style={{ margin: '0.3rem 0 0 0', fontSize: '1.25rem', color: '#0f172a', fontWeight: 600 }}>
                        {activeSessions.length} Session{activeSessions.length !== 1 ? 's' : ''}
                      </h3>
                      <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                        Currently logged in devices
                      </p>
                    </div>
                  </div>

                  <div className="sec-summary-card">
                    <div style={{ padding: '1rem', borderRadius: '12px', backgroundColor: '#f1f5f9', color: '#475569' }}>
                      <FaHistory size={28} />
                    </div>
                    <div>
                      <p style={{ margin: 0, fontSize: '0.9rem', color: '#64748b', fontWeight: 500 }}>Total History</p>
                      <h3 style={{ margin: '0.3rem 0 0 0', fontSize: '1.25rem', color: '#0f172a', fontWeight: 600 }}>
                        {loginHistory.length} Record{loginHistory.length !== 1 ? 's' : ''}
                      </h3>
                      <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                        Tracked login attempts
                      </p>
                    </div>
                  </div>
                </div>

                {/* Login History Table */}
                <div className="sec-section">
                  <div className="sec-section-header">
                    <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: 600 }}>Login History</h3>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="sec-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '900px' }}>
                      <thead>
                        <tr>
                          <th>Date & Time</th>
                          <th>Device & Browser</th>
                          <th>IP Address</th>
                          <th>Status</th>
                          <th>Session</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loginHistory.length > 0 ? loginHistory.map((item, index) => (
                          <tr key={`${item.sessionId || item.loggedInAt}-${index}`} style={{ transition: 'background-color 0.15s' }}>
                            <td>
                              <div style={{ fontWeight: 500 }}>{formatDateTime(item.loggedInAt)}</div>
                              {item.loggedOutAt && <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.3rem' }}>Out: {formatDateTime(item.loggedOutAt)}</div>}
                            </td>
                            <td>
                              <div style={{ color: '#0f172a', fontSize: '0.9rem', fontWeight: 500 }}>{item.device || "Unknown device"}</div>
                              <div style={{ color: '#64748b', fontSize: '0.8rem', marginTop: '0.3rem' }}>{item.browser || item.userAgent || "Unknown browser"}</div>
                            </td>
                            <td style={{ color: '#475569', fontSize: '0.9rem', fontFamily: 'monospace' }}>
                              {item.ip || "Unknown"}
                            </td>
                            <td>
                              {item.status === 'success' ? (
                                <span style={{ display: 'inline-flex', alignItems: 'center', padding: '0.3rem 0.75rem', borderRadius: '9999px', fontSize: '0.8rem', fontWeight: 500, backgroundColor: '#dcfce7', color: '#166534' }}>
                                  Success
                                </span>
                              ) : (
                                <span style={{ display: 'inline-flex', alignItems: 'center', padding: '0.3rem 0.75rem', borderRadius: '9999px', fontSize: '0.8rem', fontWeight: 500, backgroundColor: '#fee2e2', color: '#991b1b' }}>
                                  Failed
                                </span>
                              )}
                            </td>
                            <td>
                              {item.active ? (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.3rem 0.75rem', borderRadius: '9999px', fontSize: '0.8rem', fontWeight: 500, backgroundColor: '#dbeafe', color: '#1e40af' }}>
                                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#3b82f6', display: 'inline-block' }}></span> Active
                                </span>
                              ) : (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.3rem 0.75rem', borderRadius: '9999px', fontSize: '0.8rem', fontWeight: 500, backgroundColor: '#f1f5f9', color: '#475569' }}>
                                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#94a3b8', display: 'inline-block' }}></span> Closed
                                </span>
                              )}
                            </td>
                          </tr>
                        )) : (
                          <tr>
                            <td colSpan="5" style={{ padding: '3rem', textAlign: 'center', color: '#64748b', fontSize: '0.95rem' }}>
                              No login history recorded yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Security Activity Timeline */}
                {securityActivity.length > 0 && (
                  <div className="sec-section" style={{ marginBottom: '1rem' }}>
                    <div className="sec-section-header">
                      <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: 600 }}>Security Activity</h3>
                    </div>
                    <div style={{ padding: '1.5rem 2rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        {securityActivity.slice(0, 8).map((item, index) => (
                          <div key={`${item.createdAt}-${index}`} className="sec-timeline-item" style={{ borderBottom: index < securityActivity.slice(0, 8).length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                            <div style={{ 
                              padding: '0.6rem', borderRadius: '50%', 
                              backgroundColor: item.type === "logout" ? '#f1f5f9' : '#e0e7ff', 
                              color: item.type === "logout" ? '#475569' : '#4f46e5',
                              marginTop: '0.2rem'
                            }}>
                              {item.type === "logout" ? <FaSignOutAlt size={16} /> : <FaShieldAlt size={16} />}
                            </div>
                            <div>
                              <strong style={{ display: 'block', color: '#0f172a', fontSize: '0.95rem' }}>{item.title || "Security activity"}</strong>
                              <p style={{ margin: '0.3rem 0', color: '#475569', fontSize: '0.9rem' }}>{item.message || "Account activity recorded."}</p>
                              <small style={{ color: '#64748b', fontSize: '0.8rem' }}>
                                {formatDateTime(item.createdAt)} · {item.browser || "Unknown browser"} · {item.device || "Unknown device"}
                              </small>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </div>
          </div>
        </>
      )}

      {logoutOpen && (
        <div className="site-modal-backdrop" role="dialog" aria-modal="true">
          <div className="site-confirm-modal">
            <h3>Are you sure you want to logout?</h3>
            <p>Your current session will stay active unless you confirm logout.</p>
            <div className="site-confirm-actions">
              <button type="button" className="btn btn-light" onClick={() => setLogoutOpen(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-danger" onClick={confirmLogout}>
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default UserProfile;
