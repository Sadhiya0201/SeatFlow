# SeatFlow â€“ Event Booking Platform

## 1. Project Overview

SeatFlow is an event booking platform designed to help organizers manage events and attendees reserve seats with limited seating capacity.

The platform focuses on reliable booking operations, user authentication, seat availability, temporary seat reservations, booking confirmation, and prevention of duplicate bookings and overbooking.

## 2. Problem Statement

Managing registrations for events with limited seating capacity can lead to problems such as duplicate bookings, overselling, and difficulty tracking available seats.

SeatFlow aims to provide a centralized platform where organizers can manage events and attendees can discover events, check seat availability, temporarily reserve seats, and confirm bookings.

## 3. User Roles

### Attendee

- Register and log in.
- Browse upcoming events.
- View event information and seat availability.
- Temporarily hold available seats.
- Confirm bookings.
- Benefit from duplicate-request protection during booking confirmation.

### Administrator

- Log in through the administrator role.
- Access administrator-only platform management APIs.
- View platform statistics, users, events, and bookings through backend endpoints.

### Organizer

- Register and log in.
- Create and manage events.
- View events created by their account.
- Update and delete their own events.
- Monitor event capacity and reservations through the backend APIs.

## 4. Technology Stack

| Component         | Technology         |
| ----------------- | ------------------ |
| Backend           | Node.js            |
| Backend framework | Express.js         |
| Database          | PostgreSQL         |
| Database library  | node-postgres (pg) |
| Authentication    | Express Session    |
| Password security | bcrypt             |
| Session storage   | connect-pg-simple  |
| API testing       | PowerShell         |
| Version control   | Git and GitHub     |
| Frontend          | React, Vite        |

## 5. Current Project Structure

```text
SeatFlow/
â”œâ”€â”€ README.md
â”œâ”€â”€ PROMPTS.md
â”œâ”€â”€ .gitignore
â””â”€â”€ server/
    â”œâ”€â”€ .gitignore
    â”œâ”€â”€ package.json
    â”œâ”€â”€ package-lock.json
    â””â”€â”€ src/
        â”œâ”€â”€ db.js
        â”œâ”€â”€ server.js
        â”œâ”€â”€ middleware/
        â”‚   â””â”€â”€ authMiddleware.js
        â””â”€â”€ routes/
            â”œâ”€â”€ authRoutes.js
            â”œâ”€â”€ eventRoutes.js
            â””â”€â”€ bookingRoutes.js
```

## 6. Implemented Features

### Backend Foundation

- Initialized the Node.js and Express backend.
- Configured PostgreSQL database connectivity.
- Created the database schema.
- Configured environment variables.
- Implemented a database health-check endpoint.

### User Registration

- Registration for attendees and organizers.
- Required-field validation.
- Email normalization.
- Duplicate email validation.
- Password length validation.
- Role validation.
- Password hashing using bcrypt.

### Authentication

- User login with password verification.
- Session-based authentication using Express Session.
- PostgreSQL-backed session storage.
- Session regeneration after successful login.
- User logout and session destruction.

### Authorization

- Authentication middleware using `requireAuth`.
- Role-based authorization using `authorizeRoles`.
- Protected route access for authenticated users.
- Separate access permissions for organizers and attendees.
- Unauthorized requests rejected by the backend.

### Organizer Event Management

- Create events with title, description, venue, date, and capacity.
- Retrieve events created by the logged-in organizer.
- Update event details.
- Delete events owned by the logged-in organizer.
- Validate required fields and positive integer capacity.
- Validate event IDs and event dates.
- Enforce event ownership during update and deletion.
- Prevent organizers from modifying events belonging to other organizers.
- Use database transactions and row locking during event updates.
- Check active temporary holds and confirmed bookings before reducing event capacity.

### Attendee Event Discovery

- Retrieve upcoming events.
- View individual event details.
- Check total event capacity.
- Calculate confirmed seats, active holds, and available seats.
- Restrict attendee endpoints to authenticated attendee accounts.

### Temporary Seat Reservations

- Create temporary seat holds for attendees.
- Validate event IDs and requested seat quantities.
- Use database transactions and event-row locking.
- Prevent reservations that exceed available capacity.
- Set a 10-minute expiration period for each hold.
- Mark expired holds as expired when availability is checked or a new hold is created.

