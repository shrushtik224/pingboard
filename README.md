# PingBoard: Uptime & API Monitoring Dashboard

## 1. Project Name and Description

**PingBoard** is a full-stack MERN application that monitors websites and API endpoints. Users register, add URLs to watch, and the backend checks them on a schedule, recording response times, uptime and incidents. A React dashboard shows live status, a response-time chart and an incident history.

**Problem it solves:** developers and small teams need a simple way to know when a site or API goes down, how fast it responds, and how long outages last.

### Live Demo
- **App:** https://pingboard-client.vercel.app
- **API health check:** https://pingboard-1-r5q5.onrender.com/api/health
- **Source:** https://github.com/shrushtik224/pingboard

Hosted on free tiers (Vercel + Render). The first request may take about 50 seconds while the server wakes up.

---

## 2. Features and Functionality

**User workflow:** register or log in, add a monitor (name, URL, method, expected status code, interval), watch its status on the dashboard, open a monitor to see its chart and incidents, and delete it when no longer needed.

- JWT authentication (register / login) with bcrypt-hashed passwords
- Add, view and delete monitors (HTTP method, expected status code, check interval of 1/5/10 minutes)
- Scheduled background checks using node-cron
- Response time and status code recorded for every check
- Automatic **incident tracking**: an incident opens when a monitor goes down and closes when it recovers (state-change detection, no duplicate records for repeated failures)
- 24-hour uptime % and average response time via a MongoDB aggregation pipeline
- Response-time line chart (Recharts) and incident history for each monitor
- "Check now" button for an instant manual check
- Dashboard auto-refreshes every 30 seconds
- Per-user data isolation (every query is filtered by the authenticated user)

**Validation, security and error handling**
- **SSRF protection:** monitor URLs that resolve to private or internal addresses (localhost, 10.x, 192.168.x, etc.) are rejected
- Request validation with Zod (URL format, status code range, allowed intervals)
- Centralized error-handling middleware (validation errors, invalid IDs, duplicate emails, server errors)
- Helmet security headers and rate limiting on auth routes
- Check results expire automatically after 30 days (MongoDB TTL index)

---

## 3. Technologies Used

| Layer | Technology |
|---|---|
| Database | MongoDB (Atlas) with Mongoose |
| Backend | Node.js, Express.js |
| Frontend | React (Vite), React Router, Axios, Recharts |
| Other libraries | node-cron, Zod, JWT, bcryptjs, Helmet, express-rate-limit |
| Hosting | Render (API), Vercel (client), MongoDB Atlas (database) |
| Dev tools | VS Code, Code0 extension, Git/GitHub |

---

## 4. Application Architecture

```
React client (Vite)
        |  REST + JWT (Axios interceptor adds the token)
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
  -> checker runs the HTTP request (after the SSRF check)
  -> saves a CheckResult
  -> opens/closes an Incident when the status changes
  -> updates the Monitor's last status
```

### Project structure
```
pingboard/
  client/                React app (Vite)
    src/api/             Axios instance
    src/context/         AuthContext
    src/pages/           AuthPage, Dashboard, MonitorDetails
    src/components/      MonitorCard, MonitorForm
  server/
    models/              User, Monitor, CheckResult, Incident
    routes/              auth, monitors
    middleware/          auth, error
    services/            checker, scheduler, ssrf
    server.js
  screenshots/
```

### Data models
- **User:** name, email (unique), hashed password
- **Monitor:** user, name, url, method, expectedStatus, intervalMin, isActive, lastStatus, lastCheckedAt, lastResponseTime
- **CheckResult:** monitor, status, statusCode, responseTime, error, checkedAt (TTL index: 30 days)
- **Incident:** monitor, startedAt, resolvedAt, cause

### API endpoints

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

---

## 5. Setup and Installation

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
Create `server/.env` (see `server/.env.example`):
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

---

## 6. Running the Application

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

### Testing and debugging
Major workflows were tested manually, locally and on the deployed app:

- **Auth:** registration, login, duplicate email, short password (400), wrong password (401), missing or invalid token (401)
- **Monitors:** create, list, delete, "check now"; invalid URL and out-of-range status code rejected by Zod (400)
- **SSRF guard:** `localhost`, `127.1`, `2130706433`, `0.0.0.0` and `[::1]` URLs are all rejected with "Private or internal addresses are not allowed"
- **Monitoring logic:** a monitor expecting 200 shows UP; one expecting a different status on a 200 page shows DOWN and opens an incident
- **Stats:** `/stats` returns uptime %, average response time, history and incidents
- **Deployment:** CORS, environment variables and client-side routing (page refresh on `/monitors/:id`) verified on Vercel + Render

---

## 7. Screenshots

**Dashboard with an UP and a DOWN monitor**
<img width="1817" height="987" alt="Screenshot 2026-12-21 000400" src="https://github.com/user-attachments/assets/64a08928-e2f8-4320-b85e-11915e567832" />


**Monitor details with response-time chart**
<img width="1787" height="992" alt="Screenshot 2026-12-21 000253" src="https://github.com/user-attachments/assets/8df4d0b2-01b3-4bbb-8e32-946e00414a45" />

**SSRF protection rejecting an internal address**
<img width="1822" height="992" alt="Screenshot 2026-12-21 000417" src="https://github.com/user-attachments/assets/59cba444-9dd3-4d2f-b722-4c91658772a8" />


---

## 8. AI Development Experience (Code0)

