# Event Management System - Frontend Setup Guide

## Project Overview

This is a comprehensive React-based frontend for an Event Management System with features including:

### 🎯 Key Features

#### Event Management

- **Event Listings**: Browse all available events with detailed information
- **Search & Filter**: Find events by title, location, date, and price range
- **Event Details**: View comprehensive event information including dates, locations, and descriptions
- **Create Events**: Event organizers can create and publish new events

#### Ticket Management

- **Ticket Booking**: Users can purchase tickets for events
- **Multiple Ticket Types**: General Admission, VIP, Premium options
- **Quantity Selection**: Choose number of tickets to purchase
- **Payment Integration**: Secure payment via Razorpay

#### User Features

- **User Registration**: Create new user account
- **User Login**: Secure authentication with JWT tokens
- **User Dashboard**: View bookings, upcoming events, and ticket history
- **Booking Management**: View all purchased tickets and event details

#### Admin Features

- **Admin Dashboard**: Comprehensive admin panel with analytics
- **Event Management**: View and manage all events
- **Analytics & Reporting**: Track revenue, bookings, and performance metrics
- **Transaction History**: View all payment transactions

## Setup Instructions

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Backend server running on http://localhost:5000

### Installation

1. **Navigate to the frontend directory**

```bash
cd FrontEnd/my-react-app
```

2. **Install dependencies**

```bash
npm install
```

3. **Create environment configuration**

```bash
cp .env.example .env
```

Edit `.env` file if your backend is running on a different URL.

### Running the Application

#### Development Mode

```bash
npm start
```

The application will open at `http://localhost:3000`

#### Build for Production

```bash
npm run build
```

#### Run Tests

```bash
npm test
```

## Project Structure

```
src/
├── api/
│   └── api.js              # API service with axios configuration
├── context/
│   └── AuthContext.js      # Authentication context and hooks
├── pages/
│   ├── Login.js            # User login page
│   ├── Register.js         # User registration page
│   ├── EventList.js        # Event listing with filters
│   ├── EventDetails.js     # Individual event details
│   ├── CreateEvent.js      # Event creation form
│   ├── Booking.js          # Ticket booking page
│   ├── Dashboard.js        # User dashboard
│   └── AdminDashboard.js   # Admin dashboard
├── components/
│   ├── Navbar.js           # Navigation bar
│   ├── ProtectedRoute.js   # Protected route wrapper
│   ├── EventCard.js        # Event card component
│   └── EventFilters.js     # Filter controls
├── utils/
│   └── helpers.js          # Utility functions
├── App.js                  # Main app component with routing
├── App.css                 # Main styling
└── index.js                # Entry point
```

## API Endpoints Used

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login

### Events

- `GET /api/events` - Get all events
- `GET /api/events/:id` - Get event details
- `POST /api/events` - Create new event (protected)
- `PUT /api/events/:id` - Update event (protected)
- `DELETE /api/events/:id` - Delete event (protected)

### Bookings

- `POST /api/bookings` - Create booking (protected)
- `GET /api/bookings/me` - Get user bookings (protected)

### Payment

- `POST /api/payment/create-order` - Create payment order

## Features Implementation Details

### 1. Authentication

- JWT-based authentication with token stored in localStorage
- Protected routes that redirect unauthenticated users to login
- Auto-login on page refresh if token exists

### 2. Event Management

- Real-time search with multiple filter criteria
- Event cards with image placeholders and key information
- Detailed event view with all meta information
- Event creation form for organizers with validation

### 3. Ticket Booking

- Quantity selection with booking summary
- Real-time total calculation
- Payment integration ready (Razorpay)
- Booking confirmation workflow

### 4. User Dashboard

- Statistics cards showing key metrics
- Booking history with sortable table
- Created events management
- Quick actions for event management

### 5. Admin Dashboard

- Comprehensive analytics overview
- Revenue tracking and statistics
- Event management interface
- Transaction history view
- Admin control panel

## Key Technologies

- **React 19.2.4**: UI framework
- **React Router v6**: Client-side routing
- **Axios**: HTTP client for API calls
- **JWT**: Secure authentication
- **CSS3**: Styling and responsive design

## Styling Features

- **Responsive Design**: Works on desktop, tablet, and mobile
- **Modern CSS**: Flexbox and Grid layouts
- **Color Scheme**: Professional design with consistent color palette
- **Interactive Elements**: Hover effects and smooth transitions
- **Dark Navigation**: Distinguished navbar from content

## Environment Variables

Configure your `.env` file:

```
REACT_APP_API_URL=http://localhost:5000/api
```

## Authentication Flow

1. User registers with name, email, and password
2. Backend hashes password and stores user
3. User logs in with email and password
4. Backend returns JWT token
5. Token stored in localStorage
6. Token sent with every request in Authorization header
7. Protected routes check token validity
8. User can logout to clear token

## Data Flow

### Event Browsing

1. EventList component fetches all events
2. User applies filters
3. Filtered events displayed in grid
4. User clicks on event card to view details

### Ticket Booking

1. User views event details
2. Clicks "Buy Ticket" button (requires login)
3. Booking page loads with event information
4. User selects quantity and reviews total
5. Clicks "Proceed to Payment"
6. Payment processed via Razorpay
7. Booking confirmation saved
8. User redirected to dashboard

## Error Handling

- API errors caught and displayed to user
- Form validation before submission
- Network error messages
- Protected route redirects to login
- Session timeout handling

## Future Enhancements

- Real Razorpay payment integration
- Email notifications for bookings
- Advanced analytics with charts
- User reviews and ratings
- Event categories and recommendations
- QR code ticket generation
- Attendee management tools
- Email verification
- Password reset functionality

## Troubleshooting

### Port Already in Use

If port 3000 is already in use:

```bash
npm start -- --port 3001
```

### Backend Connection Issues

Ensure backend is running and check:

- Backend URL in `.env` matches actual server
- CORS is enabled on backend
- Backend is listening on correct port

### Token Issues

- Clear localStorage if experiencing auth issues
- Check browser console for JWT decode errors
- Verify backend JWT_SECRET matches

## Support & Documentation

For issues or questions:

1. Check console errors (F12 Developer Tools)
2. Review API endpoint responses
3. Check backend server logs
4. Verify all environment variables are set

## License

This project is part of the Event Management System.
