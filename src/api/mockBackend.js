const STORAGE_KEY = "eventhub_mock_backend_v1";

const nowIso = () => new Date().toISOString();

const clone = (value) => JSON.parse(JSON.stringify(value));

const createId = (prefix) =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const sanitizeText = (value, maxLength = 500) =>
  String(value || "").trim().slice(0, maxLength);

const sanitizeEmail = (value) => sanitizeText(value, 120).toLowerCase();

const sanitizePhone = (value) =>
  String(value || "")
    .replace(/[^\d+]/g, "")
    .slice(0, 16);

const parseQuantity = (value) => {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) return 1;
  return Math.min(parsed, 10);
};

const parseBoolean = (value) => value === true || value === "true" || value === 1;

const parseJson = (value, fallback) => {
  try {
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch (error) {
    return fallback;
  }
};

const ok = (data, status = 200) => Promise.resolve({ data, status });

const httpError = (message, status = 400) => {
  const error = new Error(message);
  error.response = { status, data: { message } };
  return error;
};

const readUserInfo = () => parseJson(localStorage.getItem("userInfo") || "null", null);

const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  isAdmin: !!user.isAdmin,
  plan: user.plan || "free",
  premiumSince: user.premiumSince || null,
});

const withToken = (user) => ({
  ...publicUser(user),
  token: `mock-token-${user._id}-${Date.now()}`,
});

const seedDb = () => {
  const createdAt = nowIso();
  const adminId = createId("usr");
  const organizerId = createId("usr");
  const attendeeId = createId("usr");

  const users = [
    {
      _id: adminId,
      name: "System Admin",
      email: "admin@eventhub.local",
      password: "admin123",
      isAdmin: true,
      plan: "premium",
      premiumSince: createdAt,
      createdAt,
      updatedAt: createdAt,
    },
    {
      _id: organizerId,
      name: "Event Organizer",
      email: "organizer@eventhub.local",
      password: "organizer123",
      isAdmin: false,
      plan: "premium",
      premiumSince: createdAt,
      createdAt,
      updatedAt: createdAt,
    },
    {
      _id: attendeeId,
      name: "Demo User",
      email: "user@eventhub.local",
      password: "user123",
      isAdmin: false,
      plan: "free",
      premiumSince: null,
      createdAt,
      updatedAt: createdAt,
    },
  ];

  const eventOne = {
    _id: createId("ev"),
    createdBy: organizerId,
    eventAdmins: [organizerId],
    organizerName: "Event Organizer",
    organizerContact: "organizer@eventhub.local",
    title: "Tech Future Summit",
    description: "Conference on AI, cloud, and product innovation.",
    category: "technology",
    date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    startTime: "09:00",
    endTime: "18:00",
    venue: "Innovation Hall",
    location: "Bangalore",
    price: 1299,
    image: "https://picsum.photos/seed/techfuture/900/500",
    imageUrl: "https://picsum.photos/seed/techfuture/900/500",
    videoUrl: "",
    ticketTypes: [
      {
        _id: createId("tt"),
        name: "General Admission",
        price: 1299,
        quantity: 180,
        sold: 12,
        description: "Access to all sessions",
      },
      {
        _id: createId("tt"),
        name: "VIP",
        price: 2499,
        quantity: 60,
        sold: 8,
        description: "VIP access",
      },
    ],
    schedule: [],
    approvalStatus: "approved",
    approvalNote: "Approved",
    lastScheduleUpdate: null,
    isPremiumOnly: false,
    premiumPerks: "",
    createdAt,
    updatedAt: createdAt,
  };

  const eventTwo = {
    _id: createId("ev"),
    createdBy: organizerId,
    eventAdmins: [organizerId],
    organizerName: "Event Organizer",
    organizerContact: "organizer@eventhub.local",
    title: "Music & Lights Festival",
    description: "Live music performances and artist showcases.",
    category: "music",
    date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    startTime: "17:00",
    endTime: "23:00",
    venue: "City Grounds",
    location: "Chennai",
    price: 999,
    image: "https://picsum.photos/seed/musiclights/900/500",
    imageUrl: "https://picsum.photos/seed/musiclights/900/500",
    videoUrl: "",
    ticketTypes: [
      {
        _id: createId("tt"),
        name: "Regular",
        price: 999,
        quantity: 300,
        sold: 25,
        description: "General entry",
      },
    ],
    schedule: [],
    approvalStatus: "approved",
    approvalNote: "Approved",
    lastScheduleUpdate: null,
    isPremiumOnly: false,
    premiumPerks: "",
    createdAt,
    updatedAt: createdAt,
  };

  return {
    users,
    events: [eventOne, eventTwo],
    bookings: [],
    supportInquiries: [],
  };
};

