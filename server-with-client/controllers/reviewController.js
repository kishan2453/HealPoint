import reviewModel from "../models/reviewModel.js";
import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";
import { createNotification } from "../utils/createNotification.js";
import mongoose from "mongoose";

const recalculateDoctorRating = async (doctorId) => {
  if (!doctorId) return;
  const approvedReviews = await reviewModel.find({
    doctorId,
    isApproved: true,
    isHidden: false,
  });
  const reviewCount = approvedReviews.length;
  const rating = reviewCount
    ? approvedReviews.reduce((total, review) => total + Number(review.rating || 0), 0) / reviewCount
    : 4.8;

  await doctorModel.findByIdAndUpdate(doctorId, {
    $set: {
      rating: Number(rating.toFixed(1)),
      reviewCount,
    },
  });
};

export const createReview = async (req, res) => {
  try {
    const { name, email, rating, title, comment, avatar, doctorId } = req.body;
    if (!doctorId || !mongoose.Types.ObjectId.isValid(doctorId)) {
      return res.status(400).send({
        success: false,
        message: "Please select a valid doctor",
      });
    }

    const patient = req.user?.id ? await userModel.findById(req.user.id).select("name email image") : null;
    const doctor = await doctorModel.findById(doctorId).select("name speciality hospitalId");
    const resolvedName = name || patient?.name;
    const resolvedEmail = email || patient?.email;
    const resolvedAvatar =
      patient?.image ||
      (typeof avatar === "string" && avatar.length < 2_500_000 ? avatar : "");

    if (!resolvedName || !rating || !comment || !doctor) {
      return res.status(400).send({
        success: false,
        message: "Please provide doctor, name, rating, and review",
      });
    }

    const numericRating = Number(rating);
    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).send({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    const review = await reviewModel.create({
      patientId: req.user?.id,
      doctorId: doctor._id,
      doctorName: doctor.name,
      name: resolvedName,
      email: resolvedEmail,
      rating: numericRating,
      title: title || `Review for ${doctor.name}`,
      comment: comment.trim(),
      avatar: resolvedAvatar,
    });

    await createNotification({
      type: "review_submitted",
      title: "New review submitted",
      message: `${review.name} submitted a ${review.rating}-star review.`,
      link: "/reviews",
      actorName: review.name,
      refModel: "review",
      refId: review._id,
      recipientId: doctor._id,
      recipientRole: "Doctor",
      hospitalId: doctor.hospitalId,
    });

    res.status(201).send({
      success: true,
      message: "Review submitted successfully. It will appear after admin approval.",
      review,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error in create review API", error });
  }
};

export const getPublicReviews = async (req, res) => {
  try {
    const reviews = await reviewModel
      .find({ isApproved: true, isHidden: false })
      .populate("doctorId", "name speciality")
      .populate("patientId", "name")
      .sort({ createdAt: -1 })
      .limit(12);
    res.status(200).send({ success: true, reviews });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error in public reviews API", error });
  }
};

export const getAllReviews = async (req, res) => {
  try {
    if (req.user?.isSuperAdmin) {
      const [totalCount, approvedCount, pendingCount, hiddenCount] = await Promise.all([
        reviewModel.countDocuments({}),
        reviewModel.countDocuments({ isApproved: true, isHidden: false }),
        reviewModel.countDocuments({ isApproved: false }),
        reviewModel.countDocuments({ isHidden: true }),
      ]);
      return res.status(200).send({
        success: true,
        message: "Review records are private to hospital administrators",
        privacyRestricted: true,
        totalCount,
        summary: { approvedCount, pendingCount, hiddenCount },
        reviews: [],
      });
    }
    const { search = "", status = "all" } = req.query;
    const hospitalDoctors = await doctorModel.find({ hospitalId: req.user?.hospitalId }).select("_id").lean();
    const query = { doctorId: { $in: hospitalDoctors.map((doctor) => doctor._id) } };
    if (status === "approved") query.isApproved = true;
    if (status === "pending") query.isApproved = false;
    if (status === "hidden") query.isHidden = true;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { doctorName: { $regex: search, $options: "i" } },
        { title: { $regex: search, $options: "i" } },
        { comment: { $regex: search, $options: "i" } },
      ];
    }
    const reviews = await reviewModel
      .find(query)
      .populate("doctorId", "name speciality")
      .populate("patientId", "name")
      .sort({ createdAt: -1 });
    res.status(200).send({ success: true, reviews, totalCount: reviews.length });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error in reviews API", error });
  }
};

export const updateReviewStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isApproved, isHidden } = req.body;
    const update = {};
    if (typeof isApproved === "boolean") update.isApproved = isApproved;
    if (typeof isHidden === "boolean") update.isHidden = isHidden;
    const reviewBeforeUpdate = await reviewModel.findById(id).populate("doctorId", "hospitalId");
    if (!reviewBeforeUpdate || String(reviewBeforeUpdate.doctorId?.hospitalId) !== String(req.user?.hospitalId)) {
      return res.status(404).send({ success: false, message: "Review not found for this hospital" });
    }
    const review = await reviewModel.findByIdAndUpdate(id, { $set: update }, { new: true });
    if (!review) return res.status(404).send({ success: false, message: "Review not found" });
    await recalculateDoctorRating(review.doctorId);
    const actionLabel = review.isHidden
      ? "hidden"
      : review.isApproved
      ? "approved"
      : "moved to pending";
    await createNotification({
      type: review.isHidden ? "review_reported" : "admin_action",
      title: review.isHidden ? "Review flagged by admin" : "Review status updated",
      message: `${review.name}'s review was ${actionLabel}.`,
      priority: review.isHidden ? "high" : "normal",
      link: "/reviews",
      actorName: "Admin",
      refModel: "review",
      refId: review._id,
    });
    res.status(200).send({ success: true, message: "Review updated", review });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error in update review API", error });
  }
};

export const deleteReview = async (req, res) => {
  try {
    const { id } = req.params;
    const reviewTarget = await reviewModel.findById(id).populate("doctorId", "hospitalId");
    if (!reviewTarget || String(reviewTarget.doctorId?.hospitalId) !== String(req.user?.hospitalId)) {
      return res.status(404).send({ success: false, message: "Review not found for this hospital" });
    }
    const review = await reviewModel.findByIdAndDelete(id);
    await recalculateDoctorRating(review?.doctorId);
    if (review) {
      await createNotification({
        type: "admin_action",
        title: "Review deleted",
        message: `Admin deleted a review from ${review.name}.`,
        priority: "normal",
        link: "/reviews",
        actorName: "Admin",
        refModel: "review",
        refId: review._id,
      });
    }
    res.status(200).send({ success: true, message: "Review deleted" });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error in delete review API", error });
  }
};
