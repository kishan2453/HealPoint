import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { getAppointmentDetails, rescheduleAppointment, uploadMedicalReport } from "../../redux/actions/authActions";
import toast from "../../utils/notify";
import {
  FaArrowLeft,
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaCreditCard,
  FaDownload,
  FaEnvelope,
  FaFileInvoice,
  FaPhoneAlt,
  FaPrint,
  FaQrcode,
  FaReceipt,
  FaRupeeSign,
  FaShieldAlt,
  FaStamp,
  FaUserMd,
  FaTimes,
  FaFileUpload,
  FaFilePdf,
  FaFileImage,
  FaFileAlt
} from "react-icons/fa";
import { getAppointmentDisplayId } from "../../utils/appointmentDisplayId";

const timeSlots = ["09:30 AM", "10:30 AM", "11:30 AM", "02:00 PM", "04:00 PM", "06:00 PM"];

const ALLOWED_REPORT_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png"];
const ALLOWED_REPORT_EXTENSIONS = ["pdf", "jpg", "jpeg", "png"];

const getFileExtension = (filename = "") => {
  const lastDotIndex = filename.lastIndexOf(".");
  return lastDotIndex >= 0 ? filename.slice(lastDotIndex + 1).toLowerCase() : "";
};

const getFileBaseName = (filename = "") => {
  const lastDotIndex = filename.lastIndexOf(".");
  return lastDotIndex > 0 ? filename.slice(0, lastDotIndex) : filename;
};

const prettyText = (value, fallback = "Not available") =>
  value === "cancel"
    ? "Cancelled"
    : value === "missed"
    ? "Missed Appointment"
    : value
    ? String(value).replaceAll("_", " ")
    : fallback;

const toInputDate = (value) => {
  const [day, month, year] = String(value || "").split("-");
  return year && month && day ? `${year}-${month}-${day}` : "";
};

const toSlotDate = (value) => {
  const [year, month, day] = String(value || "").split("-");
  return day && month && year ? `${day}-${month}-${year}` : "";
};

const formatMoney = (value) => `Rs ${Number(value || 0).toLocaleString("en-IN")}`;
const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Not available";

const imageSrc = (image) => {
  if (!image) return "";
  if (/^(https?:|data:|blob:)/i.test(image)) return image;
  return `data:image/png;base64,${image}`;
};