const readDb = () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const db = seedDb();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    return db;
  }
  const db = parseJson(raw, null);
  if (!db) {
    const seeded = seedDb();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
  return {
    users: Array.isArray(db.users) ? db.users : [],
    events: Array.isArray(db.events) ? db.events : [],
    bookings: Array.isArray(db.bookings) ? db.bookings : [],
    supportInquiries: Array.isArray(db.supportInquiries) ? db.supportInquiries : [],
  };
};

const writeDb = (db) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
};

const currentUser = (db) => {
  const info = readUserInfo();
  if (!info?._id) return null;
  return db.users.find((item) => String(item._id) === String(info._id)) || null;
};

const requireUser = (db) => {
  const user = currentUser(db);
  if (!user) throw httpError("Not authorized, no token", 401);
  return user;
};

const requireAdmin = (db) => {
  const user = requireUser(db);
  if (!user.isAdmin) throw httpError("Admin access required", 401);
  return user;
};

const getEventById = (db, eventId) =>
  db.events.find((item) => String(item._id) === String(eventId));

const getUserById = (db, userId) =>
  db.users.find((item) => String(item._id) === String(userId));

const canManageEvent = (user, event) =>
  !!user &&
  (user.isAdmin ||
    String(event.createdBy) === String(user._id) ||
    (Array.isArray(event.eventAdmins) &&
      event.eventAdmins.some((adminId) => String(adminId) === String(user._id))));

const parseArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") return parseJson(value, []);
  return [];
};

const normalizeTicketTypes = (ticketTypes, fallbackPrice) => {
  const parsed = parseArray(ticketTypes);
  const normalized = parsed
    .map((item) => {
      const name = sanitizeText(item?.name, 60);
      const price = Number(item?.price);
      const quantity = Number(item?.quantity);
      if (!name || !Number.isFinite(price) || price < 0) return null;
      if (!Number.isInteger(quantity) || quantity < 1) return null;
      return {
        _id: item?._id || createId("tt"),
        name,
        price,
        quantity,
        sold: Math.max(Number(item?.sold || 0), 0),
        description: sanitizeText(item?.description, 200),
      };
    })
    .filter(Boolean);

  if (normalized.length > 0) return normalized;
  return [
    {
      _id: createId("tt"),
      name: "General Admission",
      price: Number.isFinite(Number(fallbackPrice)) ? Number(fallbackPrice) : 0,
      quantity: 100,
      sold: 0,
      description: "",
    },
  ];
};

const normalizeSchedule = (schedule) =>
  parseArray(schedule)
    .map((item) => {
      const title = sanitizeText(item?.title, 100);
      if (!title) return null;
      return {
        _id: item?._id || createId("sch"),
        title,
        startTime: sanitizeText(item?.startTime, 20),
        endTime: sanitizeText(item?.endTime, 20),
        speaker: sanitizeText(item?.speaker, 100),
        description: sanitizeText(item?.description, 300),
      };
    })
    .filter(Boolean);

const minTicketPrice = (ticketTypes, fallbackPrice) => {
  if (Array.isArray(ticketTypes) && ticketTypes.length > 0) {
    return Math.min(...ticketTypes.map((item) => Number(item.price || 0)));
  }
  return Number.isFinite(Number(fallbackPrice)) ? Number(fallbackPrice) : 0;
};

const resolveTicketSelection = (event, ticketTypeId) => {
  const list = Array.isArray(event.ticketTypes) ? event.ticketTypes : [];
  if (list.length === 0) {
    return {
      ticketTypeId: "",
      ticketTypeName: "General Admission",
      ticketUnitPrice: Number(event.price || 0),
      available: Number.MAX_SAFE_INTEGER,
    };
  }
  const selected = list.find((item) => String(item._id) === String(ticketTypeId));
  if (!selected) throw httpError("Selected ticket type is invalid", 400);
  return {
    ticketTypeId: String(selected._id),
    ticketTypeName: selected.name || "General Admission",
    ticketUnitPrice: Number(selected.price || 0),
    available: Number(selected.quantity || 0) - Number(selected.sold || 0),
  };
};

const updateSold = (event, ticketTypeId, delta) => {
  if (!ticketTypeId || !Array.isArray(event.ticketTypes)) return;
  const selected = event.ticketTypes.find(
    (item) => String(item._id) === String(ticketTypeId),
  );
  if (!selected) return;
  const nextSold = Number(selected.sold || 0) + Number(delta || 0);
  selected.sold = Math.max(0, Math.min(Number(selected.quantity || 0), nextSold));
};

const populateBooking = (db, booking) => {
  const event = getEventById(db, booking.event);
  const user = getUserById(db, booking.user);
  return {
    ...clone(booking),
    event: event ? clone(event) : null,
    user: user ? { _id: user._id, name: user.name, email: user.email } : null,
  };
};

