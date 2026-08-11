import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import hospitalModel from "../models/hospitalModel.js";
import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentsModel.js";
import reviewModel from "../models/reviewModel.js";
import notificationModel from "../models/notificationModel.js";

const clean = (user) => {
  const data = user.toObject ? user.toObject() : { ...user };
  delete data.password;
  return data;
};
const scoped = (req) => ({ hospitalId: req.hospitalAdmin.hospitalId });
const isSuper = (req) => req.user?.isSuperAdmin;

export const hospitalAdminLogin = async (req, res) => {
  try {
    const { hospital, email, password } = req.body || {};
    if (!hospital || !email || !password)
      return res.status(400).send({
        success: false,
        message: "Hospital ID/name, email and password are required",
      });
    const query = /^[a-f\d]{24}$/i.test(hospital)
      ? { _id: hospital }
      : {
          $or: [
            {
              name: new RegExp(
                `^${String(hospital).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
                "i",
              ),
            },
            { slug: String(hospital).trim().toLowerCase() },
          ],
        };
    const hospitalDoc = await hospitalModel.findOne(query);
    if (!hospitalDoc?.isActive)
      return res.status(403).send({
        success: false,
        message: "Hospital is unavailable or suspended",
      });
    const admin = await userModel.findOne({
      email: String(email).trim().toLowerCase(),
      isAdmin: true,
      role: "Hospital Admin",
      hospitalId: hospitalDoc._id,
    });
    if (
      !admin ||
      admin.isActive === false ||
      !(await bcrypt.compare(password, admin.password))
    )
      return res.status(401).send({
        success: false,
        message: "Invalid hospital administrator credentials",
      });
    const token = jwt.sign(
      { id: admin._id, role: "Hospital Admin", hospitalId: hospitalDoc._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );
    res.send({
      success: true,
      token,
      admin: clean(admin),
      hospital: hospitalDoc,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Unable to sign in to hospital portal",
    });
  }
};

export const getHospitalAdminDashboard = async (req, res) => {
  try {
    const hospitalId = req.hospitalAdmin.hospitalId;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [hospital, doctors, appointments, notifications] = await Promise.all([
      hospitalModel.findById(hospitalId),
      doctorModel
        .find({ hospitalId })
        .select(
          "name email phone speciality department image available verificationStatus fees",
        ),
      appointmentModel
        .find({ hospitalId })
        .populate("userId", "name email phone image gender dob")
        .populate("doctorId", "name speciality image")
        .sort({ createdAt: -1 }),
      notificationModel
        .find({ recipientId: req.hospitalAdmin.id })
        .sort({ createdAt: -1 })
        .limit(50),
    ]);
    const doctorIds = doctors.map((doctor) => doctor._id);
    const [patients, reviews] = await Promise.all([
      userModel
        .find({
          isAdmin: { $ne: true },
          $or: [
            { hospitalId },
            {
              _id: {
                $in: appointments
                  .map((appointment) => appointment.userId?._id)
                  .filter(Boolean),
              },
            },
          ],
        })
        .select("name email phone image dob gender createdAt"),
      reviewModel
        .find({ doctorId: { $in: doctorIds } })
        .populate("doctorId", "name hospitalId")
        .populate("patientId", "name image")
        .sort({ createdAt: -1 }),
    ]);
    const paid = appointments.filter(
      (item) =>
        item.paymentStatus === "paid" ||
        (item.status === "completed" && item.paymentMethod === "cash"),
    );
    const weekly = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - 6 + i);
      const key = `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
      return {
        label: d.toLocaleDateString("en-IN", { weekday: "short" }),
        value: appointments.filter((a) => a.slotDate === key).length,
      };
    });
    const monthly = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth() - 5 + i, 1);
      const label = d.toLocaleDateString("en-IN", { month: "short" });
      const value = paid
        .filter((a) => {
          const date = new Date(a.createdAt);
          return (
            date.getMonth() === d.getMonth() &&
            date.getFullYear() === d.getFullYear()
          );
        })
        .reduce((sum, a) => sum + Number(a.amount || 0), 0);
      return { label, value };
    });
    res.send({
      success: true,
      hospital,
      doctors,
      patients,
      appointments,
      reviews,
      notifications,
      dashboard: {
        totals: {
          doctors: doctors.length,
          patients: patients.length,
          today: appointments.filter(
            (a) =>
              a.slotDate ===
              `${String(today.getDate()).padStart(2, "0")}-${String(today.getMonth() + 1).padStart(2, "0")}-${today.getFullYear()}`,
          ).length,
          pending: appointments.filter((a) => a.status === "pending").length,
          completed: appointments.filter((a) => a.status === "completed")
            .length,
          revenue: paid.reduce((sum, a) => sum + Number(a.amount || 0), 0),
        },
        weekly,
        monthly,
      },
    });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .send({ success: false, message: "Unable to load hospital dashboard" });
  }
};

