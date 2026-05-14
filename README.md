# VitaCore – First Aid Training Platform

A comprehensive desktop first-aid training application that combines interactive learning, guided scenarios, and simulation-based practice with instructor support.

## 🎯 Project Overview

VitaCore is a senior capstone project designed to revolutionize first-aid education through:
- **Progressive scenario-based learning** across 7 training levels
- **Interactive simulations** via Unity integration
- **Guided educational resources** through curated web search
- **Performance tracking** with instructor feedback
- **Secure authentication** with role-based access (learners & instructors)

## ✨ Main Features

| Feature | Description |
|---------|-------------|
| **Authentication** | Secure registration and login with JWT tokens and bcrypt password hashing |
| **Dashboard** | Personalized learner/instructor dashboard with progress overview |
| **Levels & Scenarios** | 7 progressive training levels with prerequisite-based scenario progression |
| **Unity Simulation** | Launch external first-aid training simulations with scenario context |
| **Attempt Tracking** | Record learner performance data (score, pass/fail, time) |
| **Learn Search** | Curated search for first-aid articles, images, and videos from trusted sources |
| **Instructor Support** | Messaging system connecting learners with instructors for guidance |
| **Grading System** | Instructors can provide feedback and grades on learner attempts |
| **Certificates** | Track learner achievement and completion certificates |
| **Performance Analytics** | View learner progress and performance metrics |

## 🛠️ Technology Stack

### Frontend
- **HTML / CSS / JavaScript** (ES modules)
- Static asset serving from `frontend/` folder
- localStorage for token persistence
- Responsive design for desktop Electron app

### Backend
- **Node.js** with Express 5
- **MySQL** database with connection pooling
- **JWT** authentication with `jsonwebtoken`
- **bcryptjs** for password hashing
- **CORS** enabled for local development

### Desktop
- **Electron** for Windows/Mac desktop wrapper
- IPC for Unity simulation launch
- Preload script for security context isolation

### External APIs
- **SerpAPI** for web/image/video search (primary)
- **Google Custom Search** as fallback provider

### Development Tools
- **nodemon** for auto-reload during backend development
- **dotenv** for environment variable management
- **mysql2** for database connection pooling

## 📁 Project Folder Structure

```
VitaCore-Senior/
├── backend/
│   ├── src/
│   │   ├── app.js                  # Express app config & route mounting
│   │   ├── server.js               # Server initialization & bootstrap
│   │   ├── db/
│   │   │   ├── bootstrap.js        # Database schema creation
│   │   │   └── pool.js             # MySQL connection pool
│   │   ├── middleware/
│   │   │   ├── auth.js             # JWT verification middleware
│   │   │   └── roles.js            # Role-based access control
│   │   ├── routes/                 # API endpoints by feature
│   │   │   ├── auth.routes.js
│   │   │   ├── scenarios.routes.js
│   │   │   ├── attempts.routes.js
│   │   │   ├── levels.routes.js
│   │   │   ├── dashboard.routes.js
│   │   │   ├── grades.routes.js
│   │   │   ├── messages.routes.js
│   │   │   ├── certificates.routes.js
│   │   │   ├── performance.routes.js
│   │   │   └── search.routes.js
│   │   ├── controllers/
│   │   │   └── performance.controller.js
│   │   └── services/               # Business logic & external APIs
│   │       ├── search.service.js
│   │       ├── performance.service.js
│   │       ├── progressInit.service.js
│   │       ├── unlock.service.js
│   │       └── certificates.service.js
│   └── package.json
├── frontend/
│   ├── welcome.html                # Landing page
│   ├── login.html                  # Login page
│   ├── register.html               # Registration page
│   ├── dashboard.html              # Learner/instructor dashboard
│   ├── levels.html                 # Training levels list
│   ├── simulation.html             # Unity simulation launcher
│   ├── attempts.html               # Attempt history & details
│   ├── search.html                 # Learn Search interface
│   ├── messages.html               # Instructor messaging
│   ├── grades.html                 # Grades/feedback view
│   ├── performance.html            # Performance analytics
│   ├── certificate.html            # Certificate display
│   ├── css/
│   │   └── style.css               # Global styles
│   ├── js/
│   │   ├── api.js                  # API client & token management
│   │   ├── auth.js                 # Login/register logic
│   │   ├── ui.js                   # Sidebar & layout rendering
│   │   ├── dashboard.js            # Dashboard content
│   │   ├── levels.js               # Levels & scenario display
│   │   ├── simulation.js           # Simulation launcher
│   │   ├── attempts.js             # Attempt tracking UI
│   │   ├── search.js               # Learn Search UI
│   │   ├── messages.js             # Messaging UI
│   │   ├── grades.js               # Grades display
│   │   ├── performance.js          # Analytics UI
│   │   ├── certificate.js          # Certificate UI
│   │   └── unity-bridge.js         # Unity communication
│   └── assets/
│       └── images/
│           └── first-aid-volunteer.jpg
├── electron/
│   ├── main.js                     # Electron entry point
│   └── preload.js                  # Secure context bridge
├── database/
│   └── archive/
│       └── postgres_legacy_seed.sql # Legacy PostgreSQL schema
├── mysql_seed.sql                  # MySQL migration placeholder
├── package.json                    # Node.js dependencies
├── .env                            # Environment variables (not in repo)
└── README.md                       # This file
```

