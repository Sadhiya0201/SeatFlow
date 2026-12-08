SeatFlow – Prompt Engineering, AI Collaboration & Development History

**Project:** SeatFlow â€“ Event Booking Platform
**Developer:** Dudekula Sadhiya
**Development period:** December 2026 onwards
**Technology:** JavaScript, Node.js, Express.js, PostgreSQL, Git and GitHub
**Repository:** https://github.com/Sadhiya0201/SeatFlow

## Purpose

This document records how I used AI as a technical development collaborator while building SeatFlow. It focuses on the prompts I formulated, the follow-up questions I asked, the reasoning I wanted to understand, the changes I made after reviewing suggestions, and the tests I used to verify the implementation.

The prompt examples are edited reconstructions of the development requests and follow-up discussions. They communicate the intent and approach of my prompts; they are not presented as exact verbatim transcripts.

## 1. My approach to AI-assisted development

I did not want to use AI simply to generate an entire application and copy the code. I wanted to understand the application structure, the purpose of each implementation decision, and the consequences of the code being introduced.

I used AI as a technical collaborator. I remained responsible for deciding what to implement, asking for clarification, reviewing the suggested approach, applying changes, running the application, and checking the results.

My working cycle was:

**Understand the requirement â†’ Form a focused prompt â†’ Review the explanation â†’ Challenge assumptions â†’ Refine the solution â†’ Implement â†’ Test â†’ Record the result**

I tried to make my prompts specific. Rather than asking only for a feature, I described the expected behavior, the relevant user role, the security or data-integrity concern, and how I wanted to verify the result.

For example, when working on event management, I did not stop at asking for create, update, and delete APIs. I also asked whether one organizer could modify another organizer's event, whether the backend trusted client-submitted ownership information, and whether a capacity update could conflict with existing reservations.

This approach helped me focus on correctness and reliability, not only on making an endpoint return a successful response.

## 2. Starting with the problem instead of immediately generating code

**Developer prompt â€“ Understanding the application**

Act as a senior software engineer and technical mentor. Help me design SeatFlow, an event registration and seat booking platform for events with limited seating capacity.

The platform should support two roles: event organizers and attendees.

Before implementation, help me identify the requirements, application modules, database entities, relationships, booking workflow, important edge cases, and a suitable implementation plan.

Do not generate the entire application immediately. Explain the architecture first so I can understand how the components work together.

**Follow-up prompt â€“ Understanding the architecture**

Explain why each module is needed and how information moves between the frontend, backend, and database. I want to understand the responsibilities of each component before writing the code.

The booking process must be reliable at the backend level. Do not treat a frontend screen as proof that a booking operation is secure or complete.

**How I used the response**

I used the initial discussion to divide SeatFlow into separate areas: authentication, role-based access, event management, attendee event discovery, temporary seat holds, booking confirmation, and later frontend integration.

I also kept the implementation incremental rather than requesting a complete application in one response.

## 3. Questioning technology recommendations

**Developer prompt â€“ Comparing alternatives**

You suggested React, Node.js, Express, and PostgreSQL. Before choosing the stack, compare it with alternatives such as Python with Django and PHP with Laravel.

Compare the options based on learning curve, development speed, authentication, database transactions, simultaneous seat reservations, frontend integration, deployment, and suitability for this project.

Explain the trade-offs instead of recommending a technology only because it is popular.

**Follow-up prompt â€“ Challenging the choice**

I want to understand the files and implementation decisions rather than optimize only for the fewest lines of code. Which stack gives me a manageable way to build the required backend and later connect a frontend?

Explain the reason for the recommendation and any complexity I should expect.

**Decision**

The selected stack was React for the planned frontend, Node.js and Express for the backend, and PostgreSQL for persistent data. Express sessions were selected for authentication, and bcrypt for password hashing.

PostgreSQL was important because seat availability and booking operations require reliable database updates and transaction handling.

## 4. Designing the roles and authorization model

**Developer prompt â€“ Two user roles**

SeatFlow should support both organizers and attendees. Organizers need to create and manage their own events. Attendees need to browse events and reserve seats.

