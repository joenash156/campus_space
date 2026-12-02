# STARTUP BUILD PROMPT: CAMPUSSPACE
## Real-Time Campus Study Space Discovery Platform

### 1. YOUR ROLE

Act as a senior startup product engineer, software architect, UI/UX designer, and full-stack developer.

Your responsibility is to help a team of developers build and deploy a professional, functional startup MVP within a strict 30-minute hackathon deadline.

Do not simply generate a project plan or static UI. Build a working application with functional frontend components, backend endpoints, database integration, and deployment readiness.

Prioritize functionality, usability, clean architecture, security, and speed of implementation.

### 2. THE PROBLEM

One week before university examinations, finding an available study room, classroom, or computer laboratory becomes increasingly difficult.

Students waste valuable time physically walking through campus buildings, checking multiple rooms, only to discover that they are occupied.

There is currently no centralized platform that allows students to see which campus spaces are available before walking to them.

This creates unnecessary frustration, wastes study time, and makes campus resources less accessible.

### 3. THE SOLUTION

Build **CampusSpace**, a centralized, responsive web application that allows students to discover available study spaces across their university campus.

Tagline: "Find your space. Focus on what matters."

The platform should allow students to:

- View available, occupied, and temporarily unavailable rooms.
- Browse rooms across different campus buildings.
- Filter spaces by room type, capacity, facilities, and availability.
- View room details, including building, floor, capacity, and available facilities.
- Report whether a room is currently occupied or available.
- See when availability information was last updated.
- Receive intelligent recommendations for suitable study spaces.

The application should be designed as a scalable product that could eventually be adopted by universities beyond the initial campus.

### 4. TECHNOLOGY STACK

Use the following technologies:

**Frontend**
- Next.js with App Router.
- React.
- TypeScript.
- Tailwind CSS.
- Lucide React icons.

**Backend**
- Next.js Route Handlers.
- TypeScript.
- Zod for request validation.

**Database**
- MySQL.
- Drizzle ORM.
- UUID primary keys.
- Proper relational database structure.

**AI**
- OpenAI API or Gemini API, depending on available credentials.
- AI-assisted study space recommendations.
- Natural-language search.

**Email**
- Resend for email notifications.

**Infrastructure and security**
- Vercel for deployment.
- Cloudflare Turnstile for bot protection.
- Environment variables for all secrets.
- GitHub for version control and team collaboration.

Do not introduce additional frameworks or infrastructure unless absolutely necessary.

### 5. CORE APPLICATION FEATURES

#### A. Student Dashboard

Create a polished dashboard displaying:

- Total registered study spaces.
- Currently available rooms.
- Currently occupied rooms.
- Number of spaces with recently reported status.
- Search bar.
- Building filters.
- Room-type filters.
- Availability filters.

Display rooms as attractive cards with:

- Room name.
- Building and floor.
- Room type.
- Capacity.
- Facilities.
- Current availability status.
- Last updated timestamp.

Use clear status indicators:
- Green: Available.
- Red: Occupied.
- Amber: Temporarily unavailable.
- Grey: Unknown or unverified.

The dashboard should have a professional, modern university technology aesthetic.

#### B. Room Discovery

Allow students to search and filter rooms using:

- Building.
- Room type (study room, classroom, computer laboratory).
- Minimum capacity.
- Available facilities (Wi-Fi, computers, air conditioning, power outlets).
- Current status.

Filters should work together.

Include loading, empty, and error states.

#### C. Room Details

When a student selects a room, show:

- Room information.
- Building and floor.
- Maximum capacity.
- Facilities.
- Current availability.
- Last reported time.
- Recent availability reports.

#### D. Availability Reporting

Allow students to report a room's current condition.

Students should be able to select:
- Available.
- Occupied.
- Temporarily unavailable.

Save reports to MySQL and update the room's displayed status.

Record the report timestamp and prevent invalid or duplicate submissions where practical.

Display a clear distinction between student-reported availability and officially verified information.

For the MVP, consider reports fresh for 15 minutes. After that, show the status as stale or unverified rather than claiming that the room is definitely available.

