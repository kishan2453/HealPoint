import express from "express";
import { isAdmin, userAuth } from "../middlewares/authMiddlewares.js";
import {
  deleteNotification,
  getNotifications,
  markAllNotificationsRead,
  updateNotificationReadStatus,
} from "../controllers/notificationController.js";

const router = express.Router();

router.get("/get-all", userAuth, isAdmin, getNotifications);
router.patch("/read/:id", userAuth, isAdmin, updateNotificationReadStatus);
router.patch("/mark-all", userAuth, isAdmin, markAllNotificationsRead);
router.delete("/delete/:id", userAuth, isAdmin, deleteNotification);

export default router;
