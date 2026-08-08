import React, { useEffect, useMemo, useState } from "react";
import { toast } from "../utils/notify";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  FaBell,
  FaCog,
  FaEye,
  FaEyeSlash,
  FaHistory,
  FaLaptopMedical,
  FaLock,
  FaPalette,
  FaSave,
  FaShieldAlt,
  FaSignInAlt,
  FaSignOutAlt,
  FaTrash,
  FaUserCircle,
  FaUserMd,
  FaUserPlus,
  FaUsersCog,
} from "react-icons/fa";
import API from "../Api/API";
import Layout from "../components/Layout/Layout";
import { setUser } from "../redux/slice/authSlice";

const strongPasswordRegex = /^(?=.*[A-Z])(?=.*[0-9])(?=.*[a-z]).{8,}$/;
const passwordHelp = "Use 8+ characters with uppercase, lowercase, and a number.";

const emptySettings = {
  general: { hospitalName: "Anand Hospital", timezone: "Asia/Kolkata", language: "English" },
  notifications: { emailAlerts: true, appointmentAlerts: true, securityAlerts: true },
  appearance: { theme: "light", density: "comfortable" },
};

const getImageSrc = (image) => {
  if (!image) return "";
  if (image.startsWith("data:") || image.startsWith("http") || image.startsWith("blob:")) return image;
  return `data:image/jpeg;base64,${image}`;
};

const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Not available";

const PasswordField = ({ label, value, onChange, placeholder }) => {
  const [visible, setVisible] = useState(false);
  return (
    <label className="admin-account-field">
      <span>{label}</span>
      <div className="password-field">
        <FaLock />
        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
        />
        <button type="button" onClick={() => setVisible((item) => !item)}>
          {visible ? <FaEyeSlash /> : <FaEye />}
        </button>
      </div>
    </label>
  );
};

