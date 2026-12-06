# SeatFlow – Event Booking Platform

## 1. Project Overview

SeatFlow is an event booking platform designed to help organizers manage events and attendees register for events with limited seating capacity.

The platform is being developed with a focus on reliable booking operations, user authentication, seat availability, and prevention of overbooking.

## 2. Problem Statement

Managing registrations for events with limited seating capacity can lead to problems such as duplicate bookings, overselling, and difficulty tracking available seats.

SeatFlow aims to provide a centralized platform where organizers can manage events and attendees can book seats through a simple interface.

## 3. User Roles

### Attendee

- Register and log in.
- Browse available events.
- View event information and seat availability.
- Hold and confirm seats.
- View personal bookings.

### Organizer

- Register and log in.
- Create and manage events.
- View events created by their account.
- Update and delete their own events.
- Monitor registrations.
- View attendee and booking information.

_Note: Event management APIs have been implemented. Attendee browsing and booking features are planned for subsequent development._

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
| Frontend          | React (planned)    |

## 5. Current Project Structure

```text
SeatFlow/
├── README.md
├── PROMPTS.md
├── .gitignore
└── server/
    ├── .gitignore
    ├── package.json
    ├── package-lock.json
    └── src/
        ├── db.js
        ├── server.js
        ├── middleware/
        │   └── authMiddleware.js
        └── routes/
            ├── authRoutes.js
            └── eventRoutes.js
```

## 6. Implemented Features

### Backend Foundation

- Initialized the Node.js and Express backend.
- Configured PostgreSQL database connectivity.
- Created the initial database schema.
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
- Use a database transaction and row locking during event updates.
- Check active temporary holds and confirmed bookings before reducing event capacity.

_Note: The capacity protection is implemented, but its behavior with actual holds and confirmed bookings will be verified when those features are developed._

## 7. API Endpoints

| Method | Endpoint             | Description                           |
| ------ | -------------------- | ------------------------------------- |
| GET    | `/`                  | API welcome message                   |
| GET    | `/api/health`        | Database health check                 |
| POST   | `/api/auth/register` | Register a user                       |
| POST   | `/api/auth/login`    | Log in                                |
| POST   | `/api/auth/logout`   | Log out                               |
| POST   | `/api/events`        | Create an event                       |
| GET    | `/api/events`        | List the logged-in organizer's events |
| PUT    | `/api/events/:id`    | Update an owned event                 |
| DELETE | `/api/events/:id`    | Delete an owned event                 |

All event management endpoints require authentication and the organizer role.

## 8. Database

The project uses PostgreSQL.

The initial database schema includes:

| Table            | Purpose                               |
| ---------------- | ------------------------------------- |
| users            | Stores user accounts and roles        |
| events           | Stores event information              |
| holds            | Stores temporary seat reservations    |
| bookings         | Stores booking records                |
| idempotency_keys | Supports duplicate booking prevention |
| user_sessions    | Stores login sessions                 |

The schema provides the foundation for event management, seat reservations, and booking confirmation.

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
npm run dev
```

The backend runs locally at:

`http://localhost:5000`

## 10. Testing and Verification

The backend functionality has been tested locally using PowerShell.

### Day 1 Tests

- PostgreSQL database connectivity.
- Successful attendee and organizer registration.
- Duplicate email registration rejection.
- Password validation.
- Successful login with password verification.
- Session creation and authenticated access.
- Unauthenticated access rejected with HTTP 401.
- Attendee access to organizer-only routes rejected with HTTP 403.
- Organizer access to attendee-only routes rejected with HTTP 403.

### Day 2 Tests

- Successful event creation.
- Retrieval of events belonging to the logged-in organizer.
- Successful event update.
- Successful event deletion and verification that the event list became empty.
- Organizer One successfully created an event.
- Organizer Two was prevented from updating Organizer One's event.
- Organizer Two was prevented from deleting Organizer One's event.
- Verification that the original event remained intact after unauthorized requests.
- Attendee access to organizer event management rejected with HTTP 403.
- Invalid event capacity of zero rejected with HTTP 400.
- Invalid event update rejected with HTTP 400.
- Verification that rejected updates did not change the existing event.
- Successful update with valid event details and capacity.

The capacity protection for active holds and confirmed bookings is implemented but has not yet been tested with actual reservation records.

## 11. Planned Development

The following features are planned for subsequent development:

- Event browsing for attendees.
- Temporary seat-hold functionality.
- Hold expiration and automatic seat release.
- Booking confirmation with idempotency.
- Transaction-based concurrency control for seat allocation.
- Attendee and organizer dashboards.
- Frontend development using React.
- Automated testing.
- Cloud deployment.

## 12. Development Progress

### Day 1 – Backend Foundation and Authentication

**Completed:**

- Backend project initialization.
- PostgreSQL database configuration.
- Initial database schema creation.
- User registration.
- Password hashing and validation.
- Session-based login and logout.
- PostgreSQL session storage.
- Authentication middleware.
- Role-based authorization.
- Middleware testing using attendee and organizer sessions.
- README and AI-assisted development documentation.

**Status:** Day 1 backend foundation and authentication tasks completed.

### Day 2 – Organizer Event Management

**Completed:**

- Implemented event creation API.
- Implemented organizer-specific event listing API.
- Implemented event update API.
- Implemented event deletion API.
- Added event input validation.
- Enforced organizer ownership checks.
- Added transaction-based event update with row locking.
- Implemented protection against reducing capacity below active holds and confirmed bookings.
- Tested organizer access restrictions using two separate organizer accounts.
- Tested attendee restrictions and invalid event data.
- Updated project documentation.

**Git commit:**

`6122fdc feat: implement organizer event management APIs`

**Status:** Day 2 organizer event management backend implementation and documented tests completed.

## 13. Repository

GitHub: https://github.com/Sadhiya0201/SeatFlow

The repository is kept private during development as required by the challenge instructions.

## 14. Project Status

SeatFlow is under active development as part of a seven-day fresher hiring challenge.

The backend foundation, authentication, role-based authorization, and organizer event management APIs have been implemented and tested locally.

Attendee event browsing, temporary seat reservations, booking confirmation, frontend development, automated testing, and deployment remain part of the upcoming development work.
