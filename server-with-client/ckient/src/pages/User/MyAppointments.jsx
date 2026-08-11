import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  cancelStatus,
  getAllAppointments,
} from "../../redux/actions/authActions";
import { Link } from "react-router";
import toast from "../../utils/notify";
import {
  FaCalendarAlt,
  FaEye,
  FaFilter,
  FaMoneyBillWave,
  FaSearch,
  FaTimes,
  FaUserMd,
} from "react-icons/fa";
import PremiumEmptyState from "../../components/common/PremiumEmptyState";
import { AppointmentCardSkeletonList } from "../../components/common/Skeletons";
import { getAppointmentDisplayId } from "../../utils/appointmentDisplayId";

const formatMoney = (value) => `Rs ${Number(value || 0).toLocaleString("en-IN")}`;
const statusLabels = {
  pending: "Pending",
  confirmed: "Confirmed",
  completed: "Completed",
  cancel: "Cancelled",
  rescheduled: "Rescheduled",
  missed: "Missed Appointment",
};
const prettyStatus = (value) => statusLabels[value] || (value || "pending").replace("_", " ");

const getDoctorName = (appointment) =>
  appointment?.doctorName || appointment?.doctorId?.name || "Doctor details";

const getDoctorContact = (appointment) =>
  appointment?.doctorEmail ||
  appointment?.doctorPhone ||
  appointment?.doctorId?.email ||
  appointment?.doctorId?.phone ||
  appointment?.doctorId?.speciality ||
  appointment?.doctorId?.department ||
  "Contact will be shared soon";

const getAppointmentTime = (appointment) =>
  appointment?.slotTime || appointment?.bookingTime || "Time pending";

const canCancelAppointment = (appointment) =>
  ["pending", "confirmed"].includes(appointment?.status);