const AdminAccount = ({ defaultTab = "profile" }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [loading, setLoading] = useState(false);
  const [admins, setAdmins] = useState([]);
  const [doctorHistory, setDoctorHistory] = useState([]);
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    role: "Administrator",
    image: "",
    imageFile: null,
  });
  const [settings, setSettings] = useState(emptySettings);
  const [adminForm, setAdminForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "Administrator",
    currentPassword: "",
  });
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const tabs = [
    { id: "profile", label: "Profile", icon: <FaUserCircle /> },
    { id: "settings", label: "Settings", icon: <FaCog /> },
    { id: "security", label: "Security", icon: <FaShieldAlt /> },
    { id: "admins", label: "Admin Management", icon: <FaUsersCog /> },
    { id: "history", label: "Login History", icon: <FaHistory /> },
  ];

  const loginHistory = useMemo(() => user?.loginHistory || [], [user]);
  const securityActivity = useMemo(() => user?.securityActivity || [], [user]);
  const successfulLogins = loginHistory.filter((item) => item.status === "success");
  const failedLogins = loginHistory.filter((item) => item.status === "failed");
  const activeSessions = loginHistory.filter((item) => item.active);
  const lastLogin = successfulLogins[0];

  const hydrateUser = (nextUser) => {
    dispatch(setUser(nextUser));
    setProfile({
      name: nextUser?.name || "",
      email: nextUser?.email || "",
      phone: nextUser?.phone || "",
      role: nextUser?.role || "Administrator",
      image: nextUser?.image || "",
      imageFile: null,
    });
    setSettings({
      general: { ...emptySettings.general, ...(nextUser?.adminSettings?.general || {}) },
      notifications: {
        ...emptySettings.notifications,
        ...(nextUser?.adminSettings?.notifications || {}),
      },
      appearance: { ...emptySettings.appearance, ...(nextUser?.adminSettings?.appearance || {}) },
    });
  };

  const fetchProfile = async () => {
    try {
      const { data } = await API.get("/user/admin/profile");
      hydrateUser(data.user);
    } catch (error) {
      toast.error(error?.response?.data?.message || "Unable to load admin profile");
    }
  };

  const fetchAdmins = async () => {
    try {
      const { data } = await API.get("/user/admin/admins");
      setAdmins(data.admins || []);
    } catch (error) {
      toast.error(error?.response?.data?.message || "Unable to load admins");
    }
  };

  const fetchDoctorHistory = async () => {
    try {
      const { data } = await API.get("/doctor/admin/history");
      setDoctorHistory(data.doctors || []);
    } catch (error) {
      toast.error(error?.response?.data?.message || "Unable to load doctor history");
    }
  };

  useEffect(() => {
    fetchProfile();
    fetchAdmins();
    fetchDoctorHistory();
  }, []);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  const saveProfile = async (event) => {
    event.preventDefault();
    if (!profile.name || !profile.email || !profile.phone || !profile.role) {
      return toast.error("Please fill all profile fields");
    }
    const formData = new FormData();
    formData.append("name", profile.name);
    formData.append("email", profile.email);
    formData.append("phone", profile.phone);
    formData.append("role", profile.role);
    if (profile.imageFile) formData.append("image", profile.imageFile);
    setLoading(true);
    try {
      const { data } = await API.patch("/user/admin/profile", formData);
      hydrateUser(data.user);
      toast.success(data.message || "Profile saved");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Profile update failed");
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const { data } = await API.patch("/user/admin/settings", settings);
      hydrateUser(data.user);
      toast.success(data.message || "Settings saved");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Settings update failed");
    } finally {
      setLoading(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      return toast.error("Please fill all password fields");
    }
    if (!strongPasswordRegex.test(passwordForm.newPassword)) return toast.error(passwordHelp);
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      return toast.error("Confirm password does not match");
    }
    setLoading(true);
    try {
      const { data } = await API.patch("/user/admin/change-password", {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast.success(data.message || "Password changed");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Password change failed");
    } finally {
      setLoading(false);
    }
  };

  const saveAdmin = async (event) => {
    event.preventDefault();
    const payload = editingAdmin
      ? {
          name: editingAdmin.name,
          email: editingAdmin.email,
          phone: editingAdmin.phone || "",
          role: editingAdmin.role,
          currentPassword: editingAdmin.currentPassword,
        }
      : adminForm;
    if (!payload.name || !payload.email || !payload.role || !payload.currentPassword) {
      return toast.error("Please fill admin details and current password");
    }
    if (!editingAdmin && !strongPasswordRegex.test(payload.password || "")) {
      return toast.error(passwordHelp);
    }
    setLoading(true);
    try {
      if (editingAdmin) {
        await API.patch(`/user/admin/admins/${editingAdmin._id}`, payload);
        setEditingAdmin(null);
      } else {
        await API.post("/user/admin/admins", payload);
        setAdminForm({
          name: "",
          email: "",
          password: "",
          role: "Administrator",
          currentPassword: "",
        });
      }
      await fetchAdmins();
      toast.success(editingAdmin ? "Admin updated" : "Admin created");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Admin action failed");
    } finally {
      setLoading(false);
    }
  };

  const removeAdmin = async () => {
    if (!deletePassword) return toast.error("Current password is required");
    setLoading(true);
    try {
      await API.delete(`/user/admin/admins/${deleteTarget._id}`, {
        data: { currentPassword: deletePassword },
      });
      setDeleteTarget(null);
      setDeletePassword("");
      await fetchAdmins();
      toast.success("Admin removed");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Unable to remove admin");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <section className="page-intro admin-account-hero">
        <div>
          <span className="eyebrow">Admin control</span>
          <h2>Account Workspace</h2>
          <p>Manage profile, settings, security, admins and login activity.</p>
        </div>
        <button type="button" className="btn btn-light" onClick={() => navigate("/home")}>
          Dashboard
        </button>
      </section>

      <section className="admin-account-shell">
        <aside className="admin-account-tabs">
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab.id}
              className={activeTab === tab.id ? "active" : ""}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </aside>

        <div className="admin-account-panel">
          {activeTab === "profile" && (
            <form onSubmit={saveProfile} className="admin-account-grid">
              <div className="admin-profile-photo">
                {getImageSrc(profile.image) ? <img src={getImageSrc(profile.image)} alt="Admin" width={180} height={180} loading="eager" decoding="async" className="hd-profile-image" /> : <FaUserCircle />}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    setProfile((item) => ({
                      ...item,
                      imageFile: file || null,
                      image: file ? URL.createObjectURL(file) : item.image,
                    }));
                  }}
                />
                <span>Upload profile photo</span>
              </div>
              <label className="admin-account-field">
                <span>Name</span>
                <input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} />
              </label>
              <label className="admin-account-field">
                <span>Email</span>
                <input type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} />
              </label>
              <label className="admin-account-field">
                <span>Mobile Number</span>
                <input value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} />
              </label>
              <label className="admin-account-field">
                <span>Role</span>
                <input value={profile.role} onChange={(event) => setProfile({ ...profile, role: event.target.value })} />
              </label>
              <button type="submit" className="btn btn-primary admin-account-submit" disabled={loading}>
                <FaSave /> {loading ? "Saving..." : "Save Profile"}
              </button>
            </form>
          )}

          {activeTab === "settings" && (
            <form onSubmit={saveSettings} className="admin-settings-stack">
              <div className="admin-settings-card">
                <h3><FaCog /> General Settings</h3>
                <label className="admin-account-field">
                  <span>Hospital Name</span>
                  <input
                    value={settings.general.hospitalName}
                    onChange={(event) => setSettings({ ...settings, general: { ...settings.general, hospitalName: event.target.value } })}
                  />
                </label>
                <label className="admin-account-field">
                  <span>Timezone</span>
                  <select
                    value={settings.general.timezone}
                    onChange={(event) => setSettings({ ...settings, general: { ...settings.general, timezone: event.target.value } })}
                  >
                    <option>Asia/Kolkata</option>
                    <option>UTC</option>
                    <option>America/New_York</option>
                  </select>
                </label>
              </div>
              <div className="admin-settings-card">
                <h3><FaBell /> Notification Settings</h3>
                {Object.entries(settings.notifications).map(([key, value]) => (
                  <label className="admin-toggle-row" key={key}>
                    <span>{key.replace(/([A-Z])/g, " $1")}</span>
                    <input
                      type="checkbox"
                      checked={value}
                      onChange={(event) => setSettings({
                        ...settings,
                        notifications: { ...settings.notifications, [key]: event.target.checked },
                      })}
                    />
                  </label>
                ))}
              </div>
              <div className="admin-settings-card">
                <h3><FaPalette /> Appearance Settings</h3>
                <label className="admin-account-field">
                  <span>Theme</span>
                  <select
                    value={settings.appearance.theme}
                    onChange={(event) => setSettings({ ...settings, appearance: { ...settings.appearance, theme: event.target.value } })}
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                    <option value="system">System</option>
                  </select>
                </label>
                <label className="admin-account-field">
                  <span>Density</span>
                  <select
                    value={settings.appearance.density}
                    onChange={(event) => setSettings({ ...settings, appearance: { ...settings.appearance, density: event.target.value } })}
                  >
                    <option value="comfortable">Comfortable</option>
                    <option value="compact">Compact</option>
                  </select>
                </label>
              </div>
              <div className="admin-settings-card doctor-history-settings">
                <div className="doctor-history-head">
                  <h3><FaUserMd /> Doctor History</h3>
                  <button type="button" className="btn btn-light" onClick={fetchDoctorHistory}>
                    Refresh
                  </button>
                </div>
                <div className="admin-table-scroll">
                  <table className="table admin-account-table doctor-history-table">
                    <thead>
                      <tr>
                        <th>Doctor Name</th>
                        <th>Email</th>
                        <th>Hospital</th>
                        <th>Department</th>
                        <th>Registration Date</th>
                        <th>Last Login</th>
                        <th>IP Address</th>
                        <th>Account Status</th>
                        <th>Active</th>
                        <th>Login History</th>
                      </tr>
                    </thead>
                    <tbody>
                      {doctorHistory.map((doctor) => {
                        const latestLogin = doctor.loginHistory?.[0];
                        return (
                          <tr key={doctor._id}>
                            <td>{doctor.name}</td>
                            <td>{doctor.email}</td>
                            <td>{doctor.hospitalId?.name || doctor.hospitalName || "Not assigned"}</td>
                            <td>{doctor.department || doctor.speciality || "Not assigned"}</td>
                            <td>{formatDateTime(doctor.createdAt)}</td>
                            <td>{formatDateTime(doctor.lastLoginAt || latestLogin?.loggedInAt)}</td>
                            <td>{latestLogin?.ip || "Not available"}</td>
                            <td>
                              <span className={`verification-badge ${String(doctor.verificationStatus || "pending").toLowerCase()}`}>
                                {doctor.verificationStatus || "Pending"}
                              </span>
                            </td>
                            <td>{doctor.isActive === false ? "Inactive" : "Active"}</td>
                            <td>
                              {(doctor.loginHistory || []).slice(0, 3).map((entry, index) => (
                                <small className="doctor-login-chip" key={`${entry.loggedInAt}-${index}`}>
                                  {formatDateTime(entry.loggedInAt)} - {entry.status || "success"}
                                </small>
                              ))}
                              {!doctor.loginHistory?.length && "No login yet"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {!doctorHistory.length && <p>No doctor registrations found yet.</p>}
                </div>
              </div>
              <button type="submit" className="btn btn-primary admin-account-submit" disabled={loading}>
                <FaSave /> {loading ? "Saving..." : "Save Settings"}
              </button>
            </form>
          )}

          {activeTab === "security" && (
            <div className="admin-settings-stack">
              <form className="admin-settings-card" onSubmit={changePassword}>
                <h3><FaShieldAlt /> Change Password</h3>
                <PasswordField label="Current Admin Password" value={passwordForm.currentPassword} onChange={(value) => setPasswordForm({ ...passwordForm, currentPassword: value })} placeholder="Verify current password" />
                <PasswordField label="New Password" value={passwordForm.newPassword} onChange={(value) => setPasswordForm({ ...passwordForm, newPassword: value })} placeholder="Create new password" />
                <PasswordField label="Confirm Password" value={passwordForm.confirmPassword} onChange={(value) => setPasswordForm({ ...passwordForm, confirmPassword: value })} placeholder="Repeat new password" />
                <small className="admin-help-text">{passwordHelp}</small>
                <button type="submit" className="btn btn-primary" disabled={loading}>Change Password</button>
              </form>
              <div className="admin-settings-card">
                <h3><FaLock /> Account Security</h3>
                <p>Sensitive actions require your current admin password before changes are saved.</p>
                <button type="button" className="btn btn-light" onClick={() => setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" })}>
                  Reset Password Form
                </button>
              </div>
            </div>
          )}

          {activeTab === "admins" && (
            <div className="admin-settings-stack">
              <form className="admin-settings-card" onSubmit={saveAdmin}>
                <h3><FaUserPlus /> {editingAdmin ? "Edit Admin" : "Add Another Admin"}</h3>
                <div className="admin-account-grid compact">
                  <label className="admin-account-field">
                    <span>Name</span>
                    <input value={(editingAdmin || adminForm).name} onChange={(event) => editingAdmin ? setEditingAdmin({ ...editingAdmin, name: event.target.value }) : setAdminForm({ ...adminForm, name: event.target.value })} />
                  </label>
                  <label className="admin-account-field">
                    <span>Email</span>
                    <input type="email" value={(editingAdmin || adminForm).email} onChange={(event) => editingAdmin ? setEditingAdmin({ ...editingAdmin, email: event.target.value }) : setAdminForm({ ...adminForm, email: event.target.value })} />
                  </label>
                  {!editingAdmin && (
                    <PasswordField label="New Admin Password" value={adminForm.password} onChange={(value) => setAdminForm({ ...adminForm, password: value })} placeholder="Set login password" />
                  )}
                  <label className="admin-account-field">
                    <span>Role</span>
                    <input value={(editingAdmin || adminForm).role} onChange={(event) => editingAdmin ? setEditingAdmin({ ...editingAdmin, role: event.target.value }) : setAdminForm({ ...adminForm, role: event.target.value })} />
                  </label>
                  <PasswordField
                    label="Current Admin Password"
                    value={(editingAdmin || adminForm).currentPassword || ""}
                    onChange={(value) => editingAdmin ? setEditingAdmin({ ...editingAdmin, currentPassword: value }) : setAdminForm({ ...adminForm, currentPassword: value })}
                    placeholder="Required to confirm"
                  />
                </div>
                <div className="admin-inline-actions">
                  {editingAdmin && <button type="button" className="btn btn-light" onClick={() => setEditingAdmin(null)}>Cancel Edit</button>}
                  <button type="submit" className="btn btn-primary" disabled={loading}>{editingAdmin ? "Update Admin" : "Create Admin"}</button>
                </div>
              </form>

              <div className="admin-settings-card">
                <h3><FaUsersCog /> Admin List</h3>
                <div className="admin-table-scroll">
                  <table className="table admin-account-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Last Login</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {admins.map((admin) => (
                        <tr key={admin._id}>
                          <td>{admin.name}</td>
                          <td>{admin.email}</td>
                          <td>{admin.role || "Administrator"}</td>
                          <td>{admin.lastActivityAt ? new Date(admin.lastActivityAt).toLocaleString() : "Never"}</td>
                          <td>
                            <div className="admin-inline-actions">
                              <button type="button" className="btn btn-light" onClick={() => setEditingAdmin({ ...admin, currentPassword: "" })}>Edit</button>
                              <button type="button" className="btn btn-danger" disabled={admin._id === user?._id} onClick={() => setDeleteTarget(admin)}>
                                <FaTrash /> Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === "history" && (
            <div className="admin-history-dashboard">
              <div className="admin-history-card last-login-card">
                <div>
                  <span>Last Login</span>
                  <h3>{lastLogin ? formatDateTime(lastLogin.loggedInAt) : "No successful login yet"}</h3>
                  <p>{lastLogin?.browser || "Unknown browser"} · {lastLogin?.device || "Unknown device"}</p>
                </div>
                <FaSignInAlt />
              </div>

              <div className="admin-history-stats">
                <article>
                  <span>Success Login</span>
                  <strong>{successfulLogins.length}</strong>
                </article>
                <article>
                  <span>Failed Login</span>
                  <strong>{failedLogins.length}</strong>
                </article>
                <article>
                  <span>Active Sessions</span>
                  <strong>{activeSessions.length}</strong>
                </article>
              </div>

              <div className="admin-history-grid">
                <section className="admin-history-card">
                  <h3><FaLaptopMedical /> Active Sessions</h3>
                  <div className="admin-session-list">
                    {(activeSessions.length ? activeSessions : successfulLogins.slice(0, 3)).map((item, index) => (
                      <article key={`${item.sessionId || item.loggedInAt}-${index}`}>
                        <div>
                          <strong>{item.browser || "Unknown browser"}</strong>
                          <span>{item.device || "Unknown device"} · {item.ip || "Unknown IP"}</span>
                        </div>
                        <em className={item.active ? "active" : ""}>{item.active ? "Active" : "Closed"}</em>
                      </article>
                    ))}
                    {!loginHistory.length && <p>No active sessions recorded yet.</p>}
                  </div>
                </section>

                <section className="admin-history-card">
                  <h3><FaHistory /> Security Activity Timeline</h3>
                  <div className="admin-security-timeline">
                    {(securityActivity.length ? securityActivity : []).map((item, index) => (
                      <article key={`${item.createdAt}-${index}`} className={item.type}>
                        <span>{item.type === "logout" ? <FaSignOutAlt /> : <FaShieldAlt />}</span>
                        <div>
                          <strong>{item.title || item.type?.replaceAll("_", " ")}</strong>
                          <p>{item.message || "Security activity recorded."}</p>
                          <small>{formatDateTime(item.createdAt)} · {item.browser || "Unknown browser"} · {item.device || "Unknown device"}</small>
                        </div>
                      </article>
                    ))}
                    {!securityActivity.length && <p>No security timeline activity recorded yet.</p>}
                  </div>
                </section>
              </div>

              <div className="admin-history-card">
                <h3><FaHistory /> Login History</h3>
                <div className="admin-table-scroll">
                  <table className="table admin-account-table">
                    <thead>
                      <tr>
                        <th>Login Date & Time</th>
                        <th>Logout Date & Time</th>
                        <th>Browser Information</th>
                        <th>Device Information</th>
                        <th>Status</th>
                        <th>Session</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loginHistory.map((item, index) => (
                        <tr key={`${item.loggedInAt}-${index}`}>
                          <td>{formatDateTime(item.loggedInAt)}</td>
                          <td>{formatDateTime(item.loggedOutAt)}</td>
                          <td>{item.browser || item.userAgent || "Unknown browser"}</td>
                          <td>{item.device || "Unknown device"}</td>
                          <td>
                            <span className={`admin-history-status ${item.status || "success"}`}>
                              {item.status === "failed" ? "Failed Login" : "Success Login"}
                            </span>
                          </td>
                          <td>
                            <span className={`admin-history-session ${item.active ? "active" : "closed"}`}>
                              {item.active ? "Active Session" : "Closed"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!loginHistory.length && <p>No login activity recorded yet.</p>}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {deleteTarget && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-confirm-modal">
            <h3>Remove admin?</h3>
            <p>Enter your current admin password to remove {deleteTarget.email}.</p>
            <PasswordField label="Current Admin Password" value={deletePassword} onChange={setDeletePassword} placeholder="Required" />
            <div className="admin-inline-actions">
              <button type="button" className="btn btn-light" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={removeAdmin} disabled={loading}>Remove Admin</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default AdminAccount;
