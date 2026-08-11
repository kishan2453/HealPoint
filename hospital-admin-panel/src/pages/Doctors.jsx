import React, { useState, useEffect } from "react";
import api from "../services/api";
import { FaPlus, FaSearch, FaEye, FaUserMd } from "react-icons/fa";
import DoctorForm from "./DoctorForm";
import DeleteDoctorModal from "../components/DeleteDoctorModal";
import { toast } from "react-toastify";

function Doctors() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");
  const [departments, setDepartments] = useState([]);
  const [hospitalDepartments, setHospitalDepartments] = useState([]);
  const [doctorToDelete, setDoctorToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (department) params.set("department", department);
      if (status) params.set("status", status);
      const query = params.toString() ? `?${params.toString()}` : "";
      const response = await api.get(`/api/v1/hospital-admin/doctors${query}`);
      setDoctors(response.data.data);
      // Collect unique departments from the fetched doctors
      const uniqueDepartments = [
        ...new Set(response.data.data.map((d) => d.department).filter(Boolean)),
      ];
      setDepartments(uniqueDepartments);
    } catch (err) {
      setError(err.response?.data?.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  // Fetch hospital departments from the dashboard data
  const fetchHospitalDepartments = async () => {
    try {
      const response = await api.get("/api/v1/hospital-admin/dashboard");
      const hospital = response.data?.hospital;
      if (hospital?.departments?.length) {
        setHospitalDepartments(hospital.departments);
      }
    } catch (err) {
      // Silently ignore — fallback departments are used in the form
    }
  };

  useEffect(() => {
    fetchDoctors();
    fetchHospitalDepartments();
  }, [search, department, status]);

  const handleAddDoctor = () => {
    setSelectedDoctor(null);
    setIsFormOpen(true);
  };

  const handleEditDoctor = (doctor) => {
    setSelectedDoctor(doctor);
    setIsFormOpen(true);
  };

  const handleSaveDoctor = async (doctorData, done) => {
    try {
      if (selectedDoctor) {
        // Update existing doctor
        await api.put(
          `/api/v1/hospital-admin/doctors/${selectedDoctor._id}`,
          doctorData,
        );
        toast.success("Doctor updated successfully");
      } else {
        // Create new doctor
        await api.post("/api/v1/hospital-admin/doctors", doctorData);
        toast.success("Doctor created successfully");
      }
      setIsFormOpen(false);
      fetchDoctors();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save doctor");
    } finally {
      if (done) done();
    }
  };

  const handleDeleteDoctor = async (doctor) => {
    setDoctorToDelete(doctor);
  };

  const confirmDeleteDoctor = async () => {
    if (!doctorToDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/api/v1/hospital-admin/doctors/${doctorToDelete._id}`);
      toast.success("Doctor deleted successfully");
      setDoctorToDelete(null);
      fetchDoctors();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete doctor");
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleActive = async (doctor) => {
    const nextActive = !doctor.isActive;
    try {
      await api.put(`/api/v1/hospital-admin/doctors/${doctor._id}/status`, {
        isActive: nextActive,
      });
      toast.success(
        nextActive
          ? `Dr. ${doctor.name} is now active and bookable again`
          : `Dr. ${doctor.name} deactivated — no longer bookable in the User Portal`,
      );
      fetchDoctors();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to update doctor status",
      );
    }
  };

  if (loading)
    return (
      <div className="portal-loading">
        <span /> Loading doctors…
      </div>
    );
  if (error)
    return (
      <div className="empty-state">
        <strong>Error: {error}</strong>
      </div>
    );

  return (
    <div className="panel">
      <div className="panel-heading">
        <h2>Doctors Management</h2>
        <button className="btn-add" onClick={handleAddDoctor}>
          <FaPlus /> Add Doctor
        </button>
      </div>

      {/* Search & Filters */}
      <div className="table-toolbar">
        <div className="filter-group">
          <label className="search-field">
            <FaSearch />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by doctor name…"
            />
          </label>
          <select
            className="filter-select"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
          <select
            className="filter-select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <span className="record-count">{doctors.length} doctors</span>
      </div>

      <div className="data-table">
        <table>
          <thead>
            <tr>
              <th>Photo</th>
              <th>Name</th>
              <th>Specialization</th>
              <th>Department</th>
              <th>Experience</th>
              <th>Status</th>
              <th>Availability</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {doctors.length === 0 ? (
              <tr>
                <td colSpan="8" className="empty-state">
                  <FaUserMd />
                  <strong>No doctors found</strong>
                  <span>Try adjusting your search or filters.</span>
                </td>
              </tr>
            ) : (
              doctors.map((doctor) => (
                <tr key={doctor._id}>
                  <td>
                    {doctor.image ? (
                      <img
                        className="doctor-avatar"
                        src={doctor.image}
                        alt={doctor.name}
                        onError={(e) => {
                          e.target.style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="doctor-avatar doctor-avatar-placeholder">
                        <FaUserMd />
                      </div>
                    )}
                  </td>
                  <td>
                    <strong>{doctor.name}</strong>
                    <small>{doctor.email}</small>
                  </td>
                  <td>{doctor.specialization || doctor.speciality || "—"}</td>
                  <td>{doctor.department || "—"}</td>
                  <td>
                    {doctor.experience ? `${doctor.experience} yrs` : "—"}
                  </td>
                  <td>
                    <span
                      className={
                        doctor.isActive
                          ? "status-badge confirmed"
                          : "status-badge cancel"
                      }
                    >
                      {doctor.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <span
                      className={
                        doctor.available
                          ? "status-badge confirmed"
                          : "status-badge cancel"
                      }
                    >
                      {doctor.available ? "Available" : "Unavailable"}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        onClick={() => handleEditDoctor(doctor)}
                        title="Edit"
                      >
                        <FaEye /> Edit
                      </button>
                      <button
                        className={doctor.isActive ? "reject" : "accept"}
                        onClick={() => handleToggleActive(doctor)}
                        title={
                          doctor.isActive
                            ? "Deactivate doctor (stops new bookings, keeps history)"
                            : "Activate doctor (restores booking availability)"
                        }
                      >
                        {doctor.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        className="reject"
                        onClick={() => handleDeleteDoctor(doctor)}
                        title="Deactivate"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isFormOpen && (
        <DoctorForm
          doctor={selectedDoctor}
          onSave={handleSaveDoctor}
          onCancel={() => setIsFormOpen(false)}
          departments={hospitalDepartments}
        />
      )}

      <DeleteDoctorModal
        doctor={doctorToDelete}
        deleting={deleting}
        onCancel={() => setDoctorToDelete(null)}
        onConfirm={confirmDeleteDoctor}
      />
    </div>
  );
}

export default Doctors;
