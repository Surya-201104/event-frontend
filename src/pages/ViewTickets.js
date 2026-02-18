import React, { useEffect, useState } from "react";
import { bookingAPI } from "../api/api";
import "./ViewTickets.css";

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
  if (!normalized) return "N/A";
  return PAYMENT_METHOD_LABELS[normalized] || normalized;
};

const ViewTickets = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    fetchTickets();
  }, []);

  const showMessage = (message) => {
    setActionMessage(message);
    setTimeout(() => {
      setActionMessage("");
    }, 2500);
  };

  const fetchTickets = async () => {
    try {
      const res = await bookingAPI.getMyBookings();
      setTickets(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const cancelTicket = async (id) => {
    if (!window.confirm("Cancel this ticket?")) return;

    try {
      await bookingAPI.cancelBooking(id);
      await fetchTickets();
      showMessage("Ticket cancelled successfully");
    } catch (error) {
      showMessage(error.response?.data?.message || "Failed to cancel ticket");
    }
  };

  const deleteTicket = async (id) => {
    if (!window.confirm("Delete this cancelled ticket?")) return;

    try {
      await bookingAPI.deleteBooking(id);
      setTickets((prev) => prev.filter((ticket) => ticket._id !== id));
      showMessage("Deleted successfully");
    } catch (error) {
      showMessage(error.response?.data?.message || "Failed to delete ticket");
    }
  };

  const transferTicket = async (ticket) => {
    const currentName = ticket.attendeeName || ticket.user?.name || "";
    const currentEmail = ticket.attendeeEmail || ticket.user?.email || "";
    const currentPhone = ticket.attendeePhone || "";

    const nextName = window.prompt("Enter new attendee name", currentName);
    if (!nextName) return;
    const nextEmail = window.prompt("Enter new attendee email", currentEmail);
    if (!nextEmail) return;
    const nextPhone = window.prompt("Enter new attendee phone", currentPhone) || "";

    try {
      await bookingAPI.transferBooking(ticket._id, {
        attendeeName: nextName,
        attendeeEmail: nextEmail,
        attendeePhone: nextPhone,
      });
      await fetchTickets();
      showMessage("Ticket transferred successfully");
    } catch (error) {
      showMessage(error.response?.data?.message || "Failed to transfer ticket");
    }
  };

  const downloadTicket = async (id) => {
    try {
      const response = await bookingAPI.downloadTicket(id);
      const ticketData = response.data?.ticket || response.data || {};
      const content = JSON.stringify(ticketData, null, 2);
      const blob = new Blob([content], { type: "application/json" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ticket-${id}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      showMessage("Downloaded successfully");
    } catch (error) {
      showMessage(error.response?.data?.message || "Failed to download ticket");
    }
  };

  if (loading) return <div>Loading tickets...</div>;

  return (
    <div className="tickets-container">
      <h2>My Tickets</h2>

      {actionMessage && <div className="alert alert-info">{actionMessage}</div>}

      {tickets.length === 0 ? (
        <p>No tickets booked yet.</p>
      ) : (
        tickets.map((ticket) => {
          const ticketCount = ticket.tickets || ticket.quantity || 1;
          const ticketStatus = ticket.status || "confirmed";

          return (
            <div key={ticket._id} className="ticket-card">
              <h3>{ticket.event?.title}</h3>
              <p>
                <strong>Location:</strong>{" "}
                {ticket.event?.location || ticket.event?.venue || "TBD"}
              </p>
              <p>
                <strong>Date:</strong>{" "}
                {new Date(ticket.event?.date).toLocaleDateString()}
              </p>
              <p>
                <strong>Ticket Type:</strong>{" "}
                {ticket.ticketTypeName || "General Admission"}
              </p>
              <p>
                <strong>Quantity:</strong> {ticketCount}
              </p>
              <p>
                <strong>Total:</strong> INR {ticket.totalAmount ?? 0}
              </p>
              <p>
                <strong>Attendee:</strong> {ticket.attendeeName || "-"} (
                {ticket.attendeeEmail || "-"})
              </p>
              <p>
                <strong>Status:</strong>{" "}
                <span className={`status ${String(ticketStatus).toLowerCase()}`}>
                  {ticketStatus}
                </span>
              </p>
              <p>
                <strong>Payment:</strong> {ticket.paymentStatus || "pending"}
              </p>
              <p>
                <strong>Method:</strong>{" "}
                {formatPaymentMethod(ticket.paymentMethod)}
              </p>
              {ticket.paymentProvider && (
                <p>
                  <strong>Provider:</strong> {ticket.paymentProvider}
                </p>
              )}
              {ticket.paymentVpa && (
                <p>
                  <strong>UPI ID:</strong> {ticket.paymentVpa}
                </p>
              )}
              {ticket.paymentEmail && (
                <p>
                  <strong>Paid by email:</strong> {ticket.paymentEmail}
                </p>
              )}
              {ticket.paymentContact && (
                <p>
                  <strong>Paid by phone:</strong> {ticket.paymentContact}
                </p>
              )}

              <div className="ticket-actions">
                {ticketStatus !== "cancelled" && (
                  <button
                    className="cancel-btn"
                    onClick={() => cancelTicket(ticket._id)}
                  >
                    Cancel
                  </button>
                )}

                {ticketStatus !== "cancelled" && (
                  <button
                    className="download-btn"
                    onClick={() => downloadTicket(ticket._id)}
                  >
                    Download
                  </button>
                )}

                {ticketStatus !== "cancelled" && (
                  <button
                    className="btn btn-secondary"
                    onClick={() => transferTicket(ticket)}
                  >
                    Transfer
                  </button>
                )}

                {ticketStatus === "cancelled" && (
                  <button
                    className="delete-btn"
                    onClick={() => deleteTicket(ticket._id)}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

export default ViewTickets;
