# PingBoard: Uptime & API Monitoring Dashboard

PingBoard is a full-stack MERN application that monitors websites and API endpoints. Users register, add URLs to watch, and the backend checks them on a schedule, recording response times, uptime and incidents. A React dashboard shows live status, a response-time chart and an incident history.

**Problem it solves:** developers and small teams need a simple way to know when a site or API goes down, how fast it responds, and how long outages last.

## Live Demo

- App: https://pingboard-client.vercel.app
- API health: https://pingboard-1-r5q5.onrender.com/api/health

Hosted on free tiers (Vercel + Render). The first request may take about 50 seconds while the server wakes up.

## Screenshots

![Dashboard](screenshots/dashboard.png)
![Monitor details with chart](screenshots/details.png)
![Incident tracking](screenshots/incident.png)
![SSRF protection](screenshots/ssrf.png)

## Features

- JWT authentication (register / login) with bcrypt-hashed passwords
- Add, view and delete monitors (name, URL, HTTP method, expected status code, check interval of 1/5/10 min)
- Scheduled background checks using node-cron
- Response time and status code recorded for every check
- Automatic **incident tracking**: an incident opens when a monitor goes down and closes when it recovers (state-change detection, no duplicate records)
- 24-hour uptime % and average response time via a MongoDB aggregation pipeline
- Response-time line chart (Recharts) and incident history per monitor
- "Check now" button for an instant manual check
- Dashboard auto-refreshes every 30 seconds
- Per-user data isolation (every query is filtered by the authenticated user)

### Security and validation
- **SSRF protection:** monitor URLs that resolve to private or internal addresses (localhost, 10.x, 192.168.x, etc.) are rejected
- Request validation with Zod (URL format, status range, allowed intervals)
- Centralized error-handling middleware (validation, invalid IDs, duplicates, server errors)
- Helmet security headers and rate limiting on auth routes
- CheckResult documents expire automatically after 30 days (MongoDB TTL index)

## Tech Stack

| Layer | Technology |
|---|---|
| Database | MongoDB (Atlas) with Mongoose |
| Backend | Node.js, Express.js |
| Frontend | React (Vite), React Router, Axios, Recharts |
| Other | node-cron, Zod, JWT, bcryptjs, Helmet, express-rate-limit |
| Hosting | Render (API), Vercel (client), MongoDB Atlas (database) |

## Architecture

```
React client (Vite)
        |  REST + JWT (Axios interceptor)
        v
Express API
  routes/        auth, monitors
  middleware/    auth (JWT), error handler
  services/      checker, scheduler, ssrf
  models/        User, Monitor, CheckResult, Incident
        |
        v
MongoDB Atlas

Scheduler (cron, every minute)
  -> finds monitors that are due
  -> checker runs the HTTP request (after SSRF check)
  -> saves a CheckResult
  -> opens/closes an Incident on state change
  -> updates the Monitor's last status
```

### Data models
- **User:** name, email (unique), hashed password
- **Monitor:** user, name, url, method, expectedStatus, intervalMin, isActive, lastStatus, lastCheckedAt, lastResponseTime
- **CheckResult:** monitor, status, statusCode, responseTime, error, checkedAt (TTL index: 30 days)
- **Incident:** monitor, startedAt, resolvedAt, cause

## API Endpoints

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Create account | No |
| POST | `/api/auth/login` | Log in, returns JWT | No |
| GET | `/api/health` | Health check | No |
| GET | `/api/monitors` | List the user's monitors | Yes |
| POST | `/api/monitors` | Create a monitor | Yes |
| PUT | `/api/monitors/:id` | Update a monitor | Yes |
| DELETE | `/api/monitors/:id` | Delete a monitor and its data | Yes |
| POST | `/api/monitors/:id/check` | Run a check immediately | Yes |
| GET | `/api/monitors/:id/stats` | 24h uptime, avg response, history, incidents | Yes |

## Setup and Installation

