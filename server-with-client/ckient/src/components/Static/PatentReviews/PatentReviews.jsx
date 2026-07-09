import React, { useEffect, useMemo, useState } from "react";
import "./PatentReviews.css";
import { useDispatch, useSelector } from "react-redux";
import { getPublicReviews, submitReview } from "../../../redux/actions/authActions";
import { getAllDoctors } from "../../../redux/actions/doctorActions";
import toast from "../../../utils/notify";
import { imageSrc } from "../../../utils/imageSrc";
import {
  FaChartLine,
  FaClock,
  FaFilter,
  FaShieldAlt,
  FaStar,
  FaUserCircle,
  FaUserMd,
} from "react-icons/fa";

const fallbackReviews = [
  {
    _id: "demo-1",
    name: "Mira Patel",
    doctorName: "Dr. Aisha Mehta",
    rating: 5,
    title: "Simple and reassuring appointment flow",
    comment: "I could compare doctors, choose a time, and book without calling the reception desk. The whole experience felt calm and premium.",
    createdAt: new Date().toISOString(),
  },
  {
    _id: "demo-2",
    name: "Arjun Shah",
    doctorName: "Dr. Rohan Shah",
    rating: 5,
    title: "Clear doctor details before booking",
    comment: "The profile, fee, availability, and appointment details were easy to understand. It helped me choose the right specialist quickly.",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    _id: "demo-3",
    name: "Neha Rao",
    doctorName: "Dr. Nisha Rao",
    rating: 4,
    title: "Smooth follow-up scheduling",
    comment: "I booked a follow-up consultation in minutes. The interface is clean and the appointment information is very visible.",
    createdAt: new Date(Date.now() - 172800000).toISOString(),
  },
];

const ratingFilters = ["All", "5", "4", "3", "2", "1"];

