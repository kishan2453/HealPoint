import express from "express";
import {
  createMessage,
  deleteMyWebMessage,
  deleteWebMessage,
  getAllMessages,
  getMyWebMessages,
  replyWebMessage,
  updateMessageReadStatus,
} from "../controllers/webMessageController.js";
import { isAdmin, optionalUserAuth, userAuth } from "../middlewares/authMiddlewares.js";

const router = express.Router();

//CREATE MESSAGE || POST
router.post("/create", optionalUserAuth, createMessage);

//GET ALL MESSAGE || GET
router.get("/get-all", userAuth, isAdmin, getAllMessages);

//GET PATIENT MESSAGE REPLIES || GET
router.get("/my-messages", userAuth, getMyWebMessages);

//DELETE PATIENT OWN MESSAGE || DELETE
router.delete("/my-messages/:id", userAuth, deleteMyWebMessage);

//UPDATE READ STATUS || PATCH
router.patch("/read/:id", userAuth, isAdmin, updateMessageReadStatus);

//SAVE ADMIN REPLY || PATCH
router.patch("/reply/:id", userAuth, isAdmin, replyWebMessage);
router.patch("/replay/:id", userAuth, isAdmin, replyWebMessage);

//DELETE MSG || DELEET
router.delete("/delete/:id", userAuth, isAdmin, deleteWebMessage);

export default router;