Can both roles use a common users table with a role field? Explain how the backend can provide different permissions without building two separate authentication systems.

**Security follow-up**

Do not rely only on the frontend to protect organizer functionality. An attendee should not gain access by changing a URL or sending a request directly to the API.

Also, one organizer must not be able to manage another organizer's events. Explain how authentication, role authorization, and event ownership should be checked on the backend.

**How I refined the design**

The design used a common users table with separate organizer and attendee roles. Authentication identifies the logged-in user; authorization checks the role; event-specific operations also check ownership.

This made it clear that being logged in as an organizer is not sufficient permission to modify every event.

## 5. Planning the database around the booking lifecycle

**Developer prompt â€“ Database design**

Design a PostgreSQL schema for SeatFlow that supports users, events, temporary seat holds, confirmed bookings, and idempotency keys.

Explain the responsibility of each table, its relationships, and the constraints that protect the data. Avoid placing unrelated booking states into one table without explaining the trade-offs.

**Follow-up prompt â€“ Separating holds and bookings**

Why should temporary holds and confirmed bookings be represented separately?

What should happen when a hold expires? Should an expired hold continue reducing available event capacity? Explain how the application should distinguish active holds from confirmed bookings.

**How I used the response**

The database was organized around separate records for users, events, holds, bookings, and idempotency keys. PostgreSQL-backed session storage uses a user_sessions table.

The distinction between a temporary hold and a confirmed booking became important for calculating availability and controlling the reservation lifecycle.

## 6. Implementing registration and authentication incrementally

**Developer prompt â€“ Registration**

Implement attendee and organizer registration using Express and PostgreSQL.

Validate required fields, normalize email addresses, reject invalid roles, prevent duplicate email registrations, and hash passwords using bcrypt. Never store a plain-text password.

Provide the complete route file and explain the important parts so I can understand and test the implementation.

**Developer prompt â€“ Testing registration**

Do not assume registration works just because the route has been written. Give me test cases for attendee registration, organizer registration, and duplicate email registration.

Explain what a successful response and a duplicate-registration response should demonstrate.

**Developer prompt â€“ Login and sessions**

Implement login using the existing PostgreSQL users table. Verify the submitted password using bcrypt and create a session for the authenticated user. Also implement logout.

Explain how the user is identified, how the password hash is checked, and how the session is established.

**Follow-up prompts during debugging**

The registration API is working, but the login endpoint is returning Cannot POST /api/auth/login. Review the route setup and provide the correction needed for the login endpoint.

Review the server configuration. Check whether session middleware is registered before the authentication routes. Explain why middleware order matters and show the corrected configuration.

**How I approached the implementation**

I treated registration, login, logout, and session handling as connected but distinct responsibilities. When an endpoint did not behave as expected, I shared the actual error and asked for the cause to be identified before applying a correction.

The resulting implementation uses bcrypt password hashing, normalized email handling, duplicate checks, session regeneration during login, and PostgreSQL-backed session storage.

## 7. Asking for reusable authentication and role middleware

**Developer prompt**

Registration and login are working. Now implement reusable authentication and role-based authorization middleware for the organizer and attendee roles.

The authentication middleware should reject requests without a valid session. The authorization middleware should check whether the authenticated user's role is allowed to access the endpoint.

Explain the difference between HTTP 401 and HTTP 403, and show how the middleware can be applied to protected routes.

**Testing follow-up**

Do not assume the middleware works because the functions exist. Help me verify an unauthenticated request, an attendee accessing an allowed route, an attendee accessing an organizer-only route, and an organizer accessing an attendee-only route.

Explain what each response demonstrates about the access-control rules.

**Result**

Reusable requireAuth and authorizeRoles middleware were implemented. Manual tests verified that unauthenticated requests were rejected and that users with the wrong role could not access protected functionality.

Temporary test endpoints used during verification were removed afterward.

## 8. Building organizer event management APIs

**Developer prompt â€“ Breaking down the feature**

Implement organizer event management using Express and PostgreSQL.

I need APIs to create an event, list events created by the logged-in organizer, update an event, and delete an event.

