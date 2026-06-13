import JWT from "jsonwebtoken";
import userModel from "../models/userModel.js";
//user auth
export const userAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    if (!token) {
      return res.status(401).send({
        success: false,
        message: "Please login to continue",
      });
    }

    const decode = JWT.verify(token, process.env.JWT_SECRET);
    req.user = decode;
    next();
  } catch (error) {
    console.log(error);
    res.status(401).send({
      success: false,
      message: "Your login session has expired. Please login again.",
    });
  }
};

//optional user auth for public forms that can also be submitted by logged-in users
export const optionalUserAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    if (token && token !== "undefined" && token !== "null") {
      req.user = JWT.verify(token, process.env.JWT_SECRET);
    }
  } catch (error) {
    req.user = null;
  }

  next();
};

//admin auth
export const isAdmin = async (req, res, next) => {
  try {
    const user = await userModel.findById(req.user.id);
    if (!user?.isAdmin) {
      return res.status(402).send({
        success: false,
        message: "Unatuhorized Access",
      });
    } else {
      next();
    }
  } catch (error) {
    console.log(error);
    res.status(402).send({
      success: false,
      message: "Error In  Admin Auth",
      error,
    });
  }
};