const MyAppointments = () => {
  const dispatch = useDispatch();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState("");

  const loadAppointments = useCallback(() => {
    const localData = localStorage.getItem("appData");
    const appData = JSON.parse(localData);
    if (appData) {
      const id = appData?.user?._id;
      setAppointmentsLoading(true);
      dispatch(getAllAppointments(id))
        .unwrap()
        .catch(() => {})
        .finally(() => setAppointmentsLoading(false));
    }
  }, [dispatch]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const { appointments } = useSelector((state) => state.auth);
  const appointmentList = appointments || [];

  const filteredAppointments = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return appointmentList.filter((appointment) => {
      const statusMatch = statusFilter === "all" || appointment?.status === statusFilter;
      const textMatch =
        !query ||
        [
          appointment?.doctorName,
          getAppointmentDisplayId(appointment),
          appointment?.doctorId?.name,
          appointment?.doctorEmail,
          appointment?.doctorPhone,
          appointment?.doctorId?.email,
          appointment?.doctorId?.phone,
          appointment?.doctorId?.speciality,
          appointment?.doctorId?.department,
          appointment?.slotDate,
          appointment?.bookingDate,
          appointment?.slotTime,
          appointment?.bookingTime,
          appointment?.paymentMethod,
          appointment?.paymentStatus,
          appointment?.status,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query);

      return statusMatch && textMatch;
    });
  }, [appointmentList, searchTerm, statusFilter]);

  const appointmentStats = useMemo(
    () => [
      {
        label: "Total",
        value: appointmentList.length,
        icon: <FaCalendarAlt />,
      },
      {
        label: "Confirmed",
        value: appointmentList.filter((item) => item?.status === "confirmed").length,
        icon: <FaFilter />,
      },
      {
        label: "Completed",
        value: appointmentList.filter((item) => item?.status === "completed").length,
        icon: <FaUserMd />,
      },
      {
        label: "Total Fees",
        value: formatMoney(appointmentList.reduce((sum, item) => sum + Number(item?.amount || 0), 0)),
        icon: <FaMoneyBillWave />,
      },
    ],
    [appointmentList]
  );

  const handleCancel = async (id) => {
    if (cancellingId) return; // prevent duplicate cancel requests
    setCancellingId(id);
    try {
      await dispatch(cancelStatus(id)).unwrap();
      toast.success("Appointment cancelled successfully");
      loadAppointments();
    } catch (error) {
      toast.error(error);
    } finally {
      setCancellingId("");
    }
  };

  const renderBookingAction = (appointment) => {
    if (canCancelAppointment(appointment)) {
      return (
        <button
          className="btn btn-danger"
          onClick={() => handleCancel(appointment?._id)}
          disabled={cancellingId === appointment?._id}
        >
          {cancellingId === appointment?._id ? (
            <>
              <span className="btn-spinner"> </span> Cancelling...
            </>
          ) : (
            <>
              <FaTimes /> Cancel
            </>
          )}
        </button>
      );
    }

    return (
      <span className={`booking-action-badge ${appointment?.status}`}>
        {prettyStatus(appointment?.status) || "No action"}
      </span>
    );
  };

  return (
    <main className="my-appointments-page">
      <section className="my-appointments-hero">
        <div>
          <span>Patient appointments</span>
          <h1>My Appointments</h1>
          <p>Track bookings, payments, and appointment status from one clean view.</p>
        </div>
        <Link className="btn btn-primary" to="/doctors">
          <FaUserMd /> Book Doctor
        </Link>
      </section>

      <section className="my-appointment-stats">
        {appointmentStats.map((item) => (
          <article key={item.label}>
            <span>{item.icon}</span>
            <div>
              <strong>{item.value}</strong>
              <p>{item.label}</p>
            </div>
          </article>
        ))}
      </section>

      <section className="my-appointments-panel">
        <div className="my-appointments-toolbar">
          <label>
            <FaSearch />
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search doctor, date, payment..."
            />
          </label>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">All status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancel">Cancelled</option>
            <option value="rescheduled">Rescheduled</option>
            <option value="missed">Missed Appointment</option>
          </select>
        </div>

        {appointmentsLoading && <AppointmentCardSkeletonList count={4} />}

        <div className="my-appointments-list">
          {!appointmentsLoading &&
            filteredAppointments.map((appointment, index) => (
            <article className="my-appointment-card" key={appointment?._id || index}>
              <div className="my-appointment-date">
                <FaCalendarAlt />
                <strong>{appointment?.slotDate || appointment?.bookingDate || "Date pending"}</strong>
                <span>{getAppointmentTime(appointment)}</span>
              </div>
              <div className="my-appointment-main">
                <div>
                  <h3>{getDoctorName(appointment)}</h3>
                  <p>{getAppointmentDisplayId(appointment)} | {getDoctorContact(appointment)}</p>
                </div>
                <div className="my-appointment-badges">
                  <span className={`booking-status-badge ${appointment?.status}`}>
                    {prettyStatus(appointment?.status)}
                  </span>
                  <span className={`payment-status-badge ${appointment?.paymentStatus}`}>
                    {appointment?.paymentMethod === "online" ? "Online" : "Cash"} -{" "}
                    {prettyStatus(appointment?.paymentStatus)}
                  </span>
                </div>
              </div>
              <div className="my-appointment-actions">
                <strong>{formatMoney(appointment?.amount)}</strong>
                <Link className="btn btn-light" to={`/user/appointments/${appointment?._id}`}>
                  <FaEye /> Details
                </Link>
                {renderBookingAction(appointment)}
              </div>
            </article>
          ))}
        </div>

        {!appointmentsLoading && !filteredAppointments.length && (
          <PremiumEmptyState
            icon={FaCalendarAlt}
            title="No upcoming appointments."
            description="Your saved bookings and reminders will appear here. Book a new doctor appointment to get started."
            actionText="Find a Doctor"
            actionLink="/doctors"
          />
        )}
      </section>
    </main>
  );
};

export default MyAppointments;
