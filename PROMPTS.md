SeatFlow – Prompt Engineering, AI Collaboration & Development History
Project: SeatFlow – Event Booking Platform
Developer: Dudekula Sadhiya
Development period: December 2026 onwards
Technology: Node.js, Express.js, PostgreSQL, Git and GitHub
Purpose: Document the problem-solving approach, prompt design, technical reasoning, AI collaboration, implementation decisions, debugging, and verification involved in developing SeatFlow.

1. My Approach to AI-Assisted Development
   I did not want to use AI simply to generate an entire application and copy the code.

My objective was to use AI as a technical collaborator while retaining responsibility for understanding requirements, questioning suggestions, evaluating alternatives, selecting suitable approaches, and verifying the final implementation.

I treated AI-generated suggestions as proposals rather than automatically accepting them.

My development process follows this cycle:

Understand → Prompt → Evaluate → Challenge → Refine → Implement → Test

I used follow-up questions to investigate why a particular solution was recommended, identify possible weaknesses, and improve the proposed implementation.

For example, instead of simply asking AI to create an event management API, I considered questions such as:

- Can one organizer modify another organizer's event?
- Can an attendee access an organizer-only endpoint?
- What happens if an organizer reduces event capacity after seats have been reserved?
- Should ownership be checked in application code, in the SQL query, or both?
- How should the database protect an event update from conflicting operations?
- How can I verify that a rejected request has not changed the database?
  These questions helped me focus on application correctness and data integrity rather than only making endpoints work.

Important: The conversations in this document are edited and summarized for readability. Reconstructed prompts are not represented as verbatim transcripts. 2. Initial Problem Statement – Understanding the Challenge
Date: 03 December 2026
Developer – Initial structured prompt
Act as a senior full-stack software engineer, system architect, and technical mentor.

Help me design and develop SeatFlow, an event registration and seat booking platform for events with limited seating capacity.

The platform must support two types of users: event organizers and attendees.

Before writing code:

1. Analyze the problem statement.
2. Identify functional and non-functional requirements.
3. Divide the application into independent modules.
4. Identify database entities and relationships.
5. Explain the booking workflow from event discovery to confirmation.
6. Identify possible edge cases.
7. Propose an implementation roadmap.
8. Explain important technical decisions.
   Do not generate the entire project immediately. First provide a clear architecture and implementation plan.
   ChatGPT – Initial approach
   The application was divided into the following modules:

- User authentication.
- Role-based access.
- Event management.
- Event discovery.
- Temporary seat reservation.
- Booking confirmation.
- Organizer dashboard.
- Attendee dashboard.
- Testing and deployment.
  Developer – Follow-up direction
  I want to understand the architecture before implementation.

Explain why each module is necessary and how data moves between the frontend, backend, and database.

I do not want a solution that only looks complete on the frontend. The booking operations must be reliable at the backend level.
Outcome
The project was organized into separate modules, with backend correctness and persistent database storage treated as important requirements. 3. Technology Selection – Challenging the Initial Recommendation
Date: 03 December 2026
Developer – Challenging the initial stack
You suggested React, Node.js, Express, and PostgreSQL.

But why should we use this combination when there are potentially simpler alternatives?

Could we use Python with Django or PHP with Laravel instead?

I do not want to select a stack just because it is popular.

Compare the alternatives based on:

- Learning curve.
- Development speed.
- Authentication support.
- Database transaction support.
- Handling simultaneous seat reservations.
- Frontend integration.
- Hosting and deployment.
- Suitability for the hiring challenge.
  ChatGPT – Comparative analysis
  Three approaches were evaluated:

Option A: Python + Django + PostgreSQL

- Built-in authentication.
- ORM and migration support.
- Integrated administrative interface.
- Database transaction support.
  Option B: PHP + Laravel + MySQL
- Built-in routing and authentication support.
- ORM and migration tools.
- Established web application ecosystem.
  Option C: React + Node.js + Express + PostgreSQL
