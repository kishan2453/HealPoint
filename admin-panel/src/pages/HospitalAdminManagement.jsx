import { useEffect, useMemo, useState } from "react";
import { FaEdit, FaKey, FaPause, FaPlay, FaPlus, FaTrash, FaUserCog } from "react-icons/fa";
import Layout from "../components/Layout/Layout";
import API from "../Api/API";
import toast from "../utils/notify";

const emptyForm = { name: "", email: "", password: "", currentPassword: "", hospitalId: "" };
const hospitalIdOf = (value) => value?._id || value || "";

const HospitalAdminManagement = () => {
  const [admins, setAdmins] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [filters, setFilters] = useState({ search: "", hospitalId: "", status: "all" });
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPassword, setResetPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [adminResponse, hospitalResponse] = await Promise.all([
        API.get("/user/admin/admins"),
        API.get("/hospital/get-all"),
      ]);
      setAdmins(adminResponse.data.admins || []);
      setHospitals(hospitalResponse.data.hospitals || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load Hospital Admins");
    }
  };

  useEffect(() => { load(); }, []);

  const visibleAdmins = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return admins.filter((admin) => {
      const hospitalId = hospitalIdOf(admin.hospitalId);
      const matchesSearch = !search || [admin.name, admin.email, admin.hospitalId?.name, admin.hospitalId?.slug]
        .filter(Boolean).some((value) => String(value).toLowerCase().includes(search));
      const matchesHospital = !filters.hospitalId || hospitalId === filters.hospitalId;
      const matchesStatus = filters.status === "all" || (filters.status === "active" ? admin.isActive !== false : admin.isActive === false);
      return matchesSearch && matchesHospital && matchesStatus;
    });
  }, [admins, filters]);

  const startCreate = () => {
    setEditing(null);
    setForm(emptyForm);
  };

  const startEdit = (admin) => {
    setEditing(admin);
    setForm({
      name: admin.name || "",
      email: admin.email || "",
      password: "",
      currentPassword: "",
      hospitalId: hospitalIdOf(admin.hospitalId),
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name || !form.email || !form.hospitalId || !form.currentPassword) return toast.error("Name, email, hospital and current password are required");
    if (!editing && !form.password) return toast.error("A password is required for a new Hospital Admin");
    setBusy(true);
    try {
      const payload = { ...form };
      if (editing) delete payload.password;
      const response = editing
        ? await API.patch(`/user/admin/admins/${editing._id}`, payload)
        : await API.post("/user/admin/admins", payload);
      toast.success(response.data.message || (editing ? "Hospital Admin updated" : "Hospital Admin created"));
      startCreate();
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Hospital Admin action failed");
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (admin) => {
    try {
      await API.patch(`/user/admin/admins/${admin._id}/status`, { isActive: admin.isActive === false });
      toast.success(`Hospital Admin ${admin.isActive === false ? "activated" : "suspended"}`);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update admin status");
    }
  };

  const resetAdminPassword = async (event) => {
    event.preventDefault();
    if (!resetPassword) return toast.error("Enter a new password");
    try {
      await API.patch(`/user/admin/admins/${resetTarget._id}/reset-password`, { password: resetPassword });
      toast.success("Hospital Admin password reset");
      setResetTarget(null);
      setResetPassword("");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to reset password");
    }
  };

  const deleteAdmin = async (admin) => {
    const currentPassword = window.prompt("Enter your current Super Admin password to remove this Hospital Admin:");
    if (!currentPassword) return;
    try {
      await API.delete(`/user/admin/admins/${admin._id}`, { data: { currentPassword } });
      toast.success("Hospital Admin removed");
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to remove Hospital Admin");
    }
  };

  return (
    <Layout>
      <section className="page-intro">
        <div>
          <span className="eyebrow">Platform access control</span>
          <h2>Hospital Admins</h2>
          <p>Each Hospital Admin is permanently assigned to one hospital. A hospital can have up to 3 admins.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={startCreate}><FaPlus /> New Hospital Admin</button>
      </section>

      <section className="admin-grid-two">
        <form className="panel-card" onSubmit={submit}>
          <h3><FaUserCog /> {editing ? "Edit Hospital Admin" : "Create Hospital Admin"}</h3>
          <label className="form-label">Admin Name<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label className="form-label">Admin Email<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
          {!editing && <label className="form-label">Initial Password<input required type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>}
          <label className="form-label">Assign to Hospital
            <select required value={form.hospitalId} onChange={(event) => setForm({ ...form, hospitalId: event.target.value })}>
              <option value="">Select an existing hospital</option>
              {hospitals.map((hospital) => {
                const count = admins.filter((admin) => hospitalIdOf(admin.hospitalId) === hospital._id).length;
                return <option value={hospital._id} key={hospital._id} disabled={!editing && count >= 3}>{hospital.name} ({count}/3 admins)</option>;
              })}
            </select>
          </label>
          <label className="form-label">Current Super Admin Password<input required type="password" value={form.currentPassword} onChange={(event) => setForm({ ...form, currentPassword: event.target.value })} /></label>
          <div className="button-row">
            <button className="btn btn-primary" disabled={busy}>{busy ? "Saving..." : editing ? "Save Admin" : "Create Admin"}</button>
            {editing && <button type="button" className="btn btn-light" onClick={startCreate}>Cancel</button>}
          </div>
        </form>

        <section className="panel-card">
          <h3>Search and Filter</h3>
          <label className="form-label">Search<input placeholder="Name, email or hospital" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} /></label>
          <label className="form-label">Hospital<select value={filters.hospitalId} onChange={(event) => setFilters({ ...filters, hospitalId: event.target.value })}><option value="">All hospitals</option>{hospitals.map((hospital) => <option key={hospital._id} value={hospital._id}>{hospital.name}</option>)}</select></label>
          <label className="form-label">Status<select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}><option value="all">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></select></label>
          <p className="admin-help-text">Showing {visibleAdmins.length} of {admins.length} Hospital Admins.</p>
        </section>
      </section>

      <section className="panel-card">
        <div className="section-heading"><h3>Hospital Admin Directory</h3><button type="button" className="btn btn-light" onClick={load}>Refresh</button></div>
        <div className="admin-table-scroll"><table className="table"><thead><tr><th>Admin</th><th>Hospital</th><th>Hospital ID</th><th>Status</th><th>Created</th><th>Last Login</th><th>Actions</th></tr></thead><tbody>{visibleAdmins.map((admin) => <tr key={admin._id}>
          <td><strong>{admin.name}</strong><br /><small>{admin.email}</small></td>
          <td>{admin.hospitalId?.name || "Unassigned"}</td>
          <td><small>{hospitalIdOf(admin.hospitalId) || "—"}</small></td>
          <td>{admin.isActive === false ? "Suspended" : "Active"}</td>
          <td>{admin.createdAt ? new Date(admin.createdAt).toLocaleDateString("en-IN") : "—"}</td>
          <td>{admin.loginHistory?.[0]?.loggedInAt ? new Date(admin.loginHistory[0].loggedInAt).toLocaleString("en-IN") : "Not available"}</td>
          <td><div className="button-row"><button type="button" className="btn btn-light" title="Edit" onClick={() => startEdit(admin)}><FaEdit /></button><button type="button" className="btn btn-light" title="Reset password" onClick={() => setResetTarget(admin)}><FaKey /></button><button type="button" className="btn btn-light" title={admin.isActive === false ? "Activate" : "Suspend"} onClick={() => toggleStatus(admin)}>{admin.isActive === false ? <FaPlay /> : <FaPause />}</button><button type="button" className="btn btn-light" title="Remove" onClick={() => deleteAdmin(admin)}><FaTrash /></button></div></td>
        </tr>)}</tbody></table></div>
        {!visibleAdmins.length && <div className="empty-state">No Hospital Admins match the selected filters.</div>}
      </section>

      {resetTarget && <div className="modal-backdrop"><form className="modal-card" onSubmit={resetAdminPassword}><h3>Reset {resetTarget.name}'s password</h3><label className="form-label">New Password<input autoFocus required type="password" value={resetPassword} onChange={(event) => setResetPassword(event.target.value)} /></label><div className="button-row"><button className="btn btn-primary">Reset Password</button><button type="button" className="btn btn-light" onClick={() => { setResetTarget(null); setResetPassword(""); }}>Cancel</button></div></form></div>}
    </Layout>
  );
};

export default HospitalAdminManagement;
