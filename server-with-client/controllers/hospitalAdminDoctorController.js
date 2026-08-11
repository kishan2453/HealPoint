import doctorModel from "../models/doctorModel.js";
import hospitalModel from "../models/hospitalModel.js";
import userModel from "../models/userModel.js";
import bcrypt from "bcryptjs";

const specialityAliases = {
  cardiology: "Cardiologist",
  cardiologist: "Cardiologist",
  dermatology: "Dermatologist",
  dermatologist: "Dermatologist",
  dental: "Dentist",
  dentistry: "Dentist",
  dentist: "Dentist",
  ent: "ENT Specialist",
  "ent specialist": "ENT Specialist",
  eye: "Eye Specialist",
  "eye specialist": "Eye Specialist",
  neurology: "Neurologist",
  neurologist: "Neurologist",
  orthopedics: "Orthopedic",
  orthopedic: "Orthopedic",
  paediatrics: "Pediatrician",
  pediatrics: "Pediatrician",
  pediatrician: "Pediatrician",
  psychiatry: "Psychiatrist",
  psychiatrist: "Psychiatrist",
  "general physician": "General Physician",
  surgeon: "Surgeon",
  "emergency specialist": "Emergency Specialist",
};

const normalizeSpeciality = (speciality = "") => {
  const trimmed = String(speciality || "").trim();
  return specialityAliases[trimmed.toLowerCase()] || trimmed;
};

const getUploadedImage = (req, fieldName) =>
  req.files?.[fieldName]?.[0]?.buffer?.toString("base64") ||
  (fieldName === "image" ? req.file?.buffer?.toString("base64") : "");

const validationMessage = (error) =>
  Object.values(error.errors || {})
    .map((item) => item.message)
    .join(", ");

// @desc    Get all doctors for the hospital (with search & filters)
// @route   GET /api/hospital-admin/doctors?search=&department=&status=
// @access  Private (Hospital Admin)
export const getAllDoctors = async (req, res) => {
  try {
    const { search = "", department = "", status = "" } = req.query;
    const hospitalId = req.hospitalAdmin.hospitalId;

    // Build the query — hospitalId scoping is ALWAYS enforced server-side.
    const query = { hospitalId };

    // Search by doctor name (case-insensitive)
    if (search.trim()) {
      query.name = { $regex: search.trim(), $options: "i" };
    }

    // Filter by department (case-insensitive)
    if (department.trim()) {
      query.department = { $regex: department.trim(), $options: "i" };
    }

    // Filter by status (active / inactive)
    if (status.trim()) {
      if (status === "active") query.isActive = true;
      else if (status === "inactive") query.isActive = false;
    }

    const doctors = await doctorModel
      .find(query)
      .select("-password")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: doctors });
  } catch (error) {
    res
      .status(500)
      .json({
        success: false,
        message: "Failed to fetch doctors",
        error: error.message,
      });
  }
};

