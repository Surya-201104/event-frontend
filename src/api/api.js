import axios from "axios";
import mockBackend from "./mockBackend";

const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use(
  (config) => {
    const userInfo = JSON.parse(localStorage.getItem("userInfo"));
    const token = localStorage.getItem("token");

    if (userInfo?.token || token) {
      config.headers.Authorization = `Bearer ${userInfo?.token || token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

const FALLBACK_HTTP_STATUSES = new Set([500, 502, 503, 504]);

const isBackendUnavailableError = (error) => {
  if (!error) return false;
  if (!error.response) return true;
  return FALLBACK_HTTP_STATUSES.has(Number(error.response.status));
};

let hasLoggedFallback = false;

const logFallbackOnce = (error) => {
  if (hasLoggedFallback) return;
  hasLoggedFallback = true;
  const status = error?.response?.status;
  const statusText = status ? ` (status ${status})` : "";
  console.warn(`Backend unavailable, using local mock backend${statusText}.`);
};

const withFallback = async (requestFn, fallbackFn) => {
  try {
    return await requestFn();
  } catch (error) {
    if (!isBackendUnavailableError(error)) {
      throw error;
    }
    logFallbackOnce(error);
    return fallbackFn();
  }
};

export const authAPI = {
  register: (data) =>
    withFallback(
      () => api.post("/auth/register", data),
      () => mockBackend.auth.register(data),
    ),
  login: async (data) => {
    const response = await withFallback(
      () => api.post("/auth/login", data),
      () => mockBackend.auth.login(data),
    );

    localStorage.setItem("userInfo", JSON.stringify(response.data));

    return response;
  },
  getMe: () =>
    withFallback(
      () => api.get("/auth/me"),
      () => mockBackend.auth.getMe(),
    ),
  upgradeToPremium: () =>
    withFallback(
      () => api.post("/auth/upgrade"),
      () => mockBackend.auth.upgradeToPremium(),
    ),
  getAllUsers: () =>
    withFallback(
      () => api.get("/auth/users"),
      () => mockBackend.auth.getAllUsers(),
    ),
  updateUserAccount: (id, data) =>
    withFallback(
      () => api.put(`/auth/users/${id}`, data),
      () => mockBackend.auth.updateUserAccount(id, data),
    ),
  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userInfo");
  },
};

export const eventAPI = {
  getAllEvents: (params) =>
    withFallback(
      () => api.get("/events", { params }),
      () => mockBackend.events.getAllEvents(params),
    ),
  getManageableEvents: (params) =>
    withFallback(
      () => api.get("/events/manage/mine", { params }),
      () => mockBackend.events.getManageableEvents(params),
    ),
  getEventById: (id) =>
    withFallback(
      () => api.get(`/events/${id}`),
      () => mockBackend.events.getEventById(id),
    ),
  createEvent: (data) =>
    withFallback(
      () => api.post("/events", data),
      () => mockBackend.events.createEvent(data),
    ),
  updateEventApproval: (id, data) =>
    withFallback(
      () => api.put(`/events/${id}/approval`, data),
      () => mockBackend.events.updateEventApproval(id, data),
    ),
  exportAttendees: (id) =>
    withFallback(
      () =>
        api.get(`/events/${id}/attendees/export`, {
          responseType: "blob",
        }),
      () => mockBackend.events.exportAttendees(id),
    ),
  updateEvent: (id, data) =>
    withFallback(
      () => api.put(`/events/${id}`, data),
      () => mockBackend.events.updateEvent(id, data),
    ),
  deleteEvent: (id) =>
    withFallback(
      () => api.delete(`/events/${id}`),
      () => mockBackend.events.deleteEvent(id),
    ),
};

export const bookingAPI = {
  createBooking: (data) =>
    withFallback(
      () => api.post("/bookings", data),
      () => mockBackend.bookings.createBooking(data),
    ),
  getMyBookings: () =>
    withFallback(
      () => api.get("/bookings/me"),
      () => mockBackend.bookings.getMyBookings(),
    ),
  getAllBookings: () =>
    withFallback(
      () => api.get("/bookings"),
      () => mockBackend.bookings.getAllBookings(),
    ),
  cancelBooking: (id) =>
    withFallback(
      () => api.put(`/bookings/cancel/${id}`),
      () => mockBackend.bookings.cancelBooking(id),
    ),
  transferBooking: (id, data) =>
    withFallback(
      () => api.put(`/bookings/transfer/${id}`, data),
      () => mockBackend.bookings.transferBooking(id, data),
    ),
  deleteBooking: (id) =>
    withFallback(
      () => api.delete(`/bookings/${id}`),
      () => mockBackend.bookings.deleteBooking(id),
    ),

  downloadTicket: (id) =>
    withFallback(
      () => api.get(`/bookings/download/${id}`),
      () => mockBackend.bookings.downloadTicket(id),
    ),
};

export const paymentAPI = {
  createOrder: (data) =>
    withFallback(
      () => api.post("/payment/create-order", data),
      () => mockBackend.payment.createOrder(data),
    ),
  verifyPayment: (data) =>
    withFallback(
      () => api.post("/payment/verify", data),
      () => mockBackend.payment.verifyPayment(data),
    ),
};

export const analyticsAPI = {
  getOrganizerAnalytics: () =>
    withFallback(
      () => api.get("/analytics"),
      () => mockBackend.analytics.getOrganizerAnalytics(),
    ),
};

export const supportAPI = {
  createInquiry: (data) =>
    withFallback(
      () => api.post("/support", data),
      () => mockBackend.support.createInquiry(data),
    ),
  getInquiries: () =>
    withFallback(
      () => api.get("/support"),
      () => mockBackend.support.getInquiries(),
    ),
  updateInquiryStatus: (id, data) =>
    withFallback(
      () => api.put(`/support/${id}/status`, data),
      () => mockBackend.support.updateInquiryStatus(id, data),
    ),
};

export default api;
