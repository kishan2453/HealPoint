import notificationModel from "../models/notificationModel.js";

export const getNotifications = async (req, res) => {
  try {
    const { status = "all", type = "all", limit = 50 } = req.query;
    const query = {};
    // Notifications are always account-scoped. Legacy unowned records are
    // intentionally excluded because they cannot be safely attributed.
    query.recipientId = req.user?.id;

    if (status === "read") query.isRead = true;
    if (status === "unread") query.isRead = false;
    if (type !== "all") query.type = type;

    const notifications = await notificationModel
      .find(query)
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 50, 100));
    const unreadCount = await notificationModel.countDocuments({ ...query, isRead: false });

    res.status(200).send({
      success: true,
      message: "Notifications fetched successfully",
      notifications,
      unreadCount,
      totalCount: notifications.length,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error in notifications API",
      error,
    });
  }
};

export const updateNotificationReadStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isRead } = req.body;

    const notification = await notificationModel.findOneAndUpdate(
      { _id: id, recipientId: req.user?.id },
      { $set: { isRead: Boolean(isRead) } },
      { new: true }
    );

    if (!notification) {
      return res.status(404).send({
        success: false,
        message: "Notification not found",
      });
    }

    const unreadCount = await notificationModel.countDocuments({ recipientId: req.user?.id, isRead: false });
    res.status(200).send({
      success: true,
      message: "Notification updated",
      notification,
      unreadCount,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error in update notification API",
      error,
    });
  }
};

export const markAllNotificationsRead = async (req, res) => {
  try {
    const { isRead = true } = req.body;
    await notificationModel.updateMany({ recipientId: req.user?.id }, { $set: { isRead: Boolean(isRead) } });
    const unreadCount = await notificationModel.countDocuments({ recipientId: req.user?.id, isRead: false });

    res.status(200).send({
      success: true,
      message: "Notifications updated",
      unreadCount,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error in bulk notification update API",
      error,
    });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const notification = await notificationModel.findOneAndDelete({ _id: id, recipientId: req.user?.id });

    if (!notification) {
      return res.status(404).send({
        success: false,
        message: "Notification not found",
      });
    }

    const unreadCount = await notificationModel.countDocuments({ recipientId: req.user?.id, isRead: false });
    res.status(200).send({
      success: true,
      message: "Notification deleted",
      unreadCount,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error in delete notification API",
      error,
    });
  }
};
