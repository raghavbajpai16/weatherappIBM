# SkyCast — Weather Forecasting Web Application (MERN Stack)

SkyCast is a full-stack weather forecasting platform built with **MongoDB, Express.js, React 18, and Node.js** (B.Tech Internship Assessment Project — BCS752). It provides secure JWT authentication, real-time or deterministic demo weather forecasting, a 5-day weather outlook, MongoDB TTL-based server-side caching, favourite cities management, and user search history.

---

## Key Features

- **Secure Authentication**: Registration & login with `bcryptjs` (10 salt rounds) and 7-day JWT tokens.
- **Current Weather & 5-Day Forecast**: Temperature, feels-like, humidity, wind speed, pressure, visibility, sunrise/sunset, and 5 daily forecast cards with precipitation probability.
- **City & Geolocation Search**: Search by city name or browser coordinates (`navigator.geolocation`).
- **Celsius / Fahrenheit Switching**: Instant unit switching persisted in the user's MongoDB profile.
- **Favourite Cities**: Pin and remove favourite cities with duplicate prevention via compound unique index.
- **Recent Searches**: Automatic tracking of the last 10 searches per user with one-click reopen and Clear History.
- **MongoDB Caching (600s TTL)**: Server-side `WeatherCache` collection reduces redundant external API calls.
- **Live & Demo Modes**: Works with a live OpenWeatherMap API key or automatically in deterministic Demo Mode (`Kanpur`, `Lucknow`, `Delhi`, `Mumbai`, `Dehradun`) when no key is configured.
- **Responsive UI**: Polished deep-navy SaaS dashboard designed for mobile (`360px+`), tablet, and desktop.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, React Router DOM, Axios, Lucide React, CSS3 |
| **Backend** | Node.js, Express.js, Axios, bcryptjs, jsonwebtoken, dotenv, cors |
| **Database** | MongoDB, Mongoose (with `mongodb-memory-server` automatic local fallback) |
| **Testing** | Node.js Test Runner (`node:test`), Supertest, Playwright |

---

## Project Structure

```text
IBMPROJECT/
├── client/                     # React 18 + Vite frontend
│   ├── src/
│   │   ├── components/         # Navbar, CurrentWeatherCard, ForecastSection, Panels, Icons
│   │   ├── context/            # AuthContext, ToastContext
│   │   ├── pages/              # LoginPage, RegisterPage, DashboardPage
│   │   ├── services/           # Axios API client & token interceptor
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── tests/                  # Playwright E2E tests
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/                     # Express + Mongoose backend
│   ├── config/db.js            # MongoDB + in-memory fallback connector
│   ├── middleware/             # JWT auth & centralized error handler
│   ├── models/                 # User, Favorite, SearchHistory, WeatherCache
│   ├── routes/                 # auth, weather, favorites, history
│   ├── services/               # weatherService, demoWeatherProvider
│   ├── tests/                  # Node test runner + Supertest + mock OWM
│   ├── .env.example
│   ├── app.js
│   ├── server.js
│   └── package.json
├── DEMO_GUIDE.md               # Evaluator walkthrough & architecture guide
├── README.md
└── package.json
```

---

## Installation & Setup

### 1. Install Dependencies

```bash
npm install --prefix server
npm install --prefix client
```

### 2. Configure Environment Variables

Copy `server/.env.example` to `server/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/skycast
JWT_SECRET=your_super_secret_jwt_key
OPENWEATHER_API_KEY=
CLIENT_ORIGIN=http://localhost:5173
WEATHER_PROVIDER_MODE=auto
USE_IN_MEMORY_DB=auto
```

- Leave `OPENWEATHER_API_KEY` empty to run in **Demo Mode**.
- Set `OPENWEATHER_API_KEY` to your OpenWeatherMap API key to enable **Live Mode**.

### 3. Run the Application

Start the backend:
```bash
npm run dev:server
```

Start the frontend (in a second terminal):
```bash
npm run dev:client
```

Open **http://localhost:5173** in your browser.

---

## Running Automated Tests

Run backend API tests (Node.js test runner + Supertest + mock OpenWeatherMap):
```bash
npm run test:api
```

Run Playwright end-to-end browser tests:
```bash
npx playwright test --prefix client
```

---

## Screenshots (Placeholders)

- `[Screenshot: Login & Registration Pages]`
- `[Screenshot: SkyCast Main Weather Dashboard (Desktop)]`
- `[Screenshot: 5-Day Forecast & Side Panels]`
- `[Screenshot: Mobile Responsive View (375px)]`
