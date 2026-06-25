import React, { useEffect, useState } from "react";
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
  FaCalendarCheck,
  FaCheckCircle,
  FaClock,
  FaCreditCard,
  FaHeartbeat,
  FaPhoneAlt,
  FaRupeeSign,
  FaShieldAlt,
  FaStar,
  FaStethoscope,
  FaVideo,
  FaChevronLeft,
  FaChevronRight,
} from "react-icons/fa";
import { getDoctorPortrait } from "../../utils/doctorPortrait";

const patientReviewPreview = [
  {
    name: "Mira P.",
    text: "Clear guidance, punctual slot, and a very calm consultation experience.",
  },
  {
    name: "Arjun S.",
    text: "The booking flow and doctor explanation both felt premium and reliable.",
  },
];

const generateSlots = (scheduleStr, slotDuration = 30) => {
  // Default parsing for "Mon - Sat, 09:00 AM - 05:00 PM"
  if (!scheduleStr) scheduleStr = "Mon - Sat, 09:00 AM - 05:00 PM";
  const timeRegex = /(\d{1,2}):(\d{2})\s?(AM|PM)\s*-\s*(\d{1,2}):(\d{2})\s?(AM|PM)/i;
  const match = scheduleStr.match(timeRegex);
  
  if (!match) return ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM", "02:00 PM", "02:30 PM", "03:00 PM", "04:00 PM"];

  let startHour = parseInt(match[1]);
  if (match[3].toUpperCase() === "PM" && startHour !== 12) startHour += 12;
  if (match[3].toUpperCase() === "AM" && startHour === 12) startHour = 0;
  
  let endHour = parseInt(match[4]);
  if (match[6].toUpperCase() === "PM" && endHour !== 12) endHour += 12;
  if (match[6].toUpperCase() === "AM" && endHour === 12) endHour = 0;

  const startMinute = parseInt(match[2]);
  const endMinute = parseInt(match[5]);

  const slots = [];
  let currentHour = startHour;
  let currentMinute = startMinute;

  while (currentHour < endHour || (currentHour === endHour && currentMinute < endMinute)) {
    const period = currentHour >= 12 ? "PM" : "AM";
    const displayHour = currentHour > 12 ? currentHour - 12 : currentHour === 0 ? 12 : currentHour;
    const timeString = `${String(displayHour).padStart(2, "0")}:${String(currentMinute).padStart(2, "0")} ${period}`;
    slots.push(timeString);
    
    currentMinute += slotDuration;
    if (currentMinute >= 60) {
      currentHour += Math.floor(currentMinute / 60);
      currentMinute = currentMinute % 60;
    }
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
  const normalized = String(phone).replace(/\D/g, "");
  return /^[6-9]\d{9}$/.test(normalized);
};

const Appointments = () => {
  const { id } = useParams();
  const [docInfo, setDocInfo] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedSlot, setSelectedSlot] = useState("");
  const [availableSlots, setAvailableSlots] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [consultationType, setConsultationType] = useState("clinic");
  const [phone, setPhone] = useState("");
  const [isPhoneValid, setIsPhoneValid] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    dispatch(getDoctorDetails(id));
  }, [dispatch, id]);

  const { doctor } = useSelector((state) => state.doctor);

  useEffect(() => {
    if (doctor) {
      setDocInfo(doctor);
    }
  }, [doctor]);

  useEffect(() => {
    if (docInfo) {
      const slots = generateSlots(
        docInfo.availabilitySchedule,
        docInfo.slotDurationMinutes || 30
      );
      setAvailableSlots(slots);
      if (slots.length > 0) setSelectedSlot(slots[0]);
    }
  }, [docInfo, selectedDate]);

  const { error, user } = useSelector((state) => state.auth);

  useEffect(() => {
    const userPhone = user?.phone || "";
    setPhone(userPhone);
    setIsPhoneValid(isIndianPhoneNumber(userPhone));
  }, [user?.phone]);

  const handlePhoneChange = (event) => {
    const newPhone = event.target.value.replace(/\D/g, "").slice(0, 10);
    setPhone(newPhone);
    setIsPhoneValid(isIndianPhoneNumber(newPhone));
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
            : "/user/appointments"
        ),
      1100
    );
  };

  const openRazorpayCheckout = async (bookingResponse) => {
    const loaded = await loadRazorpayCheckout();
    if (!loaded) {
      toast.error("Unable to load payment gateway");
      return;
    }

    const { appointment, razorpayOrder, razorpayKey } = bookingResponse;

    const options = {
      key: razorpayKey,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      name: "Anand Care",
      description: "Doctor appointment payment",
      order_id: razorpayOrder.id,
      prefill: {
        name: user?.name || "",
        email: user?.email || "",
        contact: phone,
      },
      handler: async (response) => {
        try {
          await dispatch(
            verifyAppointmentPayment({
              appointmentId: appointment?._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            })
          ).unwrap();

          finishBooking(
            "Payment successful. Receipt is ready",
            appointment?._id
          );
        } catch (error) {
          toast.error(error);
        }
      },
      modal: {
        ondismiss: () => {
          toast.error("Payment was not completed");
        },
      },
      theme: {
        color: "#2563EB",
      },
    };

    const razorpay = new window.Razorpay(options);
    razorpay.open();
  };

  const handleBooking = async () => {
    if (!user?._id) {
      toast.error("Please login to book appointment");
      navigate("/login");
      return;
    }

    if (!docInfo?.available) {
      toast.error("This doctor is currently not available");
      return;
    }

    if (!selectedSlot) {
      toast.error("Please select a time slot");
      return;
    }

    const formattedDate = extractDate(selectedDate);
    if (docInfo?.leaveDates?.includes(formattedDate)) {
      toast.error(
        "Doctor is on leave on this date. Please select another date."
      );
      return;
    }

    if (!isPhoneValid) {
      toast.error(
        "Please enter a valid 10-digit Indian phone number starting with 6, 7, 8, or 9."
      );
      return;
    }

    const bookingData = {
      userId: user?._id,
      doctorId: id,
      amount: docInfo?.fees,
      slotDate: formattedDate,
      slotTime: selectedSlot,
      phone: phone,
      paymentMethod,
      consultationType,
    };

    try {
      const bookingResponse = await dispatch(
        bookAppointment(bookingData)
      ).unwrap();

      if (paymentMethod === "online") {
        await openRazorpayCheckout(bookingResponse);
      } else {
        finishBooking(
          "Appointment booked. Pay cash at appointment time",
          bookingResponse?.appointment?._id
        );
      }

      dispatch(reset());
    } catch (error) {
      toast.error(error);
      dispatch(reset());
    }
  };

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(reset());
    }
  }, [dispatch, error]);

  const getDaysArray = () => {
    const days = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startDate = new Date(today);
    startDate.setDate(today.getDate() + weekOffset * 7);
    for (let i = 0; i < 7; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      days.push(d);
    }
    return days;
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
          >
            <FaChevronRight />
          </button>
        </div>
        <div className="calendar-days">
          {days.map((date, idx) => {
            const dateStr = extractDate(date);
            const isLeave = docInfo?.leaveDates?.includes(dateStr);
            const isSelected = date.getTime() === selectedDate.getTime();
            const isToday = date.getTime() === new Date().setHours(0, 0, 0, 0);
            return (
              <div
                key={idx}
                className={`calendar-day ${isSelected ? "selected" : ""} ${
                  isLeave ? "leave" : ""
                }`}
                onClick={() => {
                  if (!isLeave) setSelectedDate(date);
                }}
              >
                <div className="day-name">{dayNames[date.getDay()]}</div>
                <div className="day-number">{date.getDate()}</div>
                {isLeave && <div className="leave-dot"></div>}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className="container docinfo-container appointment-page"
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

      <div className="appointment-layout row m-3">
        <div className="col-md-4 doctor-profile-panel">
          <div className="doctor-profile-image-shell">
            <img
              src={getDoctorPortrait(docInfo)}
              alt={docInfo?.name || "Doctor"}
              height={200}
              width={200}
            />
          </div>
          <span
            className={`doctor-status-badge ${
              docInfo?.available ? "available" : "busy"
            }`}
          >
            <i /> {docInfo?.available ? "Available today" : "Not available"}
          </span>
          <span className="verified-doctor-badge">
            <FaShieldAlt /> Verified doctor
          </span>
          <h2>{docInfo?.name}</h2>
          <p>{docInfo?.speciality || docInfo?.department}</p>
          <div className="profile-rating-row">
            <span>
              <FaStar /> {Number(docInfo?.rating || 4.8).toFixed(1)}
            </span>
            <span>{docInfo?.reviewCount || 0} reviews</span>
          </div>
          <div className="doctor-profile-badges">
            <span>
              <FaStethoscope /> {docInfo?.experience || 5}+ yrs
            </span>
            <span>
              <FaVideo /> Video + clinic
            </span>
            <span>
              <FaHeartbeat /> AI matched
            </span>
          </div>
        </div>

        <div className="col-md-8 appointment-booking-panel">
          <span className="booking-kicker">
            <FaCalendarCheck /> Appointment booking
          </span>
          <h1>
            Choose a consultation slot with Dr.{" "}
            {docInfo?.name?.replace(/^Dr\.\s*/i, "") || "your specialist"}.
          </h1>
          <div className="doctor-summary-grid">
            <span>{docInfo?.experience || 5}+ years experience</span>
            <span>
              <FaRupeeSign /> {docInfo?.fees || 500} consultation fee
            </span>
            <span>
              <FaClock />{" "}
              {docInfo?.availabilitySchedule ||
                "Mon - Sat, 09:00 AM - 05:00 PM"}
            </span>
          </div>
          <div className="consultation-type-row">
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
          <h6>About Doctor</h6>
          <p>{docInfo?.about}</p>
          {!docInfo?.available && (
            <div className="unavailable-alert">
              This doctor is currently not available. Appointment booking is
              disabled until admin marks the doctor available.
            </div>
          )}

          <div className="date-time mt-3 booking-calendar-panel">
            <h6>Select appointment date</h6>

            {renderCalendar()}

            {docInfo?.leaveDates?.includes(extractDate(selectedDate)) ? (
              <p className="leave-message mt-3 text-danger">
                Doctor is on leave on this date.
              </p>
            ) : (
              <>
                <h6 className="mt-4">Available Slots</h6>
                <div className="slot-grid">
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
                <p>
                  Your selected booking:{" "}
                  {selectedDate
                    ? selectedDate.toLocaleDateString()
                    : "Select a date"}{" "}
                  at {selectedSlot}
                </p>
              </>
            )}
          </div>

          <div className="payment-choice">
            <h6>
              <FaPhoneAlt /> Patient Phone Number
            </h6>
            <input
              className={`form-control ${
                phone && !isPhoneValid ? "is-invalid" : ""
              }`}
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="Enter 10-digit phone number"
              value={phone}
              onChange={handlePhoneChange}
            />
          </div>

          <div className="payment-choice">
            <h6>
              <FaCreditCard /> Payment Method
            </h6>
            <label>
              <input
                type="radio"
                name="paymentMethod"
                value="cash"
                checked={paymentMethod === "cash"}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
              Pay cash at appointment
            </label>
            <label>
              <input
                type="radio"
                name="paymentMethod"
                value="online"
                checked={paymentMethod === "online"}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
              Pay online with Razorpay
            </label>
          </div>

          <button
            className="btn btn-primary booking-submit"
            onClick={handleBooking}
            disabled={!docInfo?.available || !isPhoneValid}
          >
            {docInfo?.available
              ? "Confirm Appointment"
              : "Doctor Not Available"}
          </button>

          <div className="doctor-review-preview">
            <h6>Patient reviews</h6>
            <div>
              {patientReviewPreview.map((review) => (
                <article key={review.name}>
                  <span>
                    <FaStar /> {review.name}
                  </span>
                  <p>{review.text}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Appointments;
