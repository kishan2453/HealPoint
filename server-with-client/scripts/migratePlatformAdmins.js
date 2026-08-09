import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import userModel from "../models/userModel.js";

dotenv.config();

const run = async () => {
  await connectDB();
  const result = await userModel.updateMany(
    { isAdmin: true, role: "Administrator", hospitalId: { $exists: false } },
    { $set: { role: "Super Admin" } }
  );
  console.log(JSON.stringify({ migrated: result.modifiedCount }, null, 2));
  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error("Platform admin migration failed:", error.message);
  await mongoose.disconnect();
  process.exit(1);
});
