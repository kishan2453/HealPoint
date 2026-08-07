import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../../Api/API";

const DoctorVerificationDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDoctorDetails = async () => {
      try {
        const res = await API.get(`/doctors/get-details/${id}`);
        setDoctor(res.data.doctor);
        setLoading(false);
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    };

    fetchDoctorDetails();
  }, [id]);

  const handleUpdateStatus = async (status) => {
    try {
      await API.patch(`/doctors/update-verification-status/${id}`, { status });
      navigate("/doctors/verification");
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  const renderDocumentLink = (url, label) => {
    if (!url) return <p>{label}: Not Uploaded</p>;
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
        {label}
      </a>
    );
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  if (!doctor) return <div>No doctor found.</div>;

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Doctor Verification Details</h1>
      <div className="bg-white shadow-md rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-2">{doctor.name}</h2>
        <p><strong>Speciality:</strong> {doctor.speciality}</p>
        <p><strong>Email:</strong> {doctor.email}</p>
        <p><strong>Phone:</strong> {doctor.phone}</p>
        <p><strong>Current Status:</strong> {doctor.verificationStatus}</p>

        <div className="mt-4">
          <h3 className="text-lg font-semibold">Documents</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
            {renderDocumentLink(doctor.passportPhotoUrl, "Passport Photo")}
            {renderDocumentLink(doctor.medicalCouncilRegistrationUrl, "Medical Council Registration")}
            {renderDocumentLink(doctor.governmentRegistrationUrl, "Government Registration")}
            {renderDocumentLink(doctor.medicalLicenseUrl, "Medical License")}
            {renderDocumentLink(doctor.mbbsCertificateUrl, "MBBS Certificate")}
            {renderDocumentLink(doctor.mdMsCertificateUrl, "MD/MS Certificate")}
            {renderDocumentLink(doctor.specializationCertificateUrl, "Specialization Certificate")}
            {renderDocumentLink(doctor.governmentIdUrl, "Government ID")}
            {renderDocumentLink(doctor.aadhaarPanUrl, "Aadhaar/PAN")}
            {renderDocumentLink(doctor.hospitalAffiliationLetterUrl, "Hospital Affiliation Letter")}
            <div>
              <h4 className="font-semibold">Experience Certificates:</h4>
              {doctor.experienceCertificatesUrls?.length > 0 ? (
                doctor.experienceCertificatesUrls.map((url, index) => (
                  <div key={index}>{renderDocumentLink(url, `Certificate ${index + 1}`)}</div>
                ))
              ) : (
                <p>Not Uploaded</p>
              )}
            </div>
            <div>
              <h4 className="font-semibold">Additional Certificates:</h4>
              {doctor.additionalCertificatesUrls?.length > 0 ? (
                doctor.additionalCertificatesUrls.map((url, index) => (
                  <div key={index}>{renderDocumentLink(url, `Certificate ${index + 1}`)}</div>
                ))
              ) : (
                <p>Not Uploaded</p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <h3 className="text-lg font-semibold">Actions</h3>
          <div className="flex space-x-2 mt-2">
            <button onClick={() => handleUpdateStatus("Verified")} className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600">Verify</button>
            <button onClick={() => handleUpdateStatus("Rejected")} className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600">Reject</button>
            <button onClick={() => handleUpdateStatus("Suspended")} className="px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600">Suspend</button>
            <button onClick={() => handleUpdateStatus("Blocked")} className="px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-800">Block</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorVerificationDetails;
