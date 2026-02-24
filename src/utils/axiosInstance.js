import axios from "axios";

const API_BASE_URL =
  process.env.REACT_APP_API_URL || "https://event-4-d76b.onrender.com/api";
const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

const axiosInstance = axios.create({
  baseURL: API_ORIGIN,
});

axiosInstance.interceptors.request.use((config) => {
  const userInfo = JSON.parse(localStorage.getItem("userInfo"));

  if (userInfo?.token) {
    config.headers.Authorization = `Bearer ${userInfo.token}`;
  }

  return config;
});

export default axiosInstance;
