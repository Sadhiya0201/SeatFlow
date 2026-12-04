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

*Note: Event management and booking features are planned and will be documented as they are implemented.*

## 4. Technology Stack

| Component | Technology |
|---|---|
| Backend | Node.js |
| Backend framework | Express.js |
| Database | PostgreSQL |
| Database library | node-postgres (pg) |
| Authentication | Express Session |
| Password security | bcrypt |
| Session storage | connect-pg-simple |
| API testing | PowerShell |

React is planned for the frontend.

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
        └── routes/
            └── authRoutes.js
```

## 6. Implemented Features

- PostgreSQL database connection.
- User registration for attendees and organizers.
- Password hashing using bcrypt.
- Duplicate email validation.
- Password length validation.
- Role validation during registration.
- User login with password verification.
- Session-based authentication.
- User logout.
- Database health-check endpoint.

## 7. API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | API welcome message |
| GET | `/api/health` | Database health check |
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Log in |
| POST | `/api/auth/logout` | Log out |

## 8. Database

The project uses PostgreSQL.

The initial database schema includes:

- users
- events
- holds
- bookings
- idempotency_keys

These tables provide the foundation for authentication, event management, seat holds, booking records, and idempotent booking confirmation.

The session middleware also uses a PostgreSQL-backed session store.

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

The backend runs locally on:

`http://localhost:5000`

## 10. Testing

Database health check:

`http://localhost:5000/api/health`

Registration and login APIs have been tested locally using PowerShell.

## 11. Planned Development

- Role-based authorization middleware.
- Event creation and management APIs.
- Temporary seat-hold functionality.
- Hold expiration and automatic seat release.
- Booking confirmation with idempotency.
- Transaction-based concurrency control.
- Attendee and organizer dashboards.
- Frontend development using React.
- Automated tests.
- Cloud deployment.

## 12. Repository

GitHub: https://github.com/Sadhiya0201/SeatFlow

The repository is private during development as required by the challenge instructions.

## 13. Project Status

Currently under active development.
