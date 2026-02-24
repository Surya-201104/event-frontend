import React from "react";

const EventFilters = ({ searchQuery, setSearchQuery }) => {
  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
  };

  return (
    <div className="filters">
      <div className="search-row">
        <div className="search-group">
          <label htmlFor="event-search">Search Events</label>
          <div className="search-input-wrap">
            <input
              id="event-search"
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search by title, organizer, location, category..."
            />
            {searchQuery ? (
              <button
                type="button"
                className="btn btn-secondary search-clear-btn"
                onClick={() => setSearchQuery("")}
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventFilters;
