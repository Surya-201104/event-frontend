import React from "react";

const EVENT_CATEGORIES = [
  { value: "", label: "All Categories" },
  { value: "technology", label: "Technology" },
  { value: "music", label: "Music" },
  { value: "business", label: "Business" },
  { value: "sports", label: "Sports" },
  { value: "food", label: "Food" },
  { value: "arts", label: "Arts" },
  { value: "education", label: "Education" },
  { value: "general", label: "General" },
];

const EventFilters = ({ filters, setFilters, onSearch }) => {
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleReset = () => {
    setFilters({
      search: "",
      location: "",
      category: "",
      minPrice: "",
      maxPrice: "",
      dateFrom: "",
      dateTo: "",
    });
    onSearch({
      search: "",
      location: "",
      category: "",
      minPrice: "",
      maxPrice: "",
      dateFrom: "",
      dateTo: "",
    });
  };

  return (
    <div className="filters">
      <div className="filter-row">
        <div className="filter-group">
          <label>Search Events</label>
          <input
            type="text"
            name="search"
            value={filters.search || ""}
            onChange={handleFilterChange}
            placeholder="Search by title, organizer, description..."
          />
        </div>

        <div className="filter-group">
          <label>Location</label>
          <input
            type="text"
            name="location"
            value={filters.location || ""}
            onChange={handleFilterChange}
            placeholder="Filter by location..."
          />
        </div>

        <div className="filter-group">
          <label>Category</label>
          <select
            name="category"
            value={filters.category || ""}
            onChange={handleFilterChange}
          >
            {EVENT_CATEGORIES.map((categoryOption) => (
              <option key={categoryOption.value} value={categoryOption.value}>
                {categoryOption.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Min Price</label>
          <input
            type="number"
            min="0"
            name="minPrice"
            value={filters.minPrice || ""}
            onChange={handleFilterChange}
            placeholder="0"
          />
        </div>

        <div className="filter-group">
          <label>Max Price</label>
          <input
            type="number"
            min="0"
            name="maxPrice"
            value={filters.maxPrice || ""}
            onChange={handleFilterChange}
            placeholder="5000"
          />
        </div>

        <div className="filter-group">
          <label>Date From</label>
          <input
            type="date"
            name="dateFrom"
            value={filters.dateFrom || ""}
            onChange={handleFilterChange}
          />
        </div>

        <div className="filter-group">
          <label>Date To</label>
          <input
            type="date"
            name="dateTo"
            value={filters.dateTo || ""}
            onChange={handleFilterChange}
          />
        </div>
      </div>

      <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.5rem" }}>
        <button onClick={() => onSearch(filters)} className="btn btn-primary">
          Apply Filters
        </button>
        <button onClick={handleReset} type="button" className="btn btn-secondary">
          Reset
        </button>
      </div>
    </div>
  );
};

export default EventFilters;
