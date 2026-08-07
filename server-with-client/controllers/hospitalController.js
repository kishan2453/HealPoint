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
    };
  });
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
