import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";
import hospitalModel from "../models/hospitalModel.js";
import appointmentModel from "../models/appointmentsModel.js";
import { buildAppointmentDisplayId } from "../utils/appointmentDisplayId.js";
import reviewModel from "../models/reviewModel.js";
import bcrypt, { hash } from "bcryptjs";
import JWT from "jsonwebtoken";
import { createNotification } from "../utils/createNotification.js";
import { sendEmail } from "../utils/sendEmail.js";
import crypto from "crypto";
import mongoose from "mongoose";

const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
const passwordMessage =
  "Password must be at least 8 characters and include uppercase, lowercase, number, and special character.";

const sanitizeUser = (user) => {
  const userObject = user?.toObject ? user.toObject() : { ...user };
  if (userObject) delete userObject.password;
  return userObject;
};

// ---------------------------------------------------------------------------
// Google OAuth (Patient Portal) — Authorization Code flow with server-side
// validation. Google client secrets live only in environment variables and are
// never exposed to the browser. The frontend only ever holds a one-time
// authorization code that is exchanged + validated on this server.
// ---------------------------------------------------------------------------
let googleCertCache = { keys: null, fetchedAt: 0 };
const GOOGLE_CERT_TTL = 4 * 60 * 60 * 1000; // 4 hours

const getGoogleSigningKeys = async () => {
  if (
    googleCertCache.keys &&
    Date.now() - googleCertCache.fetchedAt < GOOGLE_CERT_TTL
  ) {
    return googleCertCache.keys;
  }

  const response = await fetch("https://www.googleapis.com/oauth2/v3/certs");
  if (!response.ok) {
    throw new Error("Unable to fetch Google signing keys");
  }
  const data = await response.json();

  const keys = {};
  for (const key of data.keys || []) {
    if (key.kty === "RSA" && key.n && key.e && key.x5c?.length) {
      const certPem = `-----BEGIN CERTIFICATE-----\n${key.x5c[0]}\n-----END CERTIFICATE-----`;
      keys[key.kid] = certPem;
    }
  }

  googleCertCache = { keys, fetchedAt: Date.now() };
  return keys;
};

const exchangeGoogleCodeForIdToken = async (code) => {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    client_secret: process.env.GOOGLE_CLIENT_SECRET,
    code,
    grant_type: "authorization_code",
    redirect_uri: "postmessage",
  });

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });

  const data = await response.json();
  if (!response.ok || !data.id_token) {
    const reason =
      data?.error_description || data?.error || "Google rejected the code";
    throw new Error(`Google token exchange failed: ${reason}`);
  }
  return data.id_token;
};

const verifyGoogleIdToken = async (idToken) => {
  const decodedHeader = JWT.decode(idToken, { complete: true });
  if (!decodedHeader?.header || decodedHeader.header.alg !== "RS256") {
    throw new Error("Invalid Google ID token format");
  }

  const { kid } = decodedHeader.header;
  const signingKeys = await getGoogleSigningKeys();
  const certPem = signingKeys[kid];
  if (!certPem) {
    throw new Error("Google signing key not found for this token");
  }

  // Verify the JWT signature with Google's public certificate, enforce the
  // audience (our client id), issuer and expiry. Never trust the browser.
  const publicKey = new crypto.X509Certificate(certPem).publicKey;
  const payload = JWT.verify(idToken, publicKey, {
    algorithms: ["RS256"],
    audience: process.env.GOOGLE_CLIENT_ID,
    issuer: ["accounts.google.com", "https://accounts.google.com"],
  });

  return payload;
};

const getAdminHospitalId = (req) =>
  req.user?.isAdmin && req.user?.role === "Hospital Admin" ? req.user.hospitalId : null;

const validateHospitalAssignment = async (hospitalId, excludeAdminId = null) => {
  if (!hospitalId) return { ok: false, status: 400, message: "Select an existing hospital" };
  if (!mongoose.isValidObjectId(hospitalId)) return { ok: false, status: 400, message: "Select a valid existing hospital" };
  const hospital = await hospitalModel.findById(hospitalId).select("_id name isActive");
  if (!hospital) return { ok: false, status: 404, message: "Selected hospital was not found" };
  const query = { hospitalId: hospital._id, isAdmin: true, role: "Hospital Admin" };
  if (excludeAdminId) query._id = { $ne: excludeAdminId };
  const adminCount = await userModel.countDocuments(query);
  if (adminCount >= 3) return { ok: false, status: 409, message: "Each hospital can have a maximum of 3 Hospital Admins" };
  return { ok: true, hospital };
};

const getClientInfo = (req) => {
  const userAgent = req.get("user-agent") || "";
  const browser = /edg/i.test(userAgent)
    ? "Microsoft Edge"
    : /chrome|chromium/i.test(userAgent)
    ? "Google Chrome"
    : /firefox/i.test(userAgent)
    ? "Mozilla Firefox"
    : /safari/i.test(userAgent)
    ? "Safari"
    : "Unknown browser";
  const device = /mobile|android|iphone|ipad/i.test(userAgent)
    ? "Mobile / Tablet"
    : userAgent
    ? "Desktop"
    : "Unknown device";

  return {
    ip: req.headers["x-forwarded-for"]?.split(",")?.[0] || req.ip,
    userAgent,
    browser,
    device,
  };
};

const pushSecurityActivity = (user, activity) => {
  user.securityActivity = [activity, ...(user.securityActivity || [])].slice(0, 60);
};

const verifyCurrentAdminPassword = async (adminId, password) => {
  if (!password) {
    return { ok: false, status: 400, message: "Current admin password is required" };
  }
  const admin = await userModel.findById(adminId);
  if (!admin?.isAdmin) {
    return { ok: false, status: 403, message: "Unauthorized admin access" };
  }
  const isMatch = await bcrypt.compare(password, admin.password);
  if (!isMatch) {
    return { ok: false, status: 401, message: "Current admin password is incorrect" };
  }
  return { ok: true, admin };
};

export const userRegister = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    //validation
    if (!name || !email || !password) {
      return res.status(400).send({
        success: false,
        message: "Please provide all fields",
      });
    }
    if (!strongPasswordRegex.test(password)) {
      return res.status(400).send({
        success: false,
        message: passwordMessage,
      });
    }
    //hashing
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const userData = { name, email, password: hashedPassword };
    //save user
    const newUser = new userModel(userData);
    const user = await newUser.save();

    await createNotification({
      type: "patient_registered",
      title: "New patient registration",
      message: `${user.name} created a patient account.`,
      link: `/user-details/${user._id}`,
      actorName: user.name,
      refModel: "user",
      refId: user._id,
    });
    await createNotification({
      type: "patient_registered",
      title: "Welcome to HealPoint",
      message: "Your patient account is ready. You can now book appointments securely.",
      recipientId: user._id,
      recipientRole: "Patient",
      link: "/profile",
      refModel: "user",
      refId: user._id,
    });
    // sendEmail is imported below with the OTP utilities; module imports are
    // hoisted, so registration and reset use the same configured provider.
    await sendEmail({
      to: user.email,
      subject: "Welcome to HealPoint",
      body: `<h1>Welcome to HealPoint, ${user.name}</h1><p>Your patient account has been created successfully.</p>`,
    });

    res.status(201).send({
      success: true,
      message: "Register Successfully",
      user,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Something went wrong",
      error,
    });
  }
};

