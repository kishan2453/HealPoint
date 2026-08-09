import doctorModel from "../models/doctorModel.js";
import hospitalModel from "../models/hospitalModel.js";
import reviewModel from "../models/reviewModel.js";
import userModel from "../models/userModel.js";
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
  "clinicInfo",
  "speciality",
  "specialization",
  "department",
  "onlineStatus",
  "availabilitySchedule",
  "leaveDates",
  "weeklySchedule",
  "blockedHolidays",
  "timeSlots",
  "consultationTypes",
  "slotDurationMinutes",
  "certificates",
  "coverBanner",
  "hdProfilePicture",
  "biography",
  "qualification",
  "qualificationTimeline",
  "educationTimeline",
  "experienceTimeline",
  "awards",
  "achievements",
  "researchPapers",
  "publications",
];

const getUploadedImage = (req, fieldName) =>
  req.files?.[fieldName]?.[0]?.buffer?.toString("base64") ||
  (fieldName === "image" ? req.file?.buffer?.toString("base64") : "");

const validationMessage = (error) =>
  Object.values(error.errors || {})
    .map((item) => item.message)
    .join(", ");

const scopedDoctorQuery = (req, query = {}) => {
  if (req.user?.isAdmin && req.user?.role === "Hospital Admin") {
    return { ...query, hospitalId: req.user.hospitalId || null };
  }
  return query;
};

const escapeRegex = (value = "") => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toBoolean = (value) => {
  if (value === undefined) return undefined;
  return ["true", "1", "yes", "available", "online"].includes(String(value).toLowerCase());
};

