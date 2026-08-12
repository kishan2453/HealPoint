import express from "express";
import dotenv from "dotenv";
import "colors";
import morgan from "morgan";
import cors from "cors";
import path from "path";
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
import hospitalAdminDoctorRoutes from "./routes/hospitalAdminDoctorRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";
import { deliverDueAppointmentReminders } from "./utils/appointmentReminders.js";

//conig env var
dotenv.config();


//database
connectDB();

//rest object
const app = express();

//middlewares
app.use(express.json({ limit: "8mb" }));

// CORS — secure allowlist.
// Local dev origins always work so your PC flow is untouched. Add every
// production frontend origin (e.g. your Vercel domains) to CLIENT_ORIGINS on
// the deployed backend as a comma-separated list. OPTIONS/preflight is handled
// by the cors middleware automatically. Unknown origins are rejected instead of
// using an unsafe wildcard.
const devOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
  "http://localhost:5176",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
  "http://127.0.0.1:5175",
  "http://127.0.0.1:5176",
];
const configuredOrigins = (process.env.CLIENT_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = new Set([...devOrigins, ...configuredOrigins]);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / server-to-server calls (no Origin header) and any
      // explicitly allowed origin. Reject everything else.
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Origin",
      "X-Requested-With",
      "Accept",
    ],
    credentials: true,
  })
);
app.use(morgan("dev"));

// Serve uploaded files (doctor documents + Super Admin guide video) by URL.
app.use("/uploads", express.static(path.resolve("uploads")));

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
app.use("/api/v1/hospital-admin/doctors", hospitalAdminDoctorRoutes);
app.use("/api/v1/settings", settingsRoutes);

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

// Runs in the backend process; no client-side timers or dummy reminders.
setInterval(() => deliverDueAppointmentReminders().catch((error) => console.error("Reminder worker:", error.message)), 60 * 1000);
