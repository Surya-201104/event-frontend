// Format currency
export const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);
};

// Format date
export const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

// Format time
export const formatTime = (timeString) => {
  if (!timeString) return "TBD";
  return new Date(`2024-01-01 ${timeString}`).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Check if event is upcoming
export const isUpcomingEvent = (eventDate) => {
  return new Date(eventDate) > new Date();
};

// Validate email
export const validateEmail = (email) => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
};

// Get initials from name
export const getInitials = (name) => {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .toUpperCase();
};

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";
const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

export const getEventImage = (event) => {
  const rawImage = event?.imageUrl || event?.image || "";

  if (rawImage) {
    if (
      rawImage.startsWith("http://") ||
      rawImage.startsWith("https://") ||
      rawImage.startsWith("data:")
    ) {
      return rawImage;
    }

    if (rawImage.startsWith("/")) {
      return `${API_ORIGIN}${rawImage}`;
    }

    return `${API_ORIGIN}/${rawImage}`;
  }

  const seedSource = event?._id || event?.title || "event";
  const seed = encodeURIComponent(String(seedSource).toLowerCase().replace(/\s+/g, "-"));
  return `https://picsum.photos/seed/${seed}/800/400`;
};
