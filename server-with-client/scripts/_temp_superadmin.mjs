import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import userModel from "../models/userModel.js";

const email = "super@healpoint.demo";
const password = "Super@12345";

await mongoose.connect(`${process.env.MONGO_LOCAL_URI}/doctorapp`);
const hash = await bcrypt.hash(password, 10);
const doc = await userModel.findOneAndUpdate(
  { email },
  {
    name: "HealPoint Super Admin",
    email,
    password: hash,
    isAdmin: true,
    role: "Super Admin",
    isActive: true,
  },
  { upsert: true, new: true, setDefaultsOnInsert: true }
);
console.log("Super admin ready:", doc.email);
await mongoose.disconnect();
process.exit(0);
