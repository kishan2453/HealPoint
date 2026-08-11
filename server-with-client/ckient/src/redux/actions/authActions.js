import { createAsyncThunk } from "@reduxjs/toolkit";
import API from "../../Api/API";

//LOGIN
export const login = createAsyncThunk(
  "auth/login",
  async ({ email, password }, thunkApi) => {
    try {
      const res = await API.post("/user/login", { email, password });
      localStorage.setItem("appData", JSON.stringify(res?.data));
      return res?.data;
    } catch (error) {
      const message =
        error?.response?.data?.message || error.message || "login error";
      return thunkApi.rejectWithValue(message);
    }
  }
);
//REGISTER
export const register = createAsyncThunk(
  "auth/register",
  async ({ name, email, password }, thunkApi) => {
    try {
      const res = await API.post("/user/register", { name, email, password });
      return res?.data;
    } catch (error) {
      const message =
        error?.response?.data?.message || error.message || "register error";
      return thunkApi.rejectWithValue(message);
    }
  }
);

//GOOGLE OAUTH LOGIN (patient portal "Continue with Google")
//Sends the one-time authorization code produced by the Google consent screen.
//The server exchanges + validates it and returns the same { token, user } shape
//as the email/password login, so the rest of the app treats both identically.
export const googleLogin = createAsyncThunk(
  "auth/googleLogin",
  async (code, thunkApi) => {
    try {
      const res = await API.post("/user/google/login", { code });
      localStorage.setItem("appData", JSON.stringify(res?.data));
      return res?.data;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "Google Sign-In failed";
      return thunkApi.rejectWithValue(message);
    }
  }
);

//get user data
export const getUserData = createAsyncThunk("auth/getUserData", () => {
  const localData = localStorage.getItem("appData");
  const appData = JSON.parse(localData);
  return appData?.user;
});

//get token
export const loadToken = createAsyncThunk("auth/loadToken", () => {
  const localData = localStorage.getItem("appData");
  const appData = JSON.parse(localData);
  return appData?.token;
});

//get login user details
export const getLoginUserDetails = createAsyncThunk(
  "user/getLoginUserDetails",
  async (id, thunkApi) => {
    try {
      const res = await API.get(`/user/get-login-user/${id}`);
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message || error.message || "user details error";
      return thunkApi.rejectWithValue(message);
    }
  }
);
//update user
export const updateUserData = createAsyncThunk(
  "user/updateUserData",
  async ({ id, formData }, thunkApi) => {
    try {
      const res = await API.patch(`/user/update/${id}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      const localData = localStorage.getItem("appData");
      const appData = JSON.parse(localData);
      if (appData) {
        localStorage.setItem(
          "appData",
          JSON.stringify({ ...appData, user: res.data.user })
        );
      }

      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "update user details error";
      return thunkApi.rejectWithValue(message);
    }
  }
);

//getAllAppointments
export const getAllAppointments = createAsyncThunk(
  "user/getAllAppointments",
  async (id, thunkApi) => {
    try {
      const res = await API.get(`/appointment/get-user-appointments/${id}`);
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "user appointments  error";
      return thunkApi.rejectWithValue(message);
    }
  }
);

//get Appointments Details
export const getAppointmentDetails = createAsyncThunk(
  "user/getAppointmentDetails",
  async (id, thunkApi) => {
    try {
      const res = await API.get(
        `/appointment/get-user-appointment-details/${id}`
      );
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "user getAppointmentDetails  error";
      return thunkApi.rejectWithValue(message);
    }
  }
);

//cancel status
export const cancelStatus = createAsyncThunk(
  "user/cancelStatus",
  async (id, thunkApi) => {
    try {
      const res = await API.post(`/appointment/cancel/${id}`);
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "user appointments cancel  error";
      return thunkApi.rejectWithValue(message);
    }
  }
);
//reset password
export const resetPassword = createAsyncThunk(
  "user/resetPassword",
  async ({ id, oldPassword, newPassword }, thunkApi) => {
    try {
      const res = await API.patch(`/user/update-password/${id}`, {
        oldPassword,
        newPassword,
      });
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "update-password   error";
      return thunkApi.rejectWithValue(message);
    }
  }
);

//reset password
export const bookAppointment = createAsyncThunk(
  "user/bookAppointment",
  async (bookingData, thunkApi) => {
    try {
      const res = await API.post(`/appointment/create`, bookingData);
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "bookAppointment   error";
      return thunkApi.rejectWithValue(message);
    }
  }
);

export const rescheduleAppointment = createAsyncThunk(
  "user/rescheduleAppointment",
  async ({ id, slotDate, slotTime, reason }, thunkApi) => {
    try {
      const res = await API.patch(`/appointment/reschedule/${id}`, {
        slotDate,
        slotTime,
        reason,
      });
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "reschedule appointment error";
      return thunkApi.rejectWithValue(message);
    }
  }
);

//verify razorpay payment
export const verifyAppointmentPayment = createAsyncThunk(
  "user/verifyAppointmentPayment",
  async (paymentData, thunkApi) => {
    try {
      const res = await API.post(`/appointment/verify-payment`, paymentData);
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "verify payment error";
      return thunkApi.rejectWithValue(message);
    }
  }
);
//reset password
export const sendWebMessage = createAsyncThunk(
  "user/sendWebMessage",
  async (msgData, thunkApi) => {
    try {
      const res = await API.post(`/webmessage/create`, msgData);
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "sendWebMessage   error";
      return thunkApi.rejectWithValue(message);
    }
  }
);

export const getMyWebMessages = createAsyncThunk(
  "user/getMyWebMessages",
  async (_, thunkApi) => {
    try {
      const res = await API.get("/webmessage/my-messages");
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "get messages error";
      return thunkApi.rejectWithValue(message);
    }
  }
);

export const deleteMyWebMessage = createAsyncThunk(
  "user/deleteMyWebMessage",
  async (id, thunkApi) => {
    try {
      const res = await API.delete(`/webmessage/my-messages/${id}`);
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "delete message error";
      return thunkApi.rejectWithValue(message);
    }
  }
);

export const getPublicReviews = createAsyncThunk(
  "user/getPublicReviews",
  async (_, thunkApi) => {
    try {
      const res = await API.get("/review/public");
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message || error.message || "reviews error";
      return thunkApi.rejectWithValue(message);
    }
  }
);

export const submitReview = createAsyncThunk(
  "user/submitReview",
  async (reviewData, thunkApi) => {
    try {
      const res = await API.post("/review/create", reviewData);
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        (error?.request ? "Unable to reach review server. Please check backend connection." : error.message) ||
        "submit review error";
      return thunkApi.rejectWithValue(message);
    }
  }
);
export const uploadMedicalReport = createAsyncThunk(
  "appointment/uploadMedicalReport",
  async ({ id, name, url, type, filename, mimeType, size }, thunkApi) => {
    try {
      const res = await API.post(`/appointment/upload-report/${id}`, {
        name,
        url,
        type,
        filename,
        mimeType,
        size,
      });
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "Error uploading report";
      return thunkApi.rejectWithValue(message);
    }
  }
);
