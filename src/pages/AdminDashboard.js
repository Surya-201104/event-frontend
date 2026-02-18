import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bar, Line, Pie } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from "chart.js";
import { analyticsAPI, authAPI, eventAPI, supportAPI } from "../api/api";
import { useAuth } from "../context/AuthContext";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
);

const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [allEvents, setAllEvents] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [supportInquiries, setSupportInquiries] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isSystemAdmin = !!user?.isAdmin;

  const fetchAdminData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [eventsResponse, analyticsResponse] = await Promise.all([
        eventAPI.getManageableEvents(),
        analyticsAPI.getOrganizerAnalytics(),
      ]);

      setAllEvents(eventsResponse.data || []);
      setAnalytics(analyticsResponse.data || null);

      if (isSystemAdmin) {
        const [supportResponse, usersResponse] = await Promise.all([
          supportAPI.getInquiries(),
          authAPI.getAllUsers(),
        ]);
        setSupportInquiries(supportResponse.data || []);
        setUsers(usersResponse.data || []);
      }
    } catch (err) {
      setError("Failed to load admin data");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [isSystemAdmin]);

  useEffect(() => {
    if (user?.id) {
      fetchAdminData();
    }
  }, [user?.id, fetchAdminData]);

  const handleView = (id) => {
    navigate(`/events/${id}`);
  };

  const handleEdit = (eventItem) => {
    navigate("/create-event", { state: { event: eventItem } });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this event?")) return;
    try {
      await eventAPI.deleteEvent(id);
      setAllEvents((prev) => prev.filter((eventItem) => eventItem._id !== id));
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to remove event");
    }
  };

  const handleApproval = async (id, approvalStatus) => {
    try {
      const approvalNote =
        approvalStatus === "approved"
          ? "Approved by admin"
          : window.prompt("Optional rejection reason", "") || "Rejected by admin";
      await eventAPI.updateEventApproval(id, {
        approvalStatus,
        approvalNote,
      });
      await fetchAdminData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update approval status");
    }
  };

  const handleExportAttendees = async (eventItem) => {
    try {
      const response = await eventAPI.exportAttendees(eventItem._id);
      const blob = new Blob([response.data], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${eventItem.title || "event"}-attendees.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to export attendees");
    }
  };

  const handleInquiryStatus = async (inquiryId, status) => {
    try {
      await supportAPI.updateInquiryStatus(inquiryId, { status });
      await fetchAdminData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update inquiry");
    }
  };

  const handleUserUpdate = async (userId, nextData) => {
    try {
      await authAPI.updateUserAccount(userId, nextData);
      await fetchAdminData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update user");
    }
  };

  const stats = analytics?.totals || {
    totalManagedEvents: 0,
    netRevenue: 0,
    totalTicketsSold: 0,
    attendanceRate: 0,
    pendingEvents: 0,
  };

  const monthlyRevenueData = useMemo(() => {
    const points = analytics?.monthlyRevenue || [];
    return {
      labels: points.map((point) => point.month),
      datasets: [
        {
          label: "Revenue (INR)",
          data: points.map((point) => point.revenue),
          borderColor: "#2563eb",
          backgroundColor: "rgba(37,99,235,0.15)",
          tension: 0.35,
        },
      ],
    };
  }, [analytics?.monthlyRevenue]);

  const paymentBreakdownData = useMemo(() => {
    const items = analytics?.paymentBreakdown || [];
    return {
      labels: items.map((item) => item.method.toUpperCase()),
      datasets: [
        {
          label: "Revenue by Payment Method",
          data: items.map((item) => item.revenue),
          backgroundColor: [
            "#2563eb",
            "#059669",
            "#f59e0b",
            "#ef4444",
            "#8b5cf6",
            "#14b8a6",
          ],
        },
      ],
    };
  }, [analytics?.paymentBreakdown]);

  const eventPerformanceData = useMemo(() => {
    const items = analytics?.eventPerformance || [];
    return {
      labels: items.map((item) => item.title),
      datasets: [
        {
          label: "Tickets Sold",
          data: items.map((item) => item.ticketsSold),
          backgroundColor: "rgba(16,185,129,0.7)",
        },
      ],
    };
  }, [analytics?.eventPerformance]);

  if (loading) return <div className="loading">Loading admin dashboard...</div>;

  return (
    <div>
      <h1>{isSystemAdmin ? "Admin Dashboard" : "Event Admin Dashboard"}</h1>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="dashboard">
        <div className="dashboard-card">
          <h3>Managed Events</h3>
          <div className="dashboard-stat">{stats.totalManagedEvents}</div>
        </div>

        <div className="dashboard-card">
          <h3>Net Revenue</h3>
          <div className="dashboard-stat">INR {stats.netRevenue || 0}</div>
        </div>

        <div className="dashboard-card">
          <h3>Tickets Sold</h3>
          <div className="dashboard-stat">{stats.totalTicketsSold || 0}</div>
        </div>

        <div className="dashboard-card">
          <h3>Attendance Rate</h3>
          <div className="dashboard-stat">{stats.attendanceRate || 0}%</div>
        </div>
      </div>

      <h2 style={{ marginTop: "2rem" }}>
        {isSystemAdmin ? "All Events" : "My Managed Events"}
      </h2>

      {allEvents.length === 0 ? (
        <div className="empty-state">
          <p>No manageable events yet.</p>
          <button
            className="btn btn-primary"
            style={{ marginTop: "1rem" }}
            onClick={() => navigate("/create-event")}
          >
            Create Your First Event
          </button>
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Event Title</th>
              <th>Category</th>
              <th>Location</th>
              <th>Date</th>
              <th>Price</th>
              <th>Approval</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {allEvents.map((eventItem) => (
              <tr key={eventItem._id}>
                <td>
                  <strong>{eventItem.title}</strong>
                </td>
                <td>{eventItem.category || "general"}</td>
                <td>{eventItem.location || eventItem.venue || "TBD"}</td>
                <td>{new Date(eventItem.date).toLocaleDateString()}</td>
                <td>INR {eventItem.price}</td>
                <td>{eventItem.approvalStatus || "approved"}</td>
                <td>
                  <button
                    className="btn btn-secondary"
                    onClick={() => handleView(eventItem._id)}
                  >
                    View
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={() => handleEdit(eventItem)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-secondary"
                    onClick={() => handleExportAttendees(eventItem)}
                  >
                    Export Attendees
                  </button>
                  {isSystemAdmin && eventItem.approvalStatus !== "approved" && (
                    <button
                      className="btn btn-success"
                      onClick={() => handleApproval(eventItem._id, "approved")}
                    >
                      Approve
                    </button>
                  )}
                  {isSystemAdmin && eventItem.approvalStatus !== "rejected" && (
                    <button
                      className="btn btn-danger"
                      onClick={() => handleApproval(eventItem._id, "rejected")}
                    >
                      Reject
                    </button>
                  )}
                  <button
                    className="btn btn-danger"
                    onClick={() => handleDelete(eventItem._id)}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2 style={{ marginTop: "2rem" }}>Analytics</h2>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "1rem",
        }}
      >
        <div
          style={{
            background: "#fff",
            borderRadius: "8px",
            padding: "1rem",
            boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
          }}
        >
          <h3>Monthly Revenue</h3>
          <Line data={monthlyRevenueData} />
        </div>
        <div
          style={{
            background: "#fff",
            borderRadius: "8px",
            padding: "1rem",
            boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
          }}
        >
          <h3>Payment Breakdown</h3>
          <Pie data={paymentBreakdownData} />
        </div>
        <div
          style={{
            background: "#fff",
            borderRadius: "8px",
            padding: "1rem",
            boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
          }}
        >
          <h3>Tickets Sold Per Event</h3>
          <Bar data={eventPerformanceData} />
        </div>
      </div>

      {isSystemAdmin && (
        <>
          <h2 style={{ marginTop: "2rem" }}>User Accounts</h2>
          {users.length === 0 ? (
            <p>No users found.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Plan</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {users.map((account) => (
                  <tr key={account._id}>
                    <td>{account.name}</td>
                    <td>{account.email}</td>
                    <td>
                      <select
                        value={account.isAdmin ? "admin" : "user"}
                        onChange={(e) =>
                          handleUserUpdate(account._id, {
                            isAdmin: e.target.value === "admin",
                          })
                        }
                      >
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td>
                      <select
                        value={account.plan || "free"}
                        onChange={(e) =>
                          handleUserUpdate(account._id, {
                            plan: e.target.value,
                          })
                        }
                      >
                        <option value="free">free</option>
                        <option value="premium">premium</option>
                      </select>
                    </td>
                    <td>{new Date(account.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h2 style={{ marginTop: "2rem" }}>Support Inquiries</h2>
          {supportInquiries.length === 0 ? (
            <p>No support inquiries found.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Subject</th>
                  <th>Message</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {supportInquiries.map((inquiry) => (
                  <tr key={inquiry._id}>
                    <td>{inquiry.name || inquiry.user?.name || "-"}</td>
                    <td>{inquiry.email || inquiry.user?.email || "-"}</td>
                    <td>{inquiry.subject}</td>
                    <td>{inquiry.message}</td>
                    <td>
                      <select
                        value={inquiry.status}
                        onChange={(e) =>
                          handleInquiryStatus(inquiry._id, e.target.value)
                        }
                      >
                        <option value="open">open</option>
                        <option value="in_progress">in_progress</option>
                        <option value="resolved">resolved</option>
                      </select>
                    </td>
                    <td>{new Date(inquiry.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      <h2 style={{ marginTop: "2rem" }}>Admin Controls</h2>
      <div
        style={{
          background: "white",
          padding: "2rem",
          borderRadius: "8px",
          boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "1rem",
          }}
        >
          <button
            className="btn btn-primary"
            onClick={() => navigate("/create-event")}
          >
            Create Event
          </button>
          {isSystemAdmin && (
            <button
              className="btn btn-primary"
              onClick={() => navigate("/admin/bookings")}
            >
              View All Bookings
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