## 🔧 Installation & Setup

### Prerequisites
- **Node.js** (v16+)
- **MySQL** (v5.7+)
- **Electron** (v41+) for desktop app

### 1. Install Dependencies
```bash
cd VitaCore-Senior
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the project root:
```env
# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_mysql_user
DB_PASSWORD=your_mysql_password
DB_NAME=vitacore

# Auth
JWT_SECRET=your_secret_key_here

# Search
SEARCH_PROVIDER=serpapi
SERPAPI_KEY=your_serpapi_key_here
# Optional: Google search fallback
# GOOGLE_SEARCH_API_KEY=your_google_api_key
# GOOGLE_SEARCH_ENGINE_ID=your_google_engine_id

# Server
PORT=5001
```

**Important:** 
- Never commit `.env` to Git
- Keep `JWT_SECRET` and API keys private
- Update all placeholder values before running

### 3. Set Up MySQL Database

1. Create the database:
```sql
CREATE DATABASE vitacore;
```

2. Start the Node.js backend (schema auto-initializes):
```bash
npm run dev
```

The bootstrap script (`backend/src/db/bootstrap.js`) will:
- Create tables (users, levels, scenarios, attempts, grades, messages, etc.)
- Add missing columns to existing tables
- Create necessary indices

## 🚀 Running the Application

### Option 1: Backend Only (API Server)
```bash
npm run dev
```
- Backend runs on `http://localhost:5001`
- Available at `/api/health` for health checks

### Option 2: Frontend (Static Server)
Open a separate terminal and serve static files:
```bash
# Option A: Python
python -m http.server 5501 --directory frontend

# Option B: Node.js (http-server package)
npx http-server frontend -p 5501

# Option C: VS Code Live Server
# Right-click on frontend/login.html → Open with Live Server
```

### Option 3: Full Electron Desktop App

In separate terminals:

**Terminal 1: Backend**
```bash
npm run dev
```

**Terminal 2: Frontend (Static Server)**
```bash
cd frontend
python -m http.server 5501
```

**Terminal 3: Electron**
```bash
npm run electron
```

The Electron window will load `frontend/welcome.html` first, then redirect through login → dashboard.

## 📖 Using Learn Search

### For Learners
1. Click **"Learn Search"** in the sidebar
2. Enter a first-aid topic (e.g., "CPR Techniques", "Severe Bleeding Control")
3. Browse categorized results:
   - **Articles** – Educational content from trusted sources
   - **Images** – Visual guides and diagrams
   - **Videos** – YouTube tutorials and demonstrations
4. Results are filtered for safety and sourced from:
   - Red Cross
   - Mayo Clinic
   - NHS
   - MedlinePlus
   - Cleveland Clinic
   - YouTube (educational channels)

### How It Works
- Searches are powered by **SerpAPI** (configured in `.env`)
- All results include `safe=active` filtering
- Trusted sources are prioritized in results
- Inappropriate search terms are blocked
- Results are cached per search session

## 🎮 Unity Simulation Integration

### How Simulations Are Launched

1. **Select a Scenario** → Go to Levels, click on a scenario, and open "Start Simulation"
2. **Electron Launches Unity** → The desktop app executes the compiled Unity app with scenario context
3. **Unity Receives Context** → Scenario ID is passed via command-line arguments
4. **Practice First-Aid Tasks** → Complete medical decisions in the interactive simulation
5. **Submit Attempt** → Return to VitaCore and record your performance

### Configuration

Edit `electron/main.js` to point to your Unity build:

```javascript
const unityPath = "/path/to/VitaCoreApplication02.app"; // macOS
// or
const unityPath = "C:\\path\\to\\VitaCoreApplication02.exe"; // Windows
```

## 🔐 Authentication & Role-Based Access

### User Roles
- **Learner (user)** – Can complete scenarios, view feedback, take lessons
- **Instructor** – Can grade learner attempts, provide feedback, monitor progress

### Login Flow
1. Register with email, full name, password, and role
2. Password is hashed with bcryptjs (10 salt rounds)
3. Upon login, a JWT token is issued (7-day expiration)
4. Token is stored in localStorage and sent with all API requests
5. Protected routes verify token in `Authorization: Bearer <token>` header

### Protected Routes
All API routes (except `/api/auth/register` and `/api/auth/login`) require valid JWT token in the `Authorization` header.

## 📊 API Endpoints Reference