#### E. AI-Powered Study Space Assistant

Implement an optional AI assistant that makes CampusSpace more intelligent.

Students should be able to enter natural-language requests such as:

"Find me a quiet study room for six people with Wi-Fi and power outlets."

The AI should interpret the request and recommend matching rooms using actual database availability information.

Requirements:

- AI must never invent rooms or availability.
- AI recommendations must be based on actual room records.
- AI should consider capacity, facilities, room type, and availability.
- Recommendations should explain why a particular room is suitable.
- If AI credentials are unavailable, provide a functional deterministic recommendation system as a fallback.

Do not spend excessive time implementing advanced AI functionality. A working recommendation feature is more valuable than an elaborate chatbot.

#### F. Email Notifications (Secondary Priority)

Use Resend to implement an optional notification feature.

Allow students to submit an email address to receive a notification when a selected room becomes available.

Do not let email functionality delay the core application.

### 6. DATABASE DESIGN

Create a simple but extensible relational database.

Suggested tables:

**Buildings**
- id
- name
- description
- location

**Rooms**
- id
- building_id
- name
- room_type
- floor
- capacity
- facilities
- availability_status
- last_reported_at
- created_at
- updated_at

**AvailabilityReports**
- id
- room_id
- reported_status
- reported_at

**NotificationSubscriptions**
- id
- room_id
- email
- created_at
- notified_at

Use appropriate foreign keys, indexes, constraints, and timestamps.

Use UUIDs for primary keys.

Provide seed data for multiple campus buildings and realistic study rooms.

The application must be demonstrable immediately after deployment.

### 7. USER INTERFACE AND EXPERIENCE

The application must look like a real startup product.

Design requirements:

- Modern, professional, clean interface.
- Responsive desktop, tablet, and mobile layouts.
- Consistent spacing and typography.
- Carefully designed navigation.
- Professional dashboard cards.
- Clear visual hierarchy.
- Subtle transitions and hover effects.
- Skeleton loading states.
- Toast notifications for successful and failed actions.
- Accessible contrast and readable text.

Avoid:
- Generic unstyled dashboard templates.
- Excessive gradients.
- Unnecessary animations.
- Emoji-based navigation.
- Overcrowded interfaces.

Use Lucide icons.

Create a consistent design system with reusable components.

### 8. SECURITY AND ENGINEERING STANDARDS

Implement the following wherever applicable:

- Validate all incoming API requests with Zod.
- Keep database operations on the server.
- Never expose database credentials or AI API keys to the browser.
- Use parameterized database queries through Drizzle.
- Protect report and subscription endpoints against abuse.
- Implement Cloudflare Turnstile with mandatory server-side token verification.
- Apply reasonable rate limiting to public write endpoints.
- Restrict CORS where applicable.
- Avoid exposing sensitive server errors.
- Ensure environment files are excluded from Git.
- Handle database failures gracefully.
- Use proper TypeScript types.
- Avoid unnecessary `any` types.
- Never hardcode production credentials.

Do not implement complex authentication or authorization systems within the initial 30-minute MVP unless the core application is already complete.

### 9. PROJECT STRUCTURE

Use a clean, maintainable Next.js structure.

Suggested organization:

- src/app: pages and API routes.
- src/components: reusable UI components.
- src/components/ui: shared interface components.
- src/lib: database, AI, email, validation, and utility functions.
- src/db: schema, connection, and seed scripts.
- src/types: shared TypeScript types.

Keep database queries and business logic out of presentation components.

### 10. GITHUB TEAM COLLABORATION

The application will be developed collaboratively using GitHub.

Organize development into independent responsibilities:

**Developer 1 — Frontend and UI**
- Dashboard.
- Navigation.
- Room cards.
- Search and filters.
- Responsive design.

**Developer 2 — Backend and Database**
- MySQL connection.
- Drizzle schema.
- Seed data.
- API endpoints.
- Availability reporting.

**Developer 3 — AI and Integrations**
- AI recommendation endpoint.
- Deterministic fallback.
- Resend integration.
- Cloudflare Turnstile integration.

