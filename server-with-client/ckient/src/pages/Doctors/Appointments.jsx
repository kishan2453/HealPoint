import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { getDoctorDetails } from "../../redux/actions/doctorActions";
import {
  bookAppointment,
  verifyAppointmentPayment,
} from "../../redux/actions/authActions";
import toast from "../../utils/notify";
import { reset } from "../../redux/slice/authSlice";
import {
  FaArrowRight,
  FaArrowLeft,
  FaCalendarCheck,
  FaCheck,
  FaCheckCircle,
  FaChevronLeft,
  FaChevronRight,
  FaClock,
  FaHospital,
  FaRupeeSign,
  FaShieldAlt,
  FaStar,
  FaStethoscope,
  FaUserMd,
  FaVideo,
} from "react-icons/fa";
import { getDoctorPortrait } from "../../utils/doctorPortrait";
import { imageSrc } from "../../utils/imageSrc";
import FavoriteButton from "../../components/common/FavoriteButton";
import { DoctorProfileSkeleton } from "../../components/common/Skeletons";

const generateSlots = (
  scheduleStr,
  slotDuration = 30,
  selectedDate = new Date(),
  doctor,
) => {
  if (!scheduleStr) scheduleStr = "Mon - Sat, 09:00 AM - 05:00 PM";
  const timeRegex =
    /(\d{1,2}):(\d{2})\s?(AM|PM)\s*-\s*(\d{1,2}):(\d{2})\s?(AM|PM)/i;
  const match = scheduleStr.match(timeRegex);

  if (!match) {
    return [
      "09:00 AM",
      "09:30 AM",
      "10:00 AM",
      "10:30 AM",
      "11:00 AM",
      "11:30 AM",
      "02:00 PM",
      "02:30 PM",
      "03:00 PM",
      "04:00 PM",
    ];
  }

  let startHour = parseInt(match[1], 10);
  if (match[3].toUpperCase() === "PM" && startHour !== 12) startHour += 12;
  if (match[3].toUpperCase() === "AM" && startHour === 12) startHour = 0;

  let endHour = parseInt(match[4], 10);
  if (match[6].toUpperCase() === "PM" && endHour !== 12) endHour += 12;
  if (match[6].toUpperCase() === "AM" && endHour === 12) endHour = 0;

  const startMinute = parseInt(match[2], 10);
  const endMinute = parseInt(match[5], 10);
  const slots = [];
  let currentHour = startHour;
  let currentMinute = startMinute;

  // Figure out if this date is today — if so, only future slots are allowed
  const now = new Date();
  const isToday =
    selectedDate instanceof Date &&
    selectedDate.getFullYear() === now.getFullYear() &&
    selectedDate.getMonth() === now.getMonth() &&
    selectedDate.getDate() === now.getDate();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  // Helper to check if a date matches doctor's weekly schedule
  const dayNames = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  const dayOfWeek = dayNames[selectedDate.getDay()] || "";
  const daySchedule = doctor?.weeklySchedule?.find(
    (item) => String(item.day).toLowerCase() === dayOfWeek.toLowerCase(),
  );
  const selectedDateStr = extractDate(selectedDate);
  const isLeave = Boolean(doctor?.leaveDates?.includes(selectedDateStr));
  const isHoliday = Boolean(
    doctor?.blockedHolidays?.some(
      (holiday) => holiday.date === selectedDateStr,
    ),
  );
  const isDoctorOff =
    (daySchedule && daySchedule.enabled === false) || isLeave || isHoliday;

  // If doctor is off on this day, return no slots
  if (isDoctorOff) return [];

  // Use doctor's per-day schedule or fall back to availabilitySchedule
  let workStart = daySchedule?.startTime
    ? parseTimeToMinutes(daySchedule.startTime)
    : startHour * 60 + startMinute;
  let workEnd = daySchedule?.endTime
    ? parseTimeToMinutes(daySchedule.endTime)
    : endHour * 60 + endMinute;
  const startTimeMinutes = startHour * 60 + startMinute;
  const endTimeMinutes = endHour * 60 + endMinute;

  // Parse a time string "HH:MM AM/PM" to minutes
  function parseTimeToMinutes(timeStr) {
    const tm = String(timeStr || "").match(/(\d{1,2}):(\d{2})\s?(AM|PM)/i);
    if (!tm) return null;
    let h = parseInt(tm[1], 10);
    const m = parseInt(tm[2], 10);
    if (tm[3].toUpperCase() === "PM" && h !== 12) h += 12;
    if (tm[3].toUpperCase() === "AM" && h === 12) h = 0;
    return h * 60 + m;
  }

  let currentMinutes = startTimeMinutes;
  while (currentMinutes < endTimeMinutes) {
    // Skip past slots when the date is today
    if (isToday && currentMinutes <= nowMinutes) {
      currentMinutes += slotDuration;
      continue;
    }

    // Skip if outside the day's schedule (weekly schedule override)
    if (workStart !== null && workEnd !== null) {
      if (currentMinutes < workStart || currentMinutes >= workEnd) {
        currentMinutes += slotDuration;
        continue;
      }
    }

    const period = Math.floor(currentMinutes / 60) >= 12 ? "PM" : "AM";
    const displayHour =
      Math.floor(currentMinutes / 60) > 12
        ? Math.floor(currentMinutes / 60) - 12
        : Math.floor(currentMinutes / 60) === 0
          ? 12
          : Math.floor(currentMinutes / 60);
    slots.push(
      `${String(displayHour).padStart(2, "0")}:${String(currentMinutes % 60).padStart(2, "0")} ${period}`,
    );

    currentMinutes += slotDuration;
  }

  // Apply per-date timeSlots override if configured for this exact date
  const specificSlots =
    doctor?.timeSlots?.filter((item) => item.date === selectedDateStr) || [];
  if (specificSlots.length) {
    const filtered = slots.filter((slot) => {
      const sm = parseTimeToMinutes(slot);
      if (sm === null) return false;
      return specificSlots.some((item) => {
        if (item.isAvailable === false) return false;
        const sStart = parseTimeToMinutes(item.startTime);
        const sEnd = parseTimeToMinutes(item.endTime);
        if (sStart === null || sEnd === null) return false;
        return sm >= sStart && sm < sEnd;
      });
    });
    if (filtered.length) return filtered;
  }

  return slots;
};

