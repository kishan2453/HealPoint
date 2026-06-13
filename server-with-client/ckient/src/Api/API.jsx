import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_BASEURL || "http://localhost:8080/api/v1",
});

API.interceptors.request.use(
  async (config) => {
    try {
      const localData = localStorage.getItem("appData");
      const appData = localData ? JSON.parse(localData) : null;
      const token = appData?.token;

      if (token && token !== "undefined" && token !== "null") {
        config.headers.Authorization = token;
      } else {
        delete config.headers.Authorization;
      }
    } catch (error) {
      console.log(error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default API;