// @desc    Create a new doctor
// @route   POST /api/hospital-admin/doctors
// @access  Private (Hospital Admin)
export const createDoctor = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      speciality,
      specialization,
      department,
      qualification,
      experience,
      fees,
      registrationNumber,
      medicalCouncilRegistrationNumber,
      governmentRegistrationNumber,
      availabilitySchedule,
      about,
      degree,
      isActive,
    } = req.body;

    // Validate required fields
    const requiredFields = {
      name,
      email,
      password,
      phone,
      speciality,
      experience,
      fees,
    };
    const missingFields = Object.entries(requiredFields)
      .filter(([, value]) => value === undefined || String(value).trim() === "")
      .map(([field]) => field);

    if (missingFields.length) {
      return res.status(400).json({
        success: false,
        message: `Please provide ${missingFields.join(", ")}`,
      });
    }

    // Validate email format
    const normalizedEmail = String(email).trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Please enter a valid email address",
        });
    }

    // Validate phone (10-digit Indian mobile)
    const normalizedPhone = String(phone).replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Please enter a valid 10-digit Indian mobile number",
        });
    }

    // Validate password
    if (String(password).length < 6) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Password must be at least 6 characters",
        });
    }

    // Validate numeric fields
    const numericFees = Number(fees);
    const numericExperience = Number(experience);
    if (Number.isNaN(numericFees) || numericFees < 100) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Consultation fee must be at least 100",
        });
    }
    if (
      Number.isNaN(numericExperience) ||
      numericExperience < 1 ||
      numericExperience > 60
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Experience must be between 1 and 60 years",
        });
    }

    // Check for duplicate email (across all hospitals — email is globally unique in the model)
    const existingDoctorByEmail = await doctorModel.findOne({
      email: normalizedEmail,
    });
    if (existingDoctorByEmail) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Doctor with this email already exists",
        });
    }

    // Check for duplicate registration number (if provided)
    const regNumber = String(
      registrationNumber ||
        medicalCouncilRegistrationNumber ||
        governmentRegistrationNumber ||
        "",
    ).trim();
    if (regNumber) {
      const existingDoctorByReg = await doctorModel.findOne({
        $or: [
          { registrationNumber: regNumber },
          { medicalCouncilRegistrationNumber: regNumber },
          { governmentRegistrationNumber: regNumber },
        ],
      });
      if (existingDoctorByReg) {
        return res
          .status(400)
          .json({
            success: false,
            message:
              "Doctor with this medical registration number already exists",
          });
      }
    }

    // Get the hospital to set hospitalName
    const hospitalId = req.hospitalAdmin.hospitalId;
    const hospital = await hospitalModel.findById(hospitalId);
    if (!hospital) {
      return res
        .status(400)
        .json({ success: false, message: "Assigned hospital not found" });
    }

    // Handle profile photo upload (base64 from multer memory storage)
    const photoBase64 = getUploadedImage(req, "image");

    // Normalize speciality
    const normalizedSpeciality = normalizeSpeciality(speciality);

    // Build doctor data — hospitalId is ALWAYS derived server-side from the session
    const doctorData = {
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: "doctor",
      phone: normalizedPhone,
      speciality: normalizedSpeciality,
      specialization: String(specialization || "").trim() || undefined,
      department: String(department || "").trim() || undefined,
      qualification: String(qualification || "").trim() || undefined,
      experience: numericExperience,
      fees: numericFees,
      registrationNumber: regNumber || undefined,
      medicalCouncilRegistrationNumber:
        String(medicalCouncilRegistrationNumber || "").trim() || undefined,
      governmentRegistrationNumber:
        String(governmentRegistrationNumber || "").trim() || undefined,
      availabilitySchedule:
        String(availabilitySchedule || "").trim() ||
        "Mon - Sat, 09:00 AM - 05:00 PM",
      about:
        String(about || "").trim() ||
        `Dr. ${String(name).trim()} is a ${normalizedSpeciality} at ${hospital.name}.`,
      degree: String(degree || "").trim() || "MBBS",
      hospitalId,
      hospitalName: hospital.name,
      image: photoBase64 || undefined,
      // FormData sends booleans as strings ("true"/"false"), so Boolean("false")
      // would wrongly evaluate to true. Coerce like updateDoctor does below.
      isActive:
        isActive === undefined
          ? true
          : isActive === true || isActive === "true",
      // The hospital admin is the onboarding authority for their own hospital,
      // so a doctor they add is immediately part of the public patient catalog.
      // Keeping "Pending" here made every hospital-admin-created doctor silently
      // invisible to the patient listing, which only shows "Verified" records.
      verificationStatus: "Verified",
      verificationDate: new Date(),
      available: true,
      onlineStatus: "offline",
    };

    const newDoctor = new doctorModel(doctorData);
    const savedDoctor = await newDoctor.save();

    // Return doctor without password
    const doctorResponse = savedDoctor.toObject();
    delete doctorResponse.password;

    res
      .status(201)
      .json({
        success: true,
        data: doctorResponse,
        message: "Doctor created successfully",
      });
  } catch (error) {
    // Always log the real error server-side so a 500 is never a silent one.
    console.error("[createDoctor] failed:", error);
    if (error.name === "ValidationError") {
      return res
        .status(400)
        .json({
          success: false,
          message: validationMessage(error) || "Doctor validation failed",
        });
    }
    if (error.code === 11000) {
      return res
        .status(400)
        .json({
          success: false,
          message: "A doctor with this email already exists",
        });
    }
    res
      .status(500)
      .json({
        success: false,
        message: "Failed to create doctor",
        error: error.message,
      });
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
      return res
        .status(404)
        .json({ success: false, message: "Doctor not found" });
    }

    res.status(200).json({ success: true, data: doctor });
  } catch (error) {
    res
      .status(500)
      .json({
        success: false,
        message: "Failed to fetch doctor details",
        error: error.message,
      });
  }
};

