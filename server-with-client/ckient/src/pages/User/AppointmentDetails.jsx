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
      <path d="M32 92 C78 42, 118 119, 160 70 S232 50, 258 82 S322 102, 388 56" fill="none" stroke="#0f766e" stroke-width="4" stroke-linecap="round"/>
      <text x="210" y="82" text-anchor="middle" font-family="Brush Script MT, Segoe Script, cursive" font-size="44" fill="#0f172a">${safeName}</text>
      <line x1="56" y1="108" x2="364" y2="108" stroke="#0f766e" stroke-width="2" stroke-dasharray="7 7"/>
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
  
  const [reportFile, setReportFile] = useState(null);
  const [reportFileMeta, setReportFileMeta] = useState(null);
  const [reportName, setReportName] = useState("");
  const [reportType, setReportType] = useState("report");
  const [isUploading, setIsUploading] = useState(false);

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

  const handleReschedule = async () => {
    const slotDate = toSlotDate(rescheduleDate);
    if (!slotDate || !rescheduleTime) {
      toast.error("Please select a valid appointment date and time");
      return;
    }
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
        <Link className="btn btn-primary" to="/user/appointments">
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

        <div className="appointment-details-card">
          <div className="appointment-detail-section">
            <div className="appointment-section-heading">
              <FaUserMd />
              <div>
                <h3>Doctor Information</h3>
                <p>Contact details for your consultation.</p>
              </div>
            </div>
            <div className="appointment-info-grid">
              <article>
                <span>Doctor Name</span>
                <strong>{appointment?.doctorName || "Not available"}</strong>
              </article>
              <article>
                <span>Phone</span>
                <strong><FaPhoneAlt /> {appointment?.doctorPhone || "Not available"}</strong>
              </article>
              <article>
                <span>Email</span>
                <strong><FaEnvelope /> {appointment?.doctorEmail || "Not available"}</strong>
              </article>
            </div>
          </div>

          <div className="appointment-detail-section">
            <div className="appointment-section-heading">
              <FaCalendarAlt />
              <div>
                <h3>Booking Schedule</h3>
                <p>Your selected appointment date and time.</p>
              </div>
            </div>
            <div className="appointment-info-grid compact">
              <article>
                <span>Date</span>
                <strong>{appointment?.bookingDate || "Not available"}</strong>
              </article>
              <article>
                <span>Time</span>
                <strong><FaClock /> {appointment?.bookingTime || "Not available"}</strong>
              </article>
              <article>
                <span>Booking Status</span>
                <strong className={`inline-status ${bookingStatus}`}>{prettyText(bookingStatus)}</strong>
              </article>
            </div>
            
            {/* Visual Appointment Timeline */}
            <div className="appointment-timeline-visual mt-4 pt-3 border-top">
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
          </div>

          {canReschedule && (
            <div className="appointment-detail-section">
              <div className="appointment-section-heading">
                <FaCalendarAlt />
                <div>
                  <h3>Reschedule Appointment</h3>
                  <p>Choose a new date and time for this appointment.</p>
                </div>
              </div>
              <div className="appointment-info-grid compact">
                <article>
                  <span>New Date</span>
                  <input
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={rescheduleDate}
                    onChange={(event) => setRescheduleDate(event.target.value)}
                  />
                </article>
                <article>
                  <span>New Time</span>
                  <select value={rescheduleTime} onChange={(event) => setRescheduleTime(event.target.value)}>
                    {timeSlots.map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </article>
                <article className="wide">
                  <span>Reason</span>
                  <input
                    value={rescheduleReason}
                    onChange={(event) => setRescheduleReason(event.target.value)}
                    placeholder="Optional reason"
                  />
                </article>
              </div>
              <button className="btn btn-primary" type="button" onClick={handleReschedule}>
                Reschedule Appointment
              </button>
            </div>
          )}

          <div className="appointment-detail-section">
            <div className="appointment-section-heading">
              <FaClock />
              <div>
                <h3>Reminders</h3>
                <p>Notification Center reminders scheduled for this visit.</p>
              </div>
            </div>
            <div className="appointment-info-grid">
              {(appointment?.reminders || []).map((reminder, index) => (
                <article key={`${reminder.type}-${index}`}>
                  <span>{prettyText(reminder.type)}</span>
                  <strong>{reminder.message}</strong>
                </article>
              ))}
              {!appointment?.reminders?.length && <article><span>Status</span><strong>No reminders scheduled</strong></article>}
            </div>
          </div>

          <div className="appointment-detail-section">
            <div className="appointment-section-heading">
              <FaFileUpload />
              <div>
                <h3>Medical Reports & Documents</h3>
                <p>Upload prescriptions, lab reports, X-rays or view uploaded documents.</p>
              </div>
            </div>
            
            <div className="medical-reports-container mb-4">
              <div className="medical-reports-list mb-3">
                {medicalReports.length > 0 ? (
                  medicalReports.map((report, idx) => {
                    const reportUrl = typeof report?.url === "string" ? report.url : "";
                    const reportName = report?.name || report?.filename || "Medical report";
                    const uploadedAt = report?.uploadedAt ? new Date(report.uploadedAt) : null;
                    const uploadDate = uploadedAt && !Number.isNaN(uploadedAt.getTime())
                      ? uploadedAt.toLocaleDateString()
                      : "Date not available";

                    return (
                      <div key={idx} className="medical-report-item d-flex align-items-center justify-content-between p-3 border rounded mb-2">
                        <div className="d-flex align-items-center gap-3">
                          {report?.type === 'prescription' ? <FaFileAlt className="text-primary" size={24} /> :
                           report?.type === 'lab_report' ? <FaFilePdf className="text-danger" size={24} /> :
                           report?.type === 'xray' ? <FaFileImage className="text-success" size={24} /> :
                           <FaFileAlt className="text-secondary" size={24} />}
                          <div>
                            <strong className="d-block">{reportName}</strong>
                            <small className="text-muted">{uploadDate}</small>
                          </div>
                        </div>
                        <a href={reportUrl} download={reportName} target="_blank" rel="noopener noreferrer" className={`btn btn-sm btn-outline-primary ${reportUrl ? "" : "disabled"}`}>
                          <FaDownload /> View
                        </a>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-muted p-3 text-center border rounded bg-light">No medical reports uploaded yet.</div>
                )}
              </div>

              <div className="upload-report-box p-3 border rounded bg-light">
                <h5 className="fs-6 mb-3">Upload New Report</h5>
                <div className="row g-2 align-items-center">
                  <div className="col-md-3">
                    <select className="form-select form-select-sm" value={reportType} onChange={(e) => setReportType(e.target.value)}>
                      <option value="report">General Report</option>
                      <option value="prescription">Prescription</option>
                      <option value="lab_report">Lab Report</option>
                      <option value="xray">X-Ray / Scan</option>
                    </select>
                  </div>
                  <div className="col-md-4">
                    <input 
                      type="text" 
                      className="form-control form-control-sm" 
                      placeholder="Report Name (e.g. Blood Test)" 
                      value={reportName}
                      onChange={(e) => setReportName(e.target.value)}
                    />
                  </div>
                  <div className="col-md-3">
                    <input 
                      type="file" 
                      className="form-control form-control-sm" 
                      accept=".pdf,.jpg,.jpeg,.png" 
                      onChange={handleFileUpload}
                    />
                  </div>
                  <div className="col-md-2">
                    <button 
                      className="btn btn-sm btn-primary w-100" 
                      onClick={submitReportUpload} 
                      disabled={isUploading || !reportFile}
                    >
                      {isUploading ? "Uploading..." : "Upload"}
                    </button>
                  </div>
                </div>
                <small className="text-muted mt-2 d-block">Supported formats: PDF, JPG, PNG (Max 5MB)</small>
              </div>
            </div>
          </div>

          {(appointment?.diagnosis || appointment?.prescription || appointment?.followUpAdvice) && (
            <div className="appointment-detail-section" style={{ backgroundColor: "rgba(15, 118, 110, 0.05)", borderLeft: "4px solid #0f766e" }}>
              <div className="appointment-section-heading">
                <FaUserMd />
                <div>
                  <h3>Doctor's Notes & Prescription</h3>
                  <p>Consultation details provided by your doctor.</p>
                </div>
              </div>
              <div className="appointment-info-grid">
                {appointment?.diagnosis && (
                  <article className="wide">
                    <span>Diagnosis</span>
                    <strong>{appointment.diagnosis}</strong>
                  </article>
                )}
                {appointment?.prescription && (
                  <article className="wide">
                    <span>Prescription</span>
                    <strong style={{ whiteSpace: "pre-line" }}>{appointment.prescription}</strong>
                  </article>
                )}
                {appointment?.followUpAdvice && (
                  <article className="wide">
                    <span>Follow-Up Advice</span>
                    <strong>{appointment.followUpAdvice}</strong>
                  </article>
                )}
              </div>
            </div>
          )}

          <div className="appointment-detail-section">
            <div className="appointment-section-heading">
              <FaUserMd />
              <div>
                <h3>Quick Patient History</h3>
                <p>Your previous visits, doctors, reviews, and last visit summary.</p>
              </div>
            </div>
            <div className="appointment-info-grid">
              <article><span>Total Appointments</span><strong>{patientHistory.totalAppointments || 0}</strong></article>
              <article><span>Last Visit Date</span><strong>{patientHistory.lastVisitDate || "Not available"}</strong></article>
              <article className="wide"><span>Previous Doctors</span><strong>{patientHistory.previousDoctors?.join(", ") || "No previous doctors"}</strong></article>
              <article className="wide"><span>Previous Reviews</span><strong>{patientHistory.previousReviews?.length || 0}</strong></article>
            </div>
          </div>

          <div className="appointment-detail-section">
            <div className="appointment-section-heading">
              <FaReceipt />
              <div>
                <h3>Payment Summary</h3>
                <p>Payment mode, status, amount, and transaction references.</p>
              </div>
            </div>
            <div className="appointment-info-grid">
              <article>
                <span>Amount</span>
                <strong>{formatMoney(appointment?.amount)}</strong>
              </article>
              <article>
                <span>Payment Method</span>
                <strong>{paymentMethod}</strong>
              </article>
              <article>
                <span>Payment Status</span>
                <strong className={`inline-status ${paymentStatus}`}>{prettyText(paymentStatus)}</strong>
              </article>
              {appointment?.razorpayPaymentId && (
                <article className="wide">
                  <span>Payment ID</span>
                  <strong>{appointment.razorpayPaymentId}</strong>
                </article>
              )}
              {appointment?.razorpayRefundId && (
                <article className="wide">
                  <span>Refund ID</span>
                  <strong>{appointment.razorpayRefundId}</strong>
                </article>
              )}
            </div>
          </div>

          <div className="payment-receipt-card">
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
                <strong>{transactionId}</strong>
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

          {!appointment && (
            <div className="appointment-details-empty">
              {loading ? "Loading appointment details..." : "Appointment details not found."}
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export default AppointmentDetails;