- JavaScript across frontend and backend.
- Lightweight API development using Express.
- PostgreSQL transactions and row-level locking.
- Independent frontend and backend development.
  Developer – Refining the decision
  I prefer a stack that allows me to understand every file and implementation decision.

I am willing to configure authentication and other components myself if that gives me better understanding.

Do not optimize only for the fewest lines of code. Choose the stack that satisfies the challenge without unnecessary complexity.
Final decision
React, Node.js, Express, and PostgreSQL were selected.

PostgreSQL was particularly important because the application requires reliable handling of limited seat capacity and database transactions.
Outcome
Selected technology stack:

- Frontend: React (planned).
- Backend: Node.js and Express.
- Database: PostgreSQL.
- Authentication: Express sessions.
- Password hashing: bcrypt.

4. Designing the Two User Roles
   Date: 03 December 2026
   Developer – Requirement refinement
   I do not want this to be only an event booking website for attendees.

Organizers should also have their own registration and login.

When an organizer logs in, they should be able to see the events they created.

Attendees should have a different experience where they browse events and reserve seats.

How can we implement both experiences without developing two completely separate applications?
ChatGPT – Proposed approach
Use a common users table with a role field.

Supported roles:

- organizer
- attendee
  After successful authentication, the backend can identify the user's role and provide the appropriate functionality.
  Developer – Security challenge
  Do not depend only on the frontend to protect the dashboards.

An attendee should not be able to access organizer functionality simply by changing a URL.

Likewise, one organizer should not be allowed to manage another organizer's events.

Explain how backend authorization should work.
ChatGPT – Refined approach
Use two reusable middleware functions:

- Authentication middleware to verify the logged-in user.
- Role-based authorization middleware to check whether the user has permission to access a particular endpoint.
  For event management, verify that the authenticated organizer owns the requested event.
  Outcome
  A shared authentication architecture with separate role-based functionality was selected.

This decision established two security requirements for the backend:

1. The user must be authenticated.
2. The user must have the correct role and ownership permissions.
3. Database Planning – Designing for Booking Operations
   Date: 03–04 December 2026
   Developer – Database design prompt
   Design a PostgreSQL schema for SeatFlow.

The database must support:

- Users.
- Events.
- Temporary seat holds.
- Confirmed bookings.
- Idempotency keys.
  Explain the responsibility of each table and how the tables are related.

Avoid storing everything in one table.
ChatGPT – Proposed database structure
The initial schema was divided into:

1. users
2. events
3. holds
4. bookings
5. idempotency_keys
   PostgreSQL session storage also uses the user_sessions table.
   Developer – Challenging the data model
   Why should temporary holds and confirmed bookings be represented separately?

What happens when a temporary hold expires?

Should an expired hold continue reducing the event's available seats?
ChatGPT – Refined explanation
A temporary hold represents a reservation that has not yet been confirmed.

A booking represents a confirmed reservation.

Separating these records makes it easier to track the booking lifecycle.

Expired holds must be excluded from active capacity calculations.
Outcome
The initial PostgreSQL tables and indexes were created.

The data model established the foundation for later booking and reservation operations. 6. Authentication Implementation – Controlling Code Generation
Date: 04 December 2026
Developer – Implementation prompt
Implement user registration using Express and PostgreSQL.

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
  ChatGPT – Proposed implementation
  The registration endpoint used:
- Express Router.
- PostgreSQL parameterized queries.
- bcrypt password hashing.
- Required-field validation.
- Role validation.
- Duplicate email checks.
  Developer – Testing request
  Do not assume registration works just because the code has been written.

Give me PowerShell commands to test:

1. Attendee registration.
2. Organizer registration.
3. Duplicate email registration.
   Explain the expected output.
   Actual verification

- Attendee registration succeeded.
- Organizer registration succeeded.
- Duplicate email registration returned HTTP 409.
  Outcome
  The registration API was implemented and manually tested.

7. Login Implementation – Debugging and Refinement
   Date: 04 December 2026
   Developer – Initial request
   Implement login using the existing PostgreSQL user table.

