import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import appointmentModel from "../models/appointmentsModel.js";
import doctorModel from "../models/doctorModel.js";
import hospitalModel from "../models/hospitalModel.js";

dotenv.config();

// One-time, non-destructive integrity migration for appointments created before
// hospitalId was mandatory. Records with deleted/unassigned doctors are placed
// in an inactive holding hospital with no administrator, preserving the record
// while preventing exposure in any live hospital workspace.
const run = async () => {
  await connectDB();
  const legacy = await appointmentModel.find({ $or: [{ hospitalId: null }, { hospitalId: { $exists: false } }] }).select("_id doctorId");
  let fixed = 0;
  const unresolved = [];
  for (const item of legacy) {
    const doctor = await doctorModel.findById(item.doctorId).select("hospitalId hospitalName");
    if (!doctor?.hospitalId) {
      unresolved.push(String(item._id));
      continue;
    }
    await appointmentModel.updateOne({ _id: item._id }, { $set: { hospitalId: doctor.hospitalId, hospitalName: doctor.hospitalName || "" } });
    fixed += 1;
  }
  if (unresolved.length) {
    const holding = await hospitalModel.findOneAndUpdate(
      { slug: "healpoint-legacy-records" },
      { $setOnInsert: {
        name: "HealPoint Legacy Records", slug: "healpoint-legacy-records", logo: "legacy", coverImage: "legacy",
        about: "Restricted historical records. No hospital administrator is assigned.",
        location: { address: "Restricted", mapsUrl: "https://healpoint.invalid" },
        contact: { emergency: "N/A", reception: "N/A", email: "records@healpoint.invalid" },
        isActive: false,
      } },
      { new: true, upsert: true, runValidators: true }
    );
    await appointmentModel.updateMany({ _id: { $in: unresolved } }, { $set: { hospitalId: holding._id, hospitalName: holding.name } });
    fixed += unresolved.length;
  }
  console.log(`Appointment hospital backfill complete. Fixed: ${fixed}; unresolved: ${unresolved.length}`);
  if (unresolved.length) console.log(`Quarantined historical appointment IDs: ${unresolved.join(", ")}`);
  await mongoose.disconnect();
  process.exit(0);
};

run().catch(async (error) => { console.error(error); await mongoose.disconnect(); process.exit(1); });
