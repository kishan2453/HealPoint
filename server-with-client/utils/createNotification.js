import notificationModel from "../models/notificationModel.js";
import userModel from "../models/userModel.js";

export const createNotification = async ({
  type,
  title,
  message,
  priority = "normal",
  link = "",
  actorName = "",
  recipientId,
  recipientIds = [],
  recipientRole,
  hospitalId,
  refModel = "",
  refId,
}) => {
  try {
    const resolvedRecipientIds = [
      ...(recipientId ? [recipientId] : []),
      ...recipientIds,
    ].filter(Boolean);

    if (hospitalId) {
      const hospitalAdmins = await userModel
        .find({ hospitalId, isAdmin: true, role: "Hospital Admin" })
        .select("_id")
        .lean();
      resolvedRecipientIds.push(...hospitalAdmins.map((admin) => admin._id));
    }

    const uniqueRecipientIds = [...new Map(
      resolvedRecipientIds.map((id) => [String(id), id])
    ).values()];

    // Never create unowned notifications. An unowned notification cannot be
    // safely delivered without risking cross-portal data leakage.
    if (!uniqueRecipientIds.length) return null;

    const documents = uniqueRecipientIds.map((recipient) => ({
      type,
      title,
      message,
      priority,
      link,
      actorName,
      recipientId: recipient,
      recipientRole,
      refModel,
      refId,
    }));
    const created = await notificationModel.insertMany(documents);
    return created[0] || null;
  } catch (error) {
    console.log("Notification create failed:", error.message);
    return null;
  }
};
