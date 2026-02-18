import React, { useCallback, useEffect, useState } from "react";
import { bookingAPI, eventAPI, authAPI, supportAPI } from "../api/api";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

const Dashboard = () => {
  const { user, updateUserPlan, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [myBookings, setMyBookings] = useState([]);
  const [myEvents, setMyEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [upgrading, setUpgrading] = useState(false);
  const [supportLoading, setSupportLoading] = useState(false);
  const [supportForm, setSupportForm] = useState({
    subject: "",
    message: "",
  });
  const [stats, setStats] = useState({
    totalBookings: 0,
    totalSpent: 0,
    upcomingEvents: 0,
  });

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);

      const [bookingsResponse, eventsResponse] = await Promise.all([
        bookingAPI.getMyBookings(),
        eventAPI.getManageableEvents(),
      ]);

      setMyBookings(bookingsResponse.data);
      setMyEvents(eventsResponse.data || []);

      const totalBookings = bookingsResponse.data.length;
      const totalSpent = bookingsResponse.data.reduce(
        (sum, booking) => sum + Number(booking.totalAmount || 0),
        0,
      );
      const upcomingEvents = bookingsResponse.data.filter((booking) => {
        const eventDate = new Date(booking.event?.date);
        return eventDate > new Date() && booking.status !== "cancelled";
      }).length;

      setStats({ totalBookings, totalSpent, upcomingEvents });
    } catch (err) {
      setError("Failed to load dashboard data");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
    fetchDashboardData();
  }, [refreshProfile, fetchDashboardData]);

  const handleUpgrade = async () => {
    try {
      setUpgrading(true);
      const response = await authAPI.upgradeToPremium();
      if (response.data?.user) {
        updateUserPlan(response.data.user, response.data.token);
      }
      alert("Your account is now Pro.");
    } catch (err) {
      alert(err.response?.data?.message || "Upgrade failed");
    } finally {
      setUpgrading(false);
    }
  };

  const handleSupportSubmit = async (e) => {
    e.preventDefault();
    try {
      setSupportLoading(true);
      await supportAPI.createInquiry({
        subject: supportForm.subject,
        message: supportForm.message,
      });
      setSupportForm({ subject: "", message: "" });
      alert("Support inquiry submitted successfully");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to submit support inquiry");
    } finally {
      setSupportLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;

  const isPremium = user?.plan === "premium";

  return (
    <div>
      <h1>User Dashboard</h1>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="dashboard">
        <div className="dashboard-card">
          <h3>Plan</h3>
          <div className="dashboard-stat">{isPremium ? "Pro" : "Free"}</div>
          {!isPremium && (
            <button
              className="btn btn-primary"
              onClick={handleUpgrade}
              disabled={upgrading}
              style={{ marginTop: "1rem" }}
            >
              {upgrading ? "Upgrading..." : "Upgrade to Pro"}
            </button>
          )}
        </div>

        <div className="dashboard-card">
          <h3>Total Bookings</h3>
          <div className="dashboard-stat">{stats.totalBookings}</div>
        </div>

        <div className="dashboard-card">
          <h3>Total Spent</h3>
          <div className="dashboard-stat">INR {stats.totalSpent}</div>
        </div>

        <div className="dashboard-card">
          <h3>Upcoming Events</h3>
          <div className="dashboard-stat">{stats.upcomingEvents}</div>
        </div>
      </div>

      <h2 style={{ marginTop: "2rem" }}>My Registrations</h2>
      <button
        className="btn btn-primary"
        onClick={() => navigate("/view-tickets")}
        style={{ marginBottom: "1rem" }}
      >
        View / Manage Tickets
      </button>
      {myBookings.length === 0 ? (
        <div className="empty-state">
          <p>No bookings yet.</p>
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Event</th>
              <th>Date</th>
              <th>Ticket Type</th>
              <th>Attendee</th>
              <th>Total</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {myBookings.map((booking) => (
              <tr key={booking._id}>
                <td>
                  <strong>{booking.event?.title}</strong>
                </td>
                <td>{new Date(booking.event?.date).toLocaleDateString()}</td>
                <td>{booking.ticketTypeName || "General Admission"}</td>
                <td>{booking.attendeeName || user?.name || "-"}</td>
                <td>INR {booking.totalAmount ?? 0}</td>
                <td>{booking.status || "confirmed"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2 style={{ marginTop: "2rem" }}>My Managed Events</h2>
      {myEvents.length === 0 ? (
        <div className="empty-state">
          <p>You have not created any events yet.</p>
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Event</th>
              <th>Date</th>
              <th>Category</th>
              <th>Price</th>
              <th>Approval</th>
            </tr>
          </thead>
          <tbody>
            {myEvents.map((eventItem) => (
              <tr key={eventItem._id}>
                <td>
                  <strong>{eventItem.title}</strong>
                </td>
                <td>{new Date(eventItem.date).toLocaleDateString()}</td>
                <td>{eventItem.category || "general"}</td>
                <td>INR {eventItem.price}</td>
                <td>{eventItem.approvalStatus || "approved"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2 style={{ marginTop: "2rem" }}>Support</h2>
      <div
        style={{
          background: "white",
          padding: "1rem",
          borderRadius: "8px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
        }}
      >
        <form onSubmit={handleSupportSubmit}>
          <div className="form-group">
            <label htmlFor="supportSubject">Subject</label>
            <input
              id="supportSubject"
              type="text"
              value={supportForm.subject}
              onChange={(e) =>
                setSupportForm((prev) => ({ ...prev, subject: e.target.value }))
              }
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="supportMessage">Message</label>
            <textarea
              id="supportMessage"
              value={supportForm.message}
              onChange={(e) =>
                setSupportForm((prev) => ({ ...prev, message: e.target.value }))
              }
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={supportLoading}>
            {supportLoading ? "Submitting..." : "Submit Inquiry"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Dashboard;