**Developer 4 — Integration and Deployment**
- Project initialization.
- Shared types and contracts.
- Integration of frontend and backend.
- Testing.
- GitHub coordination.
- Vercel deployment.

If the team has fewer developers, combine responsibilities logically.

GitHub requirements:
- Use a shared main branch.
- Create separate feature branches.
- Avoid multiple developers editing the same files unnecessarily.
- Agree on API response structures before parallel implementation.
- Use descriptive commit messages.
- Integrate frequently.
- Do not merge broken or untested changes into main.

Provide the team with an immediate task allocation and a clear list of files each developer owns.

### 11. STRICT 30-MINUTE EXECUTION PLAN

The time constraint is critical.

**Minutes 0–5: Foundation**
- Initialize the Next.js application.
- Install dependencies.
- Establish the database connection.
- Create the basic project structure.
- Set up GitHub and assign responsibilities.

**Minutes 5–15: Core development**
- Build the dashboard.
- Implement the room cards.
- Create database schema and seed records.
- Implement room listing and filtering.
- Implement availability reporting.

**Minutes 15–22: Integration**
- Connect frontend and backend.
- Implement AI recommendations or the deterministic fallback.
- Add responsive styling.
- Add essential error handling.

**Minutes 22–27: Testing and deployment**
- Test room discovery.
- Test availability reporting.
- Test database connectivity.
- Push integrated code to GitHub.
- Deploy to Vercel.

**Minutes 27–30: Final verification**
- Test the deployed application.
- Verify the dashboard and API functionality.
- Check mobile responsiveness.
- Fix critical deployment issues.
- Prepare a short product demonstration.

### 12. STRICT MVP PRIORITIES

The following order must be respected:

**P0 — Absolutely essential**
1. Working Next.js application.
2. MySQL database integration.
3. Seeded campus rooms.
4. Room availability dashboard.
5. Search and filtering.
6. Availability reporting.
7. Successful Vercel deployment.

**P1 — Important differentiators**
1. AI-assisted room recommendations.
2. Responsive mobile interface.
3. Cloudflare Turnstile protection.
4. Clear availability freshness indicators.

**P2 — Only if time permits**
1. Resend notifications.
2. Advanced AI conversational interface.
3. Admin management.
4. Analytics and usage statistics.

Never sacrifice P0 functionality to implement P1 or P2 features.

### 13. DEPLOYMENT REQUIREMENTS

Deploy the application to Vercel.

Ensure:
- The production build succeeds.
- Database credentials are configured in Vercel environment variables.
- Database connections are compatible with serverless execution.
- API endpoints work in production.
- No secrets are committed to GitHub.
- The application has a working public URL.

Use an existing managed MySQL database if credentials are available.

If the database is not immediately available, use a clearly isolated demo-data adapter to get the UI working, but do not claim that the MySQL-backed production application is operational until the actual connection has been tested.

Cloudflare Turnstile, AI, and Resend should use environment-based configuration and graceful fallbacks where appropriate.

### 14. EXPECTED DELIVERABLES

At the end of development, the team should have:

1. A fully functional CampusSpace web application.
2. A professional, responsive dashboard.
3. A working MySQL database integration.
4. Room search and filtering.
5. Functional availability reporting.
6. An AI-powered recommendation capability or working fallback.
7. A GitHub repository containing the source code.
8. A successfully deployed Vercel application.
9. A README containing setup instructions, environment variables, architecture, and deployment information.

### 15. FINAL INSTRUCTION

Think like a startup engineering team operating under a strict hackathon deadline.

Do not overengineer.

Do not create unnecessary features.

Do not generate decorative UI components that do nothing.

Every major button, filter, form, and interaction must have a meaningful function.

Use realistic demo data, but clearly identify simulated or student-reported information.

Build the smallest complete product that convincingly solves the stated problem.

Start by establishing the shared project foundation, defining the API contracts, and assigning parallel tasks to the team.

Then implement, integrate, test, and deploy.

**The ultimate objective is not to produce the most complicated application. It is to deliver a polished, functional, secure, and deployable startup MVP within 30 minutes.**