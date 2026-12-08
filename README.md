# Simplroutine — Educational Planner & Calendar

<<<<<<< HEAD
   ## Prerequisites
   - Docker & Docker Compose
   - Node.js (v18+) & npm

   ## How to Run the Application

   1. **Start the Backend API & PostgreSQL Database:**
      From the project root (`~/swe`):
      
```bash
      docker compose up -d
 
=======
Simplroutine is a full-stack educational planner, calendar, goal tracker, and productivity insights web application built for students to manage courses, assignments, study tasks, personal goals, calendar synchronization, and custom display/week-start preferences.

## Tech Stack

- **Frontend:** React, Vite, Vitest
- **Backend:** Node.js, Express
- **Database:** PostgreSQL
- **Infrastructure:** Docker & Docker Compose

## Prerequisites

- **Docker** and **Docker Compose**
- **Node.js** (v18+ recommended) and **npm**

## How to Run the Application

### 1. Start the Database and Backend API
From the project root directory (`~/swe`), start the containerized PostgreSQL database and backend API service:
```bash
docker compose up -d 

### 2. Start the Frontend Web App:
      cd frontend
      npm install
      npm run dev
(- Open `http://localhost:5173` in your browser.)

### 3. Run the Unit Test Suite:
      cd frontend
      npm test

* Runs the Vitest unit test suite covering form validation/serialization, calendar item mapping, theme preferences, and productivity insights calculations.

```
## Key Features

* **Courses & Assignments:** Create and manage courses with color-coded indicators, track assignment due dates, mark items complete, and monitor upcoming or overdue work.
* **Goals & Tasks:** Create short-term and long-term goals with task checklists, completion progress tracking, and `show_on_calendar` target-date synchronization.
* **Interactive Calendar:** View assignments, custom events, and synced goal target dates across calendar views with Sunday or Monday week-start support.
* **Personalization & Settings:** Customize theme preferences and week-start settings (`SettingsPage.jsx`).
* **Insights Dashboard (`InsightsPage.jsx`):**
* **Five Stat Cards:** Items finished this week (with week-over-week change), current day streak, assignment on-time rate, overdue item count, and average active goal progress.
* **Finished Per Week Chart:** Stacked completion bar chart of assignments and tasks across 4-, 8-, or 12-week ranges.
* **Upcoming Workload Forecast:** Unfinished assignments and tasks due across each of the next four weeks plus an overdue summary.
* **Course Breakdown:** Completion rankings across enrolled courses, respecting your Sunday/Monday week-start setting.



## Project Structure

```text
swe/
├── backend/              # Node.js / Express API server and PostgreSQL integration
├── frontend/             # React + Vite SPA and Vitest unit test suite
│   └── src/
│       ├── components/   # Modals, calendar views, StatCard.jsx, BarChart.jsx
│       ├── pages/        # CalendarPage.jsx, AcademicsPage.jsx, GoalsPage.jsx, SettingsPage.jsx, InsightsPage.jsx
│       └── utils/        # Calendar, due-item, goal form, preference, and insights helpers + tests
├── docker-compose.yml    # Multi-container orchestration for PostgreSQL and backend services
└── README.md             # Project overview and setup instructions

```

```

### Quick Command to Write It in `~/swe/README.md`
Run this in your terminal, paste the Markdown above, press **Enter**, type `EOF`, and press **Enter** again:

```bash
cd ~/swe && cat << 'EOF' > README.md

```

>>>>>>> origin/main