Require authentication and the organizer role. Validate the title, venue, date, and capacity. Provide the complete route file and explain how it is registered in the server.

**Follow-up prompt â€“ Do not trust the request body**

Why should the organizer ID come from the request body? A client could change that value.

Use the authenticated session to identify the organizer. When listing events, return only events belonging to that organizer. Explain why the backend should be the source of truth for ownership.

**Security follow-up â€“ Another organizer's event**

Consider two organizer accounts. Organizer One creates an event, and Organizer Two knows or guesses its event ID.

What prevents Organizer Two from updating or deleting that event? I want the database operation itself to check both the event ID and the authenticated organizer ID, not just the organizer role.

**Validation follow-up**

Capacity must be a positive integer. What should happen if the request contains zero, a negative number, a decimal, or no capacity value?

Validate this on the backend and make sure an invalid update does not modify the existing event.

**Implementation and verification**

The organizer APIs were implemented in server/src/routes/eventRoutes.js. Ownership checks use the authenticated organizer's ID in the database operations. Event input validation is performed on the server.

Manual tests used separate organizer accounts. Attempts by another organizer to update or delete an event were rejected. Invalid capacity values were also rejected, and a follow-up read verified that a rejected update had not changed the existing event.

## 9. Challenging the capacity update logic

This was an important example of refining a feature after considering a business-rule edge case.

**Developer prompt â€“ Identify the business logic problem**

Suppose an event has a capacity of 100 seats. There are 30 confirmed seats and 20 seats in active temporary holds. The organizer tries to reduce capacity to 40.

The update must be rejected because 50 seats are already reserved. Do not simply update the capacity column. Explain how confirmed bookings and active holds should be included in the check.

**Follow-up prompt â€“ Transaction and row locking**

I also want the reservation check and event update to happen within a database transaction. Lock the event row while checking and updating it.

Explain the sequence of database operations and why a transaction is needed before changing the route.

**How I evaluated the proposed solution**

The implementation was refined to use a dedicated database connection, BEGIN, SELECT ... FOR UPDATE, reservation counts, a capacity comparison, UPDATE, and COMMIT or ROLLBACK, followed by releasing the connection.

I wanted the check and update to be part of one controlled operation rather than two separate operations that could observe inconsistent data.

I also considered the limitation: a row-locking strategy coordinates correctly only when related reservation operations follow a compatible locking approach. That requirement informed the later seat-hold implementation.

## 10. Extending the backend for attendee discovery and availability

**Developer prompt â€“ Attendee event discovery**

Add attendee-facing event discovery and event-detail APIs.

Attendees should be able to browse upcoming events and view the details of a selected event. Protect the endpoints with authentication and attendee-role authorization.

Keep the organizer management APIs separate and explain how the routes are organized.

**Follow-up prompt â€“ Availability calculation**

Add an attendee endpoint to check seat availability for an event.

Available seats must account for the event capacity, confirmed bookings, and active holds. An expired hold must not continue reducing availability.

Explain the calculation and validate the event ID before querying the database.

**Result**

Attendee event discovery, event details, and seat availability endpoints were implemented. Availability is calculated using confirmed bookings and active, unexpired holds.

## 11. Implementing temporary seat holds and expiration

**Developer prompt â€“ Seat hold behavior**

Implement a temporary seat-hold endpoint for an authenticated attendee.

The attendee should provide the number of seats requested. Before creating a hold, check that the event exists, is upcoming, and has enough available capacity.

Use a database transaction and coordinate the operation with the event row so that simultaneous requests cannot both rely on the same remaining seats.

**Follow-up prompt â€“ Expired holds**

A temporary hold should not reserve seats forever. Add an expiration time and ensure expired holds are excluded from availability calculations.

Explain when expired records are marked as expired and make clear whether this is a scheduled background job or cleanup performed during relevant API requests.

**Result and implementation detail**

Temporary holds were implemented with a ten-minute expiration period. Expired holds are cleaned up during relevant availability and hold requests. This is request-triggered cleanup, not a separate background scheduler.

The distinction matters because the implementation should be described accurately rather than claiming that a background expiration service exists.