### Authentication
- `POST /api/auth/register` – Create new account
- `POST /api/auth/login` – Get JWT token
- `GET /api/auth/me` – Get current user info (protected)

### Learning
- `GET /api/levels` – Get all training levels
- `GET /api/scenarios` – Get scenarios for a level (protected)
- `GET /api/attempts` – Get learner's attempt history (protected)
- `POST /api/attempts` – Submit attempt/performance (protected)

### Instructor Features
- `GET /api/grades` – Get grades (protected)
- `POST /api/grades` – Create grade/feedback (protected)
- `GET /api/messages` – Get messages (protected)
- `POST /api/messages` – Send message (protected)

### Utilities
- `GET /api/search?q=CPR` – Search first-aid resources (protected)
- `GET /api/certificates` – Get learner certificates (protected)
- `GET /api/performance` – Get performance analytics (protected)
- `GET /api/dashboard` – Get dashboard data (protected)

## 📝 Environment Variables Explained

```env
# Database connection
DB_HOST           # MySQL server hostname (default: localhost)
DB_PORT           # MySQL port (default: 3306)
DB_USER           # MySQL username
DB_PASSWORD       # MySQL password
DB_NAME           # Database name (vitacore)

# Security
JWT_SECRET        # Secret key for signing JWT tokens (generate with: openssl rand -base64 32)

# Search Service
SEARCH_PROVIDER   # 'serpapi' (primary) or 'google' (fallback)
SERPAPI_KEY       # API key from https://serpapi.com
GOOGLE_SEARCH_API_KEY        # (Optional) Google Custom Search API key
GOOGLE_SEARCH_ENGINE_ID      # (Optional) Google Custom Search Engine ID

# Server
PORT              # Backend server port (default: 5001)
```

## 🐛 Troubleshooting

### CORS Errors in Console
**Issue:** Frontend can't reach backend API
```
Access to XMLHttpRequest blocked by CORS policy
```
**Solution:** Ensure backend is running on port 5001 and frontend on 5500/5501
- Update `allowedOrigins` in `backend/src/app.js` if using different ports

### "Missing SERPAPI_KEY" or Search 404 Errors
**Issue:** Learn Search fails with 500 error
**Solution:** 
1. Generate free SerpAPI key at https://serpapi.com
2. Add to `.env`: `SERPAPI_KEY=your_key_here`
3. Restart backend: `npm run dev`

### Database Connection Errors
**Issue:** "Cannot create connection" or "Unknown database"
**Solution:**
1. Verify MySQL is running: `mysql -u root -p`
2. Create database: `CREATE DATABASE vitacore;`
3. Check `.env` credentials match your MySQL setup
4. Ensure DB_HOST is correct (usually `localhost` or `127.0.0.1`)

### Electron Won't Launch
**Issue:** Electron window doesn't appear
**Solution:**
1. Ensure frontend server is running on port 5501
2. Check backend is running on port 5001
3. Run from terminal to see error messages: `npm run electron`
4. Update Unity path in `electron/main.js` if needed

### JWT Token Expired
**Issue:** Redirected to login page after 7 days
**Solution:** Normal behavior. Log in again to get fresh token.

## 📚 Resources & References

- **Express.js Docs** – https://expressjs.com
- **MySQL Documentation** – https://dev.mysql.com/doc
- **Electron Documentation** – https://www.electronjs.org/docs
- **JWT (jsonwebtoken)** – https://github.com/auth0/node-jsonwebtoken
- **SerpAPI** – https://serpapi.com/docs
- **bcryptjs** – https://github.com/dcodeIO/bcrypt.js

## 👥 Team & Contribution

**Project:** VitaCore Senior   
**Semester:** Spring 2026  
**Lead Developer:** Mira Mheish- Reine rahim

### Areas Covered
- Full-stack web development (Node.js, Express, MySQL)
- Desktop application development (Electron)
- Authentication & security (JWT, bcryptjs)
- API integration (SerpAPI)
- Database design & schema management
- UI/UX implementation
- Git version control

## 📝 Notes & Important Information

### Security Best Practices
- **Never** commit `.env` file to Git
- **Never** expose `JWT_SECRET` or API keys in code
- Always use HTTPS in production
- Rotate API keys periodically
- Validate all user inputs on backend

### Database Safety
- Regular MySQL backups recommended
- Use strong database passwords
- Connection pool limits set to 10 connections
- Cascading deletes configured for data integrity

### Development Tips
- Use `npm run dev` for auto-reload on backend changes
- Frontend requires browser refresh (or use Live Server)
- Check backend health: `curl http://localhost:5001/health`
- Monitor server logs for API errors
- Use browser DevTools for frontend debugging

## 📄 License & Usage

This project is created as an educational capstone. For questions or contributions, contact the development team.

---

**Last Updated:** May 9, 2026  
**Version:** 1.0.0