//LOGIN
export const userLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const clientInfo = getClientInfo(req);
    //validation
    if (!email || !password) {
      return res.status(400).send({
        success: false,
        message: "Please add email or password",
      });
    }
    //find user
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(404).send({
        success: false,
        message: "User not found",
      });
    }

    if (!user.password) {
      return res.status(500).send({
        success: false,
        message: "User account is not configured correctly. No password set.",
      });
    }
    
    //match password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      user.loginHistory = [
        {
          loggedInAt: new Date(),
          ...clientInfo,
          status: "failed",
          active: false,
        },
        ...(user.loginHistory || []),
      ].slice(0, 30);
      pushSecurityActivity(user, {
        type: "login_failed",
        title: "Failed Login",
        message: "A login attempt failed because the password was incorrect.",
        ...clientInfo,
      });
      await user.save();
      return res.status(401).send({
        success: false,
        message: "Invalid credentials",
      });
    }

    const sessionId = crypto.randomUUID();
    user.lastActivityAt = new Date();
    user.loginHistory = [
      {
        sessionId,
        loggedInAt: new Date(),
        ...clientInfo,
        status: "success",
        active: true,
      },
      ...(user.loginHistory || []),
    ].slice(0, 30);
    pushSecurityActivity(user, {
      type: "login_success",
      title: "Successful Login",
      message: "User signed in successfully.",
      ...clientInfo,
    });
    await user.save();

    //token
    const token = JWT.sign(
      {
        id: user?._id,
        role: user.role,
        hospitalId: user.hospitalId,
        isAdmin: user.isAdmin,
        isSuperAdmin: user.role === "Super Admin",
      },
      process.env.JWT_SECRET,
      {
      expiresIn: "7d",
      }
    );
    res.status(200).send({
      success: true,
      message: "login Successfully",
      token,
      user: sanitizeUser(user),
      sessionId,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Something went wrong during login.",
      error,
    });
  }
};

//GOOGLE OAUTH LOGIN (PATIENT PORTAL) || POST
//==============================================================================
// Flow: browser obtains a one-time authorization code from Google's consent
// screen -> this endpoint exchanges it with Google server-side -> validates the
// returned ID token (signature/audience/issuer/email) -> links or auto-creates
// the HealPoint patient account -> issues the same JWT used by every route.
// Google passwords never reach this server and are never stored.
//==============================================================================
export const googleLogin = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).send({
        success: false,
        message: "Google authorization code is required",
      });
    }

    // Google client secrets must exist only on the server side.
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return res.status(501).send({
        success: false,
        message:
          "Google Sign-In is not configured yet. Please try again later.",
      });
    }

    // 1) Exchange the one-time code and 2) validate the Google ID token.
    let profile;
    try {
      const idToken = await exchangeGoogleCodeForIdToken(code);
      const payload = await verifyGoogleIdToken(idToken);
      if (!payload?.sub || !payload?.email || !payload?.email_verified) {
        throw new Error("Google account email is not verified");
      }
      profile = {
        googleId: payload.sub,
        email: payload.email.toLowerCase(),
        name: (payload.name || payload.email.split("@")[0]).trim(),
        image: payload.picture || "",
      };
    } catch (error) {
      console.log("Google authentication error:", error.message);
      return res.status(401).send({
        success: false,
        message: "Google authentication failed. Please try again.",
      });
    }

    // 3) Link an existing account or auto-create a patient account from the
    // verified Google identity. The unique email + googleId indexes guarantee
    // a single HealPoint user per Google account — no duplicates.
    let user = await userModel.findOne({ email: profile.email });

    if (user) {
      if (!user.googleId) {
        user.googleId = profile.googleId;
        user.authProvider =
          user.authProvider === "google" ? "google" : "both";
      }
      if (!user.image && profile.image) {
        user.image = profile.image;
      }
    } else {
      // A random unusable hash is stored so the password field stays
      // populated for model compatibility; no Google password ever touches it.
      const randomPassword = crypto.randomBytes(32).toString("hex");
      const hashedPassword = await bcrypt.hash(randomPassword, 10);

      try {
        user = await userModel.create({
          name: profile.name,
          email: profile.email,
          password: hashedPassword,
          googleId: profile.googleId,
          authProvider: "google",
          role: "Patient",
          isAdmin: false,
          isActive: true,
          image: profile.image || undefined,
        });
      } catch (error) {
        // Concurrent registration race -> reuse the just-created account.
        if (error?.code === 11000) {
          user = await userModel.findOne({ email: profile.email });
          if (user && !user.googleId) {
            user.googleId = profile.googleId;
            user.authProvider = "both";
          }
          if (user && !user.image && profile.image) {
            user.image = profile.image;
          }
        } else {
          throw error;
        }
      }

      if (user) {
        await createNotification({
          type: "patient_registered",
          title: "Welcome to HealPoint",
          message:
            "Your patient account was created with secure Google Sign-In.",
          recipientId: user._id,
          recipientRole: "Patient",
          link: "/profile",
          refModel: "user",
          refId: user._id,
        });
      }
    }

    if (!user) {
      return res.status(500).send({
        success: false,
        message: "Unable to create your HealPoint account. Please try again.",
      });
    }

    // 4) Session/activity record + JWT — identical shape to email/password login.
    const clientInfo = getClientInfo(req);
    const sessionId = crypto.randomUUID();
    user.lastActivityAt = new Date();
    user.loginHistory = [
      {
        sessionId,
        loggedInAt: new Date(),
        ...clientInfo,
        status: "success",
        active: true,
      },
      ...(user.loginHistory || []),
    ].slice(0, 30);
    pushSecurityActivity(user, {
      type: "login_success",
      title: "Google Sign-In",
      message: "User signed in securely with their Google account.",
      ...clientInfo,
    });
    await user.save();

    const token = JWT.sign(
      {
        id: user?._id,
        role: user.role,
        hospitalId: user.hospitalId,
        isAdmin: user.isAdmin,
        isSuperAdmin: user.role === "Super Admin",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );

    res.status(200).send({
      success: true,
      message: "login Successfully",
      token,
      user: sanitizeUser(user),
      sessionId,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Something went wrong during Google authentication.",
    });
  }
};

export const userLogout = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id);
    if (!user) {
      return res.status(404).send({ success: false, message: "User not found" });
    }

    const clientInfo = getClientInfo(req);
    const activeSession = [...(user.loginHistory || [])].find(
      (item) => item.active && item.status === "success"
    );
    if (activeSession) {
      activeSession.active = false;
      activeSession.loggedOutAt = new Date();
      user.markModified("loginHistory");
    }
    pushSecurityActivity(user, {
      type: "logout",
      title: "Logout Event",
      message: "User signed out and the session was closed.",
      ...clientInfo,
    });
    user.lastActivityAt = new Date();
    await user.save();

    res.status(200).send({ success: true, message: "Logout Successfully" });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error during logout", error });
  }
};

//update user details
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(404).send({
        success: false,
        message: "User Id Not FOund",
      });
    }
    if (String(id) !== String(req.user?.id)) {
      return res.status(403).send({ success: false, message: "You can only update your own profile" });
    }
    const { name, phone, dob, gender, address } = req.body;
    const photoToBase64 = req.file && req.file.buffer.toString("base64");
    const updateData = { name, dob, address, phone, gender };

    if (photoToBase64) {
      updateData.image = photoToBase64;
    }

    const user = await userModel.findByIdAndUpdate(
      id,
      {
        $set: updateData,
        $push: {
          securityActivity: {
            $each: [
              {
                type: "profile_update",
                title: "Profile Updated",
                message: "Patient profile information was updated.",
                ...getClientInfo(req),
              },
            ],
            $position: 0,
            $slice: 60,
          },
        },
      },
      { new: true }
    ).select("-password");
    res.status(200).send({
      success: true,
      message: "Profile Updated Successfully",
      user,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Something Went wrong in update user api",
      error,
    });
  }
};