const applyEventFilters = (events, params = {}) => {
  const search = sanitizeText(params.search, 80).toLowerCase();
  const location = sanitizeText(params.location, 80).toLowerCase();
  const category = sanitizeText(params.category, 40).toLowerCase();
  const approvalStatus = sanitizeText(params.approvalStatus, 20).toLowerCase();
  const dateFrom = params.dateFrom ? new Date(params.dateFrom) : null;
  const dateTo = params.dateTo ? new Date(params.dateTo) : null;
  const minPrice = Number(params.minPrice);
  const maxPrice = Number(params.maxPrice);

  return events
    .filter((event) => {
      const status = String(event.approvalStatus || "approved").toLowerCase();
      if (approvalStatus) {
        if (status !== approvalStatus) return false;
      } else if (status !== "approved") {
        return false;
      }

      if (search) {
        const target = `${event.title} ${event.description} ${event.organizerName}`
          .toLowerCase()
          .trim();
        if (!target.includes(search)) return false;
      }
      if (location) {
        const target = String(event.location || event.venue || "").toLowerCase();
        if (!target.includes(location)) return false;
      }
      if (category && String(event.category || "general").toLowerCase() !== category) {
        return false;
      }
      if (Number.isFinite(minPrice) && Number(event.price || 0) < minPrice) {
        return false;
      }
      if (Number.isFinite(maxPrice) && Number(event.price || 0) > maxPrice) {
        return false;
      }
      if (dateFrom && new Date(event.date) < dateFrom) return false;
      if (dateTo && new Date(event.date) > dateTo) return false;
      return true;
    })
    .sort((a, b) => new Date(a.date) - new Date(b.date));
};

const mockBackend = {
  auth: {},
  events: {},
  bookings: {},
  payment: {},
  analytics: {},
  support: {},
};

mockBackend.auth.register = (data) => {
  const db = readDb();
  const name = sanitizeText(data?.name, 120);
  const email = sanitizeEmail(data?.email);
  const password = sanitizeText(data?.password, 120);
  const plan = data?.plan === "premium" ? "premium" : "free";
  if (!name || !email || !password) {
    throw httpError("Name, email and password are required", 400);
  }
  if (db.users.some((item) => String(item.email).toLowerCase() === email)) {
    throw httpError("User already exists", 400);
  }

  const createdAt = nowIso();
  const user = {
    _id: createId("usr"),
    name,
    email,
    password,
    isAdmin: false,
    plan,
    premiumSince: plan === "premium" ? createdAt : null,
    createdAt,
    updatedAt: createdAt,
  };
  db.users.push(user);
  writeDb(db);
  return ok(withToken(user), 201);
};

mockBackend.auth.login = (data) => {
  const db = readDb();
  const email = sanitizeEmail(data?.email);
  const password = sanitizeText(data?.password, 120);
  const user = db.users.find(
    (item) => item.email.toLowerCase() === email && item.password === password,
  );
  if (!user) throw httpError("Invalid credentials", 400);
  return ok(withToken(user), 200);
};

mockBackend.auth.getMe = () => {
  const db = readDb();
  const user = requireUser(db);
  return ok(publicUser(user), 200);
};

mockBackend.auth.upgradeToPremium = () => {
  const db = readDb();
  const user = requireUser(db);
  if (user.plan === "premium") throw httpError("Account is already Pro", 400);
  user.plan = "premium";
  user.premiumSince = nowIso();
  user.updatedAt = nowIso();
  writeDb(db);
  return ok(
    {
      message: "Upgraded to Pro successfully",
      user: publicUser(user),
      token: withToken(user).token,
    },
    200,
  );
};

