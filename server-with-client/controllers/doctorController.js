import doctorModel from "../models/doctorModel.js";
import { createNotification } from "../utils/createNotification.js";
import { ensureDefaultHospitals } from "./hospitalController.js";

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
  const trimmed = speciality.trim();
  return specialityAliases[trimmed.toLowerCase()] || trimmed;
};

const doctorUpdateFields = [
  "name",
  "email",
  "degree",
  "about",
  "gender",
  "phone",
  "address",
  "hospitalId",
  "hospitalName",
  "clinicInfo",
  "speciality",
  "onlineStatus",
  "availabilitySchedule",
  "leaveDates",
  "weeklySchedule",
  "blockedHolidays",
  "timeSlots",
  "consultationTypes",
  "slotDurationMinutes",
  "certificates",
];

const getUploadedImage = (req, fieldName) =>
  req.files?.[fieldName]?.[0]?.buffer?.toString("base64") ||
  (fieldName === "image" ? req.file?.buffer?.toString("base64") : "");

const validationMessage = (error) =>
  Object.values(error.errors || {})
    .map((item) => item.message)
    .join(", ");

//add doctor
export const addDoctor = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      degree,
      fees,
      about,
      gender,
      phone,
      address,
      hospitalId,
      hospitalName,
      speciality,
      experience,
      onlineStatus,
      availabilitySchedule,
    } = req.body;
    const photoBase64 = getUploadedImage(req, "image");
    const requiredFields = {
      name,
      email,
      password,
      degree,
      fees,
      about,
      gender,
      phone,
      address,
      speciality,
      experience,
    };
    const missingFields = Object.entries(requiredFields)
      .filter(([, value]) => value === undefined || String(value).trim() === "")
      .map(([field]) => field);

    // field validation
    if (missingFields.length || !photoBase64) {
      return res.status(400).send({
        success: false,
        message: `Please provide ${[
          ...missingFields,
          ...(!photoBase64 ? ["image"] : []),
        ].join(", ")}`,
      });
    }

    const numericFees = Number(fees);
    const numericExperience = Number(experience);

    if (Number.isNaN(numericFees) || Number.isNaN(numericExperience)) {
      return res.status(400).send({
        success: false,
        message: "Fees and Experience must be numbers",
      });
    }

    if (numericFees < 100) {
      return res.status(400).send({
        success: false,
        message: "Fees must be at least 100",
      });
    }

    if (numericExperience < 1 || numericExperience > 60) {
      return res.status(400).send({
        success: false,
        message: "Experience must be between 1 and 60 years",
      });
    }

    if (String(about).trim().length < 10) {
      return res.status(400).send({
        success: false,
        message: "About doctor must be at least 10 characters",
      });
    }

    const signatureBase64 = getUploadedImage(req, "signatureImage");

    const doctorData = {
      name: name.trim(),
      email: email.trim(),
      password,
      degree: degree.trim(),
      fees: numericFees,
      about: about.trim(),
      gender,
      phone: phone.trim(),
      address: address.trim(),
      hospitalId: hospitalId || undefined,
      hospitalName: hospitalName?.trim() || "Anand Hospital",
      image: photoBase64,
      signatureImage: signatureBase64 || undefined,
      speciality: normalizeSpeciality(speciality),
      experience: numericExperience,
      onlineStatus: onlineStatus || "offline",
      availabilitySchedule:
        availabilitySchedule?.trim() || "Mon - Sat, 09:00 AM - 05:00 PM",
    };

    const doctor = new doctorModel(doctorData);

    await doctor.save();

    await createNotification({
      type: "doctor_added",
      title: "New doctor added",
      message: `Dr. ${doctor.name} was added to ${doctor.speciality}.`,
      priority: "normal",
      link: `/doctor-details/${doctor._id}`,
      actorName: doctor.name,
      refModel: "doctor",
      refId: doctor._id,
    });

    res.status(201).send({
      success: true,
      message: "Doctor Created",
      doctor,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).send({
        success: false,
        message: validationMessage(error) || "Doctor validation failed",
        error,
      });
    }

    if (error.code === 11000) {
      return res.status(409).send({
        success: false,
        message: "A doctor with this email already exists",
        error,
      });
    }

    res.status(500).send({
      success: false,
      message: "Error In add Doctor API",
      error,
    });
  }
};
//Get All Doc
export const getAllDoctor = async (req, res) => {
  try {
    await ensureDefaultHospitals();
    const query = {};

    // If the user is not an admin, only show verified doctors
    if (req.user?.role !== "admin") {
      query.verificationStatus = "Verified";
    }

    if (req.query.hospitalId) query.hospitalId = req.query.hospitalId;
    if (req.query.hospitalName) query.hospitalName = req.query.hospitalName;
    
    const doctors = await doctorModel.find(query).populate("hospitalId", "name slug logo coverImage location opdTimings");
    res.status(200).send({
      success: true,
      message: "All Doctors List",
      totalCount: doctors.length,
      doctors,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error In get all DOctor API",
      error,
    });
  }
};

//get doc details
export const getDoctorDetails = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(404).send({
        success: false,
        message: "Pleae add doctor id",
      });
    }
    //find doc
    const doctor = await doctorModel.findById(id).populate("hospitalId", "name slug logo coverImage location contact opdTimings facilitiesInfo");
    if (!doctor) {
      return res.status(404).send({
        success: false,
        message: "No Doctor Found With This ID",
      });
    }
    res.status(200).send({
      success: true,
      message: "Details Fetched Successfully",
      doctor,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error In get  DOctor details api API",
      error,
    });
  }
};