const buildSearchRegex = (value) => new RegExp(escapeRegex(value), "i");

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

    const hospitals = await ensureDefaultHospitals();
    const requestedHospitalId = req.user?.role === "Hospital Admin"
      ? req.user.hospitalId
      : hospitalId;
    const selectedHospital =
      requestedHospitalId && requestedHospitalId !== "undefined"
        ? await hospitalModel.findById(requestedHospitalId)
        : hospitals[0];

    if (!selectedHospital) {
      return res.status(400).send({
        success: false,
        message: "Please provide a valid hospital",
      });
    }

    const signatureBase64 = getUploadedImage(req, "signatureImage");

    const doctorData = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role: "doctor",
      degree: degree.trim(),
      fees: numericFees,
      about: about.trim(),
      gender,
      phone: phone.trim(),
      address: address.trim(),
      hospitalId: selectedHospital._id,
      hospitalName: hospitalName?.trim() || selectedHospital.name,
      image: photoBase64,
      signatureImage: signatureBase64 || undefined,
      speciality: normalizeSpeciality(speciality),
      experience: numericExperience,
      verificationStatus: "Pending",
      onlineStatus: onlineStatus || "offline",
      availabilitySchedule:
        availabilitySchedule?.trim() || "Mon - Sat, 09:00 AM - 05:00 PM",
    };

    const doctor = new doctorModel(doctorData);

    await doctor.save();
    const savedDoctor = await doctorModel
      .findById(doctor._id)
      .select("+password")
      .populate("hospitalId", "name slug");

    if (!savedDoctor) {
      return res.status(500).send({
        success: false,
        message: "Doctor was not saved successfully",
      });
    }

    const passwordWasHashed =
      savedDoctor.password !== password && (await savedDoctor.matchPassword(password));
    if (!passwordWasHashed) {
      await doctorModel.findByIdAndDelete(savedDoctor._id);
      return res.status(500).send({
        success: false,
        message: "Doctor password was not secured correctly",
      });
    }

    const doctorResponse = savedDoctor.toObject();
    delete doctorResponse.password;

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
      message: "Doctor Created and saved successfully",
      doctor: doctorResponse,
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
    // Keep the public catalog backed by the complete doctor collection. The old
    // active-hospital whitelist hid valid doctors whenever a hospital was
    // archived or its reference was updated, which made the portal report an
    // incorrect "no doctors found" state.
    await ensureDefaultHospitals();
    const query = {};
    const currentUser = req.user?.id ? await userModel.findById(req.user.id).select("isAdmin role hospitalId") : null;

    if (currentUser?.role === "Super Admin") {
      const [totalDoctors, verificationCounts] = await Promise.all([
        doctorModel.countDocuments({}),
        doctorModel.aggregate([{ $group: { _id: "$verificationStatus", count: { $sum: 1 } } }]),
      ]);
      return res.status(200).send({
        success: true,
        message: "Doctor records are private to hospital administrators",
        privacyRestricted: true,
        totalCount: totalDoctors,
        verificationCounts,
        doctors: [],
      });
    }

    if (!currentUser?.isAdmin) {
      // Public users only browse active, verified doctors. Keep this condition
      // explicit so pending/suspended records cannot silently enter booking.
      // Legacy records may not have an isActive field; treat those as active
      // unless they are explicitly disabled.
      query.isActive = { $ne: false };
      query.verificationStatus = "Verified";
    } else if (currentUser.hospitalId && currentUser.role !== "Super Admin") {
      query.hospitalId = currentUser.hospitalId;
    }

    const {
      search,
      q,
      hospital,
      hospitalName,
      doctorName,
      department,
      specialization,
      speciality,
      language,
      gender,
      availability,
      onlineConsultation,
      offlineConsultation,
      location,
      minExperience,
      maxExperience,
      minFee,
      maxFee,
      minRating,
    } = req.query;

    const keyword = search || q;
    if (keyword) {
      const rx = buildSearchRegex(keyword);
      query.$or = [
        { name: rx },
        { speciality: rx },
        { department: rx },
        { hospitalName: rx },
        { languages: rx },
        { gender: rx },
        { address: rx },
        { "clinicInfo.name": rx },
        { "clinicInfo.address": rx },
      ];
    }

    if (req.query.hospitalId && (!currentUser?.isAdmin || currentUser.role === "Super Admin" || !currentUser.hospitalId)) {
      query.hospitalId = req.query.hospitalId;
    }
    const hospitalText = hospital || hospitalName;
    if (hospitalText) query.hospitalName = buildSearchRegex(hospitalText);
    if (doctorName) query.name = buildSearchRegex(doctorName);
    if (department) query.department = buildSearchRegex(department);
    if (specialization || speciality) query.speciality = buildSearchRegex(specialization || speciality);
    if (language) query.languages = buildSearchRegex(language);
    if (gender) query.gender = buildSearchRegex(gender);
    if (location) {
      query.$or = [
        ...(query.$or || []),
        { address: buildSearchRegex(location) },
        { "clinicInfo.address": buildSearchRegex(location) },
      ];
    }

    const available = toBoolean(availability);
    if (available !== undefined) query.available = available;

    if (toBoolean(onlineConsultation) === true) query.consultationTypes = "video";
    if (toBoolean(offlineConsultation) === true) query.consultationTypes = "clinic";

    if (minExperience || maxExperience) {
      query.experience = {};
      if (minExperience) query.experience.$gte = Number(minExperience);
      if (maxExperience) query.experience.$lte = Number(maxExperience);
    }
    if (minFee || maxFee) {
      query.fees = {};
      if (minFee) query.fees.$gte = Number(minFee);
      if (maxFee) query.fees.$lte = Number(maxFee);
    }
    if (minRating) query.rating = { $gte: Number(minRating) };
    
    const [totalCount, doctors] = await Promise.all([
      doctorModel.countDocuments(query),
      doctorModel
      .find(query)
      .populate("hospitalId", "name slug logo coverImage location opdTimings rating reviewCount facilitiesInfo beds icuBeds emergencyFacility")
      .sort({ available: -1, rating: -1, reviewCount: -1, name: 1 })
      .limit(Math.min(Number(req.query.limit) || 100, 200)),
    ]);
    res.status(200).send({
      success: true,
      message: "All Doctors List",
      totalCount,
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
    if (req.user?.isSuperAdmin) {
      return res.status(403).send({ success: false, message: "Super Admin cannot access private doctor records" });
    }
    const { id } = req.params;
    if (!id) {
      return res.status(404).send({
        success: false,
        message: "Pleae add doctor id",
      });
    }
    //find doc
    const doctor = await doctorModel.findById(id).populate("hospitalId", "name slug logo coverImage location contact opdTimings facilitiesInfo beds icuBeds emergencyFacility isActive");
    if (!doctor) {
      return res.status(404).send({
        success: false,
        message: "No Doctor Found With This ID",
      });
    }
    const isPublicDoctorRequest = !req.user?.isAdmin;
    if (
      isPublicDoctorRequest &&
      (doctor.isActive === false ||
        doctor.verificationStatus !== "Verified" ||
        doctor.hospitalId?.isActive === false)
    ) {
      return res.status(404).send({
        success: false,
        message: "This doctor is not currently available in the public directory",
      });
    }
    const reviews = await reviewModel
      .find({ doctorId: id, isApproved: true, isHidden: false })
      .populate("patientId", "name image")
      .sort({ createdAt: -1 })
      .limit(20);

    res.status(200).send({
      success: true,
      message: "Details Fetched Successfully",
      doctor: {
        ...doctor.toObject(),
        reviews,
        patientFeedback: reviews,
      },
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
    const doctor = await doctorModel.findOneAndUpdate(
      scopedDoctorQuery(req, { _id: id }),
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
    const doctor = await doctorModel.findOneAndDelete(scopedDoctorQuery(req, { _id: id }));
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
    const doctor = await doctorModel.findOneAndUpdate(
      scopedDoctorQuery(req, { _id: id }),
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
    const { status, note = "", requestedDocuments = [] } = req.body;
    const validStatuses = ["Pending", "Verified", "Rejected", "Correction Requested", "Suspended", "Blocked"];

    if (!validStatuses.includes(status)) {
      return res.status(400).send({
        success: false,
        message: "Invalid status provided.",
      });
    }

    const admin = req.user?.id ? await userModel.findById(req.user.id).select("name email") : null;
    const now = new Date();
    const setFields = {
      verificationStatus: status,
      verificationDate: now,
      verificationNotes: note,
    };
    if (status === "Verified") setFields.verifiedAt = now;

    const update = {
      $set: setFields,
      $push: {
        verificationLogs: {
          status,
          note,
          requestedDocuments: Array.isArray(requestedDocuments)
            ? requestedDocuments
            : String(requestedDocuments).split(",").map((item) => item.trim()).filter(Boolean),
          changedBy: req.user?.id,
          changedByName: admin?.name || admin?.email || "Admin",
          createdAt: now,
        },
      },
    };

    const doctorQuery = { _id: id };
    if (req.user?.isAdmin && !req.user?.isSuperAdmin) {
      doctorQuery.hospitalId = req.user.hospitalId || null;
    }
    if (!req.user?.isAdmin && (doctor.isActive === false || doctor.verificationStatus !== "Verified" || doctor.hospitalId?.isActive === false)) {
      return res.status(404).send({
        success: false,
        message: "Doctor profile is not publicly available",
      });
    }
    const doctor = await doctorModel.findOneAndUpdate(doctorQuery, update, { new: true });

    if (!doctor) {
      return res.status(404).send({
        success: false,
        message: "No Doctor Found With This ID",
      });
    }

    // Create a notification for the doctor
    await createNotification({
      type:
        status === "Verified"
          ? "doctor_verified"
          : status === "Rejected"
            ? "doctor_rejected"
            : "verification_status_updated",
      title: "Verification Status Updated",
      message: `Your verification status has been updated to ${status}.${note ? ` Note: ${note}` : ""}`,
      link: `/doctor/profile`, // Or a more specific link
      recipientId: doctor._id,
      recipientRole: "Doctor",
      hospitalId: doctor.hospitalId,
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

      doctor.verificationStatus = "Pending";
      doctor.verificationDate = undefined;
      doctor.verificationNotes = "Documents uploaded and awaiting hospital admin review.";
      doctor.verificationLogs.push({
      status: "Pending",
      note: "Doctor uploaded verification documents.",
      changedBy: req.doctor?._id || req.user?.id,
      changedByName: doctor.name || "Doctor",
      createdAt: new Date(),
    });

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
