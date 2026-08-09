import { useEffect, useMemo, useState } from "react";
import { FaEdit, FaHospital, FaPause, FaPlay, FaPlus, FaTrash } from "react-icons/fa";
import Layout from "../components/Layout/Layout";
import API from "../Api/API";
import toast from "../utils/notify";

const emptyForm = {
  name: "", address: "", city: "", state: "", pincode: "", mapsUrl: "", phone: "", email: "", logo: "",
  adminName: "", adminEmail: "", adminPassword: "",
};

const HospitalManagement = () => {
  const [hospitals, setHospitals] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [filters, setFilters] = useState({ search: "", status: "all" });
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const { data } = await API.get("/hospital/get-all");
      setHospitals(data.hospitals || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load hospitals");
    }
  };

  useEffect(() => { load(); }, []);

  const visibleHospitals = useMemo(() => hospitals.filter((hospital) => {
    const search = filters.search.trim().toLowerCase();
    const matchesSearch = !search || [hospital.name, hospital.slug, hospital.location?.address, hospital.location?.city, hospital.location?.state]
      .filter(Boolean).some((value) => String(value).toLowerCase().includes(search));
    const matchesStatus = filters.status === "all" || (filters.status === "active" ? hospital.isActive : !hospital.isActive);
    return matchesSearch && matchesStatus;
  }), [hospitals, filters]);

  const resetForm = () => { setEditing(null); setForm(emptyForm); };

  const startEdit = (hospital) => {
    setEditing(hospital);
    setForm({
      name: hospital.name || "",
      address: hospital.location?.address || "",
      city: hospital.location?.city || "",
      state: hospital.location?.state || "",
      pincode: hospital.location?.pincode || "",
      mapsUrl: hospital.location?.mapsUrl || "",
      phone: hospital.contact?.phone || "",
      email: hospital.contact?.email || "",
      logo: hospital.logo || "",
      adminName: "", adminEmail: "", adminPassword: "",
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (editing) {
        await API.patch(`/hospital/${editing._id}`, form);
        toast.success("Hospital updated successfully");
      } else {
        await API.post("/hospital/create-with-admin", form);
        toast.success("Hospital and first admin created successfully");
      }
      resetForm();
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save hospital");
    } finally {
      setBusy(false);
    }
  };

  const toggleHospital = async (hospital) => {
    try {
      await API.patch(`/hospital/${hospital._id}/status`, { isActive: !hospital.isActive });
      toast.success(`Hospital ${hospital.isActive ? "suspended" : "activated"}`);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update hospital status");
    }
  };

  const deleteHospital = async (hospital) => {
    if (!window.confirm(`Delete ${hospital.name}? Hospitals with linked clinical records must be suspended instead.`)) return;
    try {
      await API.delete(`/hospital/${hospital._id}`);
      toast.success("Hospital deleted");
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Hospital could not be deleted");
    }
  };

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  return (
    <Layout>
      <section className="page-intro">
        <div>
          <span className="eyebrow">Platform ownership</span>
          <h2>Hospitals</h2>
          <p>Manage hospital lifecycle and basic platform summaries. Patient and appointment records stay private.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={resetForm}><FaPlus /> New Hospital</button>
      </section>

      <section className="admin-grid-two">
        <form className="panel-card" onSubmit={submit}>
          <h3><FaHospital /> {editing ? "Edit Hospital" : "Create Hospital"}</h3>
          <label className="form-label">Hospital Name<input required value={form.name} onChange={(event) => setField("name", event.target.value)} /></label>
          <h4>Location</h4>
          <label className="form-label">Address<input required value={form.address} onChange={(event) => setField("address", event.target.value)} /></label>
          <div className="admin-account-grid compact">
            <label className="form-label">City<input required value={form.city} onChange={(event) => setField("city", event.target.value)} /></label>
            <label className="form-label">State<input required value={form.state} onChange={(event) => setField("state", event.target.value)} /></label>
            <label className="form-label">Pincode<input required value={form.pincode} onChange={(event) => setField("pincode", event.target.value)} /></label>
          </div>
          <label className="form-label">Google Maps URL <small>(optional)</small><input type="url" value={form.mapsUrl} onChange={(event) => setField("mapsUrl", event.target.value)} placeholder="https://maps.google.com/..." /></label>
          <h4>Contact</h4>
          <div className="admin-account-grid compact">
            <label className="form-label">Phone<input required value={form.phone} onChange={(event) => setField("phone", event.target.value)} /></label>
            <label className="form-label">Email<input required type="email" value={form.email} onChange={(event) => setField("email", event.target.value)} /></label>
          </div>
          <label className="form-label">Logo URL <small>(optional)</small><input value={form.logo} onChange={(event) => setField("logo", event.target.value)} /></label>
          {!editing && <>
            <h4>First Hospital Admin</h4>
            <label className="form-label">Admin Name<input required value={form.adminName} onChange={(event) => setField("adminName", event.target.value)} /></label>
            <label className="form-label">Admin Email<input required type="email" value={form.adminEmail} onChange={(event) => setField("adminEmail", event.target.value)} /></label>
            <label className="form-label">Admin Password<input required type="password" value={form.adminPassword} onChange={(event) => setField("adminPassword", event.target.value)} /></label>
          </>}
          <div className="button-row"><button className="btn btn-primary" disabled={busy}>{busy ? "Saving..." : editing ? "Save Hospital" : "Create Hospital"}</button>{editing && <button type="button" className="btn btn-light" onClick={resetForm}>Cancel</button>}</div>
        </form>

        <section className="panel-card">
          <h3>Search and Filter</h3>
          <label className="form-label">Search Hospital<input placeholder="Name, ID, city or state" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} /></label>
          <label className="form-label">Status<select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}><option value="all">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></select></label>
          <p className="admin-help-text">Showing {visibleHospitals.length} of {hospitals.length} hospitals.</p>
        </section>
      </section>

      <section className="panel-card">
        <div className="section-heading"><h3>Hospital Directory</h3><button type="button" className="btn btn-light" onClick={load}>Refresh</button></div>
        <div className="admin-table-scroll"><table className="table"><thead><tr><th>Hospital</th><th>Hospital ID</th><th>Location</th><th>Contact</th><th>Doctors</th><th>Patients</th><th>Appointments</th><th>Status</th><th>Actions</th></tr></thead><tbody>{visibleHospitals.map((hospital) => <tr key={hospital._id}>
          <td><strong>{hospital.name}</strong><br /><small>{hospital.slug}</small></td>
          <td><small>{hospital.hospitalId || hospital._id}</small></td>
          <td>{[hospital.location?.address, hospital.location?.city, hospital.location?.state, hospital.location?.pincode].filter(Boolean).join(", ") || "Not available"}</td>
          <td>{hospital.contact?.phone || "—"}<br /><small>{hospital.contact?.email || "—"}</small></td>
          <td>{hospital.doctorCount || 0}</td><td>{hospital.patientCount || 0}</td><td>{hospital.appointmentCount || 0}</td>
          <td>{hospital.isActive ? "Active" : "Suspended"}</td>
          <td><div className="button-row"><button type="button" className="btn btn-light" title="Edit" onClick={() => startEdit(hospital)}><FaEdit /></button><button type="button" className="btn btn-light" title={hospital.isActive ? "Suspend" : "Activate"} onClick={() => toggleHospital(hospital)}>{hospital.isActive ? <FaPause /> : <FaPlay />}</button><button type="button" className="btn btn-light" title="Delete" onClick={() => deleteHospital(hospital)}><FaTrash /></button></div></td>
        </tr>)}</tbody></table></div>
        {!visibleHospitals.length && <div className="empty-state">No hospitals match the selected filters.</div>}
      </section>
    </Layout>
  );
};

export default HospitalManagement;
