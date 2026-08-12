import mongoose from "mongoose";
import "colors";

const connectDB = async () => {
  mongoose.connection.on("connected", () => {
    console.log("Mongodb Database Connected".bgMagenta.white);
  });
  // MONGO_URI takes precedence when a deployed backend points at MongoDB Atlas.
  // Falls back to the local URI + database name used in development.
  const uri =
    process.env.MONGO_URI || `${process.env.MONGO_LOCAL_URI}/doctorapp`;
  await mongoose.connect(uri);
};

export default connectDB;