//password rest
export const updatePassword = async (req, res) => {
  try {
    //user id
    const { id } = req.params;
    if (!id) {
      return res.status(404).send({
        success: false,
        message: "user id not dounf",
      });
    }
    if (String(id) !== String(req.user?.id)) {
      return res.status(403).send({ success: false, message: "You can only update your own password" });
    }
    //req.body
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
      return res.status(500).send({
        success: false,
        message: "Please provide old and new password",
      });
    }
    if (!strongPasswordRegex.test(newPassword)) {
      return res.status(400).send({
        success: false,
        message: passwordMessage,
      });
    }
    //find user
    const user = await userModel.findById(id);
    if (!user) {
      return res.status(402).send({
        success: false,
        message: "user not found",
      });
    }
    //check old password
    const isMatch = await bcrypt.compare(oldPassword, user?.password);
    if (!isMatch) {
      return res.status(401).send({
        success: false,
        message: "incorrect old password",
      });
    }
    //hashing
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    //update
    user.password = hashedPassword;
    pushSecurityActivity(user, {
      type: "password_change",
      title: "Password Changed",
      message: "Account password was changed successfully.",
      ...getClientInfo(req),
    });
    await user.save();

    res.status(200).send({
      success: true,
      message: "Password Updated successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Erorr In Update Password API",
      error,
    });
  }
};

//GET ALL USERS
export const getAllUsers = async (req, res) => {
  try {
    if (req.user?.isSuperAdmin) {
      const totalPatients = await userModel.countDocuments({ isAdmin: { $ne: true } });
      return res.status(200).send({
        success: true,
        message: "Patient records are private to their hospital and patient portal",
        privacyRestricted: true,
        totalCount: totalPatients,
        users: [],
      });
    }
    let userQuery = {};
    let appointmentQuery = {};
    if (req.user?.isAdmin && !req.user?.isSuperAdmin) {
      appointmentQuery.hospitalId = req.user.hospitalId || null;
      const scopedAppointments = await appointmentModel.find(appointmentQuery).select("userId").lean();
      const scopedPatientIds = scopedAppointments.map((appointment) => appointment.userId).filter(Boolean);
      userQuery = {
        isAdmin: { $ne: true },
        $or: [{ hospitalId: req.user.hospitalId || null }, { _id: { $in: scopedPatientIds } }],
      };
    }
    const users = await userModel.find(userQuery).lean();
    const patientIds = users.map((user) => user._id);
    const appointments = await appointmentModel
      .find({ userId: { $in: patientIds }, ...appointmentQuery })
      .select("_id appointmentId userId doctorId patientPhone slotDate slotTime status paymentStatus paymentMethod amount createdAt")
      .populate("doctorId", "name email phone speciality department")
      .lean();
    const appointmentMap = appointments.reduce((map, appointment) => {
      const key = String(appointment.userId);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(appointment);
      return map;
    }, new Map());
    const usersWithSearchData = users.map((user) => {
      const userAppointments = appointmentMap.get(String(user._id)) || [];
      const appointmentSearchText = userAppointments
        .flatMap((appointment) => [
          appointment._id,
          appointment.patientPhone,
          appointment.slotDate,
          appointment.slotTime,
          appointment.status,
          appointment.paymentStatus,
          appointment.paymentMethod,
          appointment.doctorId?.name,
          appointment.doctorId?.email,
          appointment.doctorId?.phone,
          appointment.doctorId?.speciality,
          appointment.doctorId?.department,
        ])
        .filter(Boolean)
        .join(" ");

      return {
        ...user,
        appointmentSearchText,
        appointmentSearchMeta: {
          appointmentIds: userAppointments.map((appointment) => buildAppointmentDisplayId(appointment)),
          mongoAppointmentIds: userAppointments.map((appointment) => appointment._id),
          doctorNames: [
            ...new Set(userAppointments.map((appointment) => appointment.doctorId?.name).filter(Boolean)),
          ],
        },
      };
    });
    res.status(200).send({
      success: true,
      message: "All Users",
      totalCount: usersWithSearchData.length,
      users: usersWithSearchData,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Erorr In get all users API",
      error,
    });
  }
};

//GET USER DETAILS & APPOINTMENT DETAILS
export const getUserDetails = async (req, res) => {
  try {
    if (req.user?.isSuperAdmin) {
      return res.status(403).send({ success: false, message: "Super Admin cannot access private patient records" });
    }
    const { id } = req.params;
    if (!id) {
      return res.status(404).send({
        success: false,
        message: "please provide user id",
      });
    }
    const user = await userModel.findById(id).select("-password");
    if (!user) {
      return res.status(404).send({
        success: false,
        message: "no user found with this id",
      });
    }
    //find appoinmtent
    const appointments = await appointmentModel
      .find({ userId: user?._id })
      .populate("doctorId", "name speciality")
      .sort({ createdAt: -1 });

    const reviews = await reviewModel
      .find({ patientId: user?._id })
      .populate("doctorId", "name speciality")
      .sort({ createdAt: -1 });

    const appointmentStats = {
      total: appointments.length,
      upcoming: appointments.filter(
        (a) => a.status === "pending" || a.status === "confirmed"
      ).length,
      completed: appointments.filter((a) => a.status === "completed").length,
      cancelled: appointments.filter((a) => a.status === "cancel").length,
    };

    const paymentHistory = appointments
      .filter((a) => a.paymentStatus === "paid")
      .map((a) => ({
        id: a._id,
        amount: a.amount,
        date: a.paidAt || a.createdAt,
        method: a.paymentMethod,
      }));

    res.status(200).send({
      success: true,
      message: "Details Fetched Successfully",
      user,
      appointments,
      reviews,
      appointmentStats,
      paymentHistory,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Erorr In get  users details API",
      error,
    });
  }
};