### Booking Confirmation

- Confirm bookings using an existing temporary seat hold.
- Verify that the hold belongs to the logged-in attendee.
- Reject expired or inactive holds.
- Reject bookings for events that are no longer available.
- Create confirmed booking records in PostgreSQL.
- Update the corresponding hold status to `confirmed`.
- Use database transactions to keep booking and hold updates consistent.
- Implement idempotency-key protection against duplicate booking requests.
- Return the original booking when the same request is submitted again with the same idempotency key.
- Reject reuse of an idempotency key for a different request.

## 7. API Endpoints

### General and Authentication

| Method | Endpoint             | Description           |
| ------ | -------------------- | --------------------- |
| GET    | `/`                  | API welcome message   |
| GET    | `/api/health`        | Database health check |
| POST   | `/api/auth/register` | Register a user       |
| POST   | `/api/auth/login`    | Log in                |
| POST   | `/api/auth/logout`   | Log out               |

### Event Management and Attendee APIs

| Method | Endpoint                       | Description                             |
| ------ | ------------------------------ | --------------------------------------- |
| POST   | `/api/events`                  | Create an event (organizer)             |
| GET    | `/api/events`                  | List the organizer's events             |
| PUT    | `/api/events/:id`              | Update an owned event                   |
| DELETE | `/api/events/:id`              | Delete an owned event                   |
| GET    | `/api/events/discover`         | Discover upcoming events (attendee)     |
| GET    | `/api/events/:id`              | View event details (attendee)           |
| GET    | `/api/events/:id/availability` | Check seat availability (attendee)      |
| POST   | `/api/events/:id/holds`        | Create a temporary seat hold (attendee) |

### Booking APIs

| Method | Endpoint                | Description                              |
| ------ | ----------------------- | ---------------------------------------- |
| POST   | `/api/bookings/confirm` | Confirm a booking using a temporary hold |

The booking confirmation endpoint requires:

- An authenticated attendee session.
- A JSON request body containing `holdId`.
- An `Idempotency-Key` request header.

Example request body:

```json
{
  "holdId": 2
}
```

Example header:

```text
Idempotency-Key: unique-request-key
```

The same key and request return the original booking instead of creating another booking.

Event and booking endpoints enforce authentication and role-based access restrictions.

## 8. Database

The project uses PostgreSQL.

The database schema includes:

| Table            | Purpose                               |
| ---------------- | ------------------------------------- |
| users            | Stores user accounts and roles        |
| events           | Stores event information              |
| holds            | Stores temporary seat reservations    |
| bookings         | Stores confirmed booking records      |
| idempotency_keys | Supports duplicate booking prevention |
| user_sessions    | Stores login sessions                 |

### Booking and Reservation Rules

- A temporary hold reserves seats for 10 minutes.
- Expired holds are marked as `expired` when relevant availability or hold-creation requests run.
- Only active holds count toward reserved capacity.
- Confirmed bookings count toward reserved capacity.
- A confirmed hold is no longer counted as an active temporary hold.
- Each booking references a unique hold.
- An idempotency key is unique per user.

## 9. Local Setup

### Prerequisites

- Node.js and npm
- PostgreSQL
- Git

### Clone the repository

```bash
git clone https://github.com/Sadhiya0201/SeatFlow.git
cd SeatFlow
```

### Install backend dependencies

```bash
cd server
npm install
```

### Configure environment variables

Create a `.env` file inside the server directory.

```env
PORT=5000

DB_HOST=localhost
DB_PORT=5432
DB_NAME=seatflow_db
DB_USER=postgres
DB_PASSWORD=YOUR_POSTGRES_PASSWORD

SESSION_SECRET=YOUR_STRONG_SESSION_SECRET
```

Use your own local PostgreSQL credentials. Never commit the `.env` file.

### Start the backend

```bash
node src/server.js
```

The backend runs locally at:

`http://localhost:5000`

## 10. Testing and Verification

Backend functionality has been tested locally using PowerShell and PostgreSQL.

### Authentication and Authorization Tests

