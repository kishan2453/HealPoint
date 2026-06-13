import React, { useEffect } from "react";
import Layout from "../../components/Layout/Layout";
import { useDispatch, useSelector } from "react-redux";
import { getUserDetails } from "../../redux/actions/userAction";
import { useNavigate, useParams } from "react-router-dom";

const getPatientImage = (image) => {
  if (!image) return "https://placehold.co/160x160?text=Patient";
  return /^(https?:|data:|blob:)/i.test(image)
    ? image
    : `data:image/jpeg;base64,${image}`;
};

const valueOrNA = (value) => value || "NA";

const UserDetails = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    dispatch(getUserDetails(id));
  }, [dispatch, id]);

  const { user, appoinmtents } = useSelector((state) => state.user);
  const appointments = appoinmtents || [];
  const completedCount = appointments.filter(
    (appointment) => appointment?.status === "completed"
  ).length;
  const pendingCount = appointments.filter(
    (appointment) => appointment?.status === "pending"
  ).length;
  const totalAmount = appointments.reduce(
    (sum, appointment) => sum + Number(appointment?.amount || 0),
    0
  );

  return (
    <Layout>
      <section className="patient-details-page">
        <section className="patient-details-hero">
          <div>
            <span className="patient-details-kicker">Patient profile</span>
            <h1>Patient Details</h1>
            <p>
              Review patient contact information, appointment activity, payment
              preference, and booking history.
            </p>
          </div>
          <button className="btn btn-light" onClick={() => navigate("/all-users")}>
            Back
          </button>
        </section>

        <div className="patient-details-shell">
          <aside className="patient-profile-panel">
            <img
              src={getPatientImage(user?.image)}
              alt={user?.name ? `${user.name} profile` : "Patient profile"}
            />
            <h2>{user?.name || "Patient name"}</h2>
            <p>{user?.email || "Email not added"}</p>
            <div className="patient-contact-list">
              <div>
                <span>Phone</span>
                <strong>{valueOrNA(user?.phone)}</strong>
              </div>
              <div>
                <span>Address</span>
                <strong>{valueOrNA(user?.address)}</strong>
              </div>
            </div>
          </aside>

          <div className="patient-details-main">
            <div className="patient-stats-grid">
              <div className="patient-stat-card">
                <span>Total Appointments</span>
                <strong>{appointments.length}</strong>
              </div>
              <div className="patient-stat-card">
                <span>Completed</span>
                <strong>{completedCount}</strong>
              </div>
              <div className="patient-stat-card">
                <span>Pending</span>
                <strong>{pendingCount}</strong>
              </div>
              <div className="patient-stat-card">
                <span>Total Fees</span>
                <strong>{totalAmount ? `Rs. ${totalAmount}` : "NA"}</strong>
              </div>
            </div>

            <section className="patient-history-card">
              <div className="patient-history-head">
                <div>
                  <h3>Appointment History</h3>
                  <p>All bookings connected with this patient profile.</p>
                </div>
              </div>
              <div
                className={`admin-table-scroll ${
                  appointments.length > 10 ? "is-scrollable" : ""
                }`}
              >
                <table className="table">
                  <thead>
                    <tr>
                      <th>SN</th>
                      <th>Date</th>
                      <th>Doctor ID</th>
                      <th>Fees</th>
                      <th>Status</th>
                      <th>Payment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((a, i) => (
                      <tr key={i + 1}>
                        <td>{i + 1}</td>
                        <td>{valueOrNA(a?.slotDate)}</td>
                        <td>{valueOrNA(a?.doctorId)}</td>
                        <td>{a?.amount ? `Rs. ${a.amount}` : "NA"}</td>
                        <td>
                          <span className={`status-pill ${a?.status || "pending"}`}>
                            {valueOrNA(a?.status)}
                          </span>
                        </td>
                        <td>{a?.payment ? "Online" : "Cash"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!appointments.length && (
                <div className="empty-state">No appointments found for this patient.</div>
              )}
            </section>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default UserDetails;
