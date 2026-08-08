import express from "express";
import dotenv from "dotenv";
import "colors";
import morgan from "morgan";
import cors from "cors";
import testRoutes from "./routes/testRoutes.js";
import connectDB from "./config/db.js";
import userRoutes from "./routes/userRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import webMessageRoutes from "./routes/webMessageRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import galleryRoutes from "./routes/galleryRoutes.js";
import hospitalRoutes from "./routes/hospitalRoutes.js";
import hospitalAdminRoutes from "./routes/hospitalAdminRoutes.js";

//conig env var
dotenv.config();

//database
connectDB();

//rest object
const app = express();

//middlewares
app.use(express.json({ limit: "8mb" }));
app.use(cors());
app.use(morgan("dev"));

//routes
app.use("/api/v1/test", testRoutes);
app.use("/api/v1/user", userRoutes);
app.use("/api/v1/doctor", doctorRoutes);
app.use("/api/v1/appointment", appointmentRoutes);
app.use("/api/v1/webmessage", webMessageRoutes);
app.use("/api/v1/review", reviewRoutes);
app.use("/api/v1/notification", notificationRoutes);
app.use("/api/v1/gallery", galleryRoutes);
app.use("/api/v1/hospital", hospitalRoutes);
app.use("/api/v1/hospital-admin", hospitalAdminRoutes);

app.get("/", (req, res) => {
  res.send("<h1> Node Server Running </h1>");
});

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  res.status(err.status || err.statusCode || 400).send({
    success: false,
    message: err.message || "Request failed",
  });
});

//port
const PORT = process.env.PORT || 8080;

//run server
app.listen(PORT, () => {
  console.log(
    `Node Server Ruuning in ${process.env.NODE_ENV} Mode On Port ${PORT}`.bgCyan
      .white
  );
});
