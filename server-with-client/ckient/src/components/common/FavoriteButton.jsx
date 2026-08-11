import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router";
import { FaHeart, FaRegHeart, FaSpinner } from "react-icons/fa";
import {
  addFavorite,
  removeFavorite,
} from "../../redux/actions/favoriteActions";
import toast from "../../utils/notify";
import "./FavoriteButton.css";

// Toggles a doctor in/out of the logged-in user's database-backed favorites.
// Shows inline loading state and prevents duplicate clicks while a request is
// already in flight for that doctor.
const FavoriteButton = ({ doctorId, variant = "default", labelOn = "Saved", labelOff = "Save" }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { favoriteIds = [], togglingIds = [] } = useSelector(
    (state) => state.favorite
  );
  const isStoredInDb =
    Array.isArray(favoriteIds) && favoriteIds.includes(String(doctorId));
  const isToggling =
    Array.isArray(togglingIds) && togglingIds.includes(String(doctorId));

  const handleToggle = async () => {
    const appData = JSON.parse(localStorage.getItem("appData") || "null");
    if (!appData?.token) {
      toast.error("Please login to save favorite doctors");
      navigate("/login");
      return;
    }
    if (isToggling) return; // prevent duplicate clicks

    try {
      if (isStoredInDb) {
        await dispatch(removeFavorite(doctorId)).unwrap();
        toast.success("Removed from favorites");
      } else {
        await dispatch(addFavorite(doctorId)).unwrap();
        toast.success("Added to favorites");
      }
    } catch (error) {
      toast.error(error);
    }
  };

  if (variant === "icon") {
    return (
      <button
        type="button"
        className={`favorite-toggle-icon ${isStoredInDb ? "active" : ""}`}
        onClick={handleToggle}
        disabled={isToggling}
        aria-pressed={isStoredInDb}
        aria-label={isStoredInDb ? "Remove from favorites" : "Add to favorites"}
        title={isStoredInDb ? "Remove from favorites" : "Add to favorites"}
      >
        {isToggling ? (
          <FaSpinner className="favorite-spinner" />
        ) : isStoredInDb ? (
          <FaHeart />
        ) : (
          <FaRegHeart />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      className={`favorite-toggle-btn ${isStoredInDb ? "active" : ""}`}
      onClick={handleToggle}
      disabled={isToggling}
      aria-pressed={isStoredInDb}
    >
      {isToggling ? (
        <FaSpinner className="favorite-spinner" />
      ) : isStoredInDb ? (
        <FaHeart />
      ) : (
        <FaRegHeart />
      )}
      <span>{isToggling ? "Saving..." : isStoredInDb ? labelOn : labelOff}</span>
    </button>
  );
};

export default FavoriteButton;