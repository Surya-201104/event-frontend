import React from "react";
import { Link } from "react-router-dom";
import { getEventImage } from "../utils/helpers";

const EventCard = ({ event, onDelete, onEdit }) => {
  const eventImage = getEventImage(event);
  const eventLocation = event.location || event.venue || "TBD";
  const category = event.category || "general";

  return (
    <div className="event-card">
      <div className="event-image">
        <img src={eventImage} alt={event.title} />
      </div>
      <div className="event-content">
        {event.isPremiumOnly && <span className="premium-badge">Pro Access</span>}
        <span className="free-pill" style={{ marginLeft: "0.5rem" }}>
          {category}
        </span>
        <h3 className="event-title">{event.title}</h3>
        <p className="event-organizer">
          Organizer: {event.organizerName || event.organizer || "Organizer"}
        </p>
        <p className="event-location">Location: {eventLocation}</p>
        <p className="event-date">
          Date: {new Date(event.date).toLocaleDateString()}
          {event.startTime ? ` - ${event.startTime}` : ""}
        </p>
        <p className="event-price">Starts at INR {event.price}</p>
        <div className="event-actions">
          <Link to={`/events/${event._id}`} className="btn btn-primary">
            View Details
          </Link>
          {onEdit && (
            <button onClick={() => onEdit(event)} className="btn btn-secondary">
              Edit
            </button>
          )}
          {onDelete && (
            <button
              onClick={() => onDelete(event._id)}
              className="btn btn-danger"
            >
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventCard;
