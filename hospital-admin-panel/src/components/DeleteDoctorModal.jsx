import React from "react";
import { FaExclamationTriangle } from "react-icons/fa";

function DeleteDoctorModal({ doctor, onCancel, onConfirm, deleting }) {
  if (!doctor) return null;
  return (
    <div className="modal-backdrop" onMouseDown={onCancel}>
      <div
        className="detail-modal delete-doctor-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-doctor-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="delete-doctor-icon">
          <FaExclamationTriangle />
        </div>
        <h2 id="delete-doctor-title">Delete Doctor</h2>
        <p>
          Are you sure you want to delete{" "}
          <strong>Dr. {doctor.name || "this doctor"}</strong>?
        </p>
        <p className="delete-doctor-note">
          This will deactivate the doctor. Their record and all past appointment
          history will remain intact, but they will no longer be bookable in the
          User Portal.
        </p>
        <div className="delete-doctor-actions">
          <button
            type="button"
            className="doctor-form-cancel"
            onClick={onCancel}
            disabled={deleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="doctor-form-submit delete-doctor-confirm"
            onClick={onConfirm}
            disabled={deleting}
          >
            {deleting ? "Deleting…" : "Delete Doctor"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeleteDoctorModal;
