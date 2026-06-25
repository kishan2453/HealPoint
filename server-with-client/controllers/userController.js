import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentsModel.js";
import bcrypt, { hash } from "bcryptjs";
import JWT from "jsonwebtoken";
import { createNotification } from "../utils/createNotification.js";
import crypto from "crypto";

const strongPasswordRegex = /^(?=.*[A-Z])(?=.*[0-9])(?=.*[a-z]).{8,}$/;
const passwordMessage =
  "Password must be at least 8 characters and include uppercase, lowercase, and number. Special characters are supported.";

const sanitizeUser = (user) => {
  const userObject = user?.toObject ? user.toObject() : { ...user };
  if (userObject) delete userObject.password;
  return userObject;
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
        message: "Please Prvoide All fields",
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

    res.status(201).send({
      success: true,
      message: "Register Successfully",
      user,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Something Went Wring",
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
        message: "user Not Found",
      });
    }
    //match password
    const isMatch = await bcrypt.compare(password, user?.password);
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
      return res.status(402).send({
        success: false,
        message: "invalid Credential",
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
    const token = JWT.sign({ id: user?._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });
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
      message: "Something Went wrong",
      error,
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
    const users = await userModel.find({});
    res.status(200).send({
      success: true,
      message: "All Users",
      totalCount: users.length,
      users,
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
    const users = await userModel.find({});
    const doctors = await doctorModel.find({});
    const appoinmtents = await appointmentModel.aggregate([
      {
        $match: {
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
    const missedAppointments = await appointmentModel.countDocuments({ status: "missed" });
    res.status(200).send({
      success: true,
      message: "All Stats",
      stats: {
        totalUsers: users.length,
        totalDoctors: doctors.length,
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
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const startOfWeek = new Date(now);
    startOfWeek.setDate(startOfWeek.getDate() - 6);
    startOfWeek.setHours(0, 0, 0, 0);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const filterStart =
      range === "today"
        ? startOfToday
        : range === "30d"
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29)
        : range === "12m"
        ? new Date(now.getFullYear() - 1, now.getMonth(), now.getDate())
        : startOfWeek;

    const [patients, doctors, appointments] = await Promise.all([
      userModel.find({}).select("name email createdAt").sort({ createdAt: -1 }),
      doctorModel
        .find({})
        .select("name email speciality fees available updatedAt createdAt")
        .sort({ updatedAt: -1 }),
      appointmentModel
        .find({})
        .populate("userId", "name email")
        .populate("doctorId", "name speciality")
        .sort({ createdAt: -1 }),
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

    const doctorPerformance = doctors.slice(0, 8).map((doctor) => {
      const doctorAppointments = appointments.filter(
        (appointment) => String(appointment.doctorId?._id) === String(doctor._id)
      );
      return {
        label: doctor.name,
        appointments: doctorAppointments.length,
        revenue: sumRevenue(
          doctorAppointments.filter(
            (appointment) =>
              appointment.paymentStatus === "paid" ||
              (appointment.paymentMethod === "cash" &&
                appointment.status === "completed")
          )
        ),
      };
    });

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
        doctorPerformance,
        monthlyIncome,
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
    const user = await userModel.findById(id);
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
    const admins = await userModel
      .find({ isAdmin: true })
      .select("-password")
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
    const { name, email, password, currentPassword, role = "Administrator" } = req.body;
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
      role: role.trim(),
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
    const { name, email, phone, role, currentPassword } = req.body;
    const verified = await verifyCurrentAdminPassword(req.user.id, currentPassword);
    if (!verified.ok) {
      return res.status(verified.status).send({ success: false, message: verified.message });
    }
    if (!name || !email || !role) {
      return res.status(400).send({ success: false, message: "Name, email and role are required" });
    }

    const target = await userModel.findById(id);
    if (!target?.isAdmin) {
      return res.status(404).send({ success: false, message: "Admin not found" });
    }
    const normalizedEmail = email.toLowerCase().trim();
    const duplicate = await userModel.findOne({ email: normalizedEmail, _id: { $ne: id } });
    if (duplicate) {
      return res.status(409).send({ success: false, message: "Email already exists" });
    }

    target.name = name.trim();
    target.email = normalizedEmail;
    target.phone = phone?.trim() || "";
    target.role = role.trim();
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
import { sendEmail } from "../utils/sendEmail.js";
import { sendSms } from "../utils/sendSms.js";

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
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