const extractDate = (dateObj) => {
  const day = String(dateObj.getDate()).padStart(2, "0");
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const year = dateObj.getFullYear();
  return `${day}-${month}-${year}`;
};

const isIndianPhoneNumber = (phone) => {
  if (!phone) return false;
  const digits = String(phone).replace(/\D/g, "");
  const normalized =
    digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(normalized);
};

const normalizeIndianPhone = (phone = "") => {
  const digits = String(phone).replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91")
    ? digits.slice(2)
    : digits;
};

const bookingSteps = ["Date", "Time", "Confirm"];

const profileTimeline = (items = [], fallback = []) =>
  items.length ? items : fallback;

const Appointments = () => {
  const { id } = useParams();
  const [docInfo, setDocInfo] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedSlot, setSelectedSlot] = useState("");
  const [availableSlots, setAvailableSlots] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [consultationType, setConsultationType] = useState("clinic");
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [bookingStarted, setBookingStarted] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);
  const [step, setStep] = useState(0);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const bookingInFlight = useRef(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    setDocInfo(null);
    setBookingStarted(false);
    dispatch(getDoctorDetails(id));
  }, [dispatch, id]);

  const { doctor } = useSelector((state) => state.doctor);
  const { error, user, loading } = useSelector((state) => state.auth);
  const savedPatientPhone = normalizeIndianPhone(user?.phone);
  const isSavedPhoneValid = isIndianPhoneNumber(savedPatientPhone);

  useEffect(() => {
    if (doctor) setDocInfo(doctor);
  }, [doctor]);

  useEffect(() => {
    if (!docInfo) return;
    const slots = generateSlots(
      docInfo.availabilitySchedule,
      docInfo.slotDurationMinutes || 30,
      selectedDate,
      docInfo,
    );
    setAvailableSlots(slots);
    if (slots.length > 0 && !selectedSlot) setSelectedSlot(slots[0]);
    if (slots.length === 0) setSelectedSlot("");
  }, [docInfo, selectedSlot, selectedDate]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(reset());
    }
  }, [dispatch, error]);

  const formattedDate = useMemo(
    () => extractDate(selectedDate),
    [selectedDate],
  );
  const isLeaveDate = Boolean(docInfo?.leaveDates?.includes(formattedDate));

  const getDaysArray = () => {
    const days = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startDate = new Date(today);
    startDate.setDate(today.getDate() + weekOffset * 7);
    for (let i = 0; i < 7; i += 1) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      days.push(date);
    }
    return days;
  };

  const loadRazorpayCheckout = () =>
    new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const finishBooking = (message, appointmentId) => {
    toast.success(message);
    setBookingSuccess(true);
    setTimeout(
      () =>
        navigate(
          appointmentId
            ? `/user/appointments/${appointmentId}`
            : "/user/appointments",
        ),
      1100,
    );
  };

  const openRazorpayCheckout = async (bookingResponse) => {
    const loaded = await loadRazorpayCheckout();
    if (!loaded) {
      toast.error("Unable to load payment gateway");
      return;
    }

    const { appointment, razorpayOrder, razorpayKey } = bookingResponse;
    const razorpay = new window.Razorpay({
      key: razorpayKey,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      name: "HealPoint",
      description: "Doctor appointment payment",
      order_id: razorpayOrder.id,
      prefill: {
        name: user?.name || "",
        email: user?.email || "",
        contact: savedPatientPhone,
      },
      handler: async (response) => {
        try {
          await dispatch(
            verifyAppointmentPayment({
              appointmentId: appointment?._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          ).unwrap();

          finishBooking(
            "Payment successful. Receipt is ready",
            appointment?._id,
          );
        } catch (paymentError) {
          toast.error(paymentError);
        }
      },
      modal: {
        ondismiss: () => toast.error("Payment was not completed"),
      },
      theme: { color: "#2563EB" },
    });
    razorpay.open();
  };

  const validateBeforeConfirm = () => {
    if (!user?._id) {
      toast.error("Please login to book appointment");
      navigate("/login");
      return false;
    }
    if (!docInfo?.available) {
      toast.error("This doctor is currently not available");
      return false;
    }
    if (isLeaveDate) {
      toast.error(
        "Doctor is on leave on this date. Please select another date.",
      );
      return false;
    }
    if (!selectedSlot) {
      toast.error("Please select a time slot");
      return false;
    }
    if (!isSavedPhoneValid) {
      toast.error(
        "Please add a valid phone number in your profile before booking an appointment.",
      );
      return false;
    }
    return true;
  };

  const handleBooking = async () => {
    if (bookingInFlight.current) return; // prevent duplicate booking requests
    if (!validateBeforeConfirm()) return;

    bookingInFlight.current = true;
    setSubmittingBooking(true);

    const bookingData = {
      userId: user?._id,
      doctorId: id,
      amount: docInfo?.fees,
      slotDate: formattedDate,
      slotTime: selectedSlot,
      paymentMethod,
      consultationType,
    };

    try {
      const bookingResponse = await dispatch(
        bookAppointment(bookingData),
      ).unwrap();
      if (paymentMethod === "online") {
        await openRazorpayCheckout(bookingResponse);
      } else {
        finishBooking(
          "Appointment booked. Pay cash at appointment time",
          bookingResponse?.appointment?._id,
        );
      }
      dispatch(reset());
    } catch (bookingError) {
      toast.error(bookingError);
      dispatch(reset());
    } finally {
      bookingInFlight.current = false;
      setSubmittingBooking(false);
    }
  };

  const goNext = () => {
    if (step === 0 && isLeaveDate) {
      toast.error(
        "Doctor is on leave on this date. Please choose another date.",
      );
      return;
    }
    if (step === 1 && !selectedSlot) {
      toast.error("Please select a time slot");
      return;
    }
    setStep((value) => Math.min(value + 1, bookingSteps.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const renderCalendar = () => {
    const days = getDaysArray();
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    return (
      <div className="custom-calendar">
        <div className="calendar-header">
          <button
            type="button"
            onClick={() => setWeekOffset((prev) => Math.max(0, prev - 1))}
            disabled={weekOffset === 0}
            aria-label="Previous week"
          >
            <FaChevronLeft />
          </button>
          <span>
            {days[0].toLocaleDateString("default", {
              month: "short",
              year: "numeric",
            })}
          </span>
          <button
            type="button"
            onClick={() => setWeekOffset((prev) => prev + 1)}
            aria-label="Next week"
          >
            <FaChevronRight />
          </button>
        </div>
        <div className="calendar-days">
          {days.map((date) => {
            const dateStr = extractDate(date);
            const isLeave = docInfo?.leaveDates?.includes(dateStr);
            const isSelected = dateStr === formattedDate;
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const dateAtMidnight = new Date(date);
            dateAtMidnight.setHours(0, 0, 0, 0);
            const isPastDate = dateAtMidnight < today;

            // Also check if this is a day the doctor doesn't work
            const dayNamesFull = [
              "Sunday",
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
            ];
            const daySchedule = docInfo?.weeklySchedule?.find(
              (item) =>
                String(item.day).toLowerCase() ===
                dayNamesFull[date.getDay()]?.toLowerCase(),
            );
            const isDoctorOff =
              isLeave || (daySchedule && daySchedule.enabled === false);

            const disabled = isPastDate || isDoctorOff;
            return (
              <button
                type="button"
                key={dateStr}
                className={`calendar-day ${isSelected ? "selected" : ""} ${isLeave ? "leave" : ""} ${isPastDate ? "past" : ""}`}
                onClick={() => !disabled && setSelectedDate(date)}
                disabled={disabled}
              >
                <span className="day-name">{dayNames[date.getDay()]}</span>
                <span className="day-number">{date.getDate()}</span>
                {isLeave && <span className="leave-dot" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  if (!docInfo) {
    return (
      <div className="container docinfo-container appointment-page">
        <DoctorProfileSkeleton />
      </div>
    );
  }

  if (!bookingStarted) {
    return (
      <main className="patient-doctor-profile-page">
        <button
          type="button"
          className="patient-profile-back healpoint-back-button"
          onClick={() => navigate("/doctors")}
        >
          <FaArrowLeft /> Back to doctors
        </button>
        <section className="patient-doctor-profile-card">
          <div className="patient-doctor-profile-photo-wrap">
            <img
              src={imageSrc(
                docInfo?.hdProfilePicture || docInfo?.image,
                getDoctorPortrait(docInfo),
              )}
              alt={docInfo?.name || "Doctor"}
              width="360"
              height="420"
            />
            <span
              className={
                docInfo?.available
                  ? "patient-profile-availability available"
                  : "patient-profile-availability unavailable"
              }
            >
              {docInfo?.available
                ? "Available for appointments"
                : "Currently unavailable"}
            </span>
          </div>
          <div className="patient-doctor-profile-copy">
            <span className="patient-profile-kicker">
              <FaShieldAlt /> Verified care profile
            </span>
            <h1>{docInfo?.name || "Doctor profile"}</h1>
            <h2>
              {docInfo?.speciality || docInfo?.department || "Specialist"}
            </h2>
            <p className="patient-profile-hospital">
              <FaHospital />{" "}
              {docInfo?.hospitalId?.name ||
                docInfo?.hospitalName ||
                "Hospital details pending"}
            </p>
            <div className="patient-profile-facts">
              <span>
                <strong>
                  {docInfo?.degree ||
                    docInfo?.qualification ||
                    "Medical professional"}
                </strong>
                <small>Qualification</small>
              </span>
              <span>
                <strong>{docInfo?.experience || 0}+ years</strong>
                <small>Experience</small>
              </span>
              <span>
                <strong>
                  <FaStar /> {Number(docInfo?.rating || 0).toFixed(1)}
                </strong>
                <small>Patient rating</small>
              </span>
              <span>
                <strong>Rs {docInfo?.fees || 500}</strong>
                <small>Consultation fee</small>
              </span>
            </div>
            <p className="patient-profile-about">
              {docInfo?.about ||
                docInfo?.biography ||
                "Review this doctor’s care profile, availability and consultation details before booking."}
            </p>
            <div className="patient-profile-chips">
              <span>
                <FaShieldAlt /> {docInfo?.verificationStatus || "Verified"}
              </span>
              <span>
                <FaClock />{" "}
                {docInfo?.availabilitySchedule ||
                  "Availability shown during booking"}
              </span>
              {(docInfo?.consultationTypes || []).map((type) => (
                <span key={type}>
                  <FaVideo />{" "}
                  {type === "video" ? "Online consultation" : "In-clinic visit"}
                </span>
              ))}
            </div>
            <div className="patient-profile-actions-row">
              <button
                type="button"
                className="patient-profile-primary-cta"
                onClick={() => {
                  setBookingStarted(true);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                disabled={!docInfo?.available}
              >
                <FaCalendarCheck />{" "}
                {docInfo?.available
                  ? "Book Appointment"
                  : "Currently unavailable"}{" "}
                <FaArrowRight />
              </button>
              <FavoriteButton doctorId={docInfo?._id} />
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <div
      className="container docinfo-container appointment-page booking-wizard-page"
      style={{ minHeight: "55vh" }}
    >
      {bookingSuccess && (
        <div className="booking-success-overlay">
          <div className="booking-success-card">
            <FaCheckCircle />
            <strong>Appointment booked</strong>
            <p>Your appointment details are ready in My Appointments.</p>
          </div>
        </div>
      )}

      <section className="booking-doctor-header">
        <img
          src={imageSrc(
            docInfo?.hdProfilePicture || docInfo?.image,
            getDoctorPortrait(docInfo),
          )}
          alt={docInfo?.name || "Doctor"}
          width={96}
          height={112}
          loading="eager"
          decoding="async"
        />
        <div>
          <span
            className={
              docInfo?.available ? "status-pill available" : "status-pill busy"
            }
          >
            {docInfo?.available ? "Available" : "Not available"}
          </span>
          <h1>{docInfo?.name || "Doctor appointment"}</h1>
          <p>
            {docInfo?.speciality || docInfo?.department || "Specialist"} •{" "}
            {docInfo?.degree || "Verified doctor"}
          </p>
          <div className="booking-doctor-meta">
            <span>
              <FaStar /> {Number(docInfo?.rating || 4.8).toFixed(1)}
            </span>
            <span>
              <FaUserMd /> {docInfo?.experience || 5}+ yrs
            </span>
            <span>
              <FaRupeeSign /> {docInfo?.fees || 500}
            </span>
            <span>
              <FaShieldAlt />{" "}
              {docInfo?.verificationStatus === "Verified"
                ? "Verified"
                : "Verification pending"}
            </span>
          </div>
          <p className="booking-doctor-hospital">
            {docInfo?.hospitalId?.name ||
              docInfo?.hospitalName ||
              "Hospital details pending"}
          </p>
        </div>
      </section>

      <section className="professional-profile-panel">
        <article className="profile-about">
          <h2>About Doctor</h2>
          <p>
            {docInfo?.about ||
              "Professional doctor profile will appear here after admin updates the doctor record."}
          </p>
          <p>
            {docInfo?.biography || docInfo?.qualification || docInfo?.degree}
          </p>
          <div className="profile-chip-row">
            {(docInfo?.languages || ["English", "Hindi"]).map((language) => (
              <span key={language}>{language}</span>
            ))}
            {(docInfo?.consultationTypes || []).map((type) => (
              <span key={type}>
                {type === "video"
                  ? "Online Consultation"
                  : "Offline Consultation"}
              </span>
            ))}
            <span>
              {docInfo?.hospitalId?.name || docInfo?.hospitalName || "Hospital"}
            </span>
            <span>{docInfo?.department || docInfo?.speciality}</span>
          </div>
        </article>

        <article className="profile-timeline">
          <h2>Qualification Timeline</h2>
          {profileTimeline(docInfo?.qualificationTimeline, [
            {
              title: docInfo?.degree,
              institute: docInfo?.qualification,
              year: "Current",
            },
          ]).map((item, index) => (
            <div key={`${item.title}-${index}`}>
              <strong>{item.title}</strong>
              <span>
                {item.institute || item.hospital || "Medical education"}
              </span>
              <small>
                {item.year ||
                  `${item.startYear || ""} ${item.endYear ? `- ${item.endYear}` : ""}`}
              </small>
            </div>
          ))}
        </article>

        <article className="profile-timeline">
          <h2>Experience Timeline</h2>
          {profileTimeline(docInfo?.experienceTimeline, [
            {
              title: `${docInfo?.experience || 5}+ years experience`,
              hospital: docInfo?.hospitalName,
              year: "Clinical practice",
            },
          ]).map((item, index) => (
            <div key={`${item.title}-${index}`}>
              <strong>{item.title}</strong>
              <span>
                {item.hospital || item.institute || docInfo?.hospitalName}
              </span>
              <small>
                {item.startYear || item.year || ""}
                {item.endYear ? ` - ${item.endYear}` : ""}
              </small>
            </div>
          ))}
        </article>

        <article className="profile-lists">
          <h2>Certificates, Awards, Research</h2>
          <div>
            {(docInfo?.certificates || []).map((certificate) => (
              <a
                key={certificate._id || certificate.name}
                href={certificate.fileUrl}
                target="_blank"
                rel="noreferrer"
              >
                {certificate.name}
              </a>
            ))}
            {(docInfo?.awards || []).map((item) => (
              <span key={item}>{item}</span>
            ))}
            {(docInfo?.achievements || []).map((item) => (
              <span key={item}>{item}</span>
            ))}
            {(docInfo?.researchPapers || []).map((item) => (
              <span key={item}>{item}</span>
            ))}
            {(docInfo?.publications || []).map((item) => (
              <span key={item}>{item}</span>
            ))}
            {!docInfo?.certificates?.length &&
              !docInfo?.awards?.length &&
              !docInfo?.researchPapers?.length && (
                <span>Profile records will appear after upload.</span>
              )}
          </div>
        </article>

        <article className="profile-lists">
          <h2>Patient Feedback</h2>
          <div>
            {(docInfo?.patientFeedback || docInfo?.reviews || [])
              .slice(0, 4)
              .map((review) => (
                <span key={review._id}>
                  {review.rating} stars - {review.name}: {review.comment}
                </span>
              ))}
            {!docInfo?.reviews?.length && <span>No patient feedback yet.</span>}
          </div>
        </article>
      </section>

      <nav
        className="booking-stepper booking-stepper-compact"
        aria-label="Appointment booking progress"
      >
        {bookingSteps.map((label, index) => (
          <button
            type="button"
            key={label}
            className={`${step === index ? "active" : ""} ${step > index ? "done" : ""}`}
            onClick={() => index <= step && setStep(index)}
          >
            <span>{step > index ? <FaCheck /> : index + 1}</span>
            {label}
          </button>
        ))}
      </nav>

      <section className="booking-wizard-card">
        {step === 0 && (
          <div className="wizard-step-panel">
            <span className="booking-kicker">
              <FaCalendarCheck /> Select Date
            </span>
            <h2>Choose your appointment date.</h2>
            <p>
              Leave dates are disabled automatically from the doctor record.
            </p>
            {renderCalendar()}
            {isLeaveDate && (
              <p className="leave-message">Doctor is on leave on this date.</p>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="wizard-step-panel">
            <span className="booking-kicker">
              <FaClock /> Select Time Slot
            </span>
            <h2>Pick one available slot.</h2>
            <p>
              {docInfo?.availabilitySchedule ||
                "Mon - Sat, 09:00 AM - 05:00 PM"}
            </p>
            <div className="slot-grid clean-slot-grid">
              {availableSlots.length > 0 ? (
                availableSlots.map((slot) => (
                  <button
                    type="button"
                    className={selectedSlot === slot ? "active" : ""}
                    key={slot}
                    onClick={() => setSelectedSlot(slot)}
                  >
                    {slot}
                  </button>
                ))
              ) : (
                <p>No slots available for this time schedule.</p>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="wizard-step-panel">
            <span className="booking-kicker">
              <FaCheckCircle /> Booking Confirmation
            </span>
            <h2>Review and confirm your appointment.</h2>
            <div className="confirmation-summary">
              <span>
                <strong>Doctor</strong>
                {docInfo?.name}
              </span>
              <span>
                <strong>Date</strong>
                {formattedDate}
              </span>
              <span>
                <strong>Time</strong>
                {selectedSlot}
              </span>
              <span>
                <strong>Type</strong>
                {consultationType === "clinic"
                  ? "In-clinic visit"
                  : "Video consult"}
              </span>
              <span>
                <strong>Payment</strong>
                {paymentMethod === "cash"
                  ? "Cash at hospital"
                  : "Online Razorpay"}
              </span>
              <span>
                <strong>Fee</strong>Rs {docInfo?.fees || 500}
              </span>
            </div>
            <div className="consultation-type-row clean-choice-row">
              <button
                className={consultationType === "clinic" ? "active" : ""}
                type="button"
                onClick={() => setConsultationType("clinic")}
              >
                <FaStethoscope /> In-clinic visit
              </button>
              <button
                className={consultationType === "video" ? "active" : ""}
                type="button"
                onClick={() => setConsultationType("video")}
              >
                <FaVideo /> Video consult
              </button>
            </div>
            <div className="payment-choice clean-payment-choice">
              <label className={paymentMethod === "cash" ? "active" : ""}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cash"
                  checked={paymentMethod === "cash"}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                />
                Pay cash at appointment
              </label>
              <label className={paymentMethod === "online" ? "active" : ""}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="online"
                  checked={paymentMethod === "online"}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                />
                Pay online with Razorpay
              </label>
            </div>
            {!isSavedPhoneValid && (
              <p className="unavailable-alert">
                Add a valid phone number in your profile before confirming.
              </p>
            )}
          </div>
        )}

        <div className="wizard-actions">
          <button
            className="btn btn-light"
            type="button"
            onClick={() => setStep((value) => Math.max(value - 1, 0))}
            disabled={step === 0 || submittingBooking}
          >
            Back
          </button>
          {step < bookingSteps.length - 1 ? (
            <button
              className="flow-primary-action"
              type="button"
              onClick={goNext}
              disabled={!docInfo?.available || submittingBooking}
            >
              Continue <FaArrowRight />
            </button>
          ) : (
            <button
              className="flow-primary-action"
              type="button"
              onClick={handleBooking}
              disabled={!docInfo?.available || submittingBooking || loading}
            >
              {submittingBooking || loading ? (
                <>
                  <span className="btn-spinner"> </span>
                  Confirming...
                </>
              ) : (
                <>
                  Confirm Appointment <FaCheck />
                </>
              )}
            </button>
          )}
        </div>
      </section>
    </div>
  );
};

export default Appointments;