//GET STATS
export const getStats = async (req, res) => {
  try {
    const hospitalId = getAdminHospitalId(req);
    const patientQuery = hospitalId
      ? { hospitalId, isAdmin: { $ne: true } }
      : { isAdmin: { $ne: true } };
    const doctorQuery = hospitalId ? { hospitalId } : {};
    const appointmentQuery = hospitalId ? { hospitalId } : {};
    const [totalPatients, totalDoctors, totalHospitals, totalAppointments, missedAppointments] = await Promise.all([
      userModel.countDocuments(patientQuery),
      doctorModel.countDocuments(doctorQuery),
      hospitalModel.countDocuments(hospitalId ? { _id: hospitalId } : {}),
      appointmentModel.countDocuments(appointmentQuery),
      appointmentModel.countDocuments({ ...appointmentQuery, status: "missed" }),
    ]);
    const appoinmtents = await appointmentModel.aggregate([
      {
        $match: {
          ...appointmentQuery,
          $or: [
            { paymentStatus: "paid" },
            { paymentMethod: "cash", status: "completed" },
          ],
        },
      },
      {
        $group: { _id: null, totalEarning: { $sum: { $toDouble: "$amount" } } },
      },
    ]);
    const total = appoinmtents.length > 0 ? appoinmtents[0].totalEarning : 0;
    res.status(200).send({
      success: true,
      message: "All Stats",
      stats: {
        totalUsers: totalPatients,
        totalPatients,
        totalDoctors,
        totalHospitals,
        totalAppointments,
        earnings: total,
        missedAppointments,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Erorr In get all stats API",
      error,
    });
  }
};

export const getAnalytics = async (req, res) => {
  try {
    const { range = "7d" } = req.query;
    if (req.user?.isSuperAdmin) {
      const [totalHospitals, activeHospitals, totalDoctors, totalPatients, totalAppointments] = await Promise.all([
        hospitalModel.countDocuments({}),
        hospitalModel.countDocuments({ isActive: true }),
        doctorModel.countDocuments({}),
        userModel.countDocuments({ isAdmin: { $ne: true } }),
        appointmentModel.countDocuments({}),
      ]);
      const appointmentStatusCounts = await appointmentModel.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]);
      return res.status(200).send({
        success: true,
        message: "Platform analytics fetched successfully",
        analytics: {
          totalHospitals,
          activeHospitals,
          totalDoctors,
          totalPatients,
          totalAppointments,
          appointmentStatusCounts,
          privacyRestricted: true,
        },
      });
    }
    const hospitalId = getAdminHospitalId(req);
    const scopedAppointmentMatch = hospitalId ? { hospitalId } : {};
    const scopedDoctorMatch = hospitalId ? { hospitalId } : {};
    const scopedPatientMatch = hospitalId
      ? { isAdmin: { $ne: true }, hospitalId }
      : { isAdmin: { $ne: true } };
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const startOfWeek = new Date(now);
    startOfWeek.setDate(startOfWeek.getDate() - 6);
    startOfWeek.setHours(0, 0, 0, 0);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const startOfPreviousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const graphMonthCount = 12;
    const graphStartMonth = new Date(
      now.getFullYear(),
      now.getMonth() - (graphMonthCount - 1),
      1
    );
    const filterStart =
      range === "today"
        ? startOfToday
        : range === "30d"
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29)
        : range === "12m"
        ? new Date(now.getFullYear() - 1, now.getMonth(), now.getDate())
        : startOfWeek;

    const [
      patients,
      doctors,
      reviews,
      appointments,
      monthlyAppointmentAggregation,
      monthlyPatientAggregation,
    ] = await Promise.all([
      userModel
        .find(scopedPatientMatch)
        .select("name email createdAt")
        .sort({ createdAt: -1 }),
      doctorModel
        .find(scopedDoctorMatch)
        .select("name email speciality fees image rating reviewCount available hospitalId updatedAt createdAt")
        .sort({ updatedAt: -1 }),
      reviewModel
        .find({ isHidden: { $ne: true }, isApproved: true })
        .select("doctorId rating")
        .lean(),
      appointmentModel
        .find(scopedAppointmentMatch)
        .populate("userId", "name email")
        .populate("doctorId", "name speciality")
        .sort({ createdAt: -1 }),
      appointmentModel.aggregate([
        {
          $match: {
            ...scopedAppointmentMatch,
            createdAt: { $gte: graphStartMonth, $lt: startOfNextMonth },
          },
        },
        {
          $group: {
            _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
            appointments: { $sum: 1 },
            revenue: {
              $sum: {
                $cond: [
                  {
                    $or: [
                      { $eq: ["$paymentStatus", "paid"] },
                      {
                        $and: [
                          { $eq: ["$paymentMethod", "cash"] },
                          { $eq: ["$status", "completed"] },
                        ],
                      },
                    ],
                  },
                  { $toDouble: "$amount" },
                  0,
                ],
              },
            },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
      ]),
      userModel.aggregate([
        {
          $match: {
            ...scopedPatientMatch,
            createdAt: { $gte: graphStartMonth, $lt: startOfNextMonth },
          },
        },
        {
          $group: {
            _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
            patients: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
      ]),
    ]);

    const paidAppointments = appointments.filter(
      (appointment) =>
        appointment.paymentStatus === "paid" ||
        (appointment.paymentMethod === "cash" && appointment.status === "completed")
    );

    const sumRevenue = (items) =>
      items.reduce((total, appointment) => total + Number(appointment.amount || 0), 0);

    const revenueFor = (from) =>
      sumRevenue(paidAppointments.filter((item) => new Date(item.createdAt) >= from));

    const isBetween = (dateValue, from, to) => {
      const date = new Date(dateValue);
      return date >= from && date < to;
    };

    const currentMonthAppointmentsList = appointments.filter((item) =>
      isBetween(item.createdAt, startOfMonth, startOfNextMonth)
    );
    const previousMonthAppointmentsList = appointments.filter((item) =>
      isBetween(item.createdAt, startOfPreviousMonth, startOfMonth)
    );
    const currentMonthPaidAppointments = paidAppointments.filter((item) =>
      isBetween(item.createdAt, startOfMonth, startOfNextMonth)
    );
    const previousMonthPaidAppointments = paidAppointments.filter((item) =>
      isBetween(item.createdAt, startOfPreviousMonth, startOfMonth)
    );
    const currentMonthPatients = patients.filter((patient) =>
      isBetween(patient.createdAt, startOfMonth, startOfNextMonth)
    );
    const previousMonthPatients = patients.filter((patient) =>
      isBetween(patient.createdAt, startOfPreviousMonth, startOfMonth)
    );

    const getPercentChange = (current, previous) => {
      if (!previous && !current) return 0;
      if (!previous) return 100;
      return Number((((current - previous) / previous) * 100).toFixed(1));
    };

    const monthlyIncome = Array.from({ length: 12 }, (_, index) => {
      const monthStart = new Date(now.getFullYear(), index, 1);
      const monthEnd = new Date(now.getFullYear(), index + 1, 1);
      return {
        label: monthStart.toLocaleString("en-US", { month: "short" }),
        revenue: sumRevenue(
          paidAppointments.filter((item) => {
            const created = new Date(item.createdAt);
            return created >= monthStart && created < monthEnd;
          })
        ),
      };
    });

    const filteredPaidAppointments = paidAppointments.filter(
      (item) => new Date(item.createdAt) >= filterStart
    );
    const filteredAppointments = appointments.filter(
      (item) => new Date(item.createdAt) >= filterStart
    );

    const revenueChart = Array.from({ length: range === "12m" ? 12 : 7 }, (_, offset) => {
      const day = new Date(now);
      if (range === "12m") {
        day.setMonth(now.getMonth() - (11 - offset), 1);
      } else {
        day.setDate(now.getDate() - (6 - offset));
      }
      day.setHours(0, 0, 0, 0);
      const nextDay = new Date(day);
      if (range === "12m") {
        nextDay.setMonth(day.getMonth() + 1, 1);
      } else {
        nextDay.setDate(day.getDate() + 1);
      }
      return {
        label: day.toLocaleDateString("en-US", {
          ...(range === "12m" ? { month: "short" } : { weekday: "short" }),
        }),
        revenue: sumRevenue(
          paidAppointments.filter((item) => {
            const created = new Date(item.createdAt);
            return created >= day && created < nextDay;
          })
        ),
      };
    });

    const appointmentGrowth = Array.from({ length: 7 }, (_, offset) => {
      const day = new Date(now);
      day.setDate(now.getDate() - (6 - offset));
      day.setHours(0, 0, 0, 0);
      const nextDay = new Date(day);
      nextDay.setDate(day.getDate() + 1);
      return {
        label: day.toLocaleDateString("en-US", { weekday: "short" }),
        appointments: appointments.filter((item) => {
          const created = new Date(item.createdAt);
          return created >= day && created < nextDay;
        }).length,
      };
    });

    const getMonthKey = (year, month) => `${year}-${String(month).padStart(2, "0")}`;
    const appointmentMonthMap = new Map(
      monthlyAppointmentAggregation.map((item) => [
        getMonthKey(item._id.year, item._id.month),
        item,
      ])
    );
    const patientMonthMap = new Map(
      monthlyPatientAggregation.map((item) => [
        getMonthKey(item._id.year, item._id.month),
        item,
      ])
    );
    const graphMonths = Array.from({ length: graphMonthCount }, (_, offset) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (graphMonthCount - 1 - offset), 1);
      return {
        date,
        key: getMonthKey(date.getFullYear(), date.getMonth() + 1),
        label: date.toLocaleString("en-US", { month: "short" }),
      };
    });

    const monthlyAppointmentComparison = graphMonths.map((month) => {
      const item = appointmentMonthMap.get(month.key);
      return {
        label: month.label,
        month: month.key,
        appointments: item?.appointments || 0,
        revenue: item?.revenue || 0,
      };
    });

    const currentMonthPatientGrowthChart = graphMonths.map((month) => {
      const item = patientMonthMap.get(month.key);
      return {
        label: month.label,
        month: month.key,
        patients: item?.patients || 0,
      };
    });

    const reviewMap = reviews.reduce((map, review) => {
      const key = String(review.doctorId);
      const current = map.get(key) || { total: 0, count: 0 };
      current.total += Number(review.rating || 0);
      current.count += 1;
      map.set(key, current);
      return map;
    }, new Map());

    const doctorPerformance = doctors.map((doctor) => {
      const doctorAppointments = appointments.filter(
        (appointment) => String(appointment.doctorId?._id) === String(doctor._id)
      );
      const completedAppointments = doctorAppointments.filter(
        (appointment) => appointment.status === "completed"
      ).length;
      const paidDoctorAppointments = doctorAppointments.filter(
        (appointment) =>
          appointment.paymentStatus === "paid" ||
          (appointment.paymentMethod === "cash" &&
            appointment.status === "completed")
      );
      const reviewStats = reviewMap.get(String(doctor._id));
      const fallbackRating = Number(doctor.rating || 0);
      const overallRating = reviewStats?.count
        ? reviewStats.total / reviewStats.count
        : fallbackRating;
      return {
        _id: doctor._id,
        label: doctor.name,
        name: doctor.name,
        speciality: doctor.speciality,
        image: doctor.image,
        appointments: doctorAppointments.length,
        totalAppointments: doctorAppointments.length,
        completedAppointments,
        completionRate: doctorAppointments.length
          ? Number(((completedAppointments / doctorAppointments.length) * 100).toFixed(1))
          : 0,
        revenue: sumRevenue(paidDoctorAppointments),
        rating: Number((overallRating || 0).toFixed(1)),
        reviewCount: reviewStats?.count || doctor.reviewCount || 0,
      };
    }).sort((a, b) => Number(b.revenue || 0) - Number(a.revenue || 0)).slice(0, 8);

    const recentActivity = [
      ...patients.slice(0, 5).map((patient) => ({
        type: "patient",
        title: "New patient registered",
        message: `${patient.name} joined the platform`,
        createdAt: patient.createdAt,
      })),
      ...appointments.slice(0, 8).map((appointment) => ({
        type: appointment.status === "cancel" ? "cancelled" : "appointment",
        title:
          appointment.status === "cancel"
            ? "Appointment cancelled"
            : "New appointment booked",
        message: `${appointment.userId?.name || "Patient"} with Dr. ${
          appointment.doctorId?.name || "Doctor"
        }`,
        createdAt: appointment.createdAt,
      })),
      ...doctors.slice(0, 5).map((doctor) => ({
        type: "doctor",
        title: "Doctor profile updated",
        message: `${doctor.name} profile activity`,
        createdAt: doctor.updatedAt || doctor.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 12);

    res.status(200).send({
      success: true,
      message: "Analytics fetched successfully",
      analytics: {
        totalRevenue: sumRevenue(paidAppointments),
        todayRevenue: revenueFor(startOfToday),
        weeklyRevenue: revenueFor(startOfWeek),
        monthlyRevenue: revenueFor(startOfMonth),
        yearlyRevenue: revenueFor(startOfYear),
        currentMonthAppointments: currentMonthAppointmentsList.length,
        previousMonthAppointments: previousMonthAppointmentsList.length,
        previousMonthComparison: getPercentChange(
          currentMonthAppointmentsList.length,
          previousMonthAppointmentsList.length
        ),
        currentMonthRevenue: sumRevenue(currentMonthPaidAppointments),
        previousMonthRevenue: sumRevenue(previousMonthPaidAppointments),
        currentMonthPatientGrowth: currentMonthPatients.length,
        previousMonthPatientGrowth: previousMonthPatients.length,
        patientGrowthComparison: getPercentChange(currentMonthPatients.length, previousMonthPatients.length),
        totalAppointments: appointments.length,
        completedAppointments: appointments.filter((item) => item.status === "completed")
          .length,
        pendingAppointments: appointments.filter((item) => item.status === "pending")
          .length,
        cancelledAppointments: appointments.filter((item) => item.status === "cancel")
          .length,
        confirmedAppointments: appointments.filter((item) => item.status === "confirmed")
          .length,
        rescheduledAppointments: appointments.filter((item) => item.status === "rescheduled")
          .length,
        missedAppointments: appointments.filter((item) => item.status === "missed")
          .length,
        filteredRevenue: sumRevenue(filteredPaidAppointments),
        filteredAppointments: filteredAppointments.length,
        totalPatients: patients.length,
        totalDoctors: doctors.length,
        revenueChart,
        appointmentGrowth,
        monthlyAppointmentComparison,
        currentMonthPatientGrowthChart,
        doctorPerformance,
        monthlyIncome,
        liveMonthlyStatistics: {
          appointments: currentMonthAppointmentsList.length,
          previousAppointments: previousMonthAppointmentsList.length,
          appointmentChange: getPercentChange(
            currentMonthAppointmentsList.length,
            previousMonthAppointmentsList.length
          ),
          revenue: sumRevenue(currentMonthPaidAppointments),
          previousRevenue: sumRevenue(previousMonthPaidAppointments),
          revenueChange: getPercentChange(
            sumRevenue(currentMonthPaidAppointments),
            sumRevenue(previousMonthPaidAppointments)
          ),
          patients: currentMonthPatients.length,
          previousPatients: previousMonthPatients.length,
          patientChange: getPercentChange(currentMonthPatients.length, previousMonthPatients.length),
          updatedAt: now,
        },
        recentActivity,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error in analytics API",
      error,
    });
  }
};

//GET LOGIN USER
export const getLoginUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(404).send({
        success: false,
        message: "Please provide user id",
      });
    }
    if (String(id) !== String(req.user?.id)) {
      return res.status(403).send({ success: false, message: "You can only access your own profile" });
    }
    const user = await userModel.findById(id).select("-password");
    if (!user) {
      return res.status(404).send({
        success: false,
        message: "no user found",
      });
    }
    res.status(200).send({
      success: true,
      message: "login suer detail",
      user,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Erorr In get all users API",
      error,
    });
  }
};

export const getAdminProfile = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id).select("-password");
    if (!user?.isAdmin) {
      return res.status(403).send({ success: false, message: "Unauthorized admin access" });
    }
    res.status(200).send({
      success: true,
      message: "Admin profile fetched successfully",
      user,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error fetching admin profile", error });
  }
};