mockBackend.auth.getAllUsers = () => {
  const db = readDb();
  requireAdmin(db);
  const users = db.users
    .map((user) => ({ ...publicUser(user), createdAt: user.createdAt }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return ok(users, 200);
};

mockBackend.auth.updateUserAccount = (userId, data) => {
  const db = readDb();
  requireAdmin(db);
  const user = db.users.find((item) => String(item._id) === String(userId));
  if (!user) throw httpError("User not found", 404);

  if (typeof data?.isAdmin !== "undefined") {
    user.isAdmin = parseBoolean(data.isAdmin);
  }
  if (typeof data?.plan !== "undefined") {
    if (!["free", "premium"].includes(data.plan)) {
      throw httpError("Invalid plan value", 400);
    }
    user.plan = data.plan;
    user.premiumSince = data.plan === "premium" ? nowIso() : null;
  }
  user.updatedAt = nowIso();
  writeDb(db);
  return ok({ message: "User updated successfully", user: publicUser(user) }, 200);
};

mockBackend.events.getAllEvents = (params) => {
  const db = readDb();
  return ok(applyEventFilters(db.events.map(clone), params || {}), 200);
};

mockBackend.events.getManageableEvents = (params) => {
  const db = readDb();
  const user = requireUser(db);
  const approvalStatus = sanitizeText(params?.approvalStatus, 20).toLowerCase();
  const events = db.events
    .filter((event) => canManageEvent(user, event))
    .filter((event) => {
      if (!approvalStatus) return true;
      return String(event.approvalStatus || "approved").toLowerCase() === approvalStatus;
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(clone);
  return ok(events, 200);
};

mockBackend.events.getEventById = (eventId) => {
  const db = readDb();
  const event = getEventById(db, eventId);
  if (!event) throw httpError("Event not found", 404);
  return ok(clone(event), 200);
};

mockBackend.events.createEvent = (data) => {
  const db = readDb();
  const user = requireUser(db);

  const title = sanitizeText(data?.title, 120);
  const description = sanitizeText(data?.description, 5000);
  const venue = sanitizeText(data?.venue || data?.location, 140);
  const location = sanitizeText(data?.location || venue, 140);
  if (!title || !description || !venue || !data?.date) {
    throw httpError("Missing required event fields", 400);
  }

  const ticketTypes = normalizeTicketTypes(data?.ticketTypes, data?.price);
  const createdAt = nowIso();
  const event = {
    _id: createId("ev"),
    createdBy: user._id,
    eventAdmins: [user._id],
    organizerName: user.name,
    organizerContact: user.email,
    title,
    description,
    category: sanitizeText(data?.category, 50) || "general",
    date: new Date(data.date).toISOString(),
    startTime: sanitizeText(data?.startTime, 20),
    endTime: sanitizeText(data?.endTime, 20),
    venue,
    location,
    price: minTicketPrice(ticketTypes, data?.price),
    image: sanitizeText(data?.imageUrl, 500),
    imageUrl: sanitizeText(data?.imageUrl, 500),
    videoUrl: sanitizeText(data?.videoUrl, 500),
    ticketTypes,
    schedule: normalizeSchedule(data?.schedule),
    approvalStatus: user.isAdmin ? "approved" : "pending",
    approvalNote: user.isAdmin
      ? "Approved automatically by admin"
      : "Awaiting admin review",
    lastScheduleUpdate: null,
    isPremiumOnly: parseBoolean(data?.isPremiumOnly),
    premiumPerks: sanitizeText(data?.premiumPerks, 250),
    createdAt,
    updatedAt: createdAt,
  };
  db.events.push(event);
  writeDb(db);

  return ok(
    {
      ...clone(event),
      message: user.isAdmin
        ? "Event created successfully"
        : "Event submitted and awaiting admin approval",
    },
    201,
  );
};

mockBackend.events.updateEvent = (eventId, data) => {
  const db = readDb();
  const user = requireUser(db);
  const event = getEventById(db, eventId);
  if (!event) throw httpError("Event not found", 404);
  if (!canManageEvent(user, event)) {
    throw httpError("You do not have permission to manage this event", 403);
  }

  if (typeof data?.title !== "undefined") {
    event.title = sanitizeText(data.title, 120) || event.title;
  }
  if (typeof data?.description !== "undefined") {
    event.description = sanitizeText(data.description, 5000) || event.description;
  }
  if (typeof data?.category !== "undefined") {
    event.category = sanitizeText(data.category, 50) || event.category;
  }
  if (typeof data?.date !== "undefined") {
    event.date = new Date(data.date).toISOString();
  }
  if (typeof data?.startTime !== "undefined") {
    event.startTime = sanitizeText(data.startTime, 20);
  }
  if (typeof data?.endTime !== "undefined") {
    event.endTime = sanitizeText(data.endTime, 20);
  }
  if (typeof data?.venue !== "undefined" || typeof data?.location !== "undefined") {
    event.venue = sanitizeText(data.venue || data.location, 140) || event.venue;
    event.location = sanitizeText(data.location || data.venue, 140) || event.location;
  }
  if (typeof data?.imageUrl !== "undefined") {
    event.imageUrl = sanitizeText(data.imageUrl, 500);
    event.image = event.imageUrl;
  }
  if (typeof data?.videoUrl !== "undefined") {
    event.videoUrl = sanitizeText(data.videoUrl, 500);
  }
  if (typeof data?.ticketTypes !== "undefined") {
    event.ticketTypes = normalizeTicketTypes(data.ticketTypes, data.price);
    event.price = minTicketPrice(event.ticketTypes, data.price);
  } else if (typeof data?.price !== "undefined" && Number.isFinite(Number(data.price))) {
    event.price = Number(data.price);
  }
  if (typeof data?.schedule !== "undefined") {
    event.schedule = normalizeSchedule(data.schedule);
  }
  if (typeof data?.isPremiumOnly !== "undefined") {
    event.isPremiumOnly = parseBoolean(data.isPremiumOnly);
  }
  if (typeof data?.premiumPerks !== "undefined") {
    event.premiumPerks = sanitizeText(data.premiumPerks, 250);
  }

  if (!user.isAdmin) {
    event.approvalStatus = "pending";
    event.approvalNote = "Updated by organizer and awaiting admin review";
  }
  event.updatedAt = nowIso();
  writeDb(db);

  return ok({ ...clone(event), message: "Event updated successfully" }, 200);
};

mockBackend.events.updateEventApproval = (eventId, data) => {
  const db = readDb();
  requireAdmin(db);
  const event = getEventById(db, eventId);
  if (!event) throw httpError("Event not found", 404);
  if (!["approved", "rejected"].includes(data?.approvalStatus)) {
    throw httpError("approvalStatus must be either approved or rejected", 400);
  }
  event.approvalStatus = data.approvalStatus;
  event.approvalNote =
    sanitizeText(data?.approvalNote, 300) ||
    (data.approvalStatus === "approved" ? "Approved by admin" : "Rejected by admin");
  event.updatedAt = nowIso();
  writeDb(db);
  return ok({ message: "Event approval updated", event: clone(event) }, 200);
};

mockBackend.events.exportAttendees = (eventId) => {
  const db = readDb();
  const user = requireUser(db);
  const event = getEventById(db, eventId);
  if (!event) throw httpError("Event not found", 404);
  if (!canManageEvent(user, event)) {
    throw httpError("You do not have permission to manage this event", 403);
  }

  const rows = [
    [
      "Booking ID",
      "Event",
      "Ticket Type",
      "Quantity",
      "Attendee Name",
      "Attendee Email",
      "Status",
    ],
  ];

  db.bookings
    .filter((booking) => String(booking.event) === String(eventId))
    .forEach((booking) => {
      rows.push([
        booking._id,
        event.title,
        booking.ticketTypeName || "General Admission",
        String(booking.tickets || 1),
        booking.attendeeName || "",
        booking.attendeeEmail || "",
        booking.status || "confirmed",
      ]);
    });

  return ok(rows.map((row) => row.join(",")).join("\n"), 200);
};

mockBackend.events.deleteEvent = (eventId) => {
  const db = readDb();
  const user = requireUser(db);
  const event = getEventById(db, eventId);
  if (!event) throw httpError("Event not found", 404);
  if (!canManageEvent(user, event)) {
    throw httpError("You do not have permission to manage this event", 403);
  }

  db.events = db.events.filter((item) => String(item._id) !== String(eventId));
  db.bookings = db.bookings.filter((booking) => String(booking.event) !== String(eventId));
  writeDb(db);
  return ok({ message: "Event deleted successfully" }, 200);
};

mockBackend.bookings.createBooking = (data) => {
  const db = readDb();
  const user = requireUser(db);
  const event = getEventById(db, data?.eventId);
  if (!event) throw httpError("Event not found", 404);
  const tickets = parseQuantity(data?.quantity);
  const selection = resolveTicketSelection(event, data?.ticketTypeId);
  if (selection.available < tickets) throw httpError("Not enough tickets available", 400);

  const totalAmount = selection.ticketUnitPrice * tickets;
  const createdAt = nowIso();
  const booking = {
    _id: createId("bk"),
    user: user._id,
    event: event._id,
    tickets,
    ticketTypeId: selection.ticketTypeId,
    ticketTypeName: selection.ticketTypeName,
    ticketUnitPrice: selection.ticketUnitPrice,
    attendeeName: sanitizeText(data?.attendeeName || user.name, 100),
    attendeeEmail: sanitizeEmail(data?.attendeeEmail || user.email),
    attendeePhone: sanitizePhone(data?.attendeePhone),
    totalAmount,
    currency: "INR",
    paymentOrderId: "",
    paymentId: "",
    paymentSignature: "",
    paymentStatus: totalAmount > 0 ? "pending" : "paid",
    paymentMethod: totalAmount > 0 ? "" : "free",
    paymentProvider: "",
    paymentVpa: "",
    paymentEmail: sanitizeEmail(user.email),
    paymentContact: "",
    paymentCaptured: totalAmount <= 0,
    status: "confirmed",
    createdAt,
    updatedAt: createdAt,
  };
  db.bookings.push(booking);
  if (totalAmount <= 0) updateSold(event, selection.ticketTypeId, tickets);
  writeDb(db);
  return ok(populateBooking(db, booking), 201);
};

mockBackend.bookings.getMyBookings = () => {
  const db = readDb();
  const user = requireUser(db);
  const bookings = db.bookings
    .filter((booking) => String(booking.user) === String(user._id))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((booking) => populateBooking(db, booking));
  return ok(bookings, 200);
};

mockBackend.bookings.getAllBookings = () => {
  const db = readDb();
  requireAdmin(db);
  const bookings = db.bookings
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((booking) => populateBooking(db, booking));
  return ok(bookings, 200);
};

mockBackend.bookings.cancelBooking = (bookingId) => {
  const db = readDb();
  const user = requireUser(db);
  const booking = db.bookings.find((item) => String(item._id) === String(bookingId));
  if (!booking) throw httpError("Booking not found", 404);
  if (String(booking.user) !== String(user._id)) throw httpError("Not authorized", 401);
  booking.status = "cancelled";
  if (booking.paymentStatus === "paid") booking.paymentStatus = "refunded";
  booking.updatedAt = nowIso();
  const event = getEventById(db, booking.event);
  if (event) updateSold(event, booking.ticketTypeId, -(booking.tickets || 1));
  writeDb(db);
  return ok({ message: "Booking cancelled successfully", booking: populateBooking(db, booking) }, 200);
};

mockBackend.bookings.transferBooking = (bookingId, data) => {
  const db = readDb();
  const user = requireUser(db);
  const booking = db.bookings.find((item) => String(item._id) === String(bookingId));
  if (!booking) throw httpError("Booking not found", 404);
  if (String(booking.user) !== String(user._id)) throw httpError("Not authorized", 401);
  if (booking.status === "cancelled") throw httpError("Cancelled ticket cannot be transferred", 400);

  const name = sanitizeText(data?.attendeeName, 100);
  const email = sanitizeEmail(data?.attendeeEmail);
  if (!name || !email) throw httpError("attendeeName and attendeeEmail are required", 400);
  booking.attendeeName = name;
  booking.attendeeEmail = email;
  booking.attendeePhone = sanitizePhone(data?.attendeePhone);
  booking.updatedAt = nowIso();
  writeDb(db);
  return ok({ message: "Ticket transferred successfully", booking: populateBooking(db, booking) }, 200);
};

mockBackend.bookings.deleteBooking = (bookingId) => {
  const db = readDb();
  const user = requireUser(db);
  const booking = db.bookings.find((item) => String(item._id) === String(bookingId));
  if (!booking) throw httpError("Booking not found", 404);
  if (String(booking.user) !== String(user._id)) throw httpError("Not authorized", 401);
  if (booking.status !== "cancelled") throw httpError("Only cancelled tickets can be deleted", 400);
  db.bookings = db.bookings.filter((item) => String(item._id) !== String(bookingId));
  writeDb(db);
  return ok({ message: "Cancelled ticket deleted successfully" }, 200);
};

mockBackend.bookings.downloadTicket = (bookingId) => {
  const db = readDb();
  const user = requireUser(db);
  const booking = db.bookings.find((item) => String(item._id) === String(bookingId));
  if (!booking) throw httpError("Booking not found", 404);
  if (String(booking.user) !== String(user._id)) throw httpError("Not authorized", 401);
  if (booking.status === "cancelled") {
    throw httpError("Cancelled bookings do not have an active ticket", 400);
  }
  const populated = populateBooking(db, booking);
  return ok(
    {
      message: "Ticket Downloaded",
      ticket: {
        bookingId: populated._id,
        eventName: populated.event?.title || "",
        date: populated.event?.date || "",
        location: populated.event?.location || populated.event?.venue || "",
        ticketType: populated.ticketTypeName || "General Admission",
        quantity: populated.tickets || 1,
        attendeeName: populated.attendeeName || "",
        attendeeEmail: populated.attendeeEmail || "",
        attendeePhone: populated.attendeePhone || "",
        paymentStatus: populated.paymentStatus || "pending",
        paymentMethod: populated.paymentMethod || "",
        paymentProvider: populated.paymentProvider || "",
        paymentVpa: populated.paymentVpa || "",
        paymentId: populated.paymentId || "",
        paymentOrderId: populated.paymentOrderId || "",
        paidByEmail: populated.paymentEmail || "",
        paidByContact: populated.paymentContact || "",
      },
    },
    200,
  );
};

mockBackend.payment.createOrder = (data) => {
  const db = readDb();
  const user = requireUser(db);
  const event = getEventById(db, data?.eventId);
  if (!event) throw httpError("Event not found", 404);
  if (String(event.approvalStatus || "approved") !== "approved") {
    throw httpError("This event is not open for bookings yet", 403);
  }
  if (event.isPremiumOnly && user.plan !== "premium") {
    throw httpError("This is a Pro-only event. Upgrade your account to Pro to book.", 403);
  }

  const tickets = parseQuantity(data?.quantity);
  const selection = resolveTicketSelection(event, data?.ticketTypeId);
  if (selection.available < tickets) {
    throw httpError("Not enough tickets available for selected ticket type", 400);
  }

  const totalAmount = selection.ticketUnitPrice * tickets;
  if (totalAmount <= 0) {
    return mockBackend.bookings.createBooking({
      ...data,
      quantity: tickets,
      ticketTypeId: selection.ticketTypeId,
    }).then((response) => ({
      ...response,
      data: {
        success: true,
        freeEvent: true,
        booking: response.data,
        notification: {
          channel: "email",
          status: "sent_mock",
          to: sanitizeEmail(data?.attendeeEmail || data?.customerEmail || user.email),
        },
        message: "Free event booking confirmed",
      },
    }));
  }

  return ok(
    {
      success: true,
      isMock: true,
      key: "rzp_test_mock_key",
      order: {
        id: createId("order"),
        amount: Math.round(totalAmount * 100),
        currency: "INR",
      },
      event: { id: event._id, title: event.title },
      ticketType: {
        id: selection.ticketTypeId,
        name: selection.ticketTypeName,
        unitPrice: selection.ticketUnitPrice,
      },
      quantity: tickets,
      totalAmount,
      customer: {
        name: sanitizeText(data?.customerName, 80),
        email: sanitizeEmail(data?.customerEmail || user.email),
        contact: sanitizePhone(data?.customerContact),
      },
      attendee: {
        name: sanitizeText(data?.attendeeName || user.name, 100),
        email: sanitizeEmail(data?.attendeeEmail || user.email),
        phone: sanitizePhone(data?.attendeePhone),
      },
    },
    200,
  );
};

mockBackend.payment.verifyPayment = (data) => {
  const db = readDb();
  const user = requireUser(db);
  if (!data?.eventId || !data?.razorpay_order_id || !data?.razorpay_payment_id || !data?.razorpay_signature) {
    throw httpError("Missing required payment verification fields", 400);
  }
  const event = getEventById(db, data.eventId);
  if (!event) throw httpError("Event not found", 404);

  const duplicate = db.bookings.find(
    (item) =>
      String(item.user) === String(user._id) &&
      String(item.paymentId) === String(data.razorpay_payment_id),
  );
  if (duplicate) {
    return ok({ success: true, message: "Payment already verified", booking: populateBooking(db, duplicate) }, 200);
  }

  const tickets = parseQuantity(data.quantity);
  const selection = resolveTicketSelection(event, data.ticketTypeId);
  if (selection.available < tickets) {
    throw httpError("Not enough tickets available for selected ticket type", 400);
  }

  const createdAt = nowIso();
  const booking = {
    _id: createId("bk"),
    user: user._id,
    event: event._id,
    tickets,
    ticketTypeId: selection.ticketTypeId,
    ticketTypeName: selection.ticketTypeName,
    ticketUnitPrice: selection.ticketUnitPrice,
    attendeeName: sanitizeText(data?.attendeeName || user.name, 100),
    attendeeEmail: sanitizeEmail(data?.attendeeEmail || user.email),
    attendeePhone: sanitizePhone(data?.attendeePhone),
    totalAmount: selection.ticketUnitPrice * tickets,
    currency: "INR",
    paymentOrderId: data.razorpay_order_id,
    paymentId: data.razorpay_payment_id,
    paymentSignature: data.razorpay_signature,
    paymentStatus: "paid",
    paymentMethod: sanitizeText(data?.preferredMethod, 30).toLowerCase() || "upi",
    paymentProvider: "",
    paymentVpa: "",
    paymentEmail: sanitizeEmail(data?.customerEmail || user.email),
    paymentContact: sanitizePhone(data?.customerContact),
    paymentCaptured: true,
    status: "confirmed",
    createdAt,
    updatedAt: createdAt,
  };
  db.bookings.push(booking);
  updateSold(event, selection.ticketTypeId, tickets);
  writeDb(db);
  return ok(
    {
      success: true,
      message: "Payment verified and booking confirmed",
      booking: populateBooking(db, booking),
      notification: {
        channel: "email",
        status: "sent_mock",
        to: booking.attendeeEmail || booking.paymentEmail,
      },
    },
    201,
  );
};

mockBackend.analytics.getOrganizerAnalytics = () => {
  const db = readDb();
  const user = requireUser(db);
  const events = db.events.filter((event) => canManageEvent(user, event));
  const eventIds = new Set(events.map((event) => String(event._id)));
  const bookings = db.bookings.filter((booking) => eventIds.has(String(booking.event)));

  let grossRevenue = 0;
  let refundedRevenue = 0;
  let totalTicketsSold = 0;
  let totalCapacity = 0;

  const monthlyMap = {};
  const paymentMap = {};

  const eventPerformance = events.map((event) => {
    const capacity = Array.isArray(event.ticketTypes)
      ? event.ticketTypes.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
      : 0;
    totalCapacity += capacity;

    const eventBookings = bookings.filter(
      (booking) => String(booking.event) === String(event._id),
    );
    const ticketsSold = eventBookings
      .filter((booking) => booking.status !== "cancelled")
      .reduce((sum, booking) => sum + Number(booking.tickets || 1), 0);
    totalTicketsSold += ticketsSold;

    const revenue = eventBookings
      .filter((booking) => booking.paymentStatus === "paid")
      .reduce((sum, booking) => sum + Number(booking.totalAmount || 0), 0);
    grossRevenue += revenue;

    eventBookings
      .filter((booking) => booking.paymentStatus === "refunded")
      .forEach((booking) => {
        refundedRevenue += Number(booking.totalAmount || 0);
      });

    eventBookings
      .filter((booking) => booking.paymentStatus === "paid")
      .forEach((booking) => {
        const month = new Date(booking.createdAt).toISOString().slice(0, 7);
        if (!monthlyMap[month]) monthlyMap[month] = { month, revenue: 0, tickets: 0 };
        monthlyMap[month].revenue += Number(booking.totalAmount || 0);
        monthlyMap[month].tickets += Number(booking.tickets || 1);

        const method = String(booking.paymentMethod || "unknown").toLowerCase();
        if (!paymentMap[method]) paymentMap[method] = { method, count: 0, revenue: 0 };
        paymentMap[method].count += 1;
        paymentMap[method].revenue += Number(booking.totalAmount || 0);
      });

    return {
      eventId: event._id,
      title: event.title,
      date: event.date,
      approvalStatus: event.approvalStatus || "approved",
      capacity,
      ticketsSold,
      bookings: eventBookings.length,
      revenue,
      attendanceRate: capacity > 0 ? Math.round((ticketsSold / capacity) * 100) : 0,
    };
  });

  const totals = {
    totalManagedEvents: events.length,
    approvedEvents: events.filter((event) => String(event.approvalStatus || "approved") === "approved").length,
    pendingEvents: events.filter((event) => String(event.approvalStatus || "approved") === "pending").length,
    rejectedEvents: events.filter((event) => String(event.approvalStatus || "approved") === "rejected").length,
    totalTicketsSold,
    totalCapacity,
    attendanceRate: totalCapacity > 0 ? Math.round((totalTicketsSold / totalCapacity) * 100) : 0,
    grossRevenue,
    refundedRevenue,
    netRevenue: grossRevenue - refundedRevenue,
  };

  const recentBookings = bookings
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 10)
    .map((booking) => {
      const event = getEventById(db, booking.event);
      const bookingUser = getUserById(db, booking.user);
      return {
        bookingId: booking._id,
        eventTitle: event?.title || "",
        userName: bookingUser?.name || "",
        tickets: booking.tickets || 1,
        totalAmount: booking.totalAmount || 0,
        status: booking.status || "confirmed",
        paymentStatus: booking.paymentStatus || "pending",
        createdAt: booking.createdAt,
      };
    });

  return ok(
    {
      totals,
      eventPerformance: eventPerformance.sort((a, b) => new Date(a.date) - new Date(b.date)),
      monthlyRevenue: Object.values(monthlyMap).sort((a, b) => String(a.month).localeCompare(String(b.month))),
      paymentBreakdown: Object.values(paymentMap).sort((a, b) => b.revenue - a.revenue),
      recentBookings,
    },
    200,
  );
};

mockBackend.support.createInquiry = (data) => {
  const db = readDb();
  const user = requireUser(db);
  const subject = sanitizeText(data?.subject, 140);
  const message = sanitizeText(data?.message, 1000);
  if (!subject || !message) throw httpError("Subject and message are required", 400);
  const createdAt = nowIso();
  const inquiry = {
    _id: createId("sup"),
    user: user._id,
    name: user.name,
    email: user.email,
    subject,
    message,
    status: "open",
    adminReply: "",
    resolvedAt: null,
    createdAt,
    updatedAt: createdAt,
  };
  db.supportInquiries.push(inquiry);
  writeDb(db);
  return ok({ message: "Support inquiry submitted successfully", inquiry: clone(inquiry) }, 201);
};

mockBackend.support.getInquiries = () => {
  const db = readDb();
  requireAdmin(db);
  const list = db.supportInquiries
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((inquiry) => {
      const inquiryUser = getUserById(db, inquiry.user);
      return {
        ...clone(inquiry),
        user: inquiryUser
          ? { _id: inquiryUser._id, name: inquiryUser.name, email: inquiryUser.email }
          : null,
      };
    });
  return ok(list, 200);
};

mockBackend.support.updateInquiryStatus = (inquiryId, data) => {
  const db = readDb();
  requireAdmin(db);
  const inquiry = db.supportInquiries.find((item) => String(item._id) === String(inquiryId));
  if (!inquiry) throw httpError("Support inquiry not found", 404);
  const status = sanitizeText(data?.status, 20);
  if (!["open", "in_progress", "resolved"].includes(status)) {
    throw httpError("status must be one of open, in_progress, resolved", 400);
  }
  inquiry.status = status;
  inquiry.adminReply = sanitizeText(data?.adminReply, 1000);
  inquiry.resolvedAt = status === "resolved" ? nowIso() : null;
  inquiry.updatedAt = nowIso();
  writeDb(db);
  return ok({ message: "Support inquiry updated successfully", inquiry: clone(inquiry) }, 200);
};

export default mockBackend;
