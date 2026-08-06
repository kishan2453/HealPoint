import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_BASEURL || "http://localhost:8080/api/v1",
});

API.interceptors.request.use(
  async (config) => {
    try {
      const localData = await localStorage.getItem("appData");
      const appData = JSON.parse(localData);
      if (appData) {
        config.headers.Authorization = `${appData?.token}`;
      }
    } catch {
      localStorage.removeItem("appData");
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default API;