## 12. Implementing booking confirmation and idempotency

**Developer prompt â€“ Confirming a hold**

Implement an attendee-only booking confirmation endpoint. The attendee should confirm a valid hold using its hold ID.

Verify that the hold belongs to the logged-in attendee, is still active, has not expired, and belongs to an upcoming event.

Create the booking and update the hold status within a database transaction. Explain how rollback should prevent partially completed booking operations.

**Follow-up prompt â€“ Prevent duplicate confirmation**

What happens if the client sends the same booking confirmation request more than once because the first response was delayed or the client retries?

Add idempotency-key handling. The same attendee using the same key for the same request should receive the existing booking rather than creating a duplicate. If the same key is reused for a different request, reject it.

Explain how the database constraints and transaction protect this behavior.

**How I verified the implementation**

The booking confirmation route uses a transaction to coordinate the idempotency record, booking creation, and hold status update. The idempotency key is scoped to the attendee, and the request fingerprint is checked when a key is reused.

Manual verification included:

- Attendee user ID 1 confirmed hold ID 2 for event ID 2.
- Booking ID 1 was created for two seats.
- The booking and hold both had confirmed status.
- Repeating the same confirmation request with the same idempotency key returned the existing booking instead of creating another booking.
- A second hold, ID 3, was confirmed as booking ID 2 for one seat.
- Reusing the same idempotency key for a different hold returned HTTP 409 Conflict.
- A PostgreSQL query confirmed that only one booking existed for hold ID 3.

The related booking, hold, and idempotency records were checked in PostgreSQL.

**Additional validation and security tests**

Further manual tests were performed against the booking confirmation endpoint:

- A request without an idempotency key returned HTTP 400 Bad Request.
- An invalid hold ID returned HTTP 400 Bad Request.
- An unauthenticated request returned HTTP 401 Unauthorized.
- An organizer attempting to use the attendee-only booking endpoint returned HTTP 403 Forbidden.
- An attempt to confirm an expired hold returned HTTP 409 Conflict.
- The database was checked after rejected requests to verify that they did not create an additional booking.

**Expired-hold verification**

A temporary hold, ID 4, was created for one seat. Its expiration time was moved into the past in the test database to simulate expiration.

A subsequent availability request triggered the expiration cleanup. PostgreSQL was then queried to verify that the hold status had changed to expired.

The booking confirmation endpoint rejected the expired hold with HTTP 409 Conflict.

The final availability response for event ID 2 showed:

- Total capacity: 50
- Confirmed seats: 3
- Active held seats: 0
- Available seats: 47

This confirmed that the expired hold no longer reduced the available capacity.

## 13. How I refined prompts when something went wrong

I did not treat an error as a reason to replace large parts of the application immediately. My follow-up approach was to provide the actual error or observed behavior, identify the relevant file or endpoint, and ask for a focused diagnosis.

The prompt pattern I used was:

This is the exact command/request I ran, and this is the output I received. Explain what the error means. Identify the likely cause in the relevant part of the implementation. Give me the smallest safe correction and explain why it fixes the problem. Do not assume the correction worked until I run it and share the result.

For code changes, I preferred a complete replacement file when a file needed substantial modification, with its exact project path and an explanation of the important changes. I asked to keep terminal commands separate from source-code content so that I could run or paste each in the correct place.

I also asked for one manageable step at a time when a task involved several changes. After running a command or test, I shared the actual output before proceeding. This reduced the risk of carrying an unnoticed error into the next feature.

## 14. My prompt-writing principles during development

The following principles shaped how I asked for help throughout SeatFlow:

1. **Give the project context:** State what SeatFlow does, which module is being worked on, and which technologies are already in use.
2. **Describe expected behavior:** Explain what the API or feature should do, including the user role and relevant business rules.
3. **Ask for reasoning:** Request an explanation of why a design or implementation is appropriate, not only the code.
4. **Challenge assumptions:** Ask what could go wrong, what happens with invalid input, and whether another user could misuse the endpoint.
5. **Keep changes focused:** Work on a specific route, middleware, database operation, or documentation section instead of regenerating the whole project.
6. **Request understandable implementation:** Ask for the relevant file path, complete code when needed, and an explanation of the important sections.
7. **Use actual evidence when debugging:** Share the real error or test output and ask for a diagnosis based on that evidence.
8. **Verify both success and failure:** Test valid requests, invalid values, unauthorized access, ownership boundaries, and repeated requests where relevant.
9. **Check persistent data:** Do not rely only on an API response when database state is important.
10. **Avoid unsupported claims:** Record a feature as tested only after observing its behavior. Keep planned features separate from completed ones.
11. **Review changes before committing:** Check the affected files and Git diff, then commit meaningful work.
12. **Keep documentation aligned:** Update the README and prompt history to reflect what has actually been implemented and verified.

## 15. Technical decisions and problem-solving highlights

| Problem or requirement         | Decision                                                | Reason                                           |
| ------------------------------ | ------------------------------------------------------- | ------------------------------------------------ |
| Multiple user types            | Shared users table with a role field                    | Avoid separate authentication systems            |
| Unauthorized access            | Reusable authentication and role middleware             | Enforce permissions on the backend               |
| Event ownership                | Filter database operations by event ID and organizer ID | Prevent cross-organizer modification             |
| Organizer identity             | Read user ID from the authenticated session             | Do not trust client-submitted ownership data     |
| Invalid event capacity         | Positive-integer validation                             | Protect event data integrity                     |
| Reserved seats                 | Count confirmed bookings and active holds               | Prevent reducing capacity below reserved seats   |
| Coordinated event updates      | Database transaction and row locking                    | Keep reservation checks and updates consistent   |
| Temporary reservations         | Separate hold records with expiry                       | Represent the temporary reservation lifecycle    |
| Duplicate booking confirmation | Idempotency key and request fingerprint                 | Prevent duplicate bookings on retries            |
| Verification                   | Separate success, validation, and authorization tests   | Confirm behavior instead of assuming correctness |

## 16. GitHub development history

The project uses progressive Git commits to track implementation and documentation changes.

| Commit    | Description                                                |
| --------- | ---------------------------------------------------------- |
| `906a383` | Initialize SeatFlow backend and project structure          |
| `614c378` | Implement session-based user login                         |
| `2da12a2` | Add project documentation and AI prompt history            |
| `359ab13` | Add authentication middleware and role-based authorization |
| `381e2f6` | Update AI development and testing history                  |
| `4611156` | Document backend and authentication progress               |
| `6122fdc` | Implement organizer event management APIs                  |
| `d542895` | Document event management and development reasoning        |
| `ebcafbe` | Implement attendee event discovery API                     |
| `a44d103` | Implement attendee event details API                       |
| `91fbece` | Implement attendee seat availability API                   |
| `7e35fac` | Automatically expire outdated seat holds                   |
| `0e26a20` | Implement idempotent booking confirmation                  |

**Latest pushed commit recorded:** `0e26a20`

**Repository:** https://github.com/Sadhiya0201/SeatFlow

## 17. Current implementation status

### Implemented and manually tested

- Backend project initialization and PostgreSQL connectivity.
- Initial database schema and indexes.
- Attendee and organizer registration.
- Password hashing using bcrypt and duplicate email validation.
- Session-based login and logout.
- PostgreSQL-backed session storage.
- Authentication and role-based authorization middleware.
- Protected endpoint access restrictions.
- Organizer event creation, listing, updating, and deletion.
- Event ownership enforcement and input validation.
- Reservation-aware event capacity protection using transactions and row locking.
- Attendee event discovery and event details.
- Seat availability calculation using confirmed bookings and active holds.
- Temporary seat holds with a ten-minute expiration.
- Expired-hold cleanup during relevant availability and hold requests.
- Booking confirmation from a valid attendee-owned hold.
- Idempotency protection for booking confirmation.
- Manual API testing and PostgreSQL database verification.

### Booking confirmation verification

The initial tested booking used event ID 2, hold ID 2, attendee user ID 1, and booking ID 1. Two seats were confirmed. The booking and hold both had confirmed status. The event showed 48 available seats after confirmation.

