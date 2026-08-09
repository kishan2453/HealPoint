import React, { useState, useEffect } from "react";
import api from "../services/api";
import { FaPlus } from "react-icons/fa";
import DoctorForm from "./DoctorForm";
import { toast } from "react-toastify";

function Doctors() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      const response = await api.get("/api/v1/hospital-admin/doctors");
      setDoctors(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, []);

  const handleAddDoctor = () => {
    setSelectedDoctor(null);
    setIsFormOpen(true);
  };

  const handleSaveDoctor = async (doctorData) => {
    try {
      if (selectedDoctor) {
        // Update existing doctor
        await api.put(`/api/v1/hospital-admin/doctors/${selectedDoctor._id}`, doctorData);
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
    }
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="panel">
      <div className="panel-heading">
        <h2>Doctors Management</h2>
        <button className="btn-add" onClick={handleAddDoctor}>
          <FaPlus /> Add Doctor
        </button>
      </div>
      <div className="data-table">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Speciality</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {doctors.map((doctor) => (
              <tr key={doctor._id}>
                <td>{doctor.name}</td>
                <td>{doctor.speciality}</td>
                <td>{doctor.phone}</td>
                <td>{doctor.email}</td>
                <td>
                  <span className={doctor.isActive ? "status-badge confirmed" : "status-badge cancel"}>
                    {doctor.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td>
                  <div className="row-actions">
                    <button onClick={() => handleEditDoctor(doctor)}>Edit</button>
                    <button>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {isFormOpen && (
        <DoctorForm
          doctor={selectedDoctor}
          onSave={handleSaveDoctor}
          onCancel={() => setIsFormOpen(false)}
        />
      )}
    </div>
  );
}

export default Doctors;

