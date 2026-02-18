import React, { useEffect, useState } from "react";
import { bookingAPI } from "../api/api";

const PAYMENT_METHOD_LABELS = {
  upi: "UPI",
  card: "Debit/Credit Card",
  netbanking: "Netbanking",
  wallet: "Wallet",
  emi: "EMI",
  paylater: "Pay Later",
  free: "Free",
};

const formatPaymentMethod = (method) => {
  const normalized = String(method || "").toLowerCase();
  if (!normalized) return "-";
  return PAYMENT_METHOD_LABELS[normalized] || normalized;
};

const AdminBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const response = await bookingAPI.getAllBookings();
      setBookings(response.data);
    } catch (err) {
      console.error(err);
      setError("Failed to load bookings");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Loading bookings...</div>;

  return (
    <div style={{ padding: "2rem" }}>
      <h1>All Bookings</h1>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {bookings.length === 0 ? (
        <p>No bookings found.</p>
      ) : (
        <table
          style={{
            width: "100%",
            marginTop: "1rem",
            borderCollapse: "collapse",
          }}
        >
          <thead>
            <tr style={{ background: "#f4f4f4" }}>
              <th style={thStyle}>User</th>
              <th style={thStyle}>Event</th>
              <th style={thStyle}>Tickets</th>
              <th style={thStyle}>Ticket Type</th>
              <th style={thStyle}>Attendee</th>
              <th style={thStyle}>Total</th>
              <th style={thStyle}>Booking Status</th>
              <th style={thStyle}>Payment Status</th>
              <th style={thStyle}>Payment Method</th>
              <th style={thStyle}>Payment Details</th>
              <th style={thStyle}>Date</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking._id}>
                <td style={tdStyle}>{booking.user?.name || "N/A"}</td>
                <td style={tdStyle}>{booking.event?.title || "N/A"}</td>
                <td style={tdStyle}>{booking.tickets || 1}</td>
                <td style={tdStyle}>{booking.ticketTypeName || "General Admission"}</td>
                <td style={tdStyle}>
                  {booking.attendeeName || booking.user?.name || "-"}
                </td>
                <td style={tdStyle}>INR {booking.totalAmount ?? 0}</td>
                <td style={tdStyle}>{booking.status || "confirmed"}</td>
                <td style={tdStyle}>{booking.paymentStatus || "pending"}</td>
                <td style={tdStyle}>
                  {formatPaymentMethod(booking.paymentMethod)}
                </td>
                <td style={tdStyle}>
                  {booking.paymentVpa ||
                    booking.paymentProvider ||
                    booking.paymentContact ||
                    "-"}
                </td>
                <td style={tdStyle}>
                  {booking.createdAt
                    ? new Date(booking.createdAt).toLocaleDateString()
                    : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

const thStyle = {
  padding: "12px",
  borderBottom: "1px solid #ddd",
  textAlign: "left",
};

const tdStyle = {
  padding: "12px",
  borderBottom: "1px solid #ddd",
};

export default AdminBookings;