Repeating the same confirmation request with the same idempotency key returned the existing booking.

A second booking was also confirmed using hold ID 3, resulting in booking ID 2 for one seat. Reusing its idempotency key for a different request was rejected, and a database query verified that only one booking existed for that hold.

### Additional validation and security verification

The following results were observed during manual testing:

| Test                                                | Result                       |
| --------------------------------------------------- | ---------------------------- |
| Missing idempotency key                             | HTTP 400                     |
| Invalid hold ID                                     | HTTP 400                     |
| Reusing a key for a different request               | HTTP 409                     |
| Unauthenticated booking request                     | HTTP 401                     |
| Organizer accessing attendee-only confirmation      | HTTP 403                     |
| Attempt to confirm an expired hold                  | HTTP 409                     |
| Repeated confirmation with the same key and request | Existing booking returned    |
| Database check after rejected requests              | No duplicate booking created |

### Seat availability verification

After the expired hold was cleaned up, the availability endpoint returned:

| Availability field | Value |
| ------------------ | ----: |
| Event capacity     |    50 |
| Confirmed seats    |     3 |
| Active held seats  |     0 |
| Available seats    |    47 |

Expired holds are cleaned up during relevant API requests. A separate scheduled background expiration service has not been implemented.

### Remaining development work

- Additional edge-case and concurrent-request testing.
- Attendee booking history.
- Booking cancellation and related capacity handling.
- Organizer and attendee dashboards.
- React frontend and backend integration.
- Automated testing.
- Deployment.

## 18. What I learned from AI-assisted development

The most useful part of AI-assisted development was not simply receiving code. It was learning to turn a broad requirement into smaller technical questions, examine proposed solutions, challenge assumptions, and verify the result.

During SeatFlow development, I strengthened my understanding of:

- Authentication versus authorization.
- Backend validation and why frontend checks are not sufficient.
- Ownership checks and access-control boundaries.
- Parameterized SQL queries.
- PostgreSQL transactions and row locking.
- The difference between temporary holds and confirmed bookings.
- Idempotency and safe handling of repeated requests.
- Testing failure cases as well as successful cases.
- Checking database state instead of relying only on an API response.
- Maintaining a clear record of implementation decisions and verified progress.

I also learned to treat AI-generated code as a proposal that must be understood, reviewed, adapted, and tested. The responsibility for the final implementation and the accuracy of the project documentation remained with me.

**Development approach:** Incremental implementation, focused prompt design, critical evaluation of AI suggestions, manual verification, and progressive Git commits.

---

## 19. Administrator role and platform management

### Implementation completed so far

The project was extended with an administrator role to support platform-wide management.

- Added `admin` to the permitted user roles in the database.
- Added an `is_suspended` field to user accounts.
- Updated authentication middleware to check account suspension.
- Updated login and current-user verification to reject suspended accounts.
- Restricted public registration to attendee and organizer roles.
- Added an administrator login option to the frontend.
- Added an administrator-only backend route group at `/api/admin`.

### Administrator API implementation

The administrator route file currently includes:

- Dashboard statistics for users, events and bookings.
- Searchable and paginated user listing.
- Account suspension and reactivation for attendee and organizer accounts.
- Searchable and paginated event listing with organizer information.
- Searchable and paginated booking listing with attendee and event information.

Administrator routes use authentication and administrator-role authorization.

### Current frontend progress

- Administrator login option added.
- Administrator navigation and route handling added.
- Administrator login and navigation reached the `/admin/dashboard` page.
- Dashboard content is not yet rendering and requires debugging.
- Administrator API endpoints still require authenticated functional testing.

### Remaining administrator work

- Complete and verify the administrator dashboard interface.
- Test all administrator APIs using an authenticated administrator session.
- Add the support ticket system and administrator replies.
- Add Contact Administrator options for attendees and organizers.
- Verify account suspension and reactivation through the frontend.
- Perform security and regression testing.

### Development and verification approach

The administrator functionality was implemented incrementally. Syntax checks and database connectivity were verified. The dashboard rendering issue and remaining API tests are still pending.