**Prerequisites:** Node.js 18+, a MongoDB Atlas cluster (or local MongoDB), Git.

```bash
git clone https://github.com/shrushtik224/pingboard.git
cd pingboard
```

**Backend**
```bash
cd server
npm install
```
Create `server/.env` (see `.env.example`):
```
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_long_random_secret
CLIENT_URL=http://localhost:5173
```
In MongoDB Atlas, allow your IP under Network Access so the server can connect.

**Frontend**
```bash
cd client
npm install
```
Optional: create `client/.env` with `VITE_API_URL=http://localhost:5000/api` (this is the default).

## Running the Application

Open two terminals.

```bash
# Terminal 1: API server (http://localhost:5000)
cd server
npm run dev

# Terminal 2: React client (http://localhost:5173)
cd client
npm run dev
```

Open http://localhost:5173, register an account, and add a monitor such as `https://example.com`.

## Testing

Major workflows were tested manually, locally and on the deployed app:

- **Auth:** registration, login, duplicate email, short password (400), wrong password (401), missing or invalid token (401)
- **Monitors:** create, list, delete, "check now"; invalid URL and out-of-range status code rejected by Zod (400)
- **SSRF guard:** `http://localhost:5000` rejected with "Private or internal addresses are not allowed"
- **Monitoring logic:** a monitor expecting 200 shows UP; one expecting a different status on a 200 page shows DOWN and opens an incident
- **Stats:** `/stats` returns uptime %, average response time, history and incidents

FILL IN: if you wrote and ran automated tests with Code0, add a line such as "Jest + Supertest tests for auth routes (X passing)". Otherwise delete this line.

## AI Development Experience (Code0)

I used the Code0 VS Code extension during development. For each task I note what I asked, what I verified myself, and the outcome.

FILL IN: write one entry per task you actually did (3 to 5). Delete the unused ones.

### 1. FILL IN title (for example: Security review of the SSRF guard)
- **What I asked Code0:** FILL IN
- **How it helped:** FILL IN
- **What I verified independently:** FILL IN
- **Outcome:** FILL IN

### 2. FILL IN title (for example: Understanding the uptime aggregation)
- **What I asked Code0:** FILL IN
- **How it helped:** FILL IN
- **What I verified independently:** FILL IN
- **Outcome:** FILL IN

### 3. FILL IN title (for example: Reviewing the checker for edge cases)
- **What I asked Code0:** FILL IN
- **How it helped:** FILL IN
- **What I verified independently:** FILL IN
- **Outcome:** FILL IN

## Design Decisions

- **Separate CheckResult collection:** check history grows without limit, so it is stored apart from monitors and expires after 30 days via a TTL index.
- **Incidents on state change only:** an incident opens or closes only when status flips, which avoids a duplicate record for every failed check.
- **Per-user queries:** every monitor query filters by the authenticated user ID, preventing cross-user access.
- **Overlap guard in the scheduler:** a running flag skips a tick if the previous one has not finished.

## Known Limitations

- Free-tier hosting sleeps after about 15 minutes of inactivity, so scheduled checks pause while the server is asleep
- The SSRF guard resolves DNS before the request, so it does not fully prevent DNS rebinding attacks
- Redirects are not followed (`maxRedirects: 0`), so a redirecting URL must use the redirect status as its expected status
- The scheduler runs inside the API process; at scale it should move to a job queue or separate worker
- No email or webhook alerts yet; incidents are only shown in the dashboard
- Limited automated test coverage; main workflows were tested manually
- Atlas network access is open (`0.0.0.0/0`) for development and should be restricted in production
- JWT is stored in localStorage, which is simple but exposed to XSS; httpOnly cookies would be safer

## Future Improvements

- Email / Discord / Slack alerts on incidents
- Docker and docker-compose setup
- Automated test suite with CI
- Public status pages
- Pause/resume and edit monitors from the UI

## Author

Shrushti Kadam, GitHub: [@shrushtik224](https://github.com/shrushtik224)
