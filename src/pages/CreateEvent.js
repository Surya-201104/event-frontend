import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { eventAPI } from "../api/api";
import { useAuth } from "../context/AuthContext";
import { resolveMediaUrl } from "../utils/helpers";

const DEFAULT_TICKET_TYPE = {
  name: "General Admission",
  price: 0,
  quantity: 100,
  description: "",
};

const DEFAULT_SCHEDULE_ITEM = {
  title: "",
  startTime: "",
  endTime: "",
  speaker: "",
  description: "",
};

const EVENT_CATEGORIES = [
  "technology",
  "music",
  "business",
  "sports",
  "food",
  "arts",
  "education",
  "general",
];

const MAX_MEDIA_FILES = 5;
const MAX_MEDIA_BYTES = 50 * 1024 * 1024;

const CreateEvent = () => {
  const { refreshEventAdminAccess } = useAuth();
  const navigate = useNavigate();
  const locationState = useLocation();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "general",
    date: "",
    startTime: "",
    endTime: "",
    location: "",
    isPremiumOnly: false,
    premiumPerks: "",
  });
  const [ticketTypes, setTicketTypes] = useState([{ ...DEFAULT_TICKET_TYPE }]);
  const [schedule, setSchedule] = useState([{ ...DEFAULT_SCHEDULE_ITEM }]);
  const [mediaFiles, setMediaFiles] = useState([]);
  const [existingMedia, setExistingMedia] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    const eventToEdit = locationState.state?.event;
    if (!eventToEdit) return;

    setFormData({
      title: eventToEdit.title || "",
      description: eventToEdit.description || "",
      category: eventToEdit.category || "general",
      date: eventToEdit.date ? eventToEdit.date.split("T")[0] : "",
      startTime: eventToEdit.startTime || "",
      endTime: eventToEdit.endTime || "",
      location: eventToEdit.location || eventToEdit.venue || "",
      isPremiumOnly: !!eventToEdit.isPremiumOnly,
      premiumPerks: eventToEdit.premiumPerks || "",
    });

    setTicketTypes(
      Array.isArray(eventToEdit.ticketTypes) && eventToEdit.ticketTypes.length > 0
        ? eventToEdit.ticketTypes.map((ticketType) => ({
            _id: ticketType._id,
            name: ticketType.name || "",
            price: ticketType.price ?? 0,
            quantity: ticketType.quantity ?? 1,
            sold: ticketType.sold ?? 0,
            description: ticketType.description || "",
          }))
        : [{ ...DEFAULT_TICKET_TYPE }],
    );

    setSchedule(
      Array.isArray(eventToEdit.schedule) && eventToEdit.schedule.length > 0
        ? eventToEdit.schedule.map((item) => ({
            _id: item._id,
            title: item.title || "",
            startTime: item.startTime || "",
            endTime: item.endTime || "",
            speaker: item.speaker || "",
            description: item.description || "",
          }))
        : [{ ...DEFAULT_SCHEDULE_ITEM }],
    );

    setExistingMedia(
      Array.isArray(eventToEdit.media)
        ? eventToEdit.media.filter((item) => item?.url)
        : [],
    );
    setMediaFiles([]);
    setIsEditing(true);
    setEditingId(eventToEdit._id);
  }, [locationState.state]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleTicketTypeChange = (index, field, value) => {
    setTicketTypes((prev) =>
      prev.map((ticketType, i) =>
        i === index
          ? {
              ...ticketType,
              [field]:
                field === "price" || field === "quantity"
                  ? Number(value)
                  : value,
            }
          : ticketType,
      ),
    );
  };

  const addTicketType = () => {
    setTicketTypes((prev) => [...prev, { ...DEFAULT_TICKET_TYPE }]);
  };

  const removeTicketType = (index) => {
    setTicketTypes((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== index) : prev,
    );
  };

  const handleScheduleChange = (index, field, value) => {
    setSchedule((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    );
  };

  const addScheduleItem = () => {
    setSchedule((prev) => [...prev, { ...DEFAULT_SCHEDULE_ITEM }]);
  };

  const removeScheduleItem = (index) => {
    setSchedule((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== index) : prev,
    );
  };

  const handleMediaChange = (e) => {
    const files = Array.from(e.target.files || []);

    if (files.length > MAX_MEDIA_FILES) {
      setError(`You can upload up to ${MAX_MEDIA_FILES} files.`);
      return;
    }

    const invalidType = files.find(
      (file) =>
        !String(file.type || "").startsWith("image/") &&
        !String(file.type || "").startsWith("video/"),
    );
    if (invalidType) {
      setError("Only image and video files are supported.");
      return;
    }

    const oversized = files.find((file) => Number(file.size) > MAX_MEDIA_BYTES);
    if (oversized) {
      setError(`"${oversized.name}" exceeds the 50MB file size limit.`);
      return;
    }

    setError("");
    setMediaFiles(files);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const normalizedTicketTypes = ticketTypes
        .map((ticketType) => ({
          ...ticketType,
          name: String(ticketType.name || "").trim(),
          description: String(ticketType.description || "").trim(),
          price: Number(ticketType.price),
          quantity: Number(ticketType.quantity),
        }))
        .filter(
          (ticketType) =>
            ticketType.name &&
            Number.isFinite(ticketType.price) &&
            ticketType.price >= 0 &&
            Number.isInteger(ticketType.quantity) &&
            ticketType.quantity > 0,
        );

      if (normalizedTicketTypes.length === 0) {
        throw new Error("At least one valid ticket type is required");
      }

      const normalizedSchedule = schedule
        .map((item) => ({
          ...item,
          title: String(item.title || "").trim(),
          speaker: String(item.speaker || "").trim(),
          description: String(item.description || "").trim(),
          startTime: String(item.startTime || "").trim(),
          endTime: String(item.endTime || "").trim(),
        }))
        .filter((item) => item.title);

      const payload = new FormData();
      payload.append("title", String(formData.title || "").trim());
      payload.append("description", String(formData.description || "").trim());
      payload.append("category", String(formData.category || "general"));
      payload.append("date", String(formData.date || ""));
      payload.append("startTime", String(formData.startTime || "").trim());
      payload.append("endTime", String(formData.endTime || "").trim());
      payload.append("location", String(formData.location || "").trim());
      payload.append("venue", String(formData.location || "").trim());
      payload.append("price", String(normalizedTicketTypes[0].price));
      payload.append("isPremiumOnly", String(!!formData.isPremiumOnly));
      payload.append("premiumPerks", String(formData.premiumPerks || "").trim());
      payload.append("ticketTypes", JSON.stringify(normalizedTicketTypes));
      payload.append("schedule", JSON.stringify(normalizedSchedule));

      mediaFiles.forEach((file) => {
        payload.append("media", file);
      });

      if (isEditing && editingId) {
        const response = await eventAPI.updateEvent(editingId, payload);
        alert(
          response.data?.message ||
            "Event updated successfully. Admin approval may be required.",
        );
      } else {
        const response = await eventAPI.createEvent(payload);
        await refreshEventAdminAccess();
        alert(response.data?.message || "Event created successfully");
      }
      navigate("/admin");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to save event");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-container">
      <h2>{isEditing ? "Edit Event" : "Create New Event"}</h2>
      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="title">Event Title *</label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="description">Description *</label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="category">Category</label>
          <select
            id="category"
            name="category"
            value={formData.category}
            onChange={handleChange}
          >
            {EVENT_CATEGORIES.map((categoryValue) => (
              <option key={categoryValue} value={categoryValue}>
                {categoryValue}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="date">Event Date *</label>
          <input
            type="date"
            id="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="startTime">Start Time</label>
          <input
            type="time"
            id="startTime"
            name="startTime"
            value={formData.startTime}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="endTime">End Time</label>
          <input
            type="time"
            id="endTime"
            name="endTime"
            value={formData.endTime}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="location">Location *</label>
          <input
            type="text"
            id="location"
            name="location"
            value={formData.location}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="media">Upload Event Media (Images/Videos)</label>
          <input
            type="file"
            id="media"
            accept="image/*,video/*"
            multiple
            onChange={handleMediaChange}
          />
          <small style={{ color: "#6b7280" }}>
            Upload up to {MAX_MEDIA_FILES} files, max 50MB each.
          </small>
        </div>

        {existingMedia.length > 0 && (
          <div style={{ marginBottom: "1rem" }}>
            <h4 style={{ marginBottom: "0.5rem" }}>Existing Media</h4>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "0.75rem",
              }}
            >
              {existingMedia.map((item, index) => {
                const resolved = resolveMediaUrl(item.url);
                const mediaType = String(item.type || "").toLowerCase();
                return (
                  <div key={`${item.url}-${index}`}>
                    {mediaType === "video" ? (
                      <video
                        src={resolved}
                        controls
                        preload="metadata"
                        style={{ width: "100%", borderRadius: "6px" }}
                      />
                    ) : (
                      <img
                        src={resolved}
                        alt={`Event media ${index + 1}`}
                        style={{ width: "100%", borderRadius: "6px" }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {mediaFiles.length > 0 && (
          <div style={{ marginBottom: "1rem" }}>
            <h4 style={{ marginBottom: "0.5rem" }}>Selected Uploads</h4>
            {mediaFiles.map((file) => (
              <div key={`${file.name}-${file.size}`} style={{ marginBottom: "0.35rem" }}>
                {file.name} ({Math.ceil(file.size / 1024)} KB)
              </div>
            ))}
          </div>
        )}

        <div className="form-group">
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <input
              type="checkbox"
              name="isPremiumOnly"
              checked={formData.isPremiumOnly}
              onChange={handleChange}
              style={{ width: "auto" }}
            />
            Pro-only event
          </label>
        </div>

        {formData.isPremiumOnly && (
          <div className="form-group">
            <label htmlFor="premiumPerks">Pro Perks</label>
            <input
              type="text"
              id="premiumPerks"
              name="premiumPerks"
              value={formData.premiumPerks}
              onChange={handleChange}
              placeholder="VIP entry, lounge access, etc."
            />
          </div>
        )}

        <div style={{ marginTop: "1.5rem", marginBottom: "1rem" }}>
          <h3>Ticket Types</h3>
          {ticketTypes.map((ticketType, index) => (
            <div
              key={ticketType._id || index}
              style={{
                border: "1px solid #d1d5db",
                borderRadius: "8px",
                padding: "0.75rem",
                marginBottom: "0.75rem",
              }}
            >
              <div className="form-group">
                <label>Type Name *</label>
                <input
                  type="text"
                  value={ticketType.name}
                  onChange={(e) =>
                    handleTicketTypeChange(index, "name", e.target.value)
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Price (INR) *</label>
                <input
                  type="number"
                  min="0"
                  value={ticketType.price}
                  onChange={(e) =>
                    handleTicketTypeChange(index, "price", e.target.value)
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Quantity *</label>
                <input
                  type="number"
                  min="1"
                  value={ticketType.quantity}
                  onChange={(e) =>
                    handleTicketTypeChange(index, "quantity", e.target.value)
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <input
                  type="text"
                  value={ticketType.description || ""}
                  onChange={(e) =>
                    handleTicketTypeChange(index, "description", e.target.value)
                  }
                />
              </div>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => removeTicketType(index)}
              >
                Remove Ticket Type
              </button>
            </div>
          ))}
          <button type="button" className="btn btn-secondary" onClick={addTicketType}>
            Add Ticket Type
          </button>
        </div>

        <div style={{ marginTop: "1.5rem", marginBottom: "1rem" }}>
          <h3>Event Schedule</h3>
          {schedule.map((item, index) => (
            <div
              key={item._id || index}
              style={{
                border: "1px solid #d1d5db",
                borderRadius: "8px",
                padding: "0.75rem",
                marginBottom: "0.75rem",
              }}
            >
              <div className="form-group">
                <label>Session Title</label>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) =>
                    handleScheduleChange(index, "title", e.target.value)
                  }
                />
              </div>
              <div className="form-group">
                <label>Start Time</label>
                <input
                  type="time"
                  value={item.startTime}
                  onChange={(e) =>
                    handleScheduleChange(index, "startTime", e.target.value)
                  }
                />
              </div>
              <div className="form-group">
                <label>End Time</label>
                <input
                  type="time"
                  value={item.endTime}
                  onChange={(e) =>
                    handleScheduleChange(index, "endTime", e.target.value)
                  }
                />
              </div>
              <div className="form-group">
                <label>Speaker</label>
                <input
                  type="text"
                  value={item.speaker}
                  onChange={(e) =>
                    handleScheduleChange(index, "speaker", e.target.value)
                  }
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) =>
                    handleScheduleChange(index, "description", e.target.value)
                  }
                />
              </div>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => removeScheduleItem(index)}
              >
                Remove Session
              </button>
            </div>
          ))}
          <button type="button" className="btn btn-secondary" onClick={addScheduleItem}>
            Add Session
          </button>
        </div>

        <button type="submit" disabled={loading}>
          {loading ? "Saving..." : isEditing ? "Update Event" : "Create Event"}
        </button>
      </form>
    </div>
  );
};

export default CreateEvent;