const PatentReviews = () => {
  const dispatch = useDispatch();
  const { reviews, user, loading } = useSelector((state) => state.auth);
  const { doctors } = useSelector((state) => state.doctor);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [title, setTitle] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [ratingFilter, setRatingFilter] = useState("All");

  useEffect(() => {
    dispatch(getPublicReviews());
    dispatch(getAllDoctors());
  }, [dispatch]);

  useEffect(() => {
    if (!doctorId && doctors?.length) {
      setDoctorId(doctors[0]._id);
    }
  }, [doctorId, doctors]);

  const normalizedReviews = useMemo(() => {
    const source = reviews?.length ? reviews : fallbackReviews;
    return [...source]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .map((review) => ({
        id: review._id,
        name: review.name || review.patientId?.name || "Patient",
        doctorName: review.doctorName || review.doctorId?.name || "Anand Hospital doctor",
        rating: Number(review.rating || 5),
        title: review.title || "Trusted care",
        comment: review.comment || "A clean and helpful appointment experience.",
        createdAt: review.createdAt || new Date().toISOString(),
        avatar: imageSrc(
          review.avatar,
          `https://ui-avatars.com/api/?background=DBEAFE&color=2563EB&name=${encodeURIComponent(review.name || "Patient")}`
        ),
        isDemo: String(review._id || "").startsWith("demo-"),
      }));
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    if (ratingFilter === "All") return normalizedReviews;
    return normalizedReviews.filter((review) => review.rating === Number(ratingFilter));
  }, [normalizedReviews, ratingFilter]);

  const averageRating = useMemo(() => {
    if (!normalizedReviews.length) return "0.0";
    const total = normalizedReviews.reduce((sum, review) => sum + review.rating, 0);
    return (total / normalizedReviews.length).toFixed(1);
  }, [normalizedReviews]);

  const handleSubmitReview = async (event) => {
    event.preventDefault();
    if (!user?._id) {
      return toast.error("Please login to submit a review");
    }
    if (!doctorId || !comment.trim() || !title.trim()) {
      return toast.error("Please choose a doctor and add review details");
    }
    try {
      await dispatch(
        submitReview({
          doctorId,
          name: user.name,
          email: user.email,
          rating,
          title: title.trim(),
          comment: comment.trim(),
        })
      ).unwrap();
      toast.success("Review submitted for admin approval");
      setTitle("");
      setComment("");
      setRating(5);
    } catch (error) {
      toast.error(error);
    }
  };

  return (
    <main className="reviews-page">
      <section className="reviews-hero">
        <div>
          <span className="reviews-eyebrow"><FaShieldAlt /> Patient confidence</span>
          <h1>Real appointment experiences from Anand Hospital patients.</h1>
          <p>
            Browse patient feedback, doctor-specific reviews, ratings, and care
            experience signals before booking your consultation.
          </p>
        </div>
        <aside className="rating-summary-card">
          <span>Average rating</span>
          <strong>{averageRating}</strong>
          <div className="review-stars-row" aria-label={`${averageRating} average rating`}>
            {Array.from({ length: 5 }).map((_, index) => (
              <FaStar className={index < Math.round(Number(averageRating)) ? "filled" : ""} key={index} />
            ))}
          </div>
          <p>Based on {normalizedReviews.length} visible reviews</p>
        </aside>
      </section>

      <section className="review-stats-grid">
        <article>
          <FaUserMd />
          <strong>{doctors?.length || "40+"}</strong>
          <span>Doctors available</span>
        </article>
        <article>
          <FaChartLine />
          <strong>{normalizedReviews.length}</strong>
          <span>Patient reviews</span>
        </article>
        <article>
          <FaClock />
          <strong>24/7</strong>
          <span>Booking access</span>
        </article>
      </section>

      <section className="reviews-toolbar">
        <div>
          <span><FaFilter /> Filter reviews</span>
          <h2>Patient stories</h2>
        </div>
        <div className="rating-filter-row">
          {ratingFilters.map((item) => (
            <button
              className={ratingFilter === item ? "active" : ""}
              key={item}
              type="button"
              onClick={() => setRatingFilter(item)}
            >
              {item === "All" ? "All" : `${item} Star`}
            </button>
          ))}
        </div>
      </section>

      <section className="review-card-grid">
        {filteredReviews.map((review) => (
          <article className="review-card" key={review.id}>
            <div className="review-profile">
              <img src={review.avatar} alt={review.name} width={72} height={72} loading="lazy" decoding="async" className="hd-profile-image" />
              <div>
                <h3>{review.name}</h3>
                <p>{new Date(review.createdAt).toLocaleString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}</p>
              </div>
            </div>
            <div className="review-stars-row">
              {Array.from({ length: 5 }).map((_, index) => (
                <FaStar className={index < review.rating ? "filled" : ""} key={index} />
              ))}
            </div>
            <span className="review-doctor-name">For {review.doctorName}</span>
            <h2>{review.title}</h2>
            <p>{review.comment}</p>
            {review.isDemo && <small>Sample review shown until approved database reviews are available.</small>}
          </article>
        ))}
      </section>

      {!filteredReviews.length && (
        <div className="review-empty-state">
          No reviews match this filter yet. Try another rating or submit your experience.
        </div>
      )}

      <form className="review-submit-card" onSubmit={handleSubmitReview}>
        <div className="review-form-head">
          <span>Share your experience</span>
          <h2>Add a review for a doctor</h2>
          <p>Your review will be visible after admin approval.</p>
        </div>
        <label>
          Doctor
          <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
            <option value="">Select doctor</option>
            {(doctors || []).map((doctor) => (
              <option value={doctor._id} key={doctor._id}>
                {doctor.name} - {doctor.speciality}
              </option>
            ))}
          </select>
        </label>
        <label>
          Rating
          <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
            {[5, 4, 3, 2, 1].map((value) => (
              <option value={value} key={value}>{value} Stars</option>
            ))}
          </select>
        </label>
        <label>
          Title
          <input
            placeholder="Example: Smooth appointment booking"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label>
          Review message
          <textarea
            placeholder="Write your review"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </label>
        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? "Submitting..." : "Submit Review"}
        </button>
      </form>
    </main>
  );
};

export default PatentReviews;