- PostgreSQL database connectivity.
- Successful attendee and organizer registration.
- Duplicate email registration rejection.
- Password validation.
- Successful login with password verification.
- Session creation and authenticated access.
- Unauthenticated access rejected with HTTP 401.
- Attendee access to organizer-only routes rejected with HTTP 403.
- Organizer access to attendee-only routes rejected with HTTP 403.

### Organizer Event Management Tests

- Successful event creation.
- Retrieval of events belonging to the logged-in organizer.
- Successful event update and deletion.
- Organizer ownership verification using separate organizer accounts.
- Prevention of unauthorized event updates and deletions.
- Attendee access to organizer event management rejected with HTTP 403.
- Invalid event capacity rejected with HTTP 400.
- Verification that rejected updates did not change existing event information.

### Attendee Event and Reservation Tests

- Successful attendee event discovery.
- Successful event details retrieval.
- Seat availability calculation.
- Successful temporary hold creation.
- Verification of the 10-minute hold expiration.
- Rejection of a hold request exceeding available capacity.
- Verification that expired holds are marked as expired.
- Verification that expired holds no longer reduce available capacity.

### Booking Confirmation Tests

- Successful booking confirmation using an active hold.
- Verification that the booking was created with `confirmed` status.
- Verification that the associated hold changed to `confirmed`.
- Repeated booking confirmation using the same idempotency key returned the original booking.
- Verification that the same booking was not duplicated.
- Verification that confirmed seats were counted correctly.
- Verification that available capacity decreased from 50 to 48 after confirming two seats.
- PostgreSQL verification of the booking, hold, and idempotency records.

## 11. Planned Development

The following features remain planned:

- Attendee personal booking history.
- Cancellation and refund workflow.
- Organizer booking and attendee dashboards.
- Frontend development using React.
- Automated testing.
- Cloud deployment.

## 12. Development Progress

### Backend Foundation and Authentication

**Completed:**

- Backend project initialization.
- PostgreSQL database configuration.
- Initial database schema creation.
- User registration and password hashing.
- Session-based login and logout.
- PostgreSQL session storage.
- Authentication middleware.
- Role-based authorization.

### Organizer Event Management

**Completed:**

- Event creation, listing, updating, and deletion APIs.
- Event input validation.
- Organizer ownership checks.
- Transaction-based event updates with row locking.
- Capacity protection against active holds and confirmed bookings.
- Organizer access and security testing.

**Related feature commit:**

`6122fdc feat: implement organizer event management APIs`

### Attendee Discovery and Reservation

**Completed:**

- Attendee event discovery.
- Individual event details.
- Seat availability calculation.
- Temporary seat holds.
- Hold expiration handling.
- Capacity validation and overbooking prevention.

### Booking Confirmation and Duplicate Protection

**Completed:**

- Booking confirmation endpoint.
- Active hold and ownership validation.
- Transaction-based booking creation.
- Hold status update after confirmation.
- Idempotency-key implementation.
- Duplicate-request verification.
- PostgreSQL record verification.
- Seat availability verification after booking.

## 13. Repository

GitHub: https://github.com/Sadhiya0201/SeatFlow

The repository is kept private during development as required by the challenge instructions.

## 14. Project Status

SeatFlow backend development is progressing with a focus on secure authentication, event management, reliable seat reservations, and booking consistency.

The backend foundation, authentication, role-based authorization, organizer event management, attendee event discovery, temporary seat holds, hold expiration handling, booking confirmation, and idempotency protection have been implemented and tested locally.

Frontend development, personal booking history, cancellation workflows, automated testing, dashboards, and deployment remain planned.

## 15. Administrator Development

An administrator role has been added for platform-wide management.

### Implemented backend functionality

- Administrator-only route protection.
- Dashboard statistics for users, events, and bookings.
- Searchable and paginated user listing.
- Suspend and reactivate attendee and organizer accounts.
- Searchable and paginated event listing.
- Searchable and paginated booking listing.
- Authentication checks for suspended accounts.
- Public administrator registration is disabled.

### Current status

Administrator login and navigation have been reached in the frontend. The dashboard currently displays a blank page and requires debugging. Administrator API functionality still requires authenticated testing.

The support inbox, administrator replies, and Contact Administrator features remain pending.
