import JWT from "jsonwebtoken";
import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";
//user auth
export const userAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    if (!token) {
      return res.status(401).send({
        success: false,
        message: "Please login to continue",
      });
    }

    const decode = JWT.verify(token, process.env.JWT_SECRET);
    req.user = decode;
    next();
  } catch (error) {
    console.log(error);
    res.status(401).send({
      success: false,
      message: "Your login session has expired. Please login again.",
    });
  }
};

//optional user auth for public forms that can also be submitted by logged-in users
export const optionalUserAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    if (token && token !== "undefined" && token !== "null") {
      req.user = JWT.verify(token, process.env.JWT_SECRET);
    }
  } catch (error) {
    req.user = null;
  }

  next();
};

//admin auth
export const isAdmin = async (req, res, next) => {
  try {
    const user = await userModel.findById(req.user.id);
    if (!user?.isAdmin) {
      return res.status(402).send({
        success: false,
        message: "Unatuhorized Access",
      });
    }
    req.admin = user;
    req.user = {
      ...req.user,
      isAdmin: true,
      role: user.role,
      hospitalId: user.hospitalId,
      // A missing hospitalId is not enough to grant platform-wide access.
      // Only the explicit Super Admin role may cross hospital boundaries.
      isSuperAdmin: user.role === "Super Admin",
    };
    next();
  } catch (error) {
    console.log(error);
    res.status(402).send({
      success: false,
      message: "Error In  Admin Auth",
      error,
    });
  }
};

// Global HealPoint administration is reserved for Super Admin accounts. Hospital-scoped
// administration remains explicitly handled by its own routes.
export const isSuperAdmin = (req, res, next) => {
  if (!req.user?.isSuperAdmin || req.user?.role !== "Super Admin") {
    return res.status(403).send({ success: false, message: "Super Admin access required" });
  }
  next();
};

export const isHospitalAdmin = (req, res, next) => {
  if (
    !req.user?.isAdmin ||
    req.user?.role !== "Hospital Admin" ||
    !req.user?.hospitalId
  ) {
    return res.status(403).send({
      success: false,
      message: "Hospital Admin access required",
    });
  }
  req.hospitalAdmin = req.user;
  next();
};

export const isPlatformOrHospitalAdmin = (req, res, next) => {
  if (!req.user?.isAdmin) {
    return res.status(403).send({ success: false, message: "Admin access required" });
  }
  if (!req.user.isSuperAdmin && (!req.user.hospitalId || req.user.role !== "Hospital Admin")) {
    return res.status(403).send({ success: false, message: "Hospital Admin access required" });
  }
  req.hospitalAdmin = req.user?.isSuperAdmin ? null : req.user;
  next();
};

export const doctorAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    if (!token) {
      return res.status(401).send({
        success: false,
        message: "Please login to doctor portal",
      });
    }

    const decode = JWT.verify(token, process.env.JWT_SECRET);
    const tokenDoctorId = String(decode.doctorId || decode.id || "");
    const routeDoctorId = String(req.params.doctorId || req.params.id || "");

    if (routeDoctorId && tokenDoctorId !== routeDoctorId) {
      return res.status(403).send({
        success: false,
        message: "You can only access your own doctor portal data",
      });
    }

    const doctor = await doctorModel.findById(tokenDoctorId);
    if (!doctor) {
      return res.status(401).send({
        success: false,
        message: "Doctor account not found",
      });
    }

    if (["Suspended", "Blocked"].includes(doctor.verificationStatus)) {
      return res.status(403).send({
        success: false,
        message: `Doctor account is ${doctor.verificationStatus.toLowerCase()}`,
      });
    }

    req.doctor = doctor;
    next();
  } catch (error) {
    console.log(error);
    res.status(401).send({
      success: false,
      message: "Doctor login session has expired. Please login again.",
    });
  }
};

export const getHospitalScope = (req) => {
  if (!req.user?.isAdmin || req.user?.isSuperAdmin) return {};
  if (req.user?.role !== "Hospital Admin") return { hospitalId: null };
  return req.user?.hospitalId ? { hospitalId: req.user.hospitalId } : { hospitalId: null };
};
