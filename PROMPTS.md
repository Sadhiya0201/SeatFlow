# SeatFlow – Prompt Engineering, AI Collaboration & Development History

**Project:** SeatFlow – Event Booking Platform  
**Developer:** Dudekula Sadhiya  
**Development period:** December 2026 onwards  
**Purpose:** Document the prompt design, AI interactions, technical discussions, refinements, implementation decisions, debugging, and verification involved in developing SeatFlow.

---

# 1. My Approach to AI-Assisted Development

I did not want to use AI simply to generate an entire application and copy the code.

My objective was to use AI as a technical collaborator while retaining responsibility for understanding the requirements, questioning suggestions, selecting suitable technologies, reviewing implementation decisions, and verifying the final output.

My development process follows this cycle:

**Understand → Prompt → Evaluate → Challenge → Refine → Implement → Test**

I use structured prompts to communicate requirements and follow-up prompts to improve incomplete or unsuitable suggestions.

The conversations below are edited and summarized for readability. Reconstructed design discussions are explicitly identified; they are not presented as verbatim transcripts.

---

# 2. Initial Problem Statement – Understanding the Challenge

**Date:** 03 December 2026

### Developer – Initial structured prompt

**ROLE**

Act as a senior full-stack software engineer, system architect, and technical mentor.

**TASK**

Help me design and develop SeatFlow, an event registration and seat booking platform for events with limited seating capacity.

The platform must support two types of users: event organizers and attendees.

**ACTION**

Before writing code:

1. Analyze the problem statement.
2. Identify the functional and non-functional requirements.
3. Divide the application into independent modules.
4. Identify the database entities and their relationships.
5. Explain the booking workflow from event discovery to confirmation.
6. Identify possible edge cases.
7. Propose an implementation roadmap.
8. Explain the important technical decisions.

**TECHNOLOGY**

Consider suitable technologies for the frontend, backend, database, authentication, testing, and deployment.

Compare simplicity, reliability, scalability, development time, and suitability for a student developer.

**CONCLUSION**

Do not generate the entire project immediately. First provide a clear architecture and implementation plan. Prioritize a working, understandable solution that satisfies the hiring challenge requirements.

### ChatGPT – Initial approach

The proposed application was divided into the following modules:

- User authentication.
- Role-based access.
- Event management.
- Event discovery.
- Temporary seat reservation.
- Booking confirmation.
- Organizer dashboard.
- Attendee dashboard.
- Testing and deployment.

The initial proposed stack was React, Node.js, Express, and PostgreSQL.

### Developer – Follow-up direction

I want to understand the architecture before implementation. Explain why each module is necessary and how data moves between the frontend, backend, and database.

I do not want a solution that only looks complete on the frontend. The booking operations must be reliable at the backend level.

### Outcome

The project was organized into separate modules, with backend correctness and persistent database storage treated as important requirements.

---

# 3. Technology Selection – Challenging the Initial Recommendation

**Date:** 03 December 2026

**Type:** Reconstructed design discussion for documenting the technology evaluation.

### Developer – Challenging the initial stack

You suggested React, Node.js, Express, and PostgreSQL.

But why should we use this combination when there are potentially simpler alternatives?

Could we use Python with Django or PHP with Laravel instead?

I do not want to select a stack just because it is popular. I want something that is easier to understand, implement, test, and deploy.

Compare the options based on:

- Learning curve.
- Development speed.
- Authentication support.
- Database transaction support.
- Handling simultaneous seat reservations.
- Frontend integration.
- Hosting and deployment.
- Suitability for the hiring challenge.

### ChatGPT – Comparative analysis

Three possible approaches were considered:

**Option A: Python + Django + PostgreSQL**

Advantages:

- Built-in authentication framework.
- ORM and database migration support.
- Integrated administrative interface.
- Good transaction support.

Limitations:

- Requires learning Python web development and Django conventions.
- Django's built-in frontend approach may require additional frontend integration for a React-style interface.