const escapeSvgText = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const generatedDoctorSignature = (name = "Doctor") => {
  const cleanName = String(name || "Doctor").replace(/^Dr\.?\s*/i, "").trim() || "Doctor";
  const safeName = escapeSvgText(cleanName);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="420" height="140" viewBox="0 0 420 140">
      <rect width="420" height="140" rx="18" fill="none"/>
      <path d="M32 92 C78 42, 118 119, 160 70 S232 50, 258 82 S322 102, 388 56" fill="none" stroke="#2563eb" stroke-width="4" stroke-linecap="round"/>
      <text x="210" y="82" text-anchor="middle" font-family="Brush Script MT, Segoe Script, cursive" font-size="44" fill="#0f172a">${safeName}</text>
      <line x1="56" y1="108" x2="364" y2="108" stroke="#2563eb" stroke-width="2" stroke-dasharray="7 7"/>
      <text x="210" y="128" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#64748b">AI Generated Digital Signature</text>
    </svg>
  `;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};

const AppointmentDetails = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { appointment, loading, user } = useSelector((state) => state.auth);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState(timeSlots[0]);
  const [rescheduleReason, setRescheduleReason] = useState("");
  const [rescheduling, setRescheduling] = useState(false);
  
  const [reportFile, setReportFile] = useState(null);
  const [reportFileMeta, setReportFileMeta] = useState(null);
  const [reportName, setReportName] = useState("");
  const [reportType, setReportType] = useState("report");
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  
  const [activeTab, setActiveTab] = useState("details");

  const onDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileUpload({ target: { files: e.dataTransfer.files } });
      e.dataTransfer.clearData();
    }
  };

  useEffect(() => {
    dispatch(getAppointmentDetails(id));
  }, [dispatch, id]);

  useEffect(() => {
    if (appointment?.bookingDate) {
      setRescheduleDate(toInputDate(appointment.bookingDate));
      setRescheduleTime(appointment.bookingTime || timeSlots[0]);
    }
  }, [appointment?.bookingDate, appointment?.bookingTime]);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    setReportFile(null);
    setReportFileMeta(null);

    if (!file) {
      toast.error("Please select a report file");
      return;
    }

    const extension = getFileExtension(file.name);
    const isAllowedType =
      ALLOWED_REPORT_MIME_TYPES.includes(file.type) ||
      ALLOWED_REPORT_EXTENSIONS.includes(extension);

    if (!isAllowedType) {
      toast.error("Only PDF, JPG, JPEG, and PNG files are allowed");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size should not exceed 5MB");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      setReportFile(reader.result);
      setReportFileMeta({
        filename: file.name,
        mimeType: file.type,
        size: file.size,
      });
      if (!reportName) setReportName(getFileBaseName(file.name));
    };
    reader.onerror = (error) => {
      toast.error("Error reading file");
      console.error(error);
      setReportFile(null);
      setReportFileMeta(null);
    };
  };

  const submitReportUpload = async () => {
    if (!reportFile || !reportName.trim()) {
      toast.error("Please provide both file and report name");
      return;
    }
    
    setIsUploading(true);
    try {
      await dispatch(uploadMedicalReport({
        id,
        name: reportName.trim(),
        url: reportFile,
        type: reportType,
        ...reportFileMeta,
      })).unwrap();
      toast.success("Medical report uploaded successfully");
      setReportFile(null);
      setReportFileMeta(null);
      setReportName("");
      dispatch(getAppointmentDetails(id));
    } catch (err) {
      toast.error(err || "Failed to upload report");
    } finally {
      setIsUploading(false);
    }
  };

  const bookingStatus = appointment?.bookingStatus || "pending";
  const paymentStatus = appointment?.paymentStatus || "cash_pending";
  const medicalReports = Array.isArray(appointment?.medicalReports) ? appointment.medicalReports : [];
  const paymentMethod =
    appointment?.paymentMethod === "online" ? "Online payment" : "Cash at appointment";
  const receiptNumber = appointment?.appointmentId
    ? `RCPT-${String(appointment.appointmentId).slice(-8).toUpperCase()}`
    : "Receipt pending";
  const transactionId =
    appointment?.razorpayPaymentId ||
    appointment?.razorpayOrderId ||
    (appointment?.appointmentId ? `TXN-${String(appointment.appointmentId).slice(-10).toUpperCase()}` : "Not available");
  const generatedAt = new Date();
  const isReceiptReady = appointment?.paymentStatus === "paid";
  const doctorSignature =
    imageSrc(appointment?.doctorSignatureImage) ||
    generatedDoctorSignature(appointment?.doctorName || "Doctor");
  const canReschedule = ["pending", "confirmed", "rescheduled"].includes(bookingStatus);
  const patientHistory = appointment?.patientHistory || {};
  const displayAppointmentId = appointment ? getAppointmentDisplayId(appointment) : "Appointment pending";

  const handleReschedule = async () => {
    if (rescheduling) return; // prevent duplicate reschedule requests
    const slotDate = toSlotDate(rescheduleDate);
    if (!slotDate || !rescheduleTime) {
      toast.error("Please select a valid appointment date and time");
      return;
    }
    setRescheduling(true);
    try {
      await dispatch(
        rescheduleAppointment({
          id,
          slotDate,
          slotTime: rescheduleTime,
          reason: rescheduleReason,
        })
      ).unwrap();
      toast.success("Appointment rescheduled successfully");
      dispatch(getAppointmentDetails(id));
    } catch (error) {
      toast.error(error);
    } finally {
      setRescheduling(false);
    }
  };

  return (
    <main className="appointment-details-page">
      <section className="appointment-details-hero">
        <div>
          <span><FaShieldAlt /> Appointment record</span>
          <h1>Your Appointment Details</h1>
          <p>Review doctor contact, visit timing, booking status, and payment information in one place.</p>
        </div>
        <Link
          className="btn btn-primary healpoint-back-button"
          to="/user/appointments"
        >
          <FaArrowLeft /> Go Back
        </Link>
      </section>

      <section className="appointment-details-shell">
        <aside className="appointment-status-panel">
          <div className="appointment-status-icon">
            <FaCheckCircle />
          </div>
          <span className={`booking-status-badge ${bookingStatus}`}>
            {prettyText(bookingStatus)}
          </span>
          <h2>{appointment?.doctorName || "Doctor details"}</h2>
          <p><strong>{displayAppointmentId}</strong></p>
          <p>{appointment?.bookingDate || "Date pending"} at {appointment?.bookingTime || "Time pending"}</p>
          <div className="appointment-status-strip">
            <span>
              <FaRupeeSign />
              <strong>{formatMoney(appointment?.amount)}</strong>
            </span>
            <span>
              <FaCreditCard />
              <strong>{paymentMethod}</strong>
            </span>
          </div>
        </aside>

        <div className="appointment-details-card" style={{ padding: 0, backgroundColor: 'transparent', boxShadow: 'none' }}>
          
          {/* Navigation Tabs */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', overflowX: 'auto', paddingBottom: '8px', borderBottom: '2px solid #f1f5f9' }}>
            <button 
              onClick={() => setActiveTab('details')}
              style={{ 
                padding: '12px 24px', 
                borderRadius: '12px 12px 0 0', 
                border: 'none', 
                backgroundColor: activeTab === 'details' ? '#2563eb' : 'transparent', 
                color: activeTab === 'details' ? '#fff' : '#64748b', 
                fontWeight: '600',
                transition: 'all 0.2s',
                whiteSpace: 'nowrap',
                borderBottom: activeTab === 'details' ? 'none' : '2px solid transparent'
              }}
            >
              Appointment Details
            </button>
            <button 
              onClick={() => setActiveTab('management')}
              style={{ 
                padding: '12px 24px', 
                borderRadius: '12px 12px 0 0', 
                border: 'none', 
                backgroundColor: activeTab === 'management' ? '#2563eb' : 'transparent', 
                color: activeTab === 'management' ? '#fff' : '#64748b', 
                fontWeight: '600',
                transition: 'all 0.2s',
                whiteSpace: 'nowrap',
                borderBottom: activeTab === 'management' ? 'none' : '2px solid transparent'
              }}
            >
              Appointment Management
            </button>
            <button 
              onClick={() => setActiveTab('medical')}
              style={{ 
                padding: '12px 24px', 
                borderRadius: '12px 12px 0 0', 
                border: 'none', 
                backgroundColor: activeTab === 'medical' ? '#2563eb' : 'transparent', 
                color: activeTab === 'medical' ? '#fff' : '#64748b', 
                fontWeight: '600',
                transition: 'all 0.2s',
                whiteSpace: 'nowrap',
                borderBottom: activeTab === 'medical' ? 'none' : '2px solid transparent'
              }}
            >
              Medical Center
            </button>
          </div>
          
          <div style={{ padding: '24px', backgroundColor: '#fff', borderRadius: '16px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)' }}>
          
          {activeTab === 'details' && (
            <>
          <div className="appointment-detail-section" style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '24px', marginBottom: '24px', boxShadow: '0 4px 24px rgba(0,0,0,0.04)', border: '1px solid #f1f5f9' }}>
            <div className="appointment-section-heading" style={{ marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '16px', display: 'flex', alignItems: 'center' }}>
              <div style={{ backgroundColor: '#f3e8ff', color: '#4f46e5', padding: '12px', borderRadius: '12px', marginRight: '16px' }}>
                <FaUserMd size={20} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: '600' }}>Doctor Information</h3>
                <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>Contact details for your consultation.</p>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
              <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Doctor Name</span>
                <strong style={{ fontSize: '1.1rem', color: '#1e293b' }}>{appointment?.doctorName || "Not available"}</strong>
              </div>
              <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Phone</span>
                <strong style={{ fontSize: '1.1rem', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '8px' }}><FaPhoneAlt color="#2563eb" size={14}/> {appointment?.doctorPhone || "Not available"}</strong>
              </div>
              <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email</span>
                <strong style={{ fontSize: '1.1rem', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={appointment?.doctorEmail || "Not available"}>
                  <FaEnvelope color="#2563eb" size={14} style={{ flexShrink: 0 }}/> 
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{appointment?.doctorEmail || "Not available"}</span>
                </strong>
              </div>
            </div>
          </div>

          <div className="appointment-detail-section" style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '24px', marginBottom: '24px', boxShadow: '0 4px 24px rgba(0,0,0,0.04)', border: '1px solid #f1f5f9' }}>
            <div className="appointment-section-heading" style={{ marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '16px', display: 'flex', alignItems: 'center' }}>
              <div style={{ backgroundColor: '#e0f2fe', color: '#0ea5e9', padding: '12px', borderRadius: '12px', marginRight: '16px' }}>
                <FaCalendarAlt size={20} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: '600' }}>Booking Schedule</h3>
                <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>Your selected appointment date and time.</p>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
              <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Date</span>
                <strong style={{ fontSize: '1.1rem', color: '#1e293b' }}>{appointment?.bookingDate || "Not available"}</strong>
              </div>
              <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Time</span>
                <strong style={{ fontSize: '1.1rem', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '8px' }}><FaClock color="#2563eb" size={14}/> {appointment?.bookingTime || "Not available"}</strong>
              </div>
              <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Booking Status</span>
                <strong className={`inline-status ${bookingStatus}`} style={{ display: 'inline-block', marginTop: '4px' }}>{prettyText(bookingStatus)}</strong>
              </div>
            </div>
          </div>

          {/* PAYMENT SUMMARY */}
          <div className="appointment-detail-section" style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '24px', marginBottom: '24px', boxShadow: '0 4px 24px rgba(0,0,0,0.04)', border: '1px solid #f1f5f9' }}>
            <div className="appointment-section-heading" style={{ marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '16px', display: 'flex', alignItems: 'center' }}>
              <div style={{ backgroundColor: '#fce7f3', color: '#9333ea', padding: '12px', borderRadius: '12px', marginRight: '16px' }}>
                <FaReceipt size={20} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: '600' }}>Payment Summary</h3>
                <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>Payment mode, status, amount, and transaction references.</p>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
              <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Amount</span>
                <strong style={{ fontSize: '1.25rem', color: '#2563eb', display: 'flex', alignItems: 'center', gap: '4px' }}><FaRupeeSign size={16}/> {formatMoney(appointment?.amount).replace('Rs ', '')}</strong>
              </div>
              <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Payment Method</span>
                <strong style={{ fontSize: '1.1rem', color: '#1e293b' }}>{paymentMethod}</strong>
              </div>
              <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Payment Status</span>
                <strong className={`inline-status ${paymentStatus}`} style={{ display: 'inline-block', marginTop: '4px' }}>{prettyText(paymentStatus)}</strong>
              </div>
              {appointment?.razorpayPaymentId && (
                <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', gridColumn: '1 / -1' }}>
                  <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Payment ID</span>
                  <strong style={{ fontSize: '1rem', color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }} title={appointment.razorpayPaymentId}>{appointment.razorpayPaymentId}</strong>
                </div>
              )}
              {appointment?.razorpayRefundId && (
                <div style={{ padding: '16px', backgroundColor: '#fef2f2', borderRadius: '12px', border: '1px solid #fecdd3', gridColumn: '1 / -1' }}>
                  <span style={{ display: 'block', fontSize: '0.85rem', color: '#be123c', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Refund ID</span>
                  <strong style={{ fontSize: '1rem', color: '#9f1239', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }} title={appointment.razorpayRefundId}>{appointment.razorpayRefundId}</strong>
                </div>
              )}
            </div>
          </div>

          {/* PAYMENT RECEIPT */}
          <div className="payment-receipt-card" style={{ marginTop: '24px' }}>
            <div className="receipt-topbar">
              <div>
                <span>Medical appointment receipt / invoice</span>
                <h3>{receiptNumber}</h3>
              </div>
              <strong className={`receipt-status ${paymentStatus}`}>
                {prettyText(paymentStatus)}
              </strong>
            </div>

            <div className="receipt-brand-row">
              <div>
                <strong>Anand Hospital</strong>
                <span>Official consultation payment receipt</span>
              </div>
              <FaFileInvoice />
            </div>

            <div className="receipt-info-grid">
              <article>
                <span>Receipt Generated</span>
                <strong>{formatDateTime(generatedAt)}</strong>
              </article>
              <article>
                <span>Receipt Number</span>
                <strong>{receiptNumber}</strong>
              </article>
              <article>
                <span>Patient Name</span>
                <strong>{appointment?.clientName || user?.name || "Patient"}</strong>
              </article>
              <article>
                <span>Doctor Name</span>
                <strong>{appointment?.doctorName || "Doctor details"}</strong>
              </article>
              <article>
                <span>Appointment Details</span>
                <strong>{appointment?.bookingDate || "Date pending"} at {appointment?.bookingTime || "Time pending"}</strong>
              </article>
              <article>
                <span>Payment Date & Time</span>
                <strong>{isReceiptReady ? formatDateTime(appointment?.paidAt) : "After payment completion"}</strong>
              </article>
              <article>
                <span>Payment Mode</span>
                <strong>{paymentMethod}</strong>
              </article>
              <article>
                <span>Transaction ID</span>
                <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }} title={transactionId}>{transactionId}</strong>
              </article>
              <article>
                <span>Payment Status</span>
                <strong className={`inline-status ${paymentStatus}`}>{prettyText(paymentStatus)}</strong>
              </article>
              <article>
                <span>Amount Paid</span>
                <strong>{formatMoney(appointment?.amount)}</strong>
              </article>
            </div>

            <div className="receipt-total-row">
              <span>Amount paid</span>
              <strong>{formatMoney(appointment?.amount)}</strong>
            </div>

            <div className="receipt-verification-row">
              <div className="receipt-qr-box">
                <FaQrcode />
                <span>Verify: {receiptNumber}</span>
              </div>
              <p>This receipt is generated electronically for the booked medical appointment and can be verified using the receipt number and transaction ID.</p>
            </div>

            <div className="receipt-note">
              {isReceiptReady
                ? "This receipt confirms successful appointment payment."
                : "Receipt will be valid after payment is marked paid."}
            </div>

            <div className="receipt-authority-row">
              <div className="receipt-signature-box">
                <span>Authorized Doctor Signature</span>
                <div>
                  <img src={doctorSignature} alt={`${appointment?.doctorName || "Doctor"} signature`} />
                </div>
                <strong>{appointment?.doctorName || "Doctor"}</strong>
              </div>
              <div className="receipt-stamp-box">
                <span>Official Clinic/Hospital Stamp</span>
                <div className="official-stamp-mark" aria-label="Anand Hospital official stamp">
                  <span>Anand</span>
                  <strong>Hospital</strong>
                  <FaStamp />
                  <em>Official Stamp</em>
                  <small>Verified Medical Receipt</small>
                </div>
                <strong>Anand Hospital</strong>
              </div>
            </div>

            <div className="receipt-print-actions">
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => window.print()}
                disabled={!isReceiptReady}
              >
                <FaPrint /> Print Receipt
              </button>
              <button
                className="btn btn-light"
                type="button"
                onClick={() => window.print()}
                disabled={!isReceiptReady}
              >
                <FaDownload /> Save PDF
              </button>
            </div>
          </div>
            </>
          )}

          {activeTab === 'management' && (
            <>
            {/* Visual Appointment Timeline copied here for tracking */}
            <div className="appointment-timeline-visual mb-5">
              <h4 className="fs-6 mb-3 fw-bold text-muted text-uppercase tracking-wider">Lifecycle Timeline</h4>
              <div className="d-flex align-items-center justify-content-between position-relative px-2">
                <div className="timeline-line position-absolute top-50 start-0 end-0 translate-middle-y z-0" style={{ height: "3px", backgroundColor: "var(--border-color)", left: "30px", right: "30px" }}></div>
                <div className="timeline-line-active position-absolute top-50 start-0 translate-middle-y z-0" style={{ height: "3px", backgroundColor: bookingStatus === 'cancel' || bookingStatus === 'missed' ? "var(--bs-danger)" : "var(--bs-primary)", width: bookingStatus === 'pending' ? '10%' : bookingStatus === 'confirmed' || bookingStatus === 'rescheduled' ? '50%' : '100%', transition: 'width 1s ease-in-out' }}></div>
                
                <div className="timeline-step position-relative z-1 text-center" style={{ width: "80px" }}>
                  <div className="step-circle mx-auto d-flex align-items-center justify-content-center text-white mb-2" style={{ width: "32px", height: "32px", borderRadius: "50%", backgroundColor: "var(--bs-primary)" }}>
                     <FaCheckCircle size={14}/>
                  </div>
                  <span className="small fw-bold d-block" style={{ fontSize: "11px" }}>Booked</span>
                </div>
                
                <div className="timeline-step position-relative z-1 text-center" style={{ width: "80px" }}>
                  <div className="step-circle mx-auto d-flex align-items-center justify-content-center text-white mb-2" style={{ width: "32px", height: "32px", borderRadius: "50%", backgroundColor: bookingStatus === 'pending' || bookingStatus === 'cancel' || bookingStatus === 'missed' ? "var(--border-color)" : "var(--bs-primary)", transition: 'background-color 0.5s ease-in-out 0.2s' }}>
                     <FaCheckCircle size={14}/>
                  </div>
                  <span className="small fw-bold d-block" style={{ fontSize: "11px" }}>{bookingStatus === 'rescheduled' ? 'Rescheduled' : 'Confirmed'}</span>
                </div>

                <div className="timeline-step position-relative z-1 text-center" style={{ width: "80px" }}>
                  <div className="step-circle mx-auto d-flex align-items-center justify-content-center text-white mb-2" style={{ width: "32px", height: "32px", borderRadius: "50%", backgroundColor: bookingStatus === 'completed' ? "var(--bs-success)" : bookingStatus === 'cancel' || bookingStatus === 'missed' ? "var(--bs-danger)" : "var(--border-color)", transition: 'background-color 0.5s ease-in-out 0.4s' }}>
                     {bookingStatus === 'cancel' || bookingStatus === 'missed' ? <FaTimes size={14}/> : <FaCheckCircle size={14}/>}
                  </div>
                  <span className="small fw-bold d-block" style={{ fontSize: "11px" }}>
                    {bookingStatus === 'cancel' ? 'Cancelled' : bookingStatus === 'missed' ? 'Missed' : 'Completed'}
                  </span>
                </div>
              </div>
            </div>

          {canReschedule && (
            <div className="appointment-detail-section" style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '24px', marginBottom: '24px', boxShadow: '0 4px 24px rgba(0,0,0,0.04)', border: '1px solid #f1f5f9' }}>
              <div className="appointment-section-heading" style={{ marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '16px', display: 'flex', alignItems: 'center' }}>
                <div style={{ backgroundColor: '#fef3c7', color: '#b45309', padding: '12px', borderRadius: '12px', marginRight: '16px' }}>
                  <FaCalendarAlt size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: '600' }}>Reschedule Appointment</h3>
                  <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>Choose a new date and time for this appointment.</p>
                </div>
              </div>
              <div className="row g-3 mb-4">
                <div className="col-md-4">
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#475569', fontSize: '0.9rem' }}>New Date</label>
                  <input
                    type="date"
                    className="form-control"
                    style={{ borderRadius: '8px', border: '1px solid #cbd5e1', padding: '10px 16px' }}
                    min={new Date().toISOString().slice(0, 10)}
                    value={rescheduleDate}
                    onChange={(event) => setRescheduleDate(event.target.value)}
                  />
                </div>
                <div className="col-md-4">
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#475569', fontSize: '0.9rem' }}>New Time</label>
                  <select className="form-select" style={{ borderRadius: '8px', border: '1px solid #cbd5e1', padding: '10px 16px' }} value={rescheduleTime} onChange={(event) => setRescheduleTime(event.target.value)}>
                    {timeSlots.map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </div>
                <div className="col-md-4">
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#475569', fontSize: '0.9rem' }}>Reason (Optional)</label>
                  <input
                    className="form-control"
                    style={{ borderRadius: '8px', border: '1px solid #cbd5e1', padding: '10px 16px' }}
                    value={rescheduleReason}
                    onChange={(event) => setRescheduleReason(event.target.value)}
                    placeholder="Brief reason for rescheduling"
                  />
                </div>
              </div>
              <div className="text-end">
                <button className="btn" style={{ backgroundColor: '#2563eb', color: '#fff', borderRadius: '8px', padding: '10px 24px', fontWeight: '600', border: 'none', transition: 'background-color 0.2s', opacity: rescheduling ? 0.7 : 1 }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#0d635c'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#2563eb'} type="button" onClick={handleReschedule} disabled={rescheduling}>
                  {rescheduling ? (<><span className="btn-spinner"> </span> Updating...</>) : "Confirm Reschedule"}
                </button>
              </div>
            </div>
          )}
            </>
          )}

          {activeTab === 'medical' && (
            <>
          <div className="appointment-detail-section" style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '24px', marginBottom: '24px', boxShadow: '0 4px 24px rgba(0,0,0,0.04)', border: '1px solid #f1f5f9' }}>
            <div className="appointment-section-heading" style={{ marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '16px', display: 'flex', alignItems: 'center' }}>
              <div style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '12px', borderRadius: '12px', marginRight: '16px' }}>
                <FaClock size={20} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: '600' }}>Reminders</h3>
                <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>Notification Center reminders scheduled for this visit.</p>
              </div>
            </div>
            <div className="d-flex flex-wrap gap-3">
              {(appointment?.reminders || []).map((reminder, index) => (
                <div key={`${reminder.type}-${index}`} className="flex-fill" style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px', minWidth: '250px', transition: 'all 0.2s ease', cursor: 'pointer' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}>
                  <div className="d-flex align-items-center mb-2">
                    <span className="badge" style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '6px 12px', borderRadius: '20px', fontWeight: '600' }}>{prettyText(reminder.type)}</span>
                  </div>
                  <strong style={{ color: '#334155', fontSize: '1rem', display: 'block', marginTop: '8px' }}>{reminder.message}</strong>
                </div>
              ))}
              {!appointment?.reminders?.length && (
                <div style={{ backgroundColor: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '12px', padding: '20px', width: '100%', textAlign: 'center', color: '#64748b' }}>
                  <strong>No reminders scheduled</strong>
                </div>
              )}
            </div>
          </div>

          <div className="appointment-detail-section" style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '24px', marginBottom: '24px', boxShadow: '0 4px 24px rgba(0,0,0,0.04)', border: '1px solid #f1f5f9' }}>
            <div className="appointment-section-heading" style={{ marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '16px', display: 'flex', alignItems: 'center' }}>
              <div style={{ backgroundColor: '#e0e7ff', color: '#4338ca', padding: '12px', borderRadius: '12px', marginRight: '16px' }}>
                <FaFileUpload size={20} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: '600' }}>Medical Reports & Documents</h3>
                <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>Upload prescriptions, lab reports, X-rays or view uploaded documents.</p>
              </div>
            </div>
            
            <div className="medical-reports-container mb-4">
              <div className="medical-reports-list mb-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
                {medicalReports.length > 0 ? (
                  medicalReports.map((report, idx) => {
                    const reportUrl = typeof report?.url === "string" ? report.url : "";
                    const reportName = report?.name || report?.filename || "Medical report";
                    const uploadedAt = report?.uploadedAt ? new Date(report.uploadedAt) : null;
                    const uploadDate = uploadedAt && !Number.isNaN(uploadedAt.getTime())
                      ? uploadedAt.toLocaleDateString()
                      : "Date not available";

                    return (
                      <div key={idx} className="medical-report-item d-flex align-items-center justify-content-between p-3" style={{ border: '1px solid #e2e8f0', borderRadius: '12px', backgroundColor: '#f8fafc', transition: 'all 0.2s ease' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor = '#cbd5e1'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = '#e2e8f0'; }}>
                        <div className="d-flex align-items-center gap-3">
                          <div style={{ padding: '10px', backgroundColor: '#fff', borderRadius: '10px', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                            {report?.type === 'prescription' ? <FaFileAlt color="#4f46e5" size={24} /> :
                             report?.type === 'lab_report' ? <FaFilePdf color="#dc2626" size={24} /> :
                             report?.type === 'xray' ? <FaFileImage color="#16a34a" size={24} /> :
                             <FaFileAlt color="#64748b" size={24} />}
                          </div>
                          <div>
                            <strong className="d-block" style={{ color: '#1e293b', fontSize: '0.95rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '150px' }}>{reportName}</strong>
                            <small style={{ color: '#64748b', fontSize: '0.8rem' }}>{uploadDate}</small>
                          </div>
                        </div>
                        <a href={reportUrl} download={reportName} target="_blank" rel="noopener noreferrer" className={`btn btn-sm ${reportUrl ? "" : "disabled"}`} style={{ backgroundColor: '#eff6ff', color: '#4f46e5', border: 'none', borderRadius: '8px', padding: '6px 12px', fontWeight: '600' }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#e0e7ff'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#eff6ff'}>
                          View
                        </a>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-muted p-4 text-center w-100" style={{ border: '1px dashed #cbd5e1', borderRadius: '12px', backgroundColor: '#f8fafc' }}>
                    <FaFileAlt size={32} color="#94a3b8" style={{ marginBottom: '12px' }} />
                    <p style={{ margin: 0, color: '#64748b' }}>No medical reports uploaded yet.</p>
                  </div>
                )}
              </div>

              <div 
                className="upload-report-box p-4" 
                style={{ 
                  border: isDragging ? '2px dashed #2563eb' : '2px dashed #cbd5e1', 
                  borderRadius: '16px', 
                  backgroundColor: isDragging ? '#eff6ff' : '#f8fafc',
                  transition: 'all 0.2s ease',
                  textAlign: 'center'
                }}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
              >
                <div style={{ marginBottom: '16px', color: isDragging ? '#2563eb' : '#64748b' }}>
                  <FaFileUpload size={36} />
                  <h5 className="fs-6 mt-2 mb-1" style={{ color: '#1e293b', fontWeight: '600' }}>Drag & Drop or Click to Upload</h5>
                  <p style={{ fontSize: '0.85rem', margin: 0 }}>Supported formats: PDF, JPG, PNG (Max 5MB)</p>
                </div>
                <div className="row g-3 align-items-center justify-content-center text-start">
                  <div className="col-md-3">
                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.8rem', fontWeight: '600', color: '#475569' }}>Document Type</label>
                    <select className="form-select" style={{ borderRadius: '8px', border: '1px solid #cbd5e1' }} value={reportType} onChange={(e) => setReportType(e.target.value)}>
                      <option value="report">General Report</option>
                      <option value="prescription">Prescription</option>
                      <option value="lab_report">Lab Report</option>
                      <option value="xray">X-Ray / Scan</option>
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.8rem', fontWeight: '600', color: '#475569' }}>Document Name</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      style={{ borderRadius: '8px', border: '1px solid #cbd5e1' }}
                      placeholder="e.g. Blood Test Result" 
                      value={reportName}
                      onChange={(e) => setReportName(e.target.value)}
                    />
                  </div>
                  <div className="col-md-3">
                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.8rem', fontWeight: '600', color: '#475569' }}>Select File</label>
                    <input 
                      type="file" 
                      className="form-control" 
                      style={{ borderRadius: '8px', border: '1px solid #cbd5e1' }}
                      accept=".pdf,.jpg,.jpeg,.png" 
                      onChange={handleFileUpload}
                    />
                  </div>
                  <div className="col-md-2" style={{ alignSelf: 'flex-end' }}>
                    <button 
                      className="btn w-100" 
                      style={{ backgroundColor: '#2563eb', color: '#fff', borderRadius: '8px', fontWeight: '600', padding: '8px 16px' }}
                      onClick={submitReportUpload} 
                      disabled={isUploading || !reportFile}
                    >
                      {isUploading ? "Uploading..." : "Upload"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {(appointment?.diagnosis || appointment?.prescription || appointment?.followUpAdvice) && (
            <div className="appointment-detail-section" style={{ backgroundColor: '#eff6ff', borderRadius: '16px', padding: '24px', marginBottom: '24px', boxShadow: '0 4px 24px rgba(0,0,0,0.04)', border: '1px solid #dbeafe', borderLeft: '6px solid #2563eb' }}>
              <div className="appointment-section-heading" style={{ marginBottom: '20px', borderBottom: '1px solid #dbeafe', paddingBottom: '16px', display: 'flex', alignItems: 'center' }}>
                <div style={{ backgroundColor: '#fff', color: '#2563eb', padding: '12px', borderRadius: '12px', marginRight: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                  <FaUserMd size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: '600' }}>Doctor's Notes & Prescription</h3>
                  <p style={{ margin: '4px 0 0', color: '#2563eb', fontSize: '0.9rem' }}>Consultation details provided by your doctor.</p>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
                {appointment?.diagnosis && (
                  <div style={{ padding: '16px', backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                    <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '600' }}>Diagnosis</span>
                    <strong style={{ fontSize: '1.1rem', color: '#1e293b' }}>{appointment.diagnosis}</strong>
                  </div>
                )}
                {appointment?.prescription && (
                  <div style={{ padding: '16px', backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                    <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '600' }}>Prescription</span>
                    <strong style={{ fontSize: '1.05rem', color: '#1e293b', whiteSpace: "pre-line", display: 'block', lineHeight: '1.5' }}>{appointment.prescription}</strong>
                  </div>
                )}
                {appointment?.followUpAdvice && (
                  <div style={{ padding: '16px', backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                    <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '600' }}>Follow-Up Advice</span>
                    <strong style={{ fontSize: '1.1rem', color: '#1e293b' }}>{appointment.followUpAdvice}</strong>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* QUICK PATIENT HISTORY */}
          <div className="appointment-detail-section" style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '24px', marginBottom: '24px', boxShadow: '0 4px 24px rgba(0,0,0,0.04)', border: '1px solid #f1f5f9' }}>
            <div className="appointment-section-heading" style={{ marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '16px', display: 'flex', alignItems: 'center' }}>
              <div style={{ backgroundColor: '#dcfce7', color: '#047857', padding: '12px', borderRadius: '12px', marginRight: '16px' }}>
                <FaUserMd size={20} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: '600' }}>Quick Patient History</h3>
                <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>Your previous visits, doctors, reviews, and last visit summary.</p>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
              <div style={{ padding: '20px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', transition: 'transform 0.2s', cursor: 'default' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'none'}>
                <span style={{ fontSize: '2rem', fontWeight: '700', color: '#2563eb', marginBottom: '8px' }}>{patientHistory.totalAppointments || 0}</span>
                <strong style={{ color: '#475569', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Appointments</strong>
              </div>
              <div style={{ padding: '20px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', transition: 'transform 0.2s', cursor: 'default' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'none'}>
                <span style={{ fontSize: '1.2rem', fontWeight: '700', color: '#0369a1', marginBottom: '8px', minHeight: '38px', display: 'flex', alignItems: 'center' }}>{patientHistory.lastVisitDate || "N/A"}</span>
                <strong style={{ color: '#475569', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Last Visit Date</strong>
              </div>
              <div style={{ padding: '20px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', transition: 'transform 0.2s', cursor: 'default' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'none'}>
                <span style={{ fontSize: '1.1rem', fontWeight: '700', color: '#b45309', marginBottom: '8px', minHeight: '38px', display: 'flex', alignItems: 'center' }}>{patientHistory.previousDoctors?.join(", ") || "None"}</span>
                <strong style={{ color: '#475569', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Previous Doctors</strong>
              </div>
              <div style={{ padding: '20px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', transition: 'transform 0.2s', cursor: 'default' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'none'}>
                <span style={{ fontSize: '2rem', fontWeight: '700', color: '#6d28d9', marginBottom: '8px' }}>{patientHistory.previousReviews?.length || 0}</span>
                <strong style={{ color: '#475569', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Previous Reviews</strong>
              </div>
            </div>
          </div>
            </>
          )}

          {!appointment && (
            <div className="appointment-details-empty">
              {loading ? "Loading appointment details..." : "Appointment details not found."}
            </div>
          )}
          </div>
        </div>
      </section>
    </main>
  );
};

export default AppointmentDetails;
