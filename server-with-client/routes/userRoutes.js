import express from "express";
import {
  adminChangePassword,
  createAdmin,
  deleteAdmin,
  getAdminProfile,
  getAllUsers,
  getAnalytics,
  getLoginUser,
  getStats,
  getUserDetails,
  listAdmins,
  resetHospitalAdminPasswordById,
  updateHospitalAdminStatus,
  updateAdmin,
  updateAdminProfile,
  updateAdminSettings,
  updatePassword,
  updateUser,
  userLogin,
  userLogout,
  userRegister,
  googleLogin,
  forgotPassword,
  resetAdminPasswordWithOTP,
  verifyOTP,
  resetPassword,
  sendAdminPasswordOTP,
  verifyAdminPasswordOTP,
  getFavorites,
  addFavorite,
  removeFavorite,
} from "../controllers/userController.js";
import { isAdmin, isSuperAdmin, userAuth } from "../middlewares/authMiddlewares.js";
import upload from "../middlewares/multer.js";
import { authRateLimit, writeRateLimit } from "../middlewares/security.js";

const router = express();

//REGISTER || POST
router.post("/register", authRateLimit, userRegister);

//LOGIN || POST
router.post("/login", authRateLimit, userLogin);

//GOOGLE OAUTH LOGIN (PATIENT PORTAL) || POST
router.post("/google/login", authRateLimit, googleLogin);

//FORGOT PASSWORD || POST
router.post("/forgot-password", authRateLimit, forgotPassword);

//VERIFY OTP || POST
router.post("/verify-otp", authRateLimit, verifyOTP);

//RESET PASSWORD || POST
router.post("/reset-password", authRateLimit, resetPassword);

//ADMIN FORGOT PASSWORD WITH MOBILE OTP || POST
router.post("/admin/forgot-password/send-otp", authRateLimit, sendAdminPasswordOTP);
router.post("/admin/forgot-password/verify-otp", authRateLimit, verifyAdminPasswordOTP);
router.post("/admin/forgot-password/reset", authRateLimit, resetAdminPasswordWithOTP);

//LOGOUT || POST
router.post("/logout", userAuth, userLogout);

//UPDATE PROFILE || PATCH
router.patch("/update/:id", userAuth, writeRateLimit, upload.single("image"), updateUser);

//UPDATE PASSWORD || PATCH
router.patch("/update-password/:id", userAuth, writeRateLimit, updatePassword);

//GET ALL USERS || GET
router.get("/get-all", userAuth, isAdmin, isSuperAdmin, getAllUsers);

//GET ALL STATS || GET
router.get("/get-stats", userAuth, isAdmin, isSuperAdmin, getStats);

//GET ADMIN ANALYTICS || GET
router.get("/analytics", userAuth, isAdmin, isSuperAdmin, getAnalytics);

//GET  USERS DETAILS  || GET
router.get("/get-user/:id", userAuth, isAdmin, isSuperAdmin, getUserDetails);

//GET LOGIN  USERS DETAILS  || GET
router.get("/get-login-user/:id", userAuth, getLoginUser);

//ADMIN ACCOUNT WORKSPACE
router.get("/admin/profile", userAuth, isAdmin, isSuperAdmin, getAdminProfile);
router.patch("/admin/profile", userAuth, isAdmin, isSuperAdmin, upload.single("image"), updateAdminProfile);
router.patch("/admin/settings", userAuth, isAdmin, isSuperAdmin, updateAdminSettings);
router.patch("/admin/change-password", userAuth, isAdmin, isSuperAdmin, adminChangePassword);
router.get("/admin/admins", userAuth, isAdmin, isSuperAdmin, listAdmins);
router.post("/admin/admins", userAuth, isAdmin, isSuperAdmin, createAdmin);
router.patch("/admin/admins/:id", userAuth, isAdmin, isSuperAdmin, updateAdmin);
router.patch("/admin/admins/:id/status", userAuth, isAdmin, isSuperAdmin, updateHospitalAdminStatus);
router.patch("/admin/admins/:id/reset-password", userAuth, isAdmin, isSuperAdmin, resetHospitalAdminPasswordById);
router.delete("/admin/admins/:id", userAuth, isAdmin, isSuperAdmin, deleteAdmin);

//FAVORITE DOCTORS (user-scoped) -------------------------------------------
router.get("/favorites", userAuth, getFavorites);
router.post("/favorites/:doctorId", userAuth, writeRateLimit, addFavorite);
router.delete("/favorites/:doctorId", userAuth, writeRateLimit, removeFavorite);

export default router;