The application should verify the submitted password using bcrypt and create a session for the authenticated user.

Also implement logout.
ChatGPT – Implementation direction
The login flow included:

1. Find the user by normalized email.
2. Compare the submitted password with the stored password hash.
3. Regenerate the session.
4. Store authenticated user information.
5. Save the session.
6. Return the user details.
   Actual development issue
   The first login request returned:

Cannot POST /api/auth/login
Developer – Follow-up
The registration API is working, but the login endpoint is not responding.

Check whether the route is missing and provide the complete corrected authentication route file.
ChatGPT – Correction
The login route had not yet been implemented in the authentication route file.

The login and logout routes were added.
Second actual issue
Login initially failed during session handling.
Developer – Follow-up
Review my server configuration.

Check whether session middleware is registered before authentication routes and explain why middleware order matters.
ChatGPT – Correction
The session middleware was registered after the authentication routes.

The middleware order was corrected so that session handling executes before authentication routes.
Actual verification
The attendee login request subsequently returned:

- success: true
- message: Login successful
- User ID: 1
- Role: attendee
  Outcome
  Session-based login and logout were implemented and tested successfully.

8. Authentication Middleware – Implementing Access Control
   Date: 04 December 2026
   Developer – Implementation prompt
   Registration and login are working.

Now implement authentication middleware and role-based authorization for SeatFlow.

The application has two roles: organizer and attendee.

I need separate middleware functions that:

1. Check whether a user has a valid login session.
2. Restrict endpoints based on the user's role.
3. Return HTTP 401 when a user is not authenticated.
4. Return HTTP 403 when an authenticated user does not have the required role.
   Keep the middleware reusable so it can be applied to different API routes.
   ChatGPT – Proposed implementation
   The middleware was separated into two functions:

- requireAuth – checks whether the request has an authenticated user session.
- authorizeRoles – checks whether the authenticated user's role is allowed to access the endpoint.
  The middleware was placed in:

server/src/middleware/authMiddleware.js
Developer – Testing direction
Do not assume that middleware works just because the functions have been created.

I want to test both authentication and authorization.

Use temporary protected routes to verify:

- An unauthenticated request is rejected.
- An authenticated attendee can access an attendee-protected route.
- An attendee cannot access an organizer-protected route.
- An organizer cannot access an attendee-protected route.
  Explain the difference between HTTP 401 and HTTP 403.
  Actual verification
  Test scenario Result
  Unauthenticated access to a protected route HTTP 401
  Authenticated attendee accessing an allowed route Successful response
  Attendee accessing an organizer-only route HTTP 403
  Organizer accessing an attendee-only route HTTP 403

Temporary test endpoints were removed after verification.
Outcome
Reusable authentication and role-based authorization middleware were implemented and tested. 9. Day 2 – Organizer Event Management and Ownership Security
Date: 06 December 2026

This development stage focused on building the organizer's event management backend.

I wanted event management to enforce real ownership rules rather than simply allowing any logged-in organizer to modify an event.
9.1 Breaking the feature into independent APIs
Developer – Implementation prompt
Implement organizer event management using Express and PostgreSQL.

I need four endpoints:

1. Create an event.
2. List events created by the logged-in organizer.
3. Update an event.
4. Delete an event.
   All endpoints must require authentication and the organizer role.

Validate event information such as title, venue, date, and capacity.

Provide the complete route file and explain how to register it in the main server file.
ChatGPT – Proposed implementation
A separate route file was created:

server/src/routes/eventRoutes.js

The four endpoints were implemented using Express Router.

The routes were registered in server/src/server.js using:

app.use("/api/events", eventRoutes);
9.2 Developer reasoning – Do not trust the request body
Developer – Security refinement
When an organizer creates an event, why should the organizer ID come from the request body?

A user could change that value and attempt to create an event under another organizer's account.

I want the backend to identify the organizer from the authenticated session instead.

Also, when listing events, an organizer should only see events created by their own account.
ChatGPT – Refined implementation
The organizer ID was obtained from:

req.session.user.id

The event creation query uses the authenticated session's user ID.

The listing query filters events using:

WHERE organizer_id = $1

This means the client does not decide which organizer owns the event.
Developer's implementation decision
Use the authenticated session as the source of ownership information instead of trusting user-submitted ownership values.
Outcome
Event creation and listing were implemented with organizer-specific ownership.
9.3 Developer reasoning – Preventing IDOR-style ownership violations
Developer – Security challenge
Consider two organizers:

- Organizer One creates Event A.
- Organizer Two knows or guesses Event A's ID.
  What happens if Organizer Two sends an update or delete request for Event A?

I do not want authorization to depend only on checking whether the user has the organizer role.

The backend must also verify that the requested event belongs to the logged-in organizer.
ChatGPT – Proposed refinement
The ownership condition was included directly in the SQL queries.

For updates:

WHERE id = $6 AND organizer_id = $7

For deletion:

WHERE id = $1 AND organizer_id = $2

The event ID and authenticated organizer ID must both match.

If no matching record is found, the API returns HTTP 404.
Developer's reasoning
Checking ownership in the database query makes the operation specific to the authenticated organizer.

Even if another organizer knows the event ID, they cannot update or delete that event through these endpoints.

This is an important backend security requirement, not just a frontend restriction.
Actual verification
Two separate organizer accounts were used.
Test Result
Organizer One creates an event Successful
Organizer Two attempts to update Organizer One's event Rejected with HTTP 404
Organizer Two attempts to delete Organizer One's event Rejected with HTTP 404
Organizer One retrieves their event afterward Event still exists

Outcome
Event ownership enforcement was implemented and tested using two different organizer sessions.
9.4 Developer reasoning – Validating event capacity
Developer – Validation refinement
An event must have a positive integer capacity.

What happens if an organizer submits:

- Capacity = 0
- A negative capacity
- A decimal value
- A missing capacity
  The backend should reject invalid values rather than relying on the frontend.
  ChatGPT – Refined implementation
  The API validates that capacity is a positive integer using:

Number.isInteger(capacity) && capacity > 0

Required fields and event date are also validated.
Actual verification
An event creation request with capacity 0 returned HTTP 400.

An event update request with capacity 0 also returned HTTP 400.

A subsequent GET request confirmed that the existing event remained unchanged.
Outcome
Server-side event validation was implemented and tested. 10. Day 2 – Capacity Protection and Database Transaction Reasoning
Date: 06 December 2026

This was an important refinement beyond basic CRUD functionality.
Developer – Identifying a business logic problem
Suppose an organizer creates an event with a capacity of 100 seats.

Later:

- 30 seats are confirmed through bookings.
- 20 seats are temporarily held by attendees.
  The organizer then tries to reduce the capacity to 40.

The update should not be allowed because 50 seats are already reserved.

I want to prevent an organizer from reducing event capacity below the number of seats already held or confirmed.

Do not simply update the capacity column. Check the reservation records first.
ChatGPT – Initial analysis
The update operation needs to calculate the number of seats already reserved.

The calculation must include:

Confirmed bookings:

bookings.status = 'confirmed'

Active temporary holds:

holds.status = 'held'

and

holds.expires_at > NOW()

Expired holds and cancelled bookings should not count as currently reserved seats.
Developer – Refining the implementation
I also want the event update and reservation check to happen within a database transaction.

The event row should be locked during the update so another compatible operation cannot modify the same event simultaneously.

Explain how the transaction should work before changing the route.
ChatGPT – Proposed implementation
The update route was refined to use:

1. A dedicated database client from pool.connect().
2. BEGIN to start a transaction.
3. SELECT ... FOR UPDATE to lock the organizer-owned event row.
4. A query to calculate confirmed bookings and active holds.
5. A capacity comparison.
6. UPDATE to change the event only when the capacity is valid.
7. COMMIT to save the successful update.
8. ROLLBACK if the operation fails.
9. client.release() to return the database connection.
   Developer's reasoning
   I wanted the capacity check to be part of the update operation, not a separate check performed before the update.

