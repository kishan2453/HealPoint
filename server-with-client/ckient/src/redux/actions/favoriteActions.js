import { createAsyncThunk } from "@reduxjs/toolkit";
import API from "../../Api/API";

//get my favorite doctors (user scoped, from database)
export const getMyFavorites = createAsyncThunk(
  "favorite/getMyFavorites",
  async (_, thunkApi) => {
    try {
      const res = await API.get("/user/favorites");
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message || error.message || "favorites error";
      return thunkApi.rejectWithValue(message);
    }
  }
);

//add a doctor to my favorites
export const addFavorite = createAsyncThunk(
  "favorite/addFavorite",
  async (doctorId, thunkApi) => {
    try {
      const res = await API.post(`/user/favorites/${doctorId}`);
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "add favorite error";
      return thunkApi.rejectWithValue(message);
    }
  }
);

//remove a doctor from my favorites
export const removeFavorite = createAsyncThunk(
  "favorite/removeFavorite",
  async (doctorId, thunkApi) => {
    try {
      const res = await API.delete(`/user/favorites/${doctorId}`);
      return res.data;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "remove favorite error";
      return thunkApi.rejectWithValue(message);
    }
  }
);