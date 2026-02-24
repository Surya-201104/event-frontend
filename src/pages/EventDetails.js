import React, { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { eventAPI } from "../api/api";
import { useAuth } from "../context/AuthContext";
import { getEventImage, getEventVideo } from "../utils/helpers";

const EventDetails = () => {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        setLoading(true);
        const response = await eventAPI.getEventById(id);
        setEvent(response.data);
      } catch (err) {
        setError("Failed to fetch event details");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchEvent();
  }, [id]);

  const eventImage = useMemo(() => getEventImage(event), [event]);
  const eventVideo = useMemo(() => getEventVideo(event), [event]);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!event) return <div className="alert alert-error">Event not found</div>;

  const isPremium = user?.plan === "premium";
  const isPremiumEvent = !!event.isPremiumOnly;
  const isApproved = !event.approvalStatus || event.approvalStatus === "approved";
  const canBook = isAuthenticated && isApproved && (!isPremiumEvent || isPremium);
  const hasTicketTypes =
    Array.isArray(event.ticketTypes) && event.ticketTypes.length > 0;
  const hasSchedule = Array.isArray(event.schedule) && event.schedule.length > 0;

  return (
    <div className="event-details">
      <Link to="/" className="btn btn-secondary" style={{ marginBottom: "1rem" }}>
        Back to Events
      </Link>

      <div className="event-header">
        <div className="event-header-image">
          <img src={eventImage} alt={event.title} />
        </div>
        <div className="event-header-info">
          <h1>{event.title}</h1>
          <p style={{ color: "#4b5563" }}>
            Category: <strong>{event.category || "general"}</strong>
          </p>

          {event.approvalStatus === "pending" && (
            <div className="alert alert-info" style={{ marginBottom: "1rem" }}>
              This event is pending admin approval.
            </div>
          )}
          {event.approvalStatus === "rejected" && (
            <div className="alert alert-error" style={{ marginBottom: "1rem" }}>
              This event listing is currently unavailable.
            </div>
          )}

          {isPremiumEvent && (
            <div className="alert alert-info" style={{ marginBottom: "1rem" }}>
              Pro-only event
              {event.premiumPerks ? ` - ${event.premiumPerks}` : ""}
            </div>
          )}

          <div className="event-meta">
            <div className="event-meta-item">
              <strong>Date</strong>
              <span>{new Date(event.date).toLocaleDateString()}</span>
            </div>
            <div className="event-meta-item">
              <strong>Time</strong>
              <span>
                {event.startTime || "TBA"}
                {event.endTime ? ` - ${event.endTime}` : ""}
              </span>
            </div>
            <div className="event-meta-item">
              <strong>Location</strong>
              <span>{event.location || event.venue || "TBD"}</span>
            </div>
            <div className="event-meta-item">
              <strong>Price</strong>
              <span>Starts at INR {event.price}</span>
            </div>
          </div>

          {canBook && (
            <Link
              to={`/booking/${event._id}`}
              className="btn btn-success"
              style={{ marginBottom: "1rem" }}
            >
              Register / Buy Ticket
            </Link>
          )}
          {!isAuthenticated && (
            <Link to="/login" className="btn btn-primary" style={{ marginBottom: "1rem" }}>
              Login to Register
            </Link>
          )}
          {isAuthenticated && isPremiumEvent && !isPremium && (
            <div className="alert alert-error" style={{ marginBottom: "1rem" }}>
              Upgrade from your dashboard to book this event.
            </div>
          )}
        </div>
      </div>

      <div style={{ marginTop: "2rem" }}>
        <h2>About this Event</h2>
        <p>{event.description}</p>
      </div>

      {eventVideo && (
        <div style={{ marginTop: "2rem" }}>
          <h2>Event Video</h2>
          {/\/uploads\/videos\//.test(eventVideo) ? (
            <video
              controls
              preload="metadata"
              src={eventVideo}
              style={{ width: "100%", maxWidth: "720px", borderRadius: "8px" }}
            />
          ) : (
            <a
              href={eventVideo}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
            >
              Watch Event Video
            </a>
          )}
        </div>
      )}

      {hasTicketTypes && (
        <div style={{ marginTop: "2rem" }}>
          <h2>Ticket Types</h2>
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>Price</th>
                <th>Available</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {event.ticketTypes.map((ticketType) => {
                const available =
                  Number(ticketType.quantity || 0) - Number(ticketType.sold || 0);
                return (
                  <tr key={ticketType._id}>
                    <td>{ticketType.name}</td>
                    <td>INR {ticketType.price}</td>
                    <td>{available > 0 ? available : 0}</td>
                    <td>{ticketType.description || "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {hasSchedule && (
        <div style={{ marginTop: "2rem" }}>
          <h2>Event Schedule</h2>
          {event.schedule.map((session) => (
            <div
              key={session._id}
              style={{
                background: "#fff",
                padding: "1rem",
                borderRadius: "8px",
                marginBottom: "0.75rem",
                boxShadow: "0 1px 6px rgba(0,0,0,0.08)",
              }}
            >
              <h3 style={{ marginBottom: "0.35rem" }}>{session.title}</h3>
              <p style={{ marginBottom: "0.35rem", color: "#374151" }}>
                {session.startTime || "TBA"}
                {session.endTime ? ` - ${session.endTime}` : ""}
                {session.speaker ? ` - Speaker: ${session.speaker}` : ""}
              </p>
              {session.description && <p>{session.description}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default EventDetails;
