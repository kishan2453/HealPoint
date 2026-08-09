import express from "express";
import { userAuth } from "../middlewares/authMiddlewares.js";
import {
  deleteNotification,
  getNotifications,
  markAllNotificationsRead,
  updateNotificationReadStatus,
} from "../controllers/notificationController.js";

const router = express.Router();

router.get("/get-all", userAuth, getNotifications);
router.patch("/read/:id", userAuth, updateNotificationReadStatus);
router.patch("/mark-all", userAuth, markAllNotificationsRead);
router.delete("/delete/:id", userAuth, deleteNotification);

export default router;
