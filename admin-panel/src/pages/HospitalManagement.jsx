import { useEffect, useMemo, useRef, useState } from "react";
import {
  FaEdit,
  FaHospital,
  FaPause,
  FaPlay,
  FaPlus,
  FaTrash,
  FaUpload,
  FaImage,
  FaGlobe,
  FaPhoneAlt,
  FaEnvelope,
  FaMapMarkerAlt,
  FaBuilding,
  FaStethoscope,
  FaCogs,
} from "react-icons/fa";
import Layout from "../components/Layout/Layout";
import API from "../Api/API";
import toast from "../utils/notify";

const emptyForm = {
  name: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  mapsUrl: "",
  phone: "",
  email: "",
  website: "",
  logo: "",
  coverImage: "",
  departments: "",
  services: "",
  adminName: "",
  adminEmail: "",
  adminPassword: "",
};

const HospitalManagement = () => {
  const [hospitals, setHospitals] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [filters, setFilters] = useState({ search: "", status: "all" });
  const [busy, setBusy] = useState(false);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState("");
  const logoInputRef = useRef(null);
  const coverInputRef = useRef(null);

  const load = async () => {
    try {
      const { data } = await API.get("/hospital/get-all");
      setHospitals(data.hospitals || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load hospitals");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const visibleHospitals = useMemo(
    () =>
      hospitals.filter((hospital) => {
        const search = filters.search.trim().toLowerCase();
        const matchesSearch =
          !search ||
          [
            hospital.name,
            hospital.slug,
            hospital.location?.address,
            hospital.location?.city,
            hospital.location?.state,
          ]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(search));
        const matchesStatus =
          filters.status === "all" ||
          (filters.status === "active"
            ? hospital.isActive
            : !hospital.isActive);
        return matchesSearch && matchesStatus;
      }),
    [hospitals, filters],
  );

  const resetForm = () => {
    setEditing(null);
    setForm(emptyForm);
    setLogoFile(null);
    setLogoPreview("");
    setCoverFile(null);
    setCoverPreview("");
    if (logoInputRef.current) logoInputRef.current.value = "";
    if (coverInputRef.current) coverInputRef.current.value = "";
  };

  const startEdit = (hospital) => {
    setEditing(hospital);
    setForm({
      name: hospital.name || "",
      address: hospital.location?.address || "",
      city: hospital.location?.city || "",
      state: hospital.location?.state || "",
      pincode: hospital.location?.pincode || "",
      mapsUrl: hospital.location?.mapsUrl || "",
      phone: hospital.contact?.phone || hospital.contact?.reception || "",
      email: hospital.contact?.email || "",
      website: hospital.contact?.website || "",
      logo: hospital.logo || "",
      coverImage: hospital.coverImage || "",
      departments: (hospital.departments || []).join(", "),
      services: (hospital.services || []).join(", "),
      adminName: "",
      adminEmail: "",
      adminPassword: "",
    });
    setLogoPreview(hospital.logo || "");
    setCoverPreview(hospital.coverImage || "");
  };

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Image must be less than 8 MB");
      return;
    }
    setLogoFile(file);
    const reader = new FileReader();
    reader.onload = (event) => setLogoPreview(event.target.result);
    reader.readAsDataURL(file);
  };

  const handleCoverChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Image must be less than 8 MB");
      return;
    }
    setCoverFile(file);
    const reader = new FileReader();
    reader.onload = (event) => setCoverPreview(event.target.result);
    reader.readAsDataURL(file);
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const payload = {
        ...form,
        departments: form.departments
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        services: form.services
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      };
      if (logoFile) payload.logo = logoPreview;
      if (coverFile) payload.coverImage = coverPreview;

      if (editing) {
        await API.patch(`/hospital/${editing._id}`, payload);
        toast.success("Hospital updated successfully");
      } else {
        await API.post("/hospital/create-with-admin", payload);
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
      await API.patch(`/hospital/${hospital._id}/status`, {
        isActive: !hospital.isActive,
      });
      toast.success(
        `Hospital ${hospital.isActive ? "suspended" : "activated"}`,
      );
      await load();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to update hospital status",
      );
    }
  };

  const deleteHospital = async (hospital) => {
    if (
      !window.confirm(
        `Delete ${hospital.name}? Hospitals with linked clinical records must be suspended instead.`,
      )
    )
      return;
    try {
      await API.delete(`/hospital/${hospital._id}`);
      toast.success("Hospital deleted");
      await load();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Hospital could not be deleted",
      );
    }
  };

  const setField = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  return (
    <Layout>
      <section className="page-intro">
        <div>
          <span className="eyebrow">Platform ownership</span>
          <h2>Hospitals</h2>
          <p>
            Manage hospital lifecycle and basic platform summaries. Patient and
            appointment records stay private.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={resetForm}>
          <FaPlus /> New Hospital
        </button>
      </section>

      <section className="admin-grid-two">
        <form className="panel-card" onSubmit={submit}>
          <h3>
            <FaHospital /> {editing ? "Edit Hospital" : "Create Hospital"}
          </h3>

          <h4>Branding</h4>
          <label className="form-label">
            Hospital Name
            <input
              required
              value={form.name}
              onChange={(event) => setField("name", event.target.value)}
            />
          </label>

          <div className="admin-account-grid compact">
            <div className="form-label">
              <span>Hospital Logo</span>
              <div className="hospital-logo-upload">
                {logoPreview ? (
                  <div className="hospital-logo-preview">
                    <img src={logoPreview} alt="Hospital logo preview" />
                    <button
                      type="button"
                      className="hospital-logo-remove"
                      onClick={() => {
                        setLogoFile(null);
                        setLogoPreview("");
                        if (logoInputRef.current)
                          logoInputRef.current.value = "";
                      }}
                      title="Remove logo"
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <div
                    className="hospital-logo-placeholder"
                    onClick={() => logoInputRef.current?.click()}
                  >
                    <FaImage /> <span>Upload Logo</span>
                  </div>
                )}
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoChange}
                  style={{ display: "none" }}
                />
                {!logoPreview && (
                  <button
                    type="button"
                    className="btn btn-light"
                    onClick={() => logoInputRef.current?.click()}
                  >
                    <FaUpload /> Upload Logo
                  </button>
                )}
              </div>
            </div>
            <div className="form-label">
              <span>Hospital Cover Image</span>
              <div className="hospital-logo-upload">
                {coverPreview ? (
                  <div className="hospital-logo-preview cover">
                    <img src={coverPreview} alt="Hospital cover preview" />
                    <button
                      type="button"
                      className="hospital-logo-remove"
                      onClick={() => {
                        setCoverFile(null);
                        setCoverPreview("");
                        if (coverInputRef.current)
                          coverInputRef.current.value = "";
                      }}
                      title="Remove cover"
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <div
                    className="hospital-logo-placeholder"
                    onClick={() => coverInputRef.current?.click()}
                  >
                    <FaImage /> <span>Upload Cover</span>
                  </div>
                )}
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCoverChange}
                  style={{ display: "none" }}
                />
                {!coverPreview && (
                  <button
                    type="button"
                    className="btn btn-light"
                    onClick={() => coverInputRef.current?.click()}
                  >
                    <FaUpload /> Upload Cover
                  </button>
                )}
              </div>
            </div>
          </div>

          <h4>Location</h4>
          <label className="form-label">
            Address
            <input
              required
              value={form.address}
              onChange={(event) => setField("address", event.target.value)}
            />
          </label>
          <div className="admin-account-grid compact">
            <label className="form-label">
              City
              <input
                required
                value={form.city}
                onChange={(event) => setField("city", event.target.value)}
              />
            </label>
            <label className="form-label">
              State
              <input
                required
                value={form.state}
                onChange={(event) => setField("state", event.target.value)}
              />
            </label>
            <label className="form-label">
              Pincode
              <input
                required
                value={form.pincode}
                onChange={(event) => setField("pincode", event.target.value)}
              />
            </label>
          </div>
          <label className="form-label">
            Google Maps URL <small>(optional)</small>
            <input
              type="url"
              value={form.mapsUrl}
              onChange={(event) => setField("mapsUrl", event.target.value)}
              placeholder="https://maps.google.com/..."
            />
          </label>

          <h4>Contact</h4>
          <div className="admin-account-grid compact">
            <label className="form-label">
              Phone
              <input
                required
                value={form.phone}
                onChange={(event) => setField("phone", event.target.value)}
              />
            </label>
            <label className="form-label">
              Email
              <input
                required
                type="email"
                value={form.email}
                onChange={(event) => setField("email", event.target.value)}
              />
            </label>
            <label className="form-label">
              Website <small>(optional)</small>
              <input
                type="url"
                value={form.website}
                onChange={(event) => setField("website", event.target.value)}
                placeholder="https://hospital.com"
              />
            </label>
          </div>

          <h4>Departments & Services</h4>
          <label className="form-label">
            Departments <small>(comma-separated)</small>
            <input
              value={form.departments}
              onChange={(event) => setField("departments", event.target.value)}
              placeholder="Cardiology, Neurology, Orthopedics"
            />
          </label>
          <label className="form-label">
            Services <small>(comma-separated)</small>
            <input
              value={form.services}
              onChange={(event) => setField("services", event.target.value)}
              placeholder="24x7 Emergency, ICU, Ambulance"
            />
          </label>

          {!editing && (
            <>
              <h4>First Hospital Admin</h4>
              <label className="form-label">
                Admin Name
                <input
                  required
                  value={form.adminName}
                  onChange={(event) =>
                    setField("adminName", event.target.value)
                  }
                />
              </label>
              <label className="form-label">
                Admin Email
                <input
                  required
                  type="email"
                  value={form.adminEmail}
                  onChange={(event) =>
                    setField("adminEmail", event.target.value)
                  }
                />
              </label>
              <label className="form-label">
                Admin Password
                <input
                  required
                  type="password"
                  value={form.adminPassword}
                  onChange={(event) =>
                    setField("adminPassword", event.target.value)
                  }
                />
              </label>
            </>
          )}
          <div className="button-row">
            <button className="btn btn-primary" disabled={busy}>
              {busy
                ? "Saving..."
                : editing
                  ? "Save Hospital"
                  : "Create Hospital"}
            </button>
            {editing && (
              <button
                type="button"
                className="btn btn-light"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <section className="panel-card">
          <h3>Search and Filter</h3>
          <label className="form-label">
            Search Hospital
            <input
              placeholder="Name, ID, city or state"
              value={filters.search}
              onChange={(event) =>
                setFilters({ ...filters, search: event.target.value })
              }
            />
          </label>
          <label className="form-label">
            Status
            <select
              value={filters.status}
              onChange={(event) =>
                setFilters({ ...filters, status: event.target.value })
              }
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </label>
          <p className="admin-help-text">
            Showing {visibleHospitals.length} of {hospitals.length} hospitals.
          </p>
        </section>
      </section>

      <section className="panel-card">
        <div className="section-heading">
          <h3>Hospital Directory</h3>
          <button type="button" className="btn btn-light" onClick={load}>
            Refresh
          </button>
        </div>
        <div className="admin-table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Hospital</th>
                <th>Hospital ID</th>
                <th>Location</th>
                <th>Contact</th>
                <th>Doctors</th>
                <th>Patients</th>
                <th>Appointments</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleHospitals.map((hospital) => (
                <tr key={hospital._id}>
                  <td>
                    <div className="hospital-cell">
                      {hospital.logo && (
                        <img
                          src={hospital.logo}
                          alt={`${hospital.name} logo`}
                          className="hospital-cell-logo"
                          onError={(e) => {
                            e.target.style.display = "none";
                          }}
                        />
                      )}
                      <div>
                        <strong>{hospital.name}</strong>
                        <br />
                        <small>{hospital.slug}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <small>{hospital.hospitalId || hospital._id}</small>
                  </td>
                  <td>
                    {[
                      hospital.location?.address,
                      hospital.location?.city,
                      hospital.location?.state,
                      hospital.location?.pincode,
                    ]
                      .filter(Boolean)
                      .join(", ") || "Not available"}
                  </td>
                  <td>
                    {hospital.contact?.phone || "—"}
                    <br />
                    <small>{hospital.contact?.email || "—"}</small>
                  </td>
                  <td>{hospital.doctorCount || 0}</td>
                  <td>{hospital.patientCount || 0}</td>
                  <td>{hospital.appointmentCount || 0}</td>
                  <td>{hospital.isActive ? "Active" : "Suspended"}</td>
                  <td>
                    <div className="button-row">
                      <button
                        type="button"
                        className="btn btn-light"
                        title="Edit"
                        onClick={() => startEdit(hospital)}
                      >
                        <FaEdit />
                      </button>
                      <button
                        type="button"
                        className="btn btn-light"
                        title={hospital.isActive ? "Suspend" : "Activate"}
                        onClick={() => toggleHospital(hospital)}
                      >
                        {hospital.isActive ? <FaPause /> : <FaPlay />}
                      </button>
                      <button
                        type="button"
                        className="btn btn-light"
                        title="Delete"
                        onClick={() => deleteHospital(hospital)}
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visibleHospitals.length && (
          <div className="empty-state">
            No hospitals match the selected filters.
          </div>
        )}
      </section>
    </Layout>
  );
};

export default HospitalManagement;
