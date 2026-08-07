import webmessageModel from "../models/webMessage.js";
import { createNotification } from "../utils/createNotification.js";

//create message
export const createMessage = async (req, res) => {
  try {
    const { name, contact, email, phone, subject, message } = req.body;
    const resolvedContact = contact || email || phone;
    if (!name || !resolvedContact || !message) {
      return res.status(402).send({
        success: false,
        message: "Please provide name, email/phone, and message",
      });
    }
    const webMessage = new webmessageModel({
      name,
      contact: resolvedContact,
      email: email || (resolvedContact.includes("@") ? resolvedContact : ""),
      phone: phone || (!resolvedContact.includes("@") ? resolvedContact : ""),
      subject: subject || "General inquiry",
      message,
      userId: req.user?.id,
    });
    const saved = await webMessage.save();
    await createNotification({
      type: "message_received",
      title: "New message received",
      message: `${saved.name} sent a new message: ${saved.subject}`,
      priority: "normal",
      link: "/messages",
      actorName: saved.name,
      refModel: "webmessage",
      refId: saved._id,
    });
    res.status(201).send({
      success: true,
      message: "Your Message Sent Successfully",
      webMessage: saved,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Errro In Web Messsage Api",
      error,
    });
  }
};

//getALL message
export const getAllMessages = async (req, res) => {
  try {
    const { search = "", status = "all" } = req.query;
    const query = {};
    if (status === "read") query.isRead = true;
    if (status === "unread") query.isRead = false;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { subject: { $regex: search, $options: "i" } },
        { message: { $regex: search, $options: "i" } },
      ];
    }
    const webMessages = await webmessageModel.find(query).sort({ createdAt: -1 });
    res.status(201).send({
      success: true,
      message: "all web messages",
      totalCount: webMessages.length,
      webMessages,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Errro In get all Web Messsage Api",
      error,
    });
  }
};

//get patient messages
export const getMyWebMessages = async (req, res) => {
  try {
    const webMessages = await webmessageModel
      .find({ userId: req.user.id })
      .sort({ createdAt: -1 });

    res.status(200).send({
      success: true,
      message: "Patient web messages",
      totalCount: webMessages.length,
      webMessages,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error in get patient web messages API",
      error,
    });
  }
};

//mark read/unread
export const updateMessageReadStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isRead } = req.body;
    const webMessage = await webmessageModel.findByIdAndUpdate(
      id,
      { $set: { isRead: Boolean(isRead) } },
      { new: true }
    );
    if (!webMessage) {
      return res.status(404).send({ success: false, message: "Message not found" });
    }
    res.status(200).send({
      success: true,
      message: "Message status updated",
      webMessage,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error in update message status API",
      error,
    });
  }
};

//save admin reply
export const replyWebMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { adminReply } = req.body;
    if (!adminReply?.trim()) {
      return res.status(400).send({
        success: false,
        message: "Please provide reply message",
      });
    }

    const webMessage = await webmessageModel.findByIdAndUpdate(
      id,
      {
        $set: {
          adminReply: adminReply.trim(),
          repliedAt: new Date(),
          repliedBy: req.user.id,
          isRead: true,
        },
      },
      { new: true }
    );

    if (!webMessage) {
      return res.status(404).send({ success: false, message: "Message not found" });
    }

    res.status(200).send({
      success: true,
      message: "Reply saved",
      webMessage,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error in reply web message API",
      error,
    });
  }
};

//delete  message
export const deleteWebMessage = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(404).send({
        success: false,
        message: "Please Provide message id",
      });
    }
    //find mesage
    const webMessage = await webmessageModel.findByIdAndDelete(id);

    res.status(201).send({
      success: true,
      message: "Message has been deleted",
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Errro In delete Web Messsage Api",
      error,
    });
  }
};

//delete patient own message
export const deleteMyWebMessage = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(404).send({
        success: false,
        message: "Please Provide message id",
      });
    }

    const webMessage = await webmessageModel.findOneAndDelete({
      _id: id,
      userId: req.user.id,
    });

    if (!webMessage) {
      return res.status(404).send({
        success: false,
        message: "Message not found",
      });
    }

    res.status(200).send({
      success: true,
      message: "Message has been deleted",
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error in delete patient web message API",
      error,
    });
  }
};
