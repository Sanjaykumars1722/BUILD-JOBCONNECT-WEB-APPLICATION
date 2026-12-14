# JobConnect – Job & Internship Portal

A complete, responsive full-stack web application for discovering verified jobs and internship opportunities, filtering roles in real time, reviewing role details, posting new openings, and submitting validated job applications via a Node.js & Express.js REST API.

**Project Repository:** [https://github.com/Sanjaykumars1722/BUILD-JOBCONNECT-WEB-APPLICATION](https://github.com/Sanjaykumars1722/BUILD-JOBCONNECT-WEB-APPLICATION)  
**Developer Profile:** [https://github.com/Sanjaykumars1722](https://github.com/Sanjaykumars1722)

---

## Project Overview

**JobConnect** demonstrates modern full-stack web development using semantic **HTML5**, responsive **CSS3**, modular **ES6+ JavaScript (Fetch API)**, and a **Node.js + Express.js** backend backed by JSON file persistence.

Unlike static templates, every job card, filter result, dashboard statistic, job submission, and candidate application flows dynamically between the client and the REST API with loading states, error handling, empty states, and duplicate-submission protection.

---

## Features

### Homepage (`index.html`)
- Sticky responsive navigation bar with JobConnect brand logo and mobile menu toggle
- Hero section with dual keyword + location search bar and quick-filter tags
- Live dashboard statistics fetched from `/api/stats`
- Dynamically rendered **Featured Jobs** and **Latest Internship Opportunities** sections
- Recruiter **"Post a Job"** modal accessible from every page
- Clean footer with navigation and category shortcuts

### Job Listings & Details (`jobs.html`)
- Dynamic job cards displaying company avatar, role title, company name, location, job type badge, experience level, skills, salary/stipend, and relative post date
- Real-time search by job title, company, or skill
- Multi-criteria filters: Location, Job Type (`Full-Time`, `Internship`, `Part-Time`, `Contract`), Experience Level (`Entry Level`, `Mid Level`, `Senior Level`), and Sort Order (`Latest Posted`, `Salary: High to Low`, `Oldest Posted`)
- URL query-parameter synchronization (`?search=...&type=...`)
- Interactive **Job Details Modal** with full description, key responsibilities, required skills, company info, compensation, and **Apply Now** trigger

### Application Form (`js/application.js`)
- Fields: Candidate Name, Email Address, Phone Number, Resume URL (`http://`/`https://`), and Cover Letter
- Client-side & server-side validation with inline field errors
- Duplicate-application prevention (`409 Conflict` if the same email applies twice to the same job)
- Confirmation view displaying a unique application reference ID

### About & Contact Pages (`about.html`, `contact.html`)
- Project introduction, objectives, implemented capabilities, and technology stack overview
- Validated Contact Form backed by `POST /api/contact` with ticket confirmation ID
- Interactive FAQ accordion

---

## Technologies Used

### Frontend
- **HTML5** (Semantic markup, accessible modal dialogs)
- **CSS3** (Custom properties, Flexbox, CSS Grid, responsive media queries)
- **JavaScript (ES6+)** (Fetch API, `async/await`, `AbortController`, modular IIFE controllers)
- **Font Awesome 6** & **Google Fonts** (`Plus Jakarta Sans`, `Inter`)

### Backend
- **Node.js** & **Express.js**
- **CORS** middleware
- **JSON file-based storage** (`backend/data/jobs.json`, `backend/data/applications.json`)

### Development Tools
- VS Code, Git, GitHub, Browser Developer Tools

---

## Project Folder Structure

```text
jobconnect/
├── frontend/
│   ├── index.html
│   ├── jobs.html
│   ├── about.html
│   ├── contact.html
│   ├── css/
│   │   ├── style.css
│   │   └── responsive.css
│   └── js/
│       ├── api.js
│       ├── main.js
│       ├── jobs.js
│       └── application.js
├── backend/
│   ├── server.js
│   ├── routes/
│   │   ├── jobs.js
│   │   └── applications.js
│   ├── data/
│   │   ├── jobs.json
│   │   └── applications.json
│   └── package.json
├── screenshots/
├── README.md
├── .gitignore
└── LICENSE
```

---

## Installation & Setup

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended) and `npm`

### 1. Clone the Repository
```bash
git clone https://github.com/Sanjaykumars1722/BUILD-JOBCONNECT-WEB-APPLICATION.git
cd BUILD-JOBCONNECT-WEB-APPLICATION
```

### 2. Install Backend Dependencies
```bash
cd backend
npm install
```

### 3. Start the Backend Server
```bash
npm start
```
The Express server starts at `http://localhost:5000` and serves both the `/api/*` endpoints and the `frontend/` static files.

### 4. Open the Frontend
- **Recommended:** Open `http://localhost:5000` directly in Chrome, Edge, or Firefox while `npm start` is running.
- **Alternative (Live Server):** Open `frontend/index.html` with VS Code Live Server (`http://127.0.0.1:5500/frontend/index.html`); `frontend/js/api.js` automatically targets `http://localhost:5000/api` with CORS enabled.

---

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/jobs` | Retrieve all jobs (supports `?search=`, `?location=`, `?type=`, `?experience=`, `?featured=true`, `?sort=latest\|oldest\|salary_desc`) |
| `GET` | `/api/jobs/:id` | Retrieve a single job listing by ID |
| `POST` | `/api/jobs` | Create a new job listing (with validation and duplicate check) |
| `GET` | `/api/applications` | Retrieve all applications (supports `?jobId=`) |
| `POST` | `/api/applications` | Submit a job application (validates fields and prevents duplicate applications per job/email) |
| `GET` | `/api/stats` | Retrieve live portal statistics (`totalJobs`, `fullTimeJobs`, `internships`, `remoteJobs`, `companiesCount`, `totalApplications`) |
| `POST` | `/api/contact` | Validate and acknowledge a contact form message |
| `GET` | `/api/health` | API service health check |

---

## Screenshots

Store captured desktop and mobile screenshots in the `screenshots/` folder (e.g., `homepage.png`, `jobs-listings.png`, `job-details-modal.png`, `application-form.png`, `mobile-view.png`).

---

## Future Improvements

- Migrate JSON storage to PostgreSQL or MongoDB for multi-user production scale
- Add recruiter authentication (JWT) to manage, edit, and close posted listings
- Add candidate accounts with saved jobs and application status tracking
- Support file upload (PDF resume parsing) alongside Resume URLs

---

## License

This project is licensed under the [MIT License](LICENSE).