Otherwise, the database could change between checking reservations and updating capacity.

The transaction provides a controlled sequence of database operations.

The event row lock provides a coordination point for future reservation operations, provided those operations also lock the same event row.
Implementation outcome
The update endpoint was modified to:

- Begin a transaction.
- Lock the event row.
- Calculate active holds and confirmed bookings.
- Reject capacity reductions below reserved seats.
- Update the event only when the validation passes.
- Commit or roll back the transaction.
  Important verification limitation
  The capacity protection code was implemented, but actual holds and confirmed bookings had not yet been implemented in the project.

Therefore, the scenario involving real reserved seats remains to be integration-tested when the booking modules are developed.

The locking strategy must also be used by future hold and booking operations to provide consistent protection against overselling.

This distinction is important: implementing a protection mechanism is not the same as having fully verified it under concurrent booking activity. 11. Day 2 – Manual Testing and Verification
Date: 06 December 2026
Developer – Testing approach
I did not want to consider event management complete just because all four routes returned responses.

I wanted to test successful operations, invalid inputs, and unauthorized access separately.

PowerShell was used to send HTTP requests while preserving authenticated session cookies.
Actual test results
Test case Observed result
Organizer creates an event HTTP 201
Organizer lists their events HTTP 200
Organizer updates their own event HTTP 200
Organizer deletes their own event Event list subsequently returned count 0
Another organizer attempts to update the event HTTP 404
Another organizer attempts to delete the event HTTP 404
Attendee accesses organizer event endpoint HTTP 403
Create event with capacity 0 HTTP 400
Update event with capacity 0 HTTP 400
Valid event update after the validation test HTTP 200
GET after rejected update Existing event remained unchanged

The event ownership tests used two separate organizer accounts.

The invalid update test also included a follow-up GET request to verify that the original event data was not modified.
Outcome
The four organizer event management endpoints were manually tested for normal operations, role restrictions, ownership enforcement, and input validation. 12. Development Instructions I Established for AI Collaboration
Throughout development, I established the following working rules:

1. Do not generate the entire application in one response.
2. Provide complete code when a file needs to be created or replaced.
3. Explain where each file belongs.
4. Separate terminal commands from source-code contents.
5. Explain unfamiliar technologies in simple language.
6. Wait for actual implementation results before assuming a feature works.
7. Review errors using the actual terminal output.
8. Do not claim a feature is complete before it has been tested.
9. Do not introduce unnecessary dependencies.
10. Keep the implementation aligned with the original challenge requirements.
11. Consider security and edge cases while implementing functionality.
12. Keep documentation consistent with actual implementation and testing.
    These instructions helped make the development process incremental, understandable, and verifiable.
13. Technical Decisions and Problem-Solving Highlights
    The following decisions demonstrate the reasoning applied during development.
    Problem Decision Reasoning
    Multiple user types Shared users table with role field Avoid separate authentication systems
    Unauthorized dashboard access Reusable role-based middleware Enforce permissions on the backend
    Event ownership Filter SQL operations by event ID and organizer ID Prevent one organizer from modifying another's event
    Organizer identity Read user ID from the authenticated session Do not trust client-submitted ownership data
    Invalid capacity Positive integer validation Protect event data integrity
    Reserved seats Count confirmed bookings and active holds Prevent reducing capacity below existing reservations
    Event update consistency Database transaction and event-row lock Coordinate the capacity check and update
    Verification Separate success, validation, and authorization tests Confirm behavior instead of assuming correctness

These decisions were made to solve specific application requirements rather than to add complexity without a purpose. 14. GitHub Development History
The project uses progressive Git commits to track meaningful development milestones.
Commit Description
906a383 chore: initialize SeatFlow backend and project structure
614c378 feat: implement session-based user login
2da12a2 docs: add project documentation and AI prompt history
359ab13 feat: add authentication middleware and role-based authorization
381e2f6 docs: update Day 1 AI development and testing history
4611156 docs: finalize Day 1 backend and authentication progress
6122fdc feat: implement organizer event management APIs

