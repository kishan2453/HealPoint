import notificationModel from "../models/notificationModel.js";

export const createNotification = async ({
  type,
  title,
  message,
  priority = "normal",
  link = "",
  actorName = "",
  refModel = "",
  refId,
}) => {
  try {
    return await notificationModel.create({
      type,
      title,
      message,
      priority,
      link,
      actorName,
      refModel,
      refId,
    });
  } catch (error) {
    console.log("Notification create failed:", error.message);
    return null;
  }
};
