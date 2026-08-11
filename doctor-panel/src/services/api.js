import axios from "axios";

const instance = axios.create({
  baseURL: "/",
  headers: { "Content-Type": "application/json" },
});

instance.interceptors.request.use(
  (config) => {
    try {
      const data = JSON.parse(localStorage.getItem("doctorApp") || "null");
      const token = data?.token;
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      // ignore
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default instance;