// @desc    Update a doctor
// @route   PUT /api/hospital-admin/doctors/:doctorId
// @access  Private (Hospital Admin)
export const updateDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { hospitalId } = req.hospitalAdmin;

    // Verify the doctor exists in the DB first so we can distinguish
    // "not found" (404) from "exists but belongs to another hospital" (403).
    const doctor = await doctorModel.findById(doctorId);

    if (!doctor) {
      return res
        .status(404)
        .json({ success: false, message: "Doctor not found" });
    }

    // Hospital-ownership gate — an admin may only edit doctors assigned to
    // their own hospital, even if they guess/type another hospital's doctor ID.
    if (String(doctor.hospitalId) !== String(hospitalId)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to edit this doctor",
      });
    }

    // Security: never allow the client to change hospital ownership or the
    // immutable role through the update payload. hospitalId and hospitalName
    // are derived server-side from the authenticated session and must stay
    // immutable here. The email also stays immutable (unique globally).
    delete req.body.hospitalId;
    delete req.body.hospitalName;
    delete req.body.role;
    delete req.body.email;

    // Handle image upload
    const photoBase64 = getUploadedImage(req, "image");
    if (photoBase64) {
      req.body.image = photoBase64;
    }

    // Normalize speciality if provided
    if (req.body.speciality) {
      req.body.speciality = normalizeSpeciality(req.body.speciality);
    }

    // Coerce boolean fields coming from FormData (which sends strings "true"/"false").
    // Without this, `isActive: "false"` is a truthy string and would keep the
    // doctor active even when the admin tries to deactivate via the edit form.
    if (req.body.isActive !== undefined) {
      req.body.isActive =
        req.body.isActive === true || req.body.isActive === "true";
    }
    if (req.body.available !== undefined) {
      req.body.available =
        req.body.available === true || req.body.available === "true";
    }

    // Update doctor fields
    Object.assign(doctor, req.body);

    // If password is sent, it will be hashed by the pre-save middleware
    if (req.body.password) {
      doctor.password = req.body.password;
    }

    const updatedDoctor = await doctor.save();
    const doctorResponse = updatedDoctor.toObject();
    delete doctorResponse.password;

    res.status(200).json({ success: true, data: doctorResponse });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res
        .status(400)
        .json({
          success: false,
          message: validationMessage(error) || "Doctor validation failed",
        });
    }
    if (error.code === 11000) {
      return res
        .status(400)
        .json({
          success: false,
          message: "A doctor with this email already exists",
        });
    }
    res
      .status(500)
      .json({
        success: false,
        message: "Failed to update doctor",
        error: error.message,
      });
  }
};

// @desc    Delete a doctor (soft delete — historical appointments stay intact)
// @route   DELETE /api/hospital-admin/doctors/:doctorId
// @access  Private (Hospital Admin)
export const deleteDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { hospitalId } = req.hospitalAdmin;

    // Verify the doctor exists first so we can distinguish "not found" (404)
    // from "exists but belongs to another hospital" (403).
    const doctor = await doctorModel.findById(doctorId);

    if (!doctor) {
      return res
        .status(404)
        .json({ success: false, message: "Doctor not found" });
    }

    // Hospital-ownership gate — an admin may only delete doctors assigned to
    // their own hospital, even if they guess/type another hospital's doctor ID.
    if (String(doctor.hospitalId) !== String(hospitalId)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this doctor",
      });
    }

    // Soft delete: deactivate the record instead of hard-deleting so that
    // existing appointments and historical data remain fully intact.
    // Also mark the doctor unavailable so they can't be booked while deleted.
    doctor.isActive = false;
    doctor.available = false;
    await doctor.save();

    res
      .status(200)
      .json({ success: true, message: "Doctor deactivated successfully" });
  } catch (error) {
    res
      .status(500)
      .json({
        success: false,
        message: "Failed to delete doctor",
        error: error.message,
      });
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

    if (typeof isActive !== "boolean") {
      return res
        .status(400)
        .json({ success: false, message: "isActive must be a boolean" });
    }

    // Verify the doctor exists first so we can distinguish "not found" (404)
    // from "exists but belongs to another hospital" (403).
    const doctor = await doctorModel.findById(doctorId);

    if (!doctor) {
      return res
        .status(404)
        .json({ success: false, message: "Doctor not found" });
    }

    // Hospital-ownership gate — an admin may only change the status of doctors
    // assigned to their own hospital, even if they guess/type another
    // hospital's doctor ID.
    if (String(doctor.hospitalId) !== String(hospitalId)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this doctor's status",
      });
    }

    doctor.isActive = isActive;
    await doctor.save();

    res
      .status(200)
      .json({
        success: true,
        message: `Doctor status updated to ${isActive ? "Active" : "Inactive"}`,
      });
  } catch (error) {
    res
      .status(500)
      .json({
        success: false,
        message: "Failed to update doctor status",
        error: error.message,
      });
  }
};