I used the **Code0 VS Code extension** as a code reviewer and explainer, mainly in read-only mode ("asks first"), so I could judge each suggestion before anything changed. For each task I checked its claims against my own code or by testing the running app. Some of its claims were wrong, and I recorded those too.

Things I learned about working with it:
- It must be pointed at the right workspace folder. My first run looked at a different project and returned generic advice, so I re-ran it on the PingBoard folder.
- Its automated edit failed once (a malformed tool call), which also broke that chat session, so I started a new session.
- Its output is useful as a checklist, but needs verification. I never accepted a change I could not explain.

## 9. Code0 Tasks (3 specific tasks)

### Task 1: Security review of the SSRF guard (`server/services/ssrf.js`)
- **What I asked Code0:** To review the guard for bypasses (IPv6, numeric IPs, redirects, DNS rebinding) and explain fixes before changing anything.
- **How it helped:** It described what the code blocks (scheme allowlist, DNS resolution, private-range check) and found real gaps: some reserved IPv4 ranges, a partial IPv6 link-local match (`fe80` instead of `fe80::/10`), and DNS rebinding between validation and the request.
- **What I verified independently:** Code0 claimed numeric IP forms only fail "by accident". I checked with `new URL(...)` in Node and found that `http://2130706433` and `http://127.1` are normalized to `127.0.0.1`, so the range check blocks them by design. I also tested `http://127.1:5000`, `http://2130706433:5000`, `http://0.0.0.0:5000` and `http://[::1]:5000` on the deployed app, and all were rejected.
- **Outcome:** CONFIRM: I did not change the code. The tested bypasses were blocked, Code0's automated edit failed anyway, and I did not want to alter a working security check close to the deadline. The remaining gaps are listed under Known Limitations.

### Task 2: Understanding the uptime aggregation (`server/routes/monitors.js`)
- **What I asked Code0:** To explain the `$group` aggregation in the `/:id/stats` route step by step and point out edge cases and performance problems, without editing files.
- **How it helped:** It explained the two-stage pipeline: `$match` filters by monitor and the last 24 hours, and `$group` with `_id: null` computes total checks, up checks (via `$cond`) and average response time. It showed how the route turns this into uptime % and handles the empty case with `null`.
- **What I verified independently:** Code0 said `CheckResult` was missing an index on `monitor` and `checkedAt`. I checked the model and it already defines `{ monitor: 1, checkedAt: -1 }`, so that claim was wrong. I also confirmed in Node that `Math.round(null)` returns 0, a real but harmless edge case because the checker always stores a response time. FILL IN: one comparison with the UI, for example "monitor B showed X% uptime over N checks, matching up/total".
- **Outcome:** No code changes. I noted the edge case as a possible improvement.

### Task 3: Reviewing the checker for edge cases (`server/services/checker.js`)
- **What I asked Code0:** To review the checker for bugs and edge cases (timeouts, error handling, incident open/close logic), ranked by importance, without editing files.
- **How it helped:** It flagged a possible race condition when the same monitor is checked twice at once (for example "Check now" during a scheduled run), which could open duplicate incidents because `lastStatus` is read before it is updated. It also noted the fixed 10-second timeout and that incident and status writes are not atomic.
- **What I verified independently:** I read `checker.js` and `scheduler.js` and confirmed the scheduler has an overlap guard but "Check now" does not share it, so the race is possible but narrow. Code0 said redirects cause errors; FILL IN: what you saw when testing a redirecting URL, for example "it is recorded as DOWN with 'Expected 200, got 301' because all statuses are accepted by `validateStatus`, which is intentional for SSRF safety".
- **Outcome:** No code changes. I documented the race window and the non-atomic writes under Known Limitations.


---

## Design Decisions

- **Separate CheckResult collection:** check history grows without limit, so it is stored apart from monitors and expires after 30 days via a TTL index.
- **Incidents on state change only:** an incident opens or closes only when status flips, which avoids a duplicate record for every failed check.
- **Per-user queries:** every monitor query filters by the authenticated user ID, preventing cross-user access.
- **Overlap guard in the scheduler:** a running flag skips a tick if the previous one has not finished.
- **Redirects not followed:** `maxRedirects: 0` keeps SSRF protection simple, so a redirecting URL must use the redirect status as its expected status.

## Known Limitations

- Free-tier hosting sleeps after about 15 minutes of inactivity, so scheduled checks pause while the server is asleep
- The SSRF guard resolves DNS before the request, so it does not fully prevent DNS rebinding; some reserved IPv4/IPv6 ranges are also not covered
- "Check now" and the scheduler do not share a lock, so concurrent checks on one monitor could rarely open duplicate incidents; incident and status writes are not in a transaction
- Fixed 10-second request timeout; redirects are not followed
- The scheduler runs inside the API process; at scale it should move to a job queue or separate worker
- No email or webhook alerts yet; incidents are only shown in the dashboard
- Limited automated test coverage; main workflows were tested manually
- Atlas network access is open (`0.0.0.0/0`) for development and should be restricted in production
- JWT is stored in localStorage, which is simple but exposed to XSS; httpOnly cookies would be safer

## Future Improvements

- Email / Discord / Slack alerts on incidents
- Docker and docker-compose setup
- Automated test suite (Jest + Supertest) with CI
- Public status pages
- Pause/resume and edit monitors from the UI

## Author

Shrushti Kadam, GitHub: [@shrushtik224](https://github.com/shrushtik224)
