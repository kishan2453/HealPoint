import React, { useEffect, useState } from "react";
import "./User.css";
import { useDispatch, useSelector } from "react-redux";
// import { useNavigate } from "react-router";
import { updateUserData } from "../../redux/actions/authActions";
import toast from "../../utils/notify";
import { reset } from "../../redux/slice/authSlice";
import { imageSrc } from "../../utils/imageSrc";
import {
  FaBirthdayCake,
  FaCamera,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaSave,
  FaTimes,
  FaUser,
  FaVenusMars,
} from "react-icons/fa";

const getInitials = (name = "Patient") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const EditUserProfile = ({ isOpen, onClose }) => {
  const dispatch = useDispatch();
  // const navigate = useNavigate();

  const [name, setName] = useState("");
  const [gender, setGender] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [address, setAddress] = useState("");
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  // useEffect(() => {
  //   const localData = localStorage.getItem("appData");
  //   const appData = JSON.parse(localData);
  //   if (appData) {
  //     const id = appData?.user?._id;
  //     dispatch(getLoginUserDetails(id));
  //     dispatch(reset());
  //   }
  // }, [dispatch]);
  const { user, success, error } = useSelector((state) => state.auth);

  useEffect(() => {
    if (user) {
      setName(user?.name);
      setPhone(user?.phone || "");
      setGender(user?.gender || "");
      setDob(user?.dob || "");
      setAddress(user?.address || "");
      setImage(null);
      setImagePreview("");
      setImageFailed(false);
    }
  }, [user]);

  const handleImageChange = (event) => {
    const file = event.target.files[0];
    setImage(file || null);
    setImagePreview(file ? URL.createObjectURL(file) : "");
    setImageFailed(false);
  };

  //handle update
  const handleUpdate = (id) => {
    const formData = new FormData();
    if (image) {
      formData.append("image", image);
    }
    formData.append("name", name);
    formData.append("phone", phone);
    formData.append("dob", dob);
    formData.append("address", address);
    formData.append("gender", gender);
    dispatch(reset());
    dispatch(updateUserData({ id, formData }));
  };

  useEffect(() => {
    if (success) {
      toast.success("Patient updated!");
      dispatch(reset());
      onClose();
    }
    if (error) {
      toast.error(error);
    }
  }, [dispatch, success, error, onClose]);

  if (!isOpen) return null;
  const avatarSrc = imageFailed ? "" : imagePreview || imageSrc(user?.image);

  return (
    <>
      <div className="editModal modal d-block" tabIndex={-1}>
        <div className="edit-profile-backdrop" onClick={onClose} />
        <div className="modal-dialog edit-profile-dialog">
          <div className="modal-content edit-profile-card">
            <div className="modal-header edit-profile-header">
              <div>
                <span>Patient account</span>
                <h5 className="modal-title">Edit Your Profile</h5>
              </div>
              <button
                type="button"
                className="edit-profile-close"
                data-bs-dismiss="modal"
                aria-label="Close"
                onClick={onClose}
              >
                <FaTimes />
              </button>
            </div>
            <div className="modal-body edit-profile-body">
              <div className="edit-profile-photo">
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt={name ? `${name} profile` : "Patient profile"}
                    width={208}
                    height={208}
                    loading="eager"
                    decoding="async"
                    className="hd-profile-image"
                    onError={() => setImageFailed(true)}
                  />
                ) : (
                  <div className="edit-profile-avatar-fallback">
                    {getInitials(name)}
                  </div>
                )}
                <div>
                  <strong>{name || "Patient name"}</strong>
                  <span>{user?.email || "Email not added"}</span>
                  <label className="edit-profile-upload">
                    <FaCamera />
                    Upload photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                    />
                  </label>
                </div>
              </div>

              <div className="edit-profile-grid">
                <label className="edit-profile-field">
                  <span><FaUser /> Full name</span>
                  <input
                    type="text"
                    placeholder="Enter full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label className="edit-profile-field">
                  <span><FaPhoneAlt /> Phone</span>
                  <input
                    type="tel"
                    placeholder="Enter phone number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </label>
                <label className="edit-profile-field">
                  <span><FaVenusMars /> Gender</span>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                  >
                    <option value="">Select Gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </label>
                <label className="edit-profile-field">
                  <span><FaBirthdayCake /> Date of birth</span>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                  />
                </label>
                <label className="edit-profile-field edit-profile-wide">
                  <span><FaMapMarkerAlt /> Address</span>
                  <textarea
                    placeholder="Enter address"
                    value={address}
                    rows={3}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </label>
              </div>
            </div>
            <div className="modal-footer edit-profile-footer">
              <button
                type="button"
                className="btn btn-light"
                data-bs-dismiss="modal"
                onClick={onClose}
              >
                <FaTimes /> Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleUpdate(user?._id)}
              >
                <FaSave /> Save changes
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default EditUserProfile;