export const updateAdminProfile = async (req, res) => {
  try {
    const { name, email, phone, role } = req.body;
    if (!name || !email || !phone || !role) {
      return res.status(400).send({
        success: false,
        message: "Name, email, mobile number and role are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const duplicate = await userModel.findOne({
      email: normalizedEmail,
      _id: { $ne: req.user.id },
    });
    if (duplicate) {
      return res.status(409).send({ success: false, message: "Email already exists" });
    }

    const updateData = {
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      role: role.trim(),
    };
    if (req.file?.buffer) {
      updateData.image = req.file.buffer.toString("base64");
    }

    const user = await userModel
      .findByIdAndUpdate(
        req.user.id,
        {
          $set: updateData,
          $push: {
            securityActivity: {
              $each: [
                {
                  type: "profile_update",
                  title: "Admin Profile Updated",
                  message: "Admin profile information was updated.",
                  ...getClientInfo(req),
                },
              ],
              $position: 0,
              $slice: 60,
            },
          },
        },
        { new: true, runValidators: true }
      )
      .select("-password");

    res.status(200).send({
      success: true,
      message: "Admin profile updated successfully",
      user,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error updating admin profile", error });
  }
};

export const updateAdminSettings = async (req, res) => {
  try {
    const { general, notifications, appearance } = req.body;
    const updateData = {};
    if (general) updateData["adminSettings.general"] = general;
    if (notifications) updateData["adminSettings.notifications"] = notifications;
    if (appearance) updateData["adminSettings.appearance"] = appearance;

    const user = await userModel
      .findByIdAndUpdate(req.user.id, { $set: updateData }, { new: true, runValidators: true })
      .select("-password");

    res.status(200).send({
      success: true,
      message: "Settings updated successfully",
      user,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error updating admin settings", error });
  }
};

export const listAdmins = async (req, res) => {
  try {
    const query = req.user?.isSuperAdmin
      ? { isAdmin: true, role: "Hospital Admin", hospitalId: { $exists: true, $ne: null } }
      : { isAdmin: true, role: "Hospital Admin", hospitalId: req.user?.hospitalId || null };
    const admins = await userModel
      .find(query)
      .select("-password")
      .populate("hospitalId", "name slug isActive")
      .sort({ createdAt: -1 });
    res.status(200).send({
      success: true,
      message: "Admins fetched successfully",
      admins,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error fetching admins", error });
  }
};

export const createAdmin = async (req, res) => {
  try {
    const { name, email, password, currentPassword, hospitalId } = req.body;
    const verified = await verifyCurrentAdminPassword(req.user.id, currentPassword);
    if (!verified.ok) {
      return res.status(verified.status).send({ success: false, message: verified.message });
    }
    if (!name || !email || !password) {
      return res.status(400).send({ success: false, message: "Name, email and password are required" });
    }
    if (!strongPasswordRegex.test(password)) {
      return res.status(400).send({ success: false, message: passwordMessage });
    }

    const assignedHospitalId = req.user?.isSuperAdmin ? hospitalId : req.user?.hospitalId;
    const assignment = await validateHospitalAssignment(assignedHospitalId);
    if (!assignment.ok) return res.status(assignment.status).send({ success: false, message: assignment.message });

    const normalizedEmail = email.toLowerCase().trim();
    const exists = await userModel.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(409).send({ success: false, message: "Admin email already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const admin = await userModel.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      isAdmin: true,
      role: "Hospital Admin",
      hospitalId: assignedHospitalId,
      isActive: true,
    });

    res.status(201).send({
      success: true,
      message: "Admin created successfully",
      admin: sanitizeUser(admin),
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error creating admin", error });
  }
};

export const updateAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, hospitalId, currentPassword } = req.body;
    const verified = await verifyCurrentAdminPassword(req.user.id, currentPassword);
    if (!verified.ok) {
      return res.status(verified.status).send({ success: false, message: verified.message });
    }
    if (!name || !email || !role) {
      return res.status(400).send({ success: false, message: "Name, email and role are required" });
    }

    const target = await userModel.findById(id);
    if (!target?.isAdmin || target.role !== "Hospital Admin" || !target.hospitalId) {
      return res.status(404).send({ success: false, message: "Admin not found" });
    }
    if (!req.user?.isSuperAdmin && String(target.hospitalId || "") !== String(req.user?.hospitalId || "")) {
      return res.status(403).send({ success: false, message: "Hospital admins can only manage their own hospital admins" });
    }
    const assignedHospitalId = req.user?.isSuperAdmin ? hospitalId : req.user?.hospitalId;
    const assignment = await validateHospitalAssignment(assignedHospitalId, target._id);
    if (!assignment.ok) return res.status(assignment.status).send({ success: false, message: assignment.message });
    const normalizedEmail = email.toLowerCase().trim();
    const duplicate = await userModel.findOne({ email: normalizedEmail, _id: { $ne: id } });
    if (duplicate) {
      return res.status(409).send({ success: false, message: "Email already exists" });
    }

    target.name = name.trim();
    target.email = normalizedEmail;
    target.phone = phone?.trim() || "";
    target.role = "Hospital Admin";
    target.hospitalId = assignedHospitalId;
    await target.save();

    res.status(200).send({
      success: true,
      message: "Admin updated successfully",
      admin: sanitizeUser(target),
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error updating admin", error });
  }
};

export const deleteAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { currentPassword } = req.body;
    const verified = await verifyCurrentAdminPassword(req.user.id, currentPassword);
    if (!verified.ok) {
      return res.status(verified.status).send({ success: false, message: verified.message });
    }
    if (String(id) === String(req.user.id)) {
      return res.status(400).send({ success: false, message: "You cannot remove your own admin account" });
    }

    const adminCount = await userModel.countDocuments({ isAdmin: true });
    if (adminCount <= 1) {
      return res.status(400).send({ success: false, message: "At least one admin account is required" });
    }

    const deleted = await userModel.findOneAndDelete({ _id: id, isAdmin: true });
    if (!deleted) {
      return res.status(404).send({ success: false, message: "Admin not found" });
    }

    res.status(200).send({ success: true, message: "Admin removed successfully" });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error removing admin", error });
  }
};

export const updateHospitalAdminStatus = async (req, res) => {
  try {
    const target = await userModel.findOne({ _id: req.params.id, isAdmin: true, role: "Hospital Admin" });
    if (!target) return res.status(404).send({ success: false, message: "Hospital Admin not found" });
    if (typeof req.body.isActive !== "boolean") return res.status(400).send({ success: false, message: "isActive must be true or false" });
    target.isActive = req.body.isActive;
    await target.save();
    res.send({ success: true, message: `Hospital Admin ${target.isActive ? "activated" : "suspended"}`, admin: sanitizeUser(target) });
  } catch (error) { res.status(500).send({ success: false, message: "Unable to update Hospital Admin status" }); }
};

export const resetHospitalAdminPasswordById = async (req, res) => {
  try {
    const { password } = req.body || {};
    if (!strongPasswordRegex.test(password || "")) return res.status(400).send({ success: false, message: passwordMessage });
    const target = await userModel.findOne({ _id: req.params.id, isAdmin: true, role: "Hospital Admin" });
    if (!target) return res.status(404).send({ success: false, message: "Hospital Admin not found" });
    target.password = await bcrypt.hash(password, 10);
    await target.save();
    res.send({ success: true, message: "Hospital Admin password reset successfully" });
  } catch (error) { res.status(500).send({ success: false, message: "Unable to reset Hospital Admin password" }); }
};

export const adminChangePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const verified = await verifyCurrentAdminPassword(req.user.id, currentPassword);
    if (!verified.ok) {
      return res.status(verified.status).send({ success: false, message: verified.message });
    }
    if (!strongPasswordRegex.test(newPassword || "")) {
      return res.status(400).send({ success: false, message: passwordMessage });
    }

    const salt = await bcrypt.genSalt(10);
    verified.admin.password = await bcrypt.hash(newPassword, salt);
    pushSecurityActivity(verified.admin, {
      type: "password_change",
      title: "Admin Password Changed",
      message: "Admin account password was changed successfully.",
      ...getClientInfo(req),
    });
    await verified.admin.save();

    res.status(200).send({ success: true, message: "Password changed successfully" });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error changing password", error });
  }
};

import otpModel from "../models/otpModel.js";
import { sendSms } from "../utils/sendSms.js";

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const ADMIN_PASSWORD_RESET_PURPOSE = "admin_password_reset";
const OTP_EXPIRY_MS = 5 * 60 * 1000;
const OTP_RESEND_MS = 45 * 1000;
const RESET_TOKEN_EXPIRY_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const normalizePhoneDigits = (phone) => String(phone || "").replace(/\D/g, "");

const findAdminByPhone = async (phone) => {
  const digits = normalizePhoneDigits(phone);
  if (!/^(91)?[6-9]\d{9}$/.test(digits)) return null;
  const tenDigitPhone = digits.slice(-10);
  const admins = await userModel.find({ isAdmin: true }).select("name phone password securityActivity");
  return admins.find((admin) => normalizePhoneDigits(admin.phone).slice(-10) === tenDigitPhone) || null;
};

const createResetToken = () => crypto.randomBytes(32).toString("hex");

export const sendAdminPasswordOTP = async (req, res) => {
  try {
    const { phone } = req.body || {};
    const normalizedPhone = normalizePhoneDigits(phone).slice(-10);

    if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
      return res.status(400).send({
        success: false,
        message: "Please enter a valid registered 10-digit mobile number.",
      });
    }

    const admin = await findAdminByPhone(normalizedPhone);
    if (!admin) {
      return res.status(404).send({
        success: false,
        message: "No admin account is registered with this mobile number.",
      });
    }

    const recentOtp = await otpModel
      .findOne({
        identifier: normalizedPhone,
        purpose: ADMIN_PASSWORD_RESET_PURPOSE,
        consumedAt: { $exists: false },
      })
      .sort({ createdAt: -1 });

    if (recentOtp && Date.now() - recentOtp.createdAt.getTime() < OTP_RESEND_MS) {
      const retryAfter = Math.ceil(
        (OTP_RESEND_MS - (Date.now() - recentOtp.createdAt.getTime())) / 1000
      );
      return res.status(429).send({
        success: false,
        message: `Please wait ${retryAfter} seconds before requesting another OTP.`,
        retryAfter,
      });
    }

    const otp = generateOTP();
    const hashedOtp = await bcrypt.hash(otp, 10);
    await otpModel.deleteMany({
      identifier: normalizedPhone,
      purpose: ADMIN_PASSWORD_RESET_PURPOSE,
    });

    await otpModel.create({
      identifier: normalizedPhone,
      userId: admin._id,
      purpose: ADMIN_PASSWORD_RESET_PURPOSE,
      otp: hashedOtp,
      expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
      attempts: 0,
    });

    await sendSms({
      to: admin.phone || normalizedPhone,
      body: `Anand Hospital Admin: Your password reset OTP is ${otp}. It expires in 5 minutes.`,
    });

    res.status(200).send({
      success: true,
      message: "OTP sent to the registered admin mobile number.",
      expiresIn: 300,
      resendAfter: 45,
    });
  } catch (error) {
    console.log("Admin Send OTP Error:", error);
    res.status(500).send({
      success: false,
      message: "Error sending admin password reset OTP",
    });
  }
};

export const verifyAdminPasswordOTP = async (req, res) => {
  try {
    const { phone, otp } = req.body || {};
    const normalizedPhone = normalizePhoneDigits(phone).slice(-10);
    const otpValue = String(otp || "").trim();

    if (!/^[6-9]\d{9}$/.test(normalizedPhone) || !/^\d{6}$/.test(otpValue)) {
      return res.status(400).send({
        success: false,
        message: "Please enter the registered mobile number and 6-digit OTP.",
      });
    }

    const otpRecord = await otpModel.findOne({
      identifier: normalizedPhone,
      purpose: ADMIN_PASSWORD_RESET_PURPOSE,
      consumedAt: { $exists: false },
    });

    if (!otpRecord || otpRecord.expiresAt < new Date()) {
      if (otpRecord) await otpModel.deleteOne({ _id: otpRecord._id });
      return res.status(400).send({
        success: false,
        message: "Invalid or expired OTP. Please request a new OTP.",
      });
    }

    if (otpRecord.verifiedAt) {
      return res.status(400).send({
        success: false,
        message: "This OTP has already been verified. Continue with password reset.",
      });
    }

    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await otpModel.deleteOne({ _id: otpRecord._id });
      return res.status(400).send({
        success: false,
        message: "Too many failed OTP attempts. Please request a new OTP.",
      });
    }

    const isMatch = await bcrypt.compare(otpValue, otpRecord.otp);
    if (!isMatch) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      const attemptsLeft = Math.max(MAX_OTP_ATTEMPTS - otpRecord.attempts, 0);
      return res.status(400).send({
        success: false,
        message: `Invalid OTP. ${attemptsLeft} attempt${attemptsLeft === 1 ? "" : "s"} left.`,
        attemptsLeft,
      });
    }

    const resetToken = createResetToken();
    otpRecord.verifiedAt = new Date();
    otpRecord.resetTokenHash = await bcrypt.hash(resetToken, 10);
    otpRecord.resetTokenExpiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS);
    await otpRecord.save();

    res.status(200).send({
      success: true,
      message: "OTP verified successfully.",
      resetToken,
    });
  } catch (error) {
    console.log("Admin Verify OTP Error:", error);
    res.status(500).send({
      success: false,
      message: "Error verifying admin OTP",
    });
  }
};

