import React, { useState } from "react";

function DoctorForm({ doctor, onSave, onCancel }) {
  const [formData, setFormData] = useState(
    doctor || {
      name: "",
      email: "",
      password: "",
      phone: "",
      speciality: "",
      department: "",
      qualification: "",
      experience: "",
      fees: "",
      image: "",
    }
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="modal-backdrop">
      <div className="detail-modal">
        <h2>{doctor ? "Edit Doctor" : "Add Doctor"}</h2>
        <form onSubmit={handleSubmit} className="profile-form">
          <label>Full Name</label>
          <input name="name" value={formData.name} onChange={handleChange} required />
          <label>Email</label>
          <input name="email" type="email" value={formData.email} onChange={handleChange} required />
          <label>Password</label>
          <input name="password" type="password" value={formData.password} onChange={handleChange} required={!doctor} />
          <label>Phone</label>
          <input name="phone" value={formData.phone} onChange={handleChange} />
          <label>Speciality</label>
          <input name="speciality" value={formData.speciality} onChange={handleChange} required />
          <label>Department</label>
          <input name="department" value={formData.department} onChange={handleChange} />
          <label>Qualification</label>
          <input name="qualification" value={formData.qualification} onChange={handleChange} />
          <label>Experience (years)</label>
          <input name="experience" type="number" value={formData.experience} onChange={handleChange} required />
          <label>Consultation Fee</label>
          <input name="fees" type="number" value={formData.fees} onChange={handleChange} required />
          <label>Profile Photo URL</label>
          <input name="image" type="url" value={formData.image} onChange={handleChange} />
          <div className="row-actions">
            <button type="submit">Save</button>
            <button type="button" onClick={onCancel}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default DoctorForm;
