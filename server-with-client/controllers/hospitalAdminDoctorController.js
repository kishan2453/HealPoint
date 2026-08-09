import doctorModel from "../models/doctorModel.js";
import userModel from "../models/userModel.js";
import bcrypt from "bcryptjs";

// @desc    Get all doctors for the hospital
// @route   GET /api/hospital-admin/doctors
// @access  Private (Hospital Admin)
export const getAllDoctors = async (req, res) => {
  try {
    const doctors = await doctorModel.find({ hospitalId: req.hospitalAdmin.hospitalId });
    res.status(200).json({ success: true, data: doctors });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch doctors", error: error.message });
  }
};

// @desc    Create a new doctor
// @route   POST /api/hospital-admin/doctors
// @access  Private (Hospital Admin)
export const createDoctor = async (req, res) => {
  try {
    const { email } = req.body;

    // Check if doctor with the same email already exists
    const existingDoctor = await doctorModel.findOne({ email });
    if (existingDoctor) {
      return res.status(400).json({ success: false, message: "Doctor with this email already exists" });
    }

    const newDoctor = new doctorModel({
      ...req.body,
      hospitalId: req.hospitalAdmin.hospitalId,
    });

    const savedDoctor = await newDoctor.save();

    res.status(201).json({ success: true, data: savedDoctor });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to create doctor", error: error.message });
  }
};

// @desc    Get a single doctor's details
// @route   GET /api/hospital-admin/doctors/:doctorId
// @access  Private (Hospital Admin)
export const getDoctorById = async (req, res) => {
  try {
    const doctor = await doctorModel.findOne({
      _id: req.params.doctorId,
      hospitalId: req.hospitalAdmin.hospitalId,
    });

    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }

    res.status(200).json({ success: true, data: doctor });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch doctor details", error: error.message });
  }
};

// @desc    Update a doctor
// @route   PUT /api/hospital-admin/doctors/:doctorId
// @access  Private (Hospital Admin)
export const updateDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { hospitalId } = req.hospitalAdmin;

    const doctor = await doctorModel.findOne({
      _id: doctorId,
      hospitalId: hospitalId,
    });

    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }

    // Update doctor fields
    Object.assign(doctor, req.body);

    // If password is sent, it will be hashed by the pre-save middleware
    if (req.body.password) {
      doctor.password = req.body.password;
    }

    const updatedDoctor = await doctor.save();

    res.status(200).json({ success: true, data: updatedDoctor });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update doctor", error: error.message });
  }
};

// @desc    Delete a doctor (soft delete)
// @route   DELETE /api/hospital-admin/doctors/:doctorId
// @access  Private (Hospital Admin)
export const deleteDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { hospitalId } = req.hospitalAdmin;

    const doctor = await doctorModel.findOne({
      _id: doctorId,
      hospitalId: hospitalId,
    });

    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }

    doctor.isActive = false;
    await doctor.save();

    res.status(200).json({ success: true, message: "Doctor deactivated successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to delete doctor", error: error.message });
  }
};

// @desc    Update a doctor's status (activate/deactivate)
// @route   PUT /api/hospital-admin/doctors/:doctorId/status
// @access  Private (Hospital Admin)
export const updateDoctorStatus = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { hospitalId } = req.hospitalAdmin;
    const { isActive } = req.body;

    const doctor = await doctorModel.findOne({
      _id: doctorId,
      hospitalId: hospitalId,
    });

    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }

    doctor.isActive = isActive;
    await doctor.save();

    res.status(200).json({ success: true, message: `Doctor status updated to ${isActive ? 'Active' : 'Inactive'}` });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update doctor status", error: error.message });
  }
};
