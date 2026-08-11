import { configureStore } from "@reduxjs/toolkit";
import AuthReducer from "./slice/authSlice";
import UserReducer from "./slice/userSlice";
import DoctorReducer from "./slice/doctorSlice";
import AppointmentsReducer from "./slice/appointmentSlice";
import FavoriteReducer from "./slice/favoriteSlice";
const store = configureStore({
  reducer: {
    auth: AuthReducer,
    // user: UserReducer,
    doctor: DoctorReducer,
    favorite: FavoriteReducer,
    // appointments: AppointmentsReducer,
  },
});

export default store;
