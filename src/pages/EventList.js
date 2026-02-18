import React, { useEffect, useState } from "react";
import { eventAPI } from "../api/api";
import EventCard from "../components/EventCard";
import EventFilters from "../components/EventFilters";

const INITIAL_FILTERS = {
  search: "",
  location: "",
  category: "",
  minPrice: "",
  maxPrice: "",
  dateFrom: "",
  dateTo: "",
};

const EventList = () => {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchEvents = async (activeFilters = INITIAL_FILTERS) => {
    try {
      setLoading(true);
      setError("");
      const params = Object.fromEntries(
        Object.entries(activeFilters).filter(([, value]) => value !== ""),
      );
      const response = await eventAPI.getAllEvents(params);
      setEvents(response.data);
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

  if (loading) return <div className="loading">Loading events...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div>
      <h1>Explore Events</h1>
      <EventFilters
        filters={filters}
        setFilters={setFilters}
        onSearch={(activeFilters) => fetchEvents(activeFilters || filters)}
      />

      {events.length === 0 ? (
        <div className="empty-state">
          <h2>No events found</h2>
          <p>Try adjusting your filters or check back later.</p>
        </div>
      ) : (
        <div className="events-grid">
          {events.map((event) => (
            <EventCard key={event._id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
};

export default EventList;
