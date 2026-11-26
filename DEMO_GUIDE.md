# SkyCast — Internship Evaluation & Demo Guide

## 1. What SkyCast Does
SkyCast is a full-stack MERN weather forecasting web application that enables authenticated users to look up current weather and 5-day forecasts by city name or GPS coordinates, switch between Celsius and Fahrenheit, save favourite cities, and revisit their last 10 weather searches.

---

## 2. Technologies Used
- **Frontend**: React 18, Vite, React Router DOM, Axios, Context API, Lucide React, CSS3.
- **Backend**: Node.js, Express.js, REST APIs, Axios, `bcryptjs`, `jsonwebtoken`, `dotenv`, `cors`.
- **Database**: MongoDB with Mongoose ODM (plus `mongodb-memory-server` fallback for zero-setup demos).
- **Testing**: Node.js built-in test runner (`node:test`), Supertest, local Mock OpenWeatherMap server, Playwright.

---

## 3. Architecture Explanation
SkyCast follows a clean **3-tier client-server architecture**:
1. **Presentation Layer (React + Vite)**: Handles routing, form validation, unit state, toast notifications, and responsive rendering. Communicates exclusively with the Express API (`/api/*`).
2. **Application Layer (Express.js)**: Enforces JWT authentication, validates inputs, orchestrates caching, normalizes OpenWeatherMap or Demo weather responses, and centralizes error handling. Never exposes API keys or stack traces to the client.
3. **Data Layer (MongoDB + Mongoose)**: Persists users, favourites, search history, and TTL-cached weather payloads.

---

## 4. Database Collections (4 Models)
1. **User** (`users`): `name`, `email` (unique, lowercase), `password` (bcrypt hashed, 10 salt rounds), `units` (`metric` | `imperial`, default `metric`), `timestamps`.
2. **Favorite** (`favorites`): `user` (ObjectId ref), `city`, `country`, `lat`, `lon`, `timestamps`. Compound unique index on `(user, city, country)` prevents duplicate saves per user.
3. **SearchHistory** (`searchhistories`): `user`, `query`, `city`, `country`, `temp`, `units`, `condition`, `icon`, `lat`, `lon`, `timestamps`. Capped at the latest 10 records per user.
4. **WeatherCache** (`weathercaches`): `key` (unique), `data` (normalized weather payload), `createdAt` with a **MongoDB TTL index (`expires: 600`)** so entries expire automatically after 10 minutes.

---

## 5. REST API Endpoints
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check, DB mode, and provider mode |
| `POST` | `/api/auth/register` | Public | Register user, hash password, issue 7d JWT |
| `POST` | `/api/auth/login` | Public | Verify credentials, issue 7d JWT |
| `GET` | `/api/auth/me` | JWT | Fetch authenticated user profile |
| `PATCH` | `/api/auth/units` | JWT | Update user's preferred units (`metric`/`imperial`) |
| `GET` | `/api/weather` | JWT | Fetch weather by `?city=` or `?lat=&lon=` |
| `GET` | `/api/favorites` | JWT | List user's saved cities |
| `POST` | `/api/favorites` | JWT | Save a favourite city (409 on duplicate) |
| `DELETE` | `/api/favorites/:id` | JWT | Remove a saved city (owner-scoped) |
| `GET` | `/api/history` | JWT | Get user's last 10 searches |
| `DELETE` | `/api/history` | JWT | Clear user's search history |

---

## 6. Authentication Workflow
1. User registers or logs in via `/api/auth/register` or `/api/auth/login`.
2. Server hashes/verifies password using `bcryptjs` (10 salt rounds) and signs a 7-day JWT with `JWT_SECRET`.
3. React stores the token in `localStorage` (compatibility with the internship report; for hardened production, `HttpOnly` cookies are recommended to mitigate XSS risk) and attaches `Authorization: Bearer <token>` on every API request.
4. `protect` middleware verifies the token and attaches `req.user` to private routes.

---

## 7. Weather API Workflow
1. Client sends `GET /api/weather?city=Kanpur` (or `lat`/`lon`) with JWT.
2. Backend validates inputs and determines units (`query.units` or `req.user.units`).
3. In **Live Mode**, backend calls OpenWeatherMap `/weather` and `/forecast` in parallel with an 8-second timeout.
4. Backend normalizes current weather and aggregates the 3-hour forecast list into 5 daily min/max summaries with precipitation probability (`pop`).

---

## 8. MongoDB Caching Explanation
1. Normalized cache key format: `<mode>:city:<city>:<units>` or `<mode>:coord:<lat>,<lon>:<units>`.
2. Before calling OpenWeatherMap, `weatherService` queries `WeatherCache`.
3. If a valid document (<600s old) exists, it returns immediately with `cache.cached: true` and `expiresInSeconds`, while still recording the lookup in the user's `SearchHistory`.
4. Otherwise, it fetches fresh data, upserts `WeatherCache`, and MongoDB's TTL index (`createdAt`, `expires: 600`) automatically purges expired documents.

---

## 9. How to Run the Project
```bash
# Terminal 1: Backend (port 5000)
npm run dev:server

# Terminal 2: Frontend (port 5173)
npm run dev:client
```
Visit **http://localhost:5173**.

---

## 10. How to Demonstrate Every Feature
1. **Registration**: Open `/register`, create an account, and observe automatic redirect to the dashboard.
2. **Current Weather & Demo Badge**: Kanpur loads by default with the `DEMO DATA` and `Fresh` cache badges.
3. **Cache Hit**: Search `Kanpur` again and point out the `Cached` badge (served from MongoDB `WeatherCache`).
4. **5-Day Forecast**: Show the 5 daily cards with min/max temperatures and precipitation probability.
5. **Save Favourite**: Click **Save City**, verify it appears in **Favourite Cities**, click another city (`Mumbai`), then click `Kanpur` in Favourites for one-click lookup.
6. **Search History**: Show **Recent Searches** updating after each lookup, click an entry to reopen it, and test **Clear History**.
7. **Unit Toggle**: Switch between `°C` and `°F` and refresh the page to prove persistence in MongoDB.
8. **Responsive Design**: Resize the browser to mobile width (`375px`) to demonstrate the single-column layout and mobile menu.

---

## 11. Switching Between Demo and Live Mode
- **Demo Mode** (default when `OPENWEATHER_API_KEY` is blank): Uses deterministic local weather data for `Kanpur`, `Lucknow`, `Delhi`, `Mumbai`, and `Dehradun`, clearly labeled `DEMO DATA`.
- **Live Mode**: Add a valid `OPENWEATHER_API_KEY=<your_key>` in `server/.env` (with `WEATHER_PROVIDER_MODE=auto` or `live`) and restart the backend. The UI badge automatically switches to `LIVE DATA`.