//update doctor
export const updateDoctor = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(404).send({
        success: false,
        message: "Pleae add doctor id",
      });
    }
    const data = {};
    doctorUpdateFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        data[field] =
          field === "speciality" ? normalizeSpeciality(req.body[field]) : req.body[field];
      }
    });

    if (req.body.fees !== undefined) {
      const fees = Number(req.body.fees);
      if (Number.isNaN(fees)) {
        return res.status(400).send({
          success: false,
          message: "Fees must be a number",
        });
      }
      data.fees = fees;
    }

    if (req.body.experience !== undefined) {
      const experience = Number(req.body.experience);
      if (Number.isNaN(experience)) {
        return res.status(400).send({
          success: false,
          message: "Experience must be a number",
        });
      }
      data.experience = experience;
    }

    const photoBase64 = getUploadedImage(req, "image");
    if (photoBase64) {
      data.image = photoBase64;
    }
    const signatureBase64 = getUploadedImage(req, "signatureImage");
    if (signatureBase64) {
      data.signatureImage = signatureBase64;
    }
    const doctor = await doctorModel.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true, runValidators: true }
    );

    if (!doctor) {
      return res.status(404).send({
        success: false,
        message: "No Doctor Found With This ID",
      });
    }

    await createNotification({
      type: "doctor_updated",
      title: "Doctor profile updated",
      message: `Dr. ${doctor.name} profile was updated.`,
      link: `/doctor-details/${doctor._id}`,
      actorName: doctor.name,
      refModel: "doctor",
      refId: doctor._id,
    });

    res.status(200).send({
      success: true,
      message: "Doctor Details Updated",
      doctor,
    });
  } catch (error) {
    console.log(error);
    if (error.name === "ValidationError") {
      const message = Object.values(error.errors)
        .map((item) => item.message)
        .join(", ");
      return res.status(400).send({
        success: false,
        message,
        error,
      });
    }

    res.status(500).send({
      success: false,
      message: "Error In update  DOctor  API",
      error,
    });
  }
};

//delete doctor
export const deleteDoctor = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(404).send({
        success: false,
        message: "Pleae add doctor id",
      });
    }
    const doctor = await doctorModel.findByIdAndDelete(id);
    if (doctor) {
      await createNotification({
        type: "doctor_deleted",
        title: "Doctor removed",
        message: `Dr. ${doctor.name} was removed from the doctor directory.`,
        priority: "high",
        link: "/all-doctors",
        actorName: doctor.name,
        refModel: "doctor",
        refId: doctor._id,
      });
    }
    res.status(200).send({
      success: true,
      message: "Doctor Has been Deleted",
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error In delete  DOctor  API",
      error,
    });
  }
};

//update avaialble sattus
export const updateAvailableStatus = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(404).send({
        success: false,
        message: "Pleae add doctor id",
      });
    }
    const { availableStatus } = req.body;
    if (typeof availableStatus !== "boolean") {
      return res.status(404).send({
        success: false,
        message: "please provide available status",
      });
    }
    const doctor = await doctorModel.findByIdAndUpdate(
      id,
      { $set: { available: availableStatus } },
      { new: true }
    );

    if (!doctor) {
      return res.status(404).send({
        success: false,
        message: "No Doctor Found With This ID",
      });
    }

    await createNotification({
      type: "doctor_updated",
      title: "Doctor availability updated",
      message: `Dr. ${doctor.name} is now ${doctor.available ? "available" : "unavailable"} for appointments.`,
      link: `/doctor-details/${doctor._id}`,
      actorName: doctor.name,
      refModel: "doctor",
      refId: doctor._id,
    });

    res.status(200).send({
      success: true,
      message: "Doctor Available Status Has been Updated",
      doctor,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error In update avaialble  DOctor  API",
      error,
    });
  }
};

// Admin-only: Update doctor's verification status
export const updateDoctorVerificationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const validStatuses = ["Pending", "Verified", "Rejected", "Suspended", "Blocked"];

    if (!validStatuses.includes(status)) {
      return res.status(400).send({
        success: false,
        message: "Invalid status provided.",
      });
    }

    const doctor = await doctorModel.findByIdAndUpdate(
      id,
      { verificationStatus: status },
      { new: true }
    );

    if (!doctor) {
      return res.status(404).send({
        success: false,
        message: "No Doctor Found With This ID",
      });
    }

    // Create a notification for the doctor
    await createNotification({
      type: "verification_status_updated",
      title: "Verification Status Updated",
      message: `Your verification status has been updated to ${status}.`,
      link: `/doctor/profile`, // Or a more specific link
      recipient: doctor._id, // Assuming you have a way to notify a specific user/doctor
      actorName: "Admin",
    });

    res.status(200).send({
      success: true,
      message: `Doctor verification status updated to ${status}.`,
      doctor,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send({
      success: false,
      message: "Error updating doctor verification status.",
      error,
    });
  }
};

// Upload doctor documents
export const uploadDoctorDocuments = async (req, res) => {
  try {
    const { id } = req.params;
    const doctor = await doctorModel.findById(id);

    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    if (req.files) {
      req.files.forEach(file => {
        const fieldName = file.fieldname.replace('[]', ''); // Handle array fields
        const filePath = `/${file.path.replace(/\\/g, "/")}`; // Normalize path

        // Find the correct field in the doctor model and update it
        if (Array.isArray(doctor[fieldName])) {
          doctor[fieldName].push(filePath);
        } else {
          doctor[fieldName] = filePath;
        }
      });
    }

    await doctor.save();
    res.status(200).json({
      success: true,
      message: "Documents uploaded successfully",
      doctor,
    });
  } catch (error) {
    console.error("Error uploading documents:", error);
    res.status(500).json({ message: "Error uploading documents", error });
  }
};
