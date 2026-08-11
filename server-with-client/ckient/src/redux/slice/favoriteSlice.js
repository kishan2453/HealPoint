import { createSlice } from "@reduxjs/toolkit";
import {
  addFavorite,
  getMyFavorites,
  removeFavorite,
} from "../actions/favoriteActions";

const favoriteSlice = createSlice({
  name: "favorite",
  initialState: {
    loading: false,
    // doctor ids currently being toggled (prevents duplicate clicks)
    togglingIds: [],
    favorites: [],
    favoriteIds: [],
    error: null,
  },
  reducers: {
    resetFavoriteError: (state) => {
      state.error = null;
    },
    clearFavorites: (state) => {
      state.favorites = [];
      state.favoriteIds = [];
      state.togglingIds = [];
    },
  },
  extraReducers: (builder) => {
    builder
      //get my favorites -----------------------------------------------
      .addCase(getMyFavorites.pending, (state) => {
        state.loading = true;
      })
      .addCase(getMyFavorites.fulfilled, (state, action) => {
        state.loading = false;
        state.favorites = action.payload.favorites || [];
        state.favoriteIds = state.favorites.map((doctor) =>
          String(doctor._id)
        );
      })
      .addCase(getMyFavorites.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      //add favorite ---------------------------------------------------
      .addCase(addFavorite.pending, (state, action) => {
        const id = String(action.meta.arg);
        if (!state.togglingIds.includes(id)) {
          state.togglingIds = [...state.togglingIds, id];
        }
      })
      .addCase(addFavorite.fulfilled, (state, action) => {
        const id = String(action.payload.doctorId);
        state.togglingIds = state.togglingIds.filter((item) => item !== id);
        if (!state.favoriteIds.includes(id)) {
          state.favoriteIds = [...state.favoriteIds, id];
        }
      })
      .addCase(addFavorite.rejected, (state, action) => {
        state.togglingIds = state.togglingIds.filter(
          (item) => item !== String(action.meta.arg)
        );
        state.error = action.payload;
      })
      //remove favorite ------------------------------------------------
      .addCase(removeFavorite.pending, (state, action) => {
        const id = String(action.meta.arg);
        if (!state.togglingIds.includes(id)) {
          state.togglingIds = [...state.togglingIds, id];
        }
      })
      .addCase(removeFavorite.fulfilled, (state, action) => {
        const id = String(action.payload.doctorId);
        state.togglingIds = state.togglingIds.filter((item) => item !== id);
        state.favoriteIds = state.favoriteIds.filter((item) => item !== id);
        state.favorites = state.favorites.filter(
          (doctor) => String(doctor._id) !== id
        );
      })
      .addCase(removeFavorite.rejected, (state, action) => {
        state.togglingIds = state.togglingIds.filter(
          (item) => item !== String(action.meta.arg)
        );
        state.error = action.payload;
      });
  },
});

export const { resetFavoriteError, clearFavorites } = favoriteSlice.actions;
export default favoriteSlice.reducer;