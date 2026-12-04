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
- Monitor registrations.
- View attendee and booking information.

_Note: Event management and booking features are planned and will be documented as they are implemented._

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
    ├── .env
    ├── package.json
    ├── package-lock.json
    └── src/
        ├── db.js
        ├── server.js
        ├── middleware/
        │   └── authMiddleware.js
        └── routes/
            └── authRoutes.js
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

## 7. API Endpoints

| Method | Endpoint             | Description           |
| ------ | -------------------- | --------------------- |
| GET    | `/`                  | API welcome message   |
| GET    | `/api/health`        | Database health check |
| POST   | `/api/auth/register` | Register a user       |
| POST   | `/api/auth/login`    | Log in                |
| POST   | `/api/auth/logout`   | Log out               |

Authentication middleware is implemented and tested using temporary protected test routes. These temporary routes were removed after verification.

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

The initial schema provides the foundation for future event management, seat reservations, and booking confirmation.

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

### Completed Tests

- PostgreSQL database connectivity.
- Successful attendee registration.
- Successful organizer registration.
- Duplicate email registration rejection.
- Password validation.
- Successful login with password verification.
- Session creation and authenticated access.
- Unauthenticated access rejected with HTTP 401.
- Authenticated user access to protected routes.
- Attendee access to attendee-only routes.
- Attendee access to organizer-only routes rejected with HTTP 403.
- Organizer access to attendee-only routes rejected with HTTP 403.

Temporary authentication test routes were used to verify middleware behavior and removed after testing.

## 11. Planned Development

The following features are planned for subsequent development:

- Organizer event creation and management APIs.
- Event browsing for attendees.
- Temporary seat-hold functionality.
- Hold expiration and automatic seat release.
- Booking confirmation with idempotency.
- Transaction-based concurrency control.
- Attendee and organizer dashboards.
- Frontend development using React.
- Automated testing.
- Cloud deployment.

## 12. Development Progress

### Day 1 — Backend Foundation and Authentication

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

## 13. Repository

GitHub: https://github.com/Sadhiya0201/SeatFlow

The repository is kept private during development as required by the challenge instructions.

## 14. Project Status

SeatFlow is under active development as part of a seven-day fresher hiring challenge.

The backend foundation, user authentication, and role-based authorization have been implemented and tested. Event management, seat reservation, booking operations, frontend development, and deployment are planned for subsequent development stages.
