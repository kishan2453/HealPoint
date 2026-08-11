import { createSlice } from "@reduxjs/toolkit";
import {
  bookAppointment,
  cancelStatus,
  deleteMyWebMessage,
  getAllAppointments,
  getAppointmentDetails,
  getLoginUserDetails,
  getMyWebMessages,
  getPublicReviews,
  getUserData,
  googleLogin,
  loadToken,
  login,
  register,
  rescheduleAppointment,
  resetPassword,
  sendWebMessage,
  submitReview,
  updateUserData,
  verifyAppointmentPayment,
} from "../actions/authActions";

const authSlice = createSlice({
  name: "auth",
  initialState: {
    loading: false,
    success: false,
    user: null,
    appointments: null,
    token: null,
    error: null,
    appointment: null,
    reviews: [],
    webMessages: [],
  },
  reducers: {
    reset: (state) => {
      state.error = null;
      state.success = false;
    },
    logout: (state) => {
      if (state.user && state.user._id) {
        localStorage.removeItem(`recentlyViewed_${state.user._id}`);
      }
      state.user = null;
      state.token = null;
      state.success = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      //login----------------------------
      .addCase(login.pending, (state) => {
        state.loading = true;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      //register--------------------------------------
      .addCase(register.pending, (state) => {
        state.loading = true;
      })
      .addCase(register.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      //google login (same store shape as email/password login)--------------
      .addCase(googleLogin.pending, (state) => {
        state.loading = true;
      })
      .addCase(googleLogin.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(googleLogin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      //get login user data-----------------------------------
      .addCase(getLoginUserDetails.pending, (state) => {
        state.loading = true;
      })
      .addCase(getLoginUserDetails.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.user = action.payload.user;
      })
      .addCase(getLoginUserDetails.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      //update user---------------------------------------------------
      .addCase(updateUserData.pending, (state) => {
        state.loading = true;
      })
      .addCase(updateUserData.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.user = action.payload.user;
      })
      .addCase(updateUserData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      //reset password-----------------------------------------------
      .addCase(resetPassword.pending, (state) => {
        state.loading = true;
      })
      .addCase(resetPassword.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(resetPassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // user appointments------------------------------------------
      .addCase(getAllAppointments.pending, (state) => {
        state.loading = true;
      })
      .addCase(getAllAppointments.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.appointments = action.payload.appoinmtent;
      })
      .addCase(getAllAppointments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // user appointments details-----------------------------------------
      .addCase(getAppointmentDetails.pending, (state) => {
        state.loading = true;
      })
      .addCase(getAppointmentDetails.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.appointment = action.payload.appointmentDetails;
      })
      .addCase(getAppointmentDetails.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // book appointments--------------------------------------------------------
      .addCase(bookAppointment.pending, (state) => {
        state.loading = true;
      })
      .addCase(bookAppointment.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(bookAppointment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // verify online payment--------------------------------------------------------
      .addCase(verifyAppointmentPayment.pending, (state) => {
        state.loading = true;
      })
      .addCase(verifyAppointmentPayment.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(verifyAppointmentPayment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // user appointments cancel-----------------------------------------------------------
      .addCase(cancelStatus.pending, (state) => {
        state.loading = true;
      })
      .addCase(cancelStatus.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(cancelStatus.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(rescheduleAppointment.pending, (state) => {
        state.loading = true;
      })
      .addCase(rescheduleAppointment.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        if (action.payload?.appointment) {
          state.appointment = action.payload.appointment;
        }
      })
      .addCase(rescheduleAppointment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // web message--------------------------------------------------------------
      .addCase(sendWebMessage.pending, (state) => {
        state.loading = true;
      })
      .addCase(sendWebMessage.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        if (action.payload?.webMessage) {
          const exists = state.webMessages?.some(
            (message) => message?._id === action.payload.webMessage._id
          );
          if (!exists) {
            state.webMessages = [action.payload.webMessage, ...(state.webMessages || [])];
          }
        }
      })
      .addCase(sendWebMessage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // patient web messages--------------------------------------------------------------
      .addCase(getMyWebMessages.pending, (state) => {
        state.loading = true;
      })
      .addCase(getMyWebMessages.fulfilled, (state, action) => {
        state.loading = false;
        state.webMessages = action.payload.webMessages || [];
      })
      .addCase(getMyWebMessages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(deleteMyWebMessage.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteMyWebMessage.fulfilled, (state, action) => {
        state.loading = false;
        const deletedId = action.payload?.id;
        state.webMessages = (state.webMessages || []).filter(
          (message) => message?._id !== deletedId
        );
      })
      .addCase(deleteMyWebMessage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // public reviews--------------------------------------------------------------
      .addCase(getPublicReviews.fulfilled, (state, action) => {
        state.reviews = action.payload.reviews || [];
      })
      .addCase(submitReview.pending, (state) => {
        state.loading = true;
      })
      .addCase(submitReview.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        if (action.payload?.review) {
          state.reviews = [action.payload.review, ...(state.reviews || [])];
        }
      })
      .addCase(submitReview.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      //loadtoken--------------------------------------------------------------------------
      .addCase(loadToken.fulfilled, (state, action) => [
        (state.token = action.payload),
      ])
      //getuser data-----------------------------------------------------------------
      .addCase(getUserData.fulfilled, (state, action) => {
        state.user = action.payload;
      });
  },
});

export const { reset, logout } = authSlice.actions;
export default authSlice.reducer;
