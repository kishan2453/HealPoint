import mongoose from "mongoose";
import hospitalModel from "../models/hospitalModel.js";
import doctorModel from "../models/doctorModel.js";
import reviewModel from "../models/reviewModel.js";
import { defaultHospitals } from "../utils/defaultHospitals.js";

export const ensureDefaultHospitals = async () => {
  await Promise.all(
    defaultHospitals.map((hospital) =>
      hospitalModel.updateOne(
        { slug: hospital.slug },
        { $setOnInsert: hospital },
        { upsert: true, runValidators: true }
      )
    )
  );

  const hospitals = await hospitalModel.find({ isActive: true }).sort({ name: 1 });
  const doctorsWithoutHospital = await doctorModel.find({
    $or: [{ hospitalId: { $exists: false } }, { hospitalId: null }],
  });

  if (doctorsWithoutHospital.length && hospitals.length) {
    await Promise.all(
      doctorsWithoutHospital.map((doctor, index) => {
        const explicitHospitalText = [doctor.hospitalName, doctor.clinicInfo?.name]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        const hasSpecificNonDefaultHospital =
          explicitHospitalText && !explicitHospitalText.includes("anand hospital");
        const matchedHospital = hasSpecificNonDefaultHospital
          ? hospitals.find((hospital) => explicitHospitalText.includes(hospital.name.toLowerCase()))
          : null;
        const assignedHospital = matchedHospital || hospitals[index % hospitals.length];

        return doctorModel.findByIdAndUpdate(doctor._id, {
          $set: {
            hospitalId: assignedHospital._id,
            hospitalName: assignedHospital.name,
          },
        });
      })
    );
  }

  return hospitalModel.find({ isActive: true }).sort({ name: 1 });
};

const enrichHospitals = async (hospitals) => {
  const doctors = await doctorModel
    .find({ hospitalId: { $in: hospitals.map((hospital) => hospital._id) } })
    .select("name speciality department image rating reviewCount hospitalId available fees");

  return hospitals.map((hospital) => {
    const hospitalDoctors = doctors.filter(
      (doctor) => String(doctor.hospitalId) === String(hospital._id)
    );
    const departments = [
      ...new Set([
        ...hospital.departments,
        ...hospitalDoctors.map((doctor) => doctor.speciality || doctor.department).filter(Boolean),
      ]),
    ];

    return {
      ...hospital.toObject(),
      doctors: hospitalDoctors,
      doctorCount: hospitalDoctors.length,
      availableDoctorCount: hospitalDoctors.filter((doctor) => doctor.available).length,
      departments,
      consultationFee:
        Math.round(
          hospitalDoctors.reduce((total, doctor) => total + Number(doctor.fees || 0), 0) /
            Math.max(hospitalDoctors.length, 1)
        ) || 0,
      emergencyFacility: hospital.emergencyFacility ?? hospital.facilitiesInfo?.ambulance ?? true,
      icu: hospital.facilitiesInfo?.icu ?? true,
      beds: hospital.beds || 0,
      icuBeds: hospital.icuBeds || 0,
      specializations: [...new Set(hospitalDoctors.map((doctor) => doctor.speciality).filter(Boolean))],
    };
  });
};

const distanceKm = (from, to) => {
  if (!from?.lat || !from?.lng || !to?.lat || !to?.lng) return null;
  const radius = 6371;
  const dLat = ((to.lat - from.lat) * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const lat1 = (from.lat * Math.PI) / 180;
  const lat2 = (to.lat * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLng / 2) * Math.sin(dLng / 2) * Math.cos(lat1) * Math.cos(lat2);
  return Number((radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
};

export const getAllHospitals = async (req, res) => {
  try {
    const hospitals = await ensureDefaultHospitals();
    const enrichedHospitals = await enrichHospitals(hospitals);

    res.status(200).send({
      success: true,
      message: "All Hospitals List",
      totalCount: enrichedHospitals.length,
      hospitals: enrichedHospitals,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error in get all hospitals API", error });
  }
};

export const getHospitalDetails = async (req, res) => {
  try {
    await ensureDefaultHospitals();
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id };
    const hospital = await hospitalModel.findOne(query);
    if (!hospital) {
      return res.status(404).send({ success: false, message: "Hospital not found" });
    }

    const [enrichedHospital] = await enrichHospitals([hospital]);
    const reviews = await reviewModel
      .find({ isApproved: true, isHidden: false })
      .populate("doctorId", "name hospitalId")
      .sort({ createdAt: -1 })
      .limit(40);

    const hospitalReviews = reviews.filter(
      (review) => String(review.doctorId?.hospitalId) === String(hospital._id)
    );

    res.status(200).send({
      success: true,
      message: "Hospital Details Fetched Successfully",
      hospital: {
        ...enrichedHospital,
        reviews: hospitalReviews,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error in get hospital details API", error });
  }
};

export const compareHospitals = async (req, res) => {
  try {
    await ensureDefaultHospitals();
    const ids = String(req.query.ids || req.query.hospitals || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const query = ids.length
      ? {
          $or: [
            { slug: { $in: ids } },
            {
              _id: {
                $in: ids.filter((id) => mongoose.Types.ObjectId.isValid(id)),
              },
            },
          ],
          isActive: true,
        }
      : { isActive: true };

    const hospitals = await hospitalModel.find(query).limit(6).sort({ rating: -1 });
    const enrichedHospitals = await enrichHospitals(hospitals);
    const origin =
      req.query.lat && req.query.lng
        ? { lat: Number(req.query.lat), lng: Number(req.query.lng) }
        : null;

    res.status(200).send({
      success: true,
      message: "Hospital comparison fetched successfully",
      hospitals: enrichedHospitals.map((hospital) => ({
        ...hospital,
        distance:
          origin && hospital.location
            ? distanceKm(origin, hospital.location)
            : hospital.location?.address || "Distance unavailable",
      })),
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error in hospital compare API", error });
  }
};