**Option B: PHP + Laravel + MySQL**

Advantages:

- Built-in authentication and routing support.
- Convenient ORM and migration tools.
- Established web application ecosystem.

Limitations:

- Introduces a separate PHP/Laravel development environment.
- Requires learning Laravel conventions and PHP if they are not already familiar.

**Option C: React + Node.js + Express + PostgreSQL**

Advantages:

- JavaScript can be used across the frontend and backend.
- Express offers a relatively lightweight API structure.
- PostgreSQL supports transactions and row-level locking.
- The frontend and backend can be developed independently.

Limitations:

- Authentication, validation, and application structure require deliberate configuration.
- More responsibility for selecting and integrating backend components.

### Developer – Refining the technology decision

I prefer a stack that allows me to understand every file and implementation decision.

I am willing to configure authentication and other components myself if that gives me better understanding.

Do not optimize only for the fewest lines of code. Choose the stack that satisfies the challenge without unnecessary complexity.

### ChatGPT – Final recommendation

Continue with React, Node.js, Express, and PostgreSQL.

The main reason is that the stack provides a straightforward separation between the user interface, API, and relational database while allowing JavaScript across the frontend and backend.

PostgreSQL is retained because reliable database transactions are important for the seat booking requirements.

### Developer – Final decision

Proceed with the selected stack, but build it incrementally. Explain the purpose of each dependency and avoid introducing additional tools unless they solve a real requirement.

### Outcome

Selected stack:

- Frontend: React (planned).
- Backend: Node.js and Express.
- Database: PostgreSQL.
- Authentication: Express sessions.
- Password hashing: bcrypt.

---

# 4. Clarifying the Application's Two User Roles

**Date:** 03 December 2026

### Developer – Requirement refinement

I do not want this to be only an event booking website for attendees.

Organizers should also have their own registration and login.

When an organizer logs in, they should be able to see the events they created, how many attendees registered, and how many seats remain.

Attendees should have a different experience where they browse events and reserve seats.

How can we implement both experiences without developing two completely separate applications?

### ChatGPT – Proposed approach

Use a common users table with a role field.

The supported roles are:

- organizer
- attendee

After successful authentication, the application can identify the user's role and provide the appropriate functionality.

### Developer – Additional refinement

Do not depend only on the frontend to protect the dashboards.

An attendee should not be able to access organizer functionality simply by changing a URL.

Likewise, one organizer should not be allowed to manage another organizer's events.

Explain how backend authorization should work.

### ChatGPT – Refined approach

Use authentication middleware to identify the logged-in user and role-based authorization middleware to restrict protected endpoints.

For event management, also verify that the authenticated organizer owns the requested event.

### Outcome

A shared authentication architecture with separate role-based functionality was selected.

---

# 5. Database Planning – Designing for Booking Operations

**Date:** 03–04 December 2026

### Developer – Database design prompt

Design a PostgreSQL schema for SeatFlow.

The database must support users, events, temporary seat holds, confirmed bookings, and idempotency keys.

Explain the responsibility of each table and how the tables are related.

Avoid storing everything in one table.

### ChatGPT – Proposed database structure

The initial schema was divided into:

1. `users`
2. `events`
3. `holds`
4. `bookings`
5. `idempotency_keys`

### Developer – Refinement

Explain why temporary holds and confirmed bookings should be represented separately.

Also explain how an expired hold should stop reducing the available seat count.

### ChatGPT – Refined explanation

A temporary hold represents a reservation that has not yet been confirmed.

A booking represents a confirmed reservation.

Separating these records makes it easier to track the booking lifecycle and calculate available capacity.

Expired holds must be excluded from active capacity calculations.

### Outcome

The initial PostgreSQL tables and indexes were created.

Full transaction handling and booking workflows remain under development.

---

# 6. Authentication Implementation – Controlling Code Generation

**Date:** 04 December 2026

### Developer – Implementation prompt

Now implement user registration using Express and PostgreSQL.

Requirements:

- Accept full name, email, password, and role.
- Support organizer and attendee registration.
- Validate required fields.
- Reject invalid roles.
- Normalize email addresses.
- Prevent duplicate registrations.
- Hash passwords using bcrypt.
- Never store plain-text passwords.
- Return appropriate HTTP status codes.

Give me the complete file so I can understand and test it.

### ChatGPT – Proposed implementation

A registration endpoint was developed using:

- Express Router.
- PostgreSQL parameterized queries.
- bcrypt password hashing.
- Required-field validation.
- Role validation.
- Duplicate email checks.

### Developer – Testing request

Do not assume registration works just because the code has been written.

Give me PowerShell commands to test an attendee registration, organizer registration, and duplicate email registration.

Explain the expected output.

### ChatGPT – Refined response

PowerShell requests were provided for all three scenarios.

### Actual verification

- Attendee registration succeeded.
- Organizer registration succeeded.
- Duplicate email registration returned HTTP 409.

### Outcome

The registration API was implemented and manually tested.

---

# 7. Login Implementation – Debugging and Refinement

**Date:** 04 December 2026

### Developer – Initial request

Implement login using the existing PostgreSQL user table.

The application should verify the submitted password using bcrypt and create a session for the authenticated user.

Also implement logout.

### ChatGPT – Implementation direction

The login flow included:

1. Find the user by normalized email.
2. Compare the submitted password with the stored password hash.
3. Regenerate the session.
4. Store authenticated user information.
5. Save the session.
6. Return the user details.

### Actual development issue

The first login request returned:

`Cannot POST /api/auth/login`

### Developer – Follow-up

The registration API is working, but the login endpoint is not responding.

Check whether the route is missing and provide the complete corrected authentication route file.

### ChatGPT – Correction

The login route had not yet been implemented in the authentication route file.

The complete login and logout routes were added.

### Second actual issue

Login initially failed during session handling.

### Developer – Follow-up

Review my server configuration. Check the middleware order and explain whether the session middleware is being executed before the authentication routes.

### ChatGPT – Correction

The session middleware was registered after the authentication routes.

The middleware order was corrected so that session handling executes before the authentication routes.

### Actual verification

The attendee login request subsequently returned:

- `success: true`
- `message: Login successful`
- User ID: `1`
- Role: `attendee`

### Outcome

Session-based login and logout were implemented and login was successfully tested.

---

# 8. Developer Instructions for the AI Collaboration Process

During development, I established the following working instructions:

1. Do not generate the entire application in one response.
2. Provide complete code when a file needs to be created or replaced.
3. Explain where each file belongs.
4. Separate terminal commands from source-code contents.
5. Explain unfamiliar technologies in simple language.
6. Wait for implementation results before assuming a feature works.
7. Review errors using the actual terminal output.
8. Do not claim a feature is complete before it has been tested.
9. Do not introduce unnecessary dependencies.
10. Keep the implementation aligned with the original challenge requirements.

These instructions helped make the development process incremental and easier to verify.

---

# 9. GitHub Development History

The project uses progressive Git commits rather than one large final upload.

| Commit    | Description                                              |
| --------- | -------------------------------------------------------- |
| `906a383` | chore: initialize SeatFlow backend and project structure |
| `614c378` | feat: implement session-based user login                 |

Repository:

https://github.com/Sadhiya0201/SeatFlow

The repository is private during development.

---

# 10. Current Implementation Status

### Implemented and tested

- Initial backend setup.
- PostgreSQL database connection.
- Initial database schema.
- Attendee registration.
- Organizer registration.
- Password hashing.
- Duplicate email validation.
- Session-based login.
- Logout.
- Database health check.

### Still to implement and verify

- Role-based authorization middleware.
- Event creation and management.
- Attendee event discovery.
- Temporary seat holds.
- Hold expiration.
- Booking confirmation.
- Idempotency.
- Concurrency protection.
- Booking cancellation.
- React frontend.
- Automated tests.
- Deployment.

---
