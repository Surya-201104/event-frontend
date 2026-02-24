import axios from "axios";
import mockBackend from "./mockBackend";

const normalizeApiBaseUrl = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return "https://event-4-d76b.onrender.com/api";

  const withoutTrailingSlash = raw.replace(/\/+$/, "");
  return /\/api$/i.test(withoutTrailingSlash)
    ? withoutTrailingSlash
    : `${withoutTrailingSlash}/api`;
};

const API_URL = normalizeApiBaseUrl(
  process.env.REACT_APP_API_URL || "https://event-4-d76b.onrender.com",
);

// Axios instance
const api = axios.create({
  baseURL: API_URL,
});

/* =========================
   REQUEST INTERCEPTOR
========================= */
api.interceptors.request.use(
  (config) => {
    let userInfo = null;

    try {
      userInfo = JSON.parse(localStorage.getItem("userInfo") || "null");
    } catch (error) {
      userInfo = null;
    }

    const token = localStorage.getItem("token");
    const authToken = token || userInfo?.token;

    if (authToken) {
      config.headers.Authorization = `Bearer ${authToken}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

/* =========================
   FALLBACK LOGIC
========================= */
const FALLBACK_HTTP_STATUSES = new Set([500, 502, 503, 504]);

const fallbackFlag = (
  process.env.REACT_APP_ENABLE_API_FALLBACK || ""
).toLowerCase();

const isProduction = process.env.NODE_ENV === "production";

const fallbackEnabled =
  fallbackFlag === "true" || (!isProduction && fallbackFlag !== "false");

const isBackendUnavailableError = (error) => {
  if (!error) return false;
  if (!error.response) return true;
  return FALLBACK_HTTP_STATUSES.has(Number(error.response.status));
};

let hasLoggedFallback = false;
const stickyFallbacks = new Set();

const logFallbackOnce = (error) => {
  if (hasLoggedFallback) return;
  hasLoggedFallback = true;

  const status = error?.response?.status;
  const statusText = status ? ` (status ${status})` : "";

  console.warn(`Backend unavailable, using local mock backend${statusText}.`);
};

const withFallback = async (
  requestFn,
  fallbackFn,
  options = {},
) => {
  const forceFallback = options.forceFallback === true;
  const stickyKey = String(options.stickyKey || "");
  const fallbackAllowed = forceFallback || fallbackEnabled;

  if (fallbackAllowed && stickyKey && stickyFallbacks.has(stickyKey)) {
    return fallbackFn();
  }

  try {
    return await requestFn();
  } catch (error) {
    if (!fallbackAllowed || !isBackendUnavailableError(error)) {
      throw error;
    }

    logFallbackOnce(error);
    if (stickyKey) {
      stickyFallbacks.add(stickyKey);
    }

    return fallbackFn();
  }
};
const readStoredUserInfo = () => {
  try {
    return JSON.parse(localStorage.getItem("userInfo") || "{}");
  } catch {
    return {};
  }
};

const filterManageableEvents = (events) => {
  const userInfo = readStoredUserInfo();
  if (userInfo?.isAdmin) return events;

  const userId = String(userInfo?._id || userInfo?.id || "");
  const userEmail = String(userInfo?.email || "").toLowerCase();

  return events.filter((event) => {
    const createdById = String(event?.createdBy || "");
    const adminIds = Array.isArray(event?.eventAdmins)
      ? event.eventAdmins.map((id) => String(id))
      : [];
    const organizerContact = String(event?.organizerContact || "").toLowerCase();

    if (userId && (createdById === userId || adminIds.includes(userId))) {
      return true;
    }

    if (userEmail && organizerContact && organizerContact === userEmail) {
      return true;
    }

    return false;
  });
};

const toMockPayload = (data) => {
  if (typeof FormData === "undefined" || !(data instanceof FormData)) {
    return data;
  }

  const payload = {};

  for (const [key, value] of data.entries()) {
    if (typeof File !== "undefined" && value instanceof File) {
      continue;
    }
    if (typeof Blob !== "undefined" && value instanceof Blob) {
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(payload, key)) {
      payload[key] = Array.isArray(payload[key])
        ? [...payload[key], value]
        : [payload[key], value];
      continue;
    }

    payload[key] = value;
  }

  return payload;
};

/* =========================
   AUTH API
========================= */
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

    if (response.data.token) {
      localStorage.setItem("token", response.data.token);
    }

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

/* =========================
   EVENT API
========================= */
export const eventAPI = {
  getAllEvents: (params) =>
    withFallback(
      () => api.get("/events", { params }),
      () => mockBackend.events.getAllEvents(params),
    ),

  getManageableEvents: (params) =>
    withFallback(
      async () => {
        try {
          return await api.get("/events/manage/mine", { params });
        } catch (error) {
          if (Number(error?.response?.status) !== 404) {
            throw error;
          }

          const allEventsResponse = await api.get("/events", { params });
          const allEvents = Array.isArray(allEventsResponse.data)
            ? allEventsResponse.data
            : [];

          return {
            ...allEventsResponse,
            data: filterManageableEvents(allEvents),
          };
        }
      },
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
      () => mockBackend.events.createEvent(toMockPayload(data)),
    ),

  updateEventApproval: (id, data) =>
    withFallback(
      () => api.put(`/events/${id}/approval`, data),
      () => mockBackend.events.updateEventApproval(id, data),
    ),

  updateEvent: (id, data) =>
    withFallback(
      () => api.put(`/events/${id}`, data),
      () => mockBackend.events.updateEvent(id, toMockPayload(data)),
    ),

  deleteEvent: (id) =>
    withFallback(
      () => api.delete(`/events/${id}`),
      () => mockBackend.events.deleteEvent(id),
    ),

  exportAttendees: (id) =>
    withFallback(
      () =>
        api.get(`/events/${id}/attendees/export`, {
          responseType: "blob",
        }),
      () => mockBackend.events.exportAttendees(id),
    ),
};

/* =========================
   BOOKING API
========================= */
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

/* =========================
   PAYMENT API
========================= */
export const paymentAPI = {
  createOrder: (data) =>
    withFallback(
      () => api.post("/payment/create-order", data),
      () => mockBackend.payment.createOrder(data),
      {
        forceFallback: true,
        stickyKey: "payment",
      },
    ),

  verifyPayment: (data) =>
    withFallback(
      () => api.post("/payment/verify", data),
      () => mockBackend.payment.verifyPayment(data),
      {
        forceFallback: true,
        stickyKey: "payment",
      },
    ),
};

/* =========================
   ANALYTICS API
========================= */
export const analyticsAPI = {
  getOrganizerAnalytics: () =>
    withFallback(
      () => api.get("/analytics"),
      () => mockBackend.analytics.getOrganizerAnalytics(),
    ),
};

/* =========================
   SUPPORT API
========================= */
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



