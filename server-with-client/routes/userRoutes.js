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
  updateAdmin,
  updateAdminProfile,
  updateAdminSettings,
  updatePassword,
  updateUser,
  userLogin,
  userLogout,
  userRegister,
  forgotPassword,
  resetAdminPasswordWithOTP,
  verifyOTP,
  resetPassword,
  sendAdminPasswordOTP,
  verifyAdminPasswordOTP
} from "../controllers/userController.js";
import { isAdmin, userAuth } from "../middlewares/authMiddlewares.js";
import upload from "../middlewares/multer.js";

const router = express();

//REGISTER || POST
router.post("/register", userRegister);

//LOGIN || POST
router.post("/login", userLogin);

//FORGOT PASSWORD || POST
router.post("/forgot-password", forgotPassword);

//VERIFY OTP || POST
router.post("/verify-otp", verifyOTP);

//RESET PASSWORD || POST
router.post("/reset-password", resetPassword);

//ADMIN FORGOT PASSWORD WITH MOBILE OTP || POST
router.post("/admin/forgot-password/send-otp", sendAdminPasswordOTP);
router.post("/admin/forgot-password/verify-otp", verifyAdminPasswordOTP);
router.post("/admin/forgot-password/reset", resetAdminPasswordWithOTP);

//LOGOUT || POST
router.post("/logout", userAuth, userLogout);

//UPDATE PROFILE || PATCH
router.patch("/update/:id", userAuth, upload.single("image"), updateUser);

//UPDATE PASSWORD || PATCH
router.patch("/update-password/:id", userAuth, updatePassword);

//GET ALL USERS || GET
router.get("/get-all", userAuth, isAdmin, getAllUsers);

//GET ALL STATS || GET
router.get("/get-stats", userAuth, isAdmin, getStats);

//GET ADMIN ANALYTICS || GET
router.get("/analytics", userAuth, isAdmin, getAnalytics);

//GET  USERS DETAILS  || GET
router.get("/get-user/:id", userAuth, isAdmin, getUserDetails);

//GET LOGIN  USERS DETAILS  || GET
router.get("/get-login-user/:id", userAuth, getLoginUser);

//ADMIN ACCOUNT WORKSPACE
router.get("/admin/profile", userAuth, isAdmin, getAdminProfile);
router.patch("/admin/profile", userAuth, isAdmin, upload.single("image"), updateAdminProfile);
router.patch("/admin/settings", userAuth, isAdmin, updateAdminSettings);
router.patch("/admin/change-password", userAuth, isAdmin, adminChangePassword);
router.get("/admin/admins", userAuth, isAdmin, listAdmins);
router.post("/admin/admins", userAuth, isAdmin, createAdmin);
router.patch("/admin/admins/:id", userAuth, isAdmin, updateAdmin);
router.delete("/admin/admins/:id", userAuth, isAdmin, deleteAdmin);

export default router;