Latest recorded development milestone: 6122fdc

Repository:

https://github.com/Sadhiya0201/SeatFlow

The repository is kept private during development as required by the challenge instructions. 15. Current Implementation Status
Implemented and manually tested

- Backend project initialization.
- PostgreSQL database connection.
- Initial database schema and indexes.
- Attendee registration.
- Organizer registration.
- Password hashing using bcrypt.
- Duplicate email validation.
- Session-based login and logout.
- PostgreSQL-backed session storage.
- Authentication middleware.
- Role-based authorization middleware.
- Protected endpoint testing.
- Organizer event creation.
- Organizer-specific event listing.
- Event update and deletion.
- Event ownership enforcement.
- Event input validation.
- Capacity protection implementation.
- Transaction-based event update.
- Manual API testing using PowerShell.
  Implemented but awaiting reservation integration tests
- Capacity checks against active holds.
- Capacity checks against confirmed bookings.
- Event-row locking coordination with future reservation operations.
  Remaining development work
- Attendee event discovery.
- Temporary seat holds.
- Hold expiration and automatic seat release.
- Booking confirmation.
- Idempotent booking confirmation.
- Concurrency protection during seat allocation.
- Booking cancellation.
- Organizer and attendee dashboards.
- React frontend and backend integration.
- Automated testing.
- Deployment.

16. Development Progress – Day 1 and Day 2
    Day 1 – Backend Foundation and Authentication
    Date: 04 December 2026

Completed:

1. Initialized the backend project.
2. Configured PostgreSQL connectivity.
3. Created the initial database schema.
4. Implemented attendee and organizer registration.
5. Implemented password hashing and validation.
6. Implemented session-based login and logout.
7. Configured PostgreSQL session storage.
8. Created authentication middleware.
9. Created role-based authorization middleware.
10. Tested protected routes with different user roles.
11. Removed temporary testing routes after verification.
    Result: The backend authentication foundation and role-based access control were implemented and manually tested.
    Day 2 – Organizer Event Management
    Date: 06 December 2026

Completed:

1. Implemented event creation.
2. Implemented organizer-specific event listing.
3. Implemented event updates.
4. Implemented event deletion.
5. Added event input validation.
6. Enforced organizer ownership in database queries.
7. Tested unauthorized access using two separate organizer accounts.
8. Tested attendee restrictions.
9. Identified the risk of reducing event capacity below reserved seats.
10. Implemented reservation-aware capacity validation using a database transaction and row locking.
11. Tested successful updates and invalid capacity requests.
12. Verified that rejected updates did not modify existing event data.
13. Updated the project documentation.
14. Committed and pushed the Day 2 implementation to GitHub.
    Git commit: 6122fdc

Result: Organizer event management APIs were implemented, manually tested, and pushed to the remote repository. 17. What I Learned from the AI-Assisted Development Process
The most useful part of AI-assisted development was not simply receiving code. It was using technical questions to examine the behavior and limitations of the proposed solution.

During SeatFlow development, I learned to pay attention to:

- The difference between authentication and authorization.
- Why backend validation is necessary even when frontend validation exists.
- Why ownership should be verified during database operations.
- Why SQL parameterized queries are important.
- Why temporary holds and confirmed bookings have different lifecycles.
- Why a database transaction is useful when multiple related operations must succeed or fail together.
- Why a successful API response alone does not prove that the underlying
  data is correct.
- Why negative tests are important for identifying security and validation problems.
  I also learned to distinguish between code that has been implemented and behavior that has actually been verified.

My goal is to understand the reasoning behind the implementation, evaluate AI suggestions critically, and take responsibility for the final decisions and testing.
Project: SeatFlow – Event Booking Platform
Repository: https://github.com/Sadhiya0201/SeatFlow
Development approach: Incremental implementation, critical evaluation of AI suggestions, manual verification, and progressive Git commits.