export const resetAdminPasswordWithOTP = async (req, res) => {
  try {
    const { phone, resetToken, newPassword, confirmPassword } = req.body || {};
    const normalizedPhone = normalizePhoneDigits(phone).slice(-10);

    if (!normalizedPhone || !resetToken || !newPassword || !confirmPassword) {
      return res.status(400).send({
        success: false,
        message: "Mobile number, verification token, and password fields are required.",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).send({
        success: false,
        message: "New password and confirm password must match.",
      });
    }

    if (!strongPasswordRegex.test(newPassword)) {
      return res.status(400).send({ success: false, message: passwordMessage });
    }

    const candidates = await otpModel.find({
      identifier: normalizedPhone,
      purpose: ADMIN_PASSWORD_RESET_PURPOSE,
      verifiedAt: { $exists: true },
      consumedAt: { $exists: false },
      resetTokenExpiresAt: { $gt: new Date() },
    });

    let otpRecord = null;
    for (const candidate of candidates) {
      if (candidate.resetTokenHash && await bcrypt.compare(resetToken, candidate.resetTokenHash)) {
        otpRecord = candidate;
        break;
      }
    }

    if (!otpRecord) {
      return res.status(400).send({
        success: false,
        message: "Password reset session is invalid or expired. Please verify a new OTP.",
      });
    }

    const admin = await userModel.findById(otpRecord.userId);
    if (!admin?.isAdmin) {
      await otpModel.deleteOne({ _id: otpRecord._id });
      return res.status(404).send({
        success: false,
        message: "Admin account not found.",
      });
    }

    admin.password = await bcrypt.hash(newPassword, 10);
    admin.lastActivityAt = new Date();
    pushSecurityActivity(admin, {
      type: "password_change",
      title: "Admin Password Reset",
      message: "Admin password was reset after mobile OTP verification.",
      ...getClientInfo(req),
    });
    await admin.save();

    otpRecord.consumedAt = new Date();
    await otpRecord.save();
    await otpModel.deleteMany({
      identifier: normalizedPhone,
      purpose: ADMIN_PASSWORD_RESET_PURPOSE,
      _id: { $ne: otpRecord._id },
    });

    res.status(200).send({
      success: true,
      message: "Admin password reset successfully. Please login with your new password.",
    });
  } catch (error) {
    console.log("Admin Reset Password Error:", error);
    res.status(500).send({
      success: false,
      message: "Error resetting admin password",
    });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const { identifier } = req.body;
    if (!identifier) {
      return res.status(400).send({ success: false, message: "Please provide email or mobile number" });
    }

    // Check if user exists
    let user = await userModel.findOne({
      $or: [{ email: identifier }, { phone: identifier }],
    });

    if (!user) {
      // Security: Do not reveal that the account does not exist.
      // But according to prompt: "System verifies that the account exists. Do not reveal whether an email or phone number exists before verification."
      // We will just send a success message to prevent user enumeration.
      return res.status(200).send({
        success: true,
        message: "If the account exists, an OTP has been sent.",
      });
    }

    // Rate limiting: Check if OTP was requested recently (e.g. within 1 minute)
    const recentOtp = await otpModel.findOne({ identifier: user.email }).sort({ createdAt: -1 });
    if (recentOtp && new Date() - recentOtp.createdAt < 60000) {
      return res.status(429).send({ success: false, message: "Please wait 1 minute before requesting another OTP." });
    }

    const otp = generateOTP();
    const salt = await bcrypt.genSalt(10);
    const hashedOtp = await bcrypt.hash(otp, salt);

    // OTP expires in 5 minutes
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    // Delete any existing OTPs for this user
    await otpModel.deleteMany({ identifier: user.email });

    const newOtp = new otpModel({
      identifier: user.email, // Store by email internally
      otp: hashedOtp,
      expiresAt,
    });
    await newOtp.save();

    // Send OTP
    const isEmail = identifier.includes("@");
    if (isEmail) {
      await sendEmail({
        to: user.email,
        subject: "Password Reset OTP - Anand Hospital",
        body: `<p>Your OTP for password reset is <strong>${otp}</strong>. It will expire in 5 minutes.</p>`,
      });
    } else {
      await sendSms({
        to: user.phone || identifier,
        body: `Anand Hospital: Your OTP for password reset is ${otp}. It will expire in 5 minutes.`,
      });
    }

    res.status(200).send({
      success: true,
      message: "If the account exists, an OTP has been sent.",
    });
  } catch (error) {
    console.log("Forgot Password Error:", error);
    res.status(500).send({ success: false, message: "Error processing forgot password request" });
  }
};

export const verifyOTP = async (req, res) => {
  try {
    const { identifier, otp } = req.body;
    if (!identifier || !otp) {
      return res.status(400).send({ success: false, message: "Please provide identifier and OTP" });
    }

    let user = await userModel.findOne({
      $or: [{ email: identifier }, { phone: identifier }],
    });

    if (!user) {
      return res.status(400).send({ success: false, message: "Invalid or expired OTP" });
    }

    const otpRecord = await otpModel.findOne({ identifier: user.email });
    if (!otpRecord) {
      return res.status(400).send({ success: false, message: "Invalid or expired OTP" });
    }

    if (otpRecord.attempts >= 6) {
      await otpModel.deleteOne({ _id: otpRecord._id });
      return res.status(400).send({ success: false, message: "Too many failed attempts. Please request a new OTP." });
    }

    const isMatch = await bcrypt.compare(otp.toString(), otpRecord.otp);
    if (!isMatch) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      return res.status(400).send({ success: false, message: "Invalid OTP" });
    }

    // OTP verified successfully
    await otpModel.deleteOne({ _id: otpRecord._id });

    // Generate a temporary reset token (expires in 10 mins)
    const resetToken = JWT.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "10m" });

    res.status(200).send({
      success: true,
      message: "OTP verified successfully",
      resetToken,
    });
  } catch (error) {
    console.log("Verify OTP Error:", error);
    res.status(500).send({ success: false, message: "Error verifying OTP" });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;
    if (!resetToken || !newPassword) {
      return res.status(400).send({ success: false, message: "Missing required fields" });
    }

    if (!strongPasswordRegex.test(newPassword)) {
      return res.status(400).send({ success: false, message: passwordMessage });
    }

    let decoded;
    try {
      decoded = JWT.verify(resetToken, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(400).send({ success: false, message: "Reset token expired or invalid. Please try again." });
    }

    const user = await userModel.findById(decoded.id);
    if (!user) {
      return res.status(404).send({ success: false, message: "User not found" });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    
    pushSecurityActivity(user, {
      type: "password_change",
      title: "Password Reset",
      message: "Password was reset via OTP verification.",
      ...getClientInfo(req),
    });
    
    await user.save();

    res.status(200).send({ success: true, message: "Password reset successfully. You can now login." });
  } catch (error) {
    console.log("Reset Password Error:", error);
    res.status(500).send({ success: false, message: "Error resetting password" });
  }
};

// FAVORITE DOCTORS --------------------------------------------------------
// Favorites live on the user document in the database. Every endpoint is
// scoped to the logged-in user so a patient can only ever see their own list.
export const getFavorites = async (req, res) => {
  try {
    const user = await userModel.findById(req.user?.id).select("-password");
    if (!user) {
      return res.status(404).send({ success: false, message: "User not found" });
    }

    const favoriteDoctorIds = [
      ...new Set(
        (user.favorites || [])
          .map((item) => item.doctorId)
          .filter((raw) => {
            const id = String(raw || "").trim();
            return Boolean(id) && mongoose.isValidObjectId(id);
          })
          .map((id) => String(id)),
      ),
    ];

    const doctors = favoriteDoctorIds.length
      ? await doctorModel
          .find({ _id: { $in: favoriteDoctorIds } })
          .populate(
            "hospitalId",
            "name slug logo coverImage location opdTimings rating reviewCount facilitiesInfo beds icuBeds emergencyFacility",
          )
          .sort({ available: -1, rating: -1 })
      : [];

    const favoriteMap = new Map(
      (user.favorites || []).map((item) => [String(item.doctorId), item.addedAt]),
    );
    const favoriteDoctors = doctors.map((doctor) => ({
      ...doctor.toObject(),
      addedAt: favoriteMap.get(String(doctor._id)) || null,
    }));

    res.status(200).send({
      success: true,
      message: "Favorite doctors fetched successfully",
      favorites: favoriteDoctors,
      totalCount: favoriteDoctors.length,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error In get favorites API",
      error,
    });
  }
};

export const addFavorite = async (req, res) => {
  try {
    const { doctorId } = req.params;
    if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
      return res
        .status(400)
        .send({ success: false, message: "Please provide a valid doctor id" });
    }

    const user = await userModel.findById(req.user?.id).select("-password");
    if (!user) {
      return res.status(404).send({ success: false, message: "User not found" });
    }

    const doctor = await doctorModel.findById(doctorId);
    if (!doctor) {
      return res.status(404).send({ success: false, message: "Doctor not found" });
    }

    const alreadyFavorite = (user.favorites || []).some(
      (item) => String(item.doctorId) === String(doctorId),
    );
    if (alreadyFavorite) {
      return res.status(200).send({
        success: true,
        message: "Doctor is already in your favorites",
        isFavorite: true,
        doctorId,
      });
    }

    user.favorites.push({ doctorId: doctor._id, addedAt: new Date() });
    await user.save();

    res.status(200).send({
      success: true,
      message: "Doctor added to favorites",
      isFavorite: true,
      doctorId,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error In add favorite doctor API",
      error,
    });
  }
};

export const removeFavorite = async (req, res) => {
  try {
    const { doctorId } = req.params;
    // Guard against non-ObjectId strings so a malformed id returns a clean 400
    // instead of a CastError 500 ("Request failed with status code 500").
    if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
      return res
        .status(400)
        .send({ success: false, message: "Please provide a valid doctor id" });
    }
    const user = await userModel
      .findByIdAndUpdate(
        req.user?.id,
        { $pull: { favorites: { doctorId } } },
        { new: true, runValidators: true },
      )
      .select("-password");
    if (!user) {
      return res.status(404).send({ success: false, message: "User not found" });
    }

    res.status(200).send({
      success: true,
      message: "Doctor removed from favorites",
      isFavorite: false,
      doctorId,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error In remove favorite doctor API",
      error,
    });
  }
};
