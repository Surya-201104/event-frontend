import React, { useEffect, useMemo, useState } from "react";
import { eventAPI } from "../api/api";
import EventCard from "../components/EventCard";
import EventFilters from "../components/EventFilters";

const EventList = () => {
  const [events, setEvents] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await eventAPI.getAllEvents();
      setEvents(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError("Failed to fetch events");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const visibleEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return events;

    const tokens = query.split(/\s+/).filter(Boolean);

    return events.filter((event) => {
      const searchableText = [
        event?.title,
        event?.description,
        event?.organizerName,
        event?.location,
        event?.venue,
        event?.category,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return tokens.every((token) => searchableText.includes(token));
    });
  }, [events, searchQuery]);

  if (loading) return <div className="loading">Loading events...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div>
      <h1>Explore Events</h1>
      <EventFilters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
      />

      {visibleEvents.length === 0 ? (
        <div className="empty-state">
          <h2>No events found</h2>
          <p>
            {searchQuery
              ? "Try a different search term."
              : "No events are available right now."}
          </p>
        </div>
      ) : (
        <div className="events-grid">
          {visibleEvents.map((event) => (
            <EventCard key={event._id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
};

export default EventList;
