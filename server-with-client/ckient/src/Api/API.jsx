import axios from "axios";

// The API base URL is injected at build time via VITE_BASEURL.
// - In development we fall back to the local backend so `npm run dev` keeps working.
// - In production we must NEVER fall back to localhost: a phone cannot reach your PC,
//   so that would silently bake a broken "Network Error" bundle. Instead we fail fast
//   so a missing VITE_BASEURL on Vercel is obvious.
const API_BASE_URL =
  import.meta.env.VITE_BASEURL ||
  (import.meta.env.DEV ? "http://localhost:8080/api/v1" : null);

if (!API_BASE_URL) {
  throw new Error(
    "HealPoint API base URL is missing. Set VITE_BASEURL on Vercel to your deployed backend API URL (e.g. https://your-api-domain.com/api/v1)."
  );
}

const API = axios.create({
  baseURL: API_BASE_URL,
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
