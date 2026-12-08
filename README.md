# Simplroutine — Educational Planner & Calendar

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