export const updateHospitalProfile = async (req, res) => {
  try {
    const allowed = [
      "name",
      "about",
      "logo",
      "coverImage",
      "departments",
      "services",
      "gallery",
      "hospitalImages",
      "opdTimings",
      "location",
      "contact",
    ];
    const update = {};
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) update[key] = req.body[key];
    });
    const hospital = await hospitalModel.findByIdAndUpdate(
      req.hospitalAdmin.hospitalId,
      { $set: update },
      { new: true, runValidators: true },
    );
    res.send({ success: true, message: "Hospital profile updated", hospital });
  } catch (error) {
    res.status(400).send({
      success: false,
      message: error.message || "Unable to update hospital profile",
    });
  }
};

export const createHospitalWithAdmin = async (req, res) => {
  try {
    if (!isSuper(req))
      return res.status(403).send({
        success: false,
        message: "Only Super Admin can create hospitals",
      });
    const {
      name,
      address,
      city,
      state,
      pincode,
      mapsUrl,
      phone,
      email,
      website,
      logo,
      coverImage,
      departments,
      services,
      adminName,
      adminEmail,
      adminPassword,
    } = req.body || {};
    if (
      ![
        name,
        address,
        city,
        state,
        pincode,
        phone,
        email,
        adminName,
        adminEmail,
        adminPassword,
      ].every(Boolean)
    )
      return res.status(400).send({
        success: false,
        message:
          "Hospital location, contact and administrator details are required",
      });
    const slug = String(name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    if (await hospitalModel.findOne({ $or: [{ name: name.trim() }, { slug }] }))
      return res
        .status(409)
        .send({ success: false, message: "Hospital already exists" });
    if (await userModel.findOne({ email: adminEmail.toLowerCase().trim() }))
      return res.status(409).send({
        success: false,
        message: "Hospital admin email already exists",
      });
    const hospital = await hospitalModel.create({
      name: name.trim(),
      slug,
      logo: logo || "https://placehold.co/200x200/png?text=Hospital",
      coverImage:
        coverImage || logo || "https://placehold.co/1200x400/png?text=Hospital",
      about: `Welcome to ${name.trim()}.`,
      location: {
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        mapsUrl: String(mapsUrl || "").trim(),
      },
      contact: {
        emergency: phone.trim(),
        reception: phone.trim(),
        email: email.trim(),
        website: String(website || "").trim(),
      },
      departments: Array.isArray(departments) ? departments : [],
      services: Array.isArray(services) ? services : [],
    });
    const admin = await userModel.create({
      name: adminName.trim(),
      email: adminEmail.toLowerCase().trim(),
      password: await bcrypt.hash(adminPassword, 10),
      isAdmin: true,
      role: "Hospital Admin",
      hospitalId: hospital._id,
      phone: phone.trim(),
      isActive: true,
    });
    res.status(201).send({
      success: true,
      message: "Hospital and Hospital Admin created",
      hospital,
      admin: clean(admin),
    });
  } catch (error) {
    res.status(400).send({
      success: false,
      message: error.message || "Unable to create hospital",
    });
  }
};

export const updateHospital = async (req, res) => {
  try {
    if (!isSuper(req))
      return res.status(403).send({
        success: false,
        message: "Only Super Admin can edit hospitals",
      });
    const hospital = await hospitalModel.findById(req.params.id);
    if (!hospital)
      return res
        .status(404)
        .send({ success: false, message: "Hospital not found" });
    const {
      name,
      address,
      city,
      state,
      pincode,
      mapsUrl,
      phone,
      email,
      website,
      logo,
      coverImage,
      about,
      departments,
      services,
      subscriptionPlan,
      subscriptionStatus,
    } = req.body || {};
    if (
      !name?.trim() ||
      !address?.trim() ||
      !city?.trim() ||
      !state?.trim() ||
      !pincode?.trim() ||
      !phone?.trim() ||
      !email?.trim()
    ) {
      return res.status(400).send({
        success: false,
        message:
          "Hospital name, complete location and contact details are required",
      });
    }
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const duplicate = await hospitalModel.findOne({
      $or: [{ name: name.trim() }, { slug }],
      _id: { $ne: hospital._id },
    });
    if (duplicate)
      return res.status(409).send({
        success: false,
        message: "Another hospital already uses this name",
      });
    hospital.name = name.trim();
    hospital.slug = slug;
    hospital.logo = logo?.trim() || hospital.logo;
    hospital.coverImage = coverImage?.trim() || hospital.coverImage;
    hospital.about =
      about?.trim() || hospital.about || `Welcome to ${hospital.name}.`;
    hospital.location = {
      ...hospital.location?.toObject?.(),
      address: address.trim(),
      city: city.trim(),
      state: state.trim(),
      pincode: pincode.trim(),
      mapsUrl: String(mapsUrl || "").trim(),
    };
    hospital.contact = {
      ...hospital.contact?.toObject?.(),
      emergency: phone.trim(),
      reception: phone.trim(),
      email: email.trim().toLowerCase(),
      website: String(website || "").trim(),
    };
    if (Array.isArray(departments)) hospital.departments = departments;
    if (Array.isArray(services)) hospital.services = services;
    if (subscriptionPlan) hospital.subscriptionPlan = subscriptionPlan;
    if (subscriptionStatus) hospital.subscriptionStatus = subscriptionStatus;
    await hospital.save();
    res.send({
      success: true,
      message: "Hospital updated successfully",
      hospital,
    });
  } catch (error) {
    res.status(400).send({
      success: false,
      message: error.message || "Unable to update hospital",
    });
  }
};

export const setHospitalActive = async (req, res) => {
  if (!isSuper(req))
    return res.status(403).send({
      success: false,
      message: "Only Super Admin can change hospital status",
    });
  const hospital = await hospitalModel.findByIdAndUpdate(
    req.params.id,
    { isActive: Boolean(req.body.isActive) },
    { new: true },
  );
  if (!hospital)
    return res
      .status(404)
      .send({ success: false, message: "Hospital not found" });
  res.send({
    success: true,
    message: `Hospital ${hospital.isActive ? "activated" : "suspended"}`,
    hospital,
  });
};

export const resetHospitalAdminPassword = async (req, res) => {
  if (!isSuper(req))
    return res.status(403).send({
      success: false,
      message: "Only Super Admin can reset passwords",
    });
  const admin = await userModel.findOne({
    hospitalId: req.params.id,
    isAdmin: true,
    role: "Hospital Admin",
  });
  if (!admin)
    return res
      .status(404)
      .send({ success: false, message: "Hospital Admin not found" });
  if (!req.body.password)
    return res
      .status(400)
      .send({ success: false, message: "New password is required" });
  admin.password = await bcrypt.hash(req.body.password, 10);
  await admin.save();
  res.send({ success: true, message: "Hospital Admin password reset" });
};

export const deleteHospital = async (req, res) => {
  try {
    if (!isSuper(req))
      return res.status(403).send({
        success: false,
        message: "Only Super Admin can delete hospitals",
      });
    const hospital = await hospitalModel.findById(req.params.id);
    if (!hospital)
      return res
        .status(404)
        .send({ success: false, message: "Hospital not found" });
    const [doctorCount, patientCount, appointmentCount] = await Promise.all([
      doctorModel.countDocuments({ hospitalId: hospital._id }),
      userModel.countDocuments({
        hospitalId: hospital._id,
        isAdmin: { $ne: true },
      }),
      appointmentModel.countDocuments({ hospitalId: hospital._id }),
    ]);
    if (doctorCount || patientCount || appointmentCount) {
      return res.status(409).send({
        success: false,
        message:
          "Hospital cannot be deleted while doctors, patients, or appointments are linked to it. Suspend it instead.",
      });
    }
    await userModel.deleteMany({
      hospitalId: hospital._id,
      isAdmin: true,
      role: "Hospital Admin",
    });
    await hospital.deleteOne();
    res.send({ success: true, message: "Hospital deleted successfully" });
  } catch (error) {
    res
      .status(500)
      .send({ success: false, message: "Unable to delete hospital" });
  }
};
