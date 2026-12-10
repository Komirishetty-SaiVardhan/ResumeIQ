# ResumeIQ

**Live Deployment:** [https://resumeiq-1-drvl.onrender.com/](https://resumeiq-1-drvl.onrender.com/)

ResumeIQ is a production-ready full-stack SaaS platform for resume evaluation, transparent ATS compatibility scoring, NLP-powered job description matching, prioritized skill-gap roadmaps, multi-template resume building with PDF export, and role-protected admin diagnostics.

---

## Project Overview

ResumeIQ evaluates uploaded PDF and DOCX resumes using a transparent 100-point engineering rubric, Python NLP processing (with automatic Node.js fallback), and optional Google Gemini AI hybrid contextual evaluation. Normal users receive a clean workspace focused on resume quality, skills analysis, job alignment, and history comparison, while administrators gain access to a separate backend-authorized diagnostics and user-management dashboard.

---

## Key Features

- **Landing Page (`/`):** Responsive commercial landing page with sample dashboard preview, capabilities, workflow, pricing, illustrative testimonials, and FAQ accordion.
- **Role-Based Authentication & Security:** JWT authentication, `bcryptjs` password hashing, Zod request validation, Helmet headers, Express rate limiting, and server-side RBAC (`"user"` | `"admin"`).
- **Clean User Dashboard (`/dashboard`):** Metrics for uploaded resumes, average/best ATS scores, job matches run, quick resume upload, skills snapshot, latest job alignment, and recent reports.
- **AI Resume Analyzer (`/analyzer`, `/analyses/:id`):**
  - In-memory PDF and DOCX text extraction (`multer` memory storage; raw binaries never touch disk).
  - 6-category 100-point rubric with Recharts bar & radar visualizations, detected/missing skills, score deductions, bullet improvements, and downloadable diagnostic reports.
- **AI Resume Builder (`/builder`):**
  - 5 templates (*Tech Classic*, *Modern Two-Column*, *Executive Serif*, *Strict ATS Plain*, *Campus & Fresher*) with live preview, mobile/tablet Editor ↔ Preview switcher, draft persistence, extra-details synthesis, and crisp print/PDF export.
- **Job Description Matcher (`/job-matcher`) & Skill Gap Roadmap (`/skill-gap`):**
  - TF-IDF cosine similarity + weighted skill/domain/project scoring, plus prioritized study topics and project recommendations.
- **History & Score Comparison (`/history`):**
  - Side-by-side comparison of any two analyses with category score deltas and downloadable reports.
- **Admin Dashboard (`/admin`):**
  - Protected by `protect` + `requireAdmin` middleware (`GET /api/admin/diagnostics`, `PATCH /api/admin/users/:id/role`).
  - Live NLP/AI engine monitoring (`PDF/DOCX Extraction`, `spaCy`, `NLTK`, `Scikit-learn TF-IDF`, `Cosine Similarity`, `Sentence Transformers`, `Gemini API`), platform usage analytics chart, and responsive user role management.
- **Responsive Design (`320px` – `1920px+`):**
  - Mobile drawer (`< 768px`), collapsible tablet/desktop sidebar (`768px+`), stacked mobile cards / desktop tables, touch-friendly targets, and dark/light theme support.

---

## Screenshots

### Home / Landing Page
![ResumeIQ Home Page](./screenshots/home.png)

### User Dashboard
![ResumeIQ User Dashboard](./screenshots/dashboard.png)

### Resume Analyzer
![ResumeIQ Resume Analyzer](./screenshots/resume-analyzer.png)

### AI Resume Builder
![ResumeIQ AI Resume Builder](./screenshots/resume-builder.png)

### Job Matcher
![ResumeIQ Job Matcher](./screenshots/job-matcher.png)

### Skill Gap Roadmap
![ResumeIQ Skill Gap Roadmap](./screenshots/skill-gap-roadmap.png)

### History & Compare
![ResumeIQ History and Compare](./screenshots/history-compare.png)

### Admin Dashboard
![ResumeIQ Admin System Diagnostics](./screenshots/admin-dashboard.png)

### Mobile Responsive View
![ResumeIQ Mobile Responsive View](./screenshots/mobile-view.png)

---

## Technologies Used

- **Frontend (`client/`):** React 18, Vite 6, Tailwind CSS 3, React Router v7, Recharts, Lucide React, Axios
- **Backend (`server/`):** Node.js 20+, Express 4, MongoDB & Mongoose 8, JWT (`jsonwebtoken`), `bcryptjs`, Zod, Helmet, CORS, `express-rate-limit`
- **Document Processing:** `multer` (in-memory), `pdf-parse` v2, `mammoth`
- **NLP Pipeline (`server/nlp/`):** Python 3.10+, `spaCy` (`en_core_web_sm`), `NLTK`, `scikit-learn` (`TfidfVectorizer`, `cosine_similarity`), `sentence-transformers` (`all-MiniLM-L6-v2` / CPU PyTorch)
- **AI Integration:** Google Gemini REST API (`x-goog-api-key` header transport, `thinkingConfig` optimization, structured JSON repair, deterministic rule-based fallback)
- **Testing:** Vitest + Supertest

---

## Architecture

```text
ResumeIQ/
├── client/                     # React + Vite + Tailwind CSS SPA
│   ├── src/
│   │   ├── components/         # AppShell (responsive collapsible sidebar), ScoreCharts, ResumeUploadCard, Builder preview
│   │   ├── context/            # AuthContext, ThemeContext, ToastContext
│   │   ├── pages/              # Dashboard, Analyzer, AnalysisDetail, Builder, JobMatcher, SkillGap, History, Profile, AdminDashboard
│   │   └── services/api.js     # Axios client configured with VITE_API_URL
│   └── vercel.json             # Vercel SPA rewrite configuration
├── server/                     # Express REST API
│   ├── config/                 # env.js (Gemini config, secret redaction), db.js (Atlas SRV DNS + reconnect), scoringConfig, skillsCatalog
│   ├── controllers/            # auth, resume, analysis, builder, admin controllers
│   ├── middleware/             # JWT protect, requireAdmin RBAC, dbReady 503 guard, upload, rateLimiter, errorHandler
│   ├── models/                 # Mongoose schemas: User, Resume, Analysis, ResumeDraft
│   ├── nlp/                    # Persistent Python worker (nlp_pipeline.py) + local NLTK data
│   ├── routes/                 # /api/health, /api/auth, /api/resumes, /api/analyses, /api/builder, /api/admin
│   ├── services/               # Gemini hybrid AI, rule-based rubric, Python NLP bridge, job matching, bullet/draft synthesis
│   └── tests/                  # Vitest + Supertest suite (37 tests)
├── .env.example                # Root environment variable template
├── .gitignore                  # Excludes .env, node_modules, dist, uploads, logs, Python caches
├── package.json                # Root orchestration scripts
├── render.yaml                 # Render Blueprint (API Web Service + Static Frontend)
└── screenshots/                # Desktop & mobile application screenshots
```

---

## Installation Instructions

### Prerequisites
- **Node.js 20+** and **npm**
- **MongoDB Atlas** cluster (or local MongoDB Community Server)
- **Python 3.10+** *(optional — enables spaCy, NLTK, Scikit-learn, and Sentence Transformers; Node.js TF-IDF fallback runs automatically if omitted)*

### Install Dependencies

From the project root:
```bash
npm run install:all
```

Optional Python NLP setup:
```bash
pip install torch --index-url https://download.pytorch.org/whl/cpu
pip install -r server/nlp/requirements.txt
python -m spacy download en_core_web_sm
```

---

## Environment Variable Configuration

### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env` and fill in your values:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/resumeiq?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret_key_minimum_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3-flash-preview
MAX_FILE_SIZE_MB=5
```

### Frontend (`client/.env`, optional for separate hosting)
Copy `client/.env.example` to `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

> **Security:** Never commit `.env` files, `MONGO_URI`, `JWT_SECRET`, or `GEMINI_API_KEY` to Git. All Gemini API requests run exclusively from the backend using `x-goog-api-key` headers.

---

## Local Development Instructions

Start backend and frontend in separate terminals:
```bash
npm run dev:server
npm run dev:client
```
Open `http://localhost:5173`.

### Enabling Admin Access (`/admin`)
All self-registered accounts default to `role: "user"`. To grant administrator access to an account, update its `role` field to `"admin"` in MongoDB (`resumeiq.users`) and refresh your session.

---

## Testing & Production Build

Run backend unit & integration tests:
```bash
npm test
```

Verify both server syntax check and frontend production bundle:
```bash
npm run build
```

---

## Deployment Instructions (Render)

You can deploy both services on Render using the included [render.yaml](render.yaml) Blueprint, or deploy `server/` on Render and `client/` on Vercel:

### Option A: Render Blueprint (`render.yaml`)
1. Push your repository to GitHub (confirm `server/.env` is ignored).
2. In **Render Dashboard → New → Blueprint**, connect your GitHub repository.
3. Render creates **`resumeiq-api`** (`rootDir: server`) and **`resumeiq-web`** (`rootDir: client`).
4. Set secret environment variables on **`resumeiq-api`**:
   - `MONGO_URI` (MongoDB Atlas URI with `/resumeiq?retryWrites=true&w=majority`)
   - `CLIENT_URL` (your deployed `https://resumeiq-web.onrender.com` URL; comma-separated for multiple origins)
   - `GEMINI_API_KEY` (optional)
5. Set environment variable on **`resumeiq-web`**:
   - `VITE_API_URL=https://<your-resumeiq-api>.onrender.com/api`
6. Ensure **MongoDB Atlas → Security → Network Access** allows your Render service egress IPs (or `0.0.0.0/0` for dynamic PaaS egress).

### Option B: Backend on Render + Frontend on Vercel
1. Deploy `server/` on Render (`npm install` / `npm start`, health check `/api/health`).
2. Import `client/` on Vercel (`npm run build`, output `dist`, [client/vercel.json](client/vercel.json) included for SPA routing) with `VITE_API_URL` pointing to your Render `/api` URL, and set `CLIENT_URL` on Render to your Vercel domain.
