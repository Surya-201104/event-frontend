import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { eventAPI, paymentAPI } from "../api/api";

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existing = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const PAYMENT_METHOD_OPTIONS = [
  { value: "upi", label: "UPI" },
  { value: "card", label: "Debit / Credit Card" },
  { value: "netbanking", label: "Netbanking" },
  { value: "wallet", label: "Wallet" },
  { value: "emi", label: "EMI" },
  { value: "paylater", label: "Pay Later" },
];

const Booking = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedTicketTypeId, setSelectedTicketTypeId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [attendeeName, setAttendeeName] = useState("");
  const [attendeeEmail, setAttendeeEmail] = useState("");
  const [attendeePhone, setAttendeePhone] = useState("");
  const [preferredMethod, setPreferredMethod] = useState("upi");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);

  const sanitizeContact = (value) =>
    String(value || "")
      .replace(/[^\d+]/g, "")
      .slice(0, 16);

  const isValidEmail = (value) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());

  useEffect(() => {
    const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");
    const userName = userInfo.name || "";
    const userEmail = userInfo.email || "";
    const userPhone = userInfo.contact || userInfo.phone || "";
    setCustomerName(userName);
    setCustomerEmail(userEmail);
    setCustomerContact(userPhone);
    setAttendeeName(userName);
    setAttendeeEmail(userEmail);
    setAttendeePhone(userPhone);

    const fetchEvent = async () => {
      try {
        setLoading(true);
        const response = await eventAPI.getEventById(eventId);
        const eventData = response.data;
        setEvent(eventData);
        if (Array.isArray(eventData.ticketTypes) && eventData.ticketTypes.length > 0) {
          setSelectedTicketTypeId(String(eventData.ticketTypes[0]._id));
        }
      } catch (err) {
        setError("Failed to load event");
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [eventId]);

  const selectedTicketType = useMemo(() => {
    if (!event || !Array.isArray(event.ticketTypes) || event.ticketTypes.length === 0) {
      return null;
    }
    return (
      event.ticketTypes.find(
        (ticketType) => String(ticketType._id) === String(selectedTicketTypeId),
      ) || event.ticketTypes[0]
    );
  }, [event, selectedTicketTypeId]);

  const unitPrice = useMemo(() => {
    if (selectedTicketType) return Number(selectedTicketType.price || 0);
    return Number(event?.price || 0);
  }, [event?.price, selectedTicketType]);

  const availableTickets = useMemo(() => {
    if (!selectedTicketType) return 10;
    const available =
      Number(selectedTicketType.quantity || 0) - Number(selectedTicketType.sold || 0);
    return Math.max(available, 0);
  }, [selectedTicketType]);

  const total = useMemo(() => unitPrice * quantity, [unitPrice, quantity]);
  const outOfStock = availableTickets <= 0;

  const verifyAndCompletePayment = async (paymentResponse) => {
    const cleanEmail = customerEmail.trim();
    const cleanContact = sanitizeContact(customerContact);
    const cleanAttendeeEmail = attendeeEmail.trim();
    const cleanAttendeePhone = sanitizeContact(attendeePhone);

    const verifyRes = await paymentAPI.verifyPayment({
      eventId,
      quantity,
      ticketTypeId: selectedTicketType?._id || "",
      customerName: customerName.trim(),
      customerEmail: cleanEmail,
      customerContact: cleanContact,
      attendeeName: attendeeName.trim(),
      attendeeEmail: cleanAttendeeEmail,
      attendeePhone: cleanAttendeePhone,
      preferredMethod,
      ...paymentResponse,
    });

    if (!verifyRes.data?.success) {
      throw new Error(verifyRes.data?.message || "Payment verification failed");
    }

    alert("Payment successful. Booking confirmed.");
    navigate("/view-tickets");
  };

  const handleMockPayment = async (orderId) => {
    const shouldProceed = window.confirm(
      "Mock payment mode is enabled. Confirm to complete payment.",
    );

    if (!shouldProceed) {
      throw new Error("Payment cancelled by user");
    }

    await verifyAndCompletePayment({
      razorpay_order_id: orderId,
      razorpay_payment_id: `pay_${Date.now()}`,
      razorpay_signature: "mock_signature",
    });
  };

  const handlePayment = async () => {
    setError("");
    setProcessing(true);
    let checkoutOpened = false;

    try {
      const cleanName = customerName.trim();
      const cleanEmail = customerEmail.trim();
      const cleanContact = sanitizeContact(customerContact);
      const cleanAttendeeName = attendeeName.trim();
      const cleanAttendeeEmail = attendeeEmail.trim();
      const cleanAttendeePhone = sanitizeContact(attendeePhone);

      if (!cleanName) {
        throw new Error("Please enter your full name");
      }
      if (!isValidEmail(cleanEmail)) {
        throw new Error("Please enter a valid payer email");
      }
      if (cleanContact.length < 10) {
        throw new Error("Please enter a valid payer phone number");
      }

      if (!cleanAttendeeName) {
        throw new Error("Please enter attendee name");
      }
      if (!isValidEmail(cleanAttendeeEmail)) {
        throw new Error("Please enter a valid attendee email");
      }

      if (availableTickets < quantity) {
        throw new Error("Selected ticket quantity is not available");
      }

      const orderResponse = await paymentAPI.createOrder({
        eventId,
        quantity,
        ticketTypeId: selectedTicketType?._id || "",
        customerName: cleanName,
        customerEmail: cleanEmail,
        customerContact: cleanContact,
        attendeeName: cleanAttendeeName,
        attendeeEmail: cleanAttendeeEmail,
        attendeePhone: cleanAttendeePhone,
        preferredMethod,
      });

      const data = orderResponse.data;

      if (data?.freeEvent) {
        alert("Free event booked successfully.");
        navigate("/view-tickets");
        return;
      }

      if (!data?.order?.id) {
        throw new Error("Unable to create payment order");
      }

      if (!data?.key) {
        throw new Error("Razorpay key is missing from server response");
      }

      if (data?.isMock) {
        await handleMockPayment(data.order.id);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error("Failed to load Razorpay checkout");
      }

      const rzp = new window.Razorpay({
        key: data.key,
        amount: data.order.amount,
        currency: data.order.currency || "INR",
        name: "EventHub",
        description: `Tickets for ${event.title}`,
        order_id: data.order.id,
        method: {
          upi: true,
          card: true,
          netbanking: true,
          wallet: true,
          emi: true,
          paylater: true,
        },
        prefill: {
          name: cleanName,
          email: cleanEmail,
          contact: cleanContact,
        },
        notes: {
          preferredMethod,
          attendeeName: cleanAttendeeName,
          ticketType: data.ticketType?.name || selectedTicketType?.name || "General",
        },
        theme: {
          color: "#2f6f8f",
        },
        handler: async (response) => {
          try {
            await verifyAndCompletePayment(response);
          } catch (err) {
            setError(err.message || "Payment verification failed");
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            setError("Payment was cancelled");
          },
        },
      });

      rzp.on("payment.failed", () => {
        setProcessing(false);
        setError("Payment failed. Please try again.");
      });

      checkoutOpened = true;
      rzp.open();
      return;
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Payment failed");
    } finally {
      if (!checkoutOpened) {
        setProcessing(false);
      }
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error && !event) return <div className="alert alert-error">{error}</div>;
  if (!event) return <div className="alert alert-error">Event not found</div>;

  return (
    <div style={{ maxWidth: "640px", margin: "2rem auto" }}>
      <h2>Secure Checkout</h2>

      {error && <div className="alert alert-error">{error}</div>}

      <div
        style={{
          background: "var(--card-bg)",
          padding: "2rem",
          borderRadius: "8px",
          marginBottom: "1.25rem",
          boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
        }}
      >
        <h3>{event.title}</h3>
        <p style={{ color: "#7f8c8d", marginBottom: "1rem" }}>
          {event.location || event.venue || "TBD"} |{" "}
          {new Date(event.date).toLocaleDateString()}
        </p>

        {Array.isArray(event.ticketTypes) && event.ticketTypes.length > 0 && (
          <div className="form-group">
            <label htmlFor="ticketType">Ticket Type</label>
            <select
              id="ticketType"
              value={selectedTicketType?._id || ""}
              onChange={(e) => setSelectedTicketTypeId(e.target.value)}
            >
              {event.ticketTypes.map((ticketType) => {
                const available =
                  Number(ticketType.quantity || 0) - Number(ticketType.sold || 0);
                return (
                  <option key={ticketType._id} value={ticketType._id}>
                    {ticketType.name} - INR {ticketType.price} - {Math.max(available, 0)} left
                  </option>
                );
              })}
            </select>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="quantity">Number of tickets</label>
          <input
            type="number"
            id="quantity"
            min="1"
            max={Math.min(10, Math.max(1, availableTickets))}
            value={quantity}
            onChange={(e) => {
              const next = Number(e.target.value) || 1;
              const cap = Math.min(10, Math.max(1, availableTickets));
              setQuantity(Math.min(Math.max(next, 1), cap));
            }}
          />
        </div>

        {outOfStock && (
          <div className="alert alert-error">
            Selected ticket type is sold out.
          </div>
        )}

        <h3 style={{ marginTop: "1.5rem" }}>Attendee Details</h3>
        <div className="form-group">
          <label htmlFor="attendeeName">Attendee name</label>
          <input
            type="text"
            id="attendeeName"
            value={attendeeName}
            onChange={(e) => setAttendeeName(e.target.value)}
            placeholder="Enter attendee full name"
          />
        </div>
        <div className="form-group">
          <label htmlFor="attendeeEmail">Attendee email</label>
          <input
            type="email"
            id="attendeeEmail"
            value={attendeeEmail}
            onChange={(e) => setAttendeeEmail(e.target.value)}
            placeholder="Enter attendee email"
          />
        </div>
        <div className="form-group">
          <label htmlFor="attendeePhone">Attendee phone</label>
          <input
            type="tel"
            id="attendeePhone"
            value={attendeePhone}
            onChange={(e) => setAttendeePhone(sanitizeContact(e.target.value))}
            placeholder="Enter attendee phone"
          />
        </div>

        <h3 style={{ marginTop: "1.5rem" }}>Payer Details</h3>
        <div className="form-group">
          <label htmlFor="customerName">Payer full name</label>
          <input
            type="text"
            id="customerName"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Enter payer full name"
          />
        </div>

        <div className="form-group">
          <label htmlFor="customerEmail">Payer email</label>
          <input
            type="email"
            id="customerEmail"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            placeholder="Enter payer email"
          />
        </div>

        <div className="form-group">
          <label htmlFor="customerContact">Payer phone number</label>
          <input
            type="tel"
            id="customerContact"
            value={customerContact}
            onChange={(e) => setCustomerContact(sanitizeContact(e.target.value))}
            placeholder="Enter payer phone number"
          />
        </div>

        <div className="form-group">
          <label htmlFor="preferredMethod">Preferred payment method</label>
          <select
            id="preferredMethod"
            value={preferredMethod}
            onChange={(e) => setPreferredMethod(e.target.value)}
          >
            {PAYMENT_METHOD_OPTIONS.map((methodOption) => (
              <option key={methodOption.value} value={methodOption.value}>
                {methodOption.label}
              </option>
            ))}
          </select>
          <small style={{ color: "#6b7280" }}>
            You can switch the method inside Razorpay checkout.
          </small>
        </div>

        <div className="booking-summary">
          <div className="summary-row">
            <span>Ticket type</span>
            <strong>{selectedTicketType?.name || "General Admission"}</strong>
          </div>
          <div className="summary-row">
            <span>Price per ticket</span>
            <strong>INR {unitPrice}</strong>
          </div>
          <div className="summary-row">
            <span>Tickets</span>
            <strong>{quantity}</strong>
          </div>
          <div className="summary-row">
            <span>Available now</span>
            <strong>{availableTickets}</strong>
          </div>
          <div
            className="summary-row"
            style={{ paddingTop: "1rem", borderTop: "2px solid #bdc3c7" }}
          >
            <strong>Total Amount</strong>
            <strong style={{ fontSize: "1.5rem", color: "#27ae60" }}>
              INR {total}
            </strong>
          </div>
        </div>

        <button
          onClick={handlePayment}
          disabled={processing || outOfStock}
          className="btn btn-success"
          style={{
            width: "100%",
            marginTop: "2rem",
            padding: "1rem",
            fontSize: "1.1rem",
          }}
        >
          {processing ? "Processing payment..." : `Pay INR ${total}`}
        </button>
      </div>

      <div
        style={{
          background: "#eef6ff",
          padding: "1rem",
          borderRadius: "4px",
          fontSize: "0.9rem",
          color: "#0c5460",
        }}
      >
        <strong>Payment security</strong>
        <p style={{ marginTop: "0.5rem" }}>
          Payments are processed via checkout order creation and server-side
          verification before booking confirmation.
        </p>
        <p style={{ marginTop: "0.5rem" }}>
          Supported methods: UPI, cards, netbanking, wallets, EMI, and pay later.
        </p>
      </div>
    </div>
  );
};

export default Booking;

