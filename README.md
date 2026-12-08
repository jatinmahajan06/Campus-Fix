# CampusFix — AI-Powered Smart Campus Issue Reporting, Prioritisation and Resolution Platform

**Tagline:** *A Smarter Campus Starts Here.*  
**Target Institution:** Nutan Maharashtra Institute of Engineering and Technology (NMIET)  
**Selected Hackathon Vertical:** Campus Environment

---

## 1. Problem Statement

Educational institutions experience recurring infrastructure and facility maintenance issues across academic buildings, laboratories, libraries, and common areas—including electrical faults, water leakage, damaged furniture, computer laboratory workstation failures, internet outages, and sanitation concerns. Relying on verbal reporting, paper logs, and informal chat groups leads to delayed response times, duplicate complaints, inconsistent prioritisation, and zero visibility for students or administrators.

---

## 2. Proposed Solution

**CampusFix** is an institutional web application tailored for **NMIET** that centralises issue reporting, automates initial triage using server-side Google Gemini AI (with a deterministic rule-based fallback), detects potential duplicate unresolved issues, supports QR-based wing/facility reporting, and gives administrators a role-restricted operations console and analytics dashboard backed by Cloud Firestore.

---

## 3. Core Features

### Student Portal
- **Account Registration & Authentication:** Email/password and Google Sign-In via Firebase Authentication, provisioned strictly with `student` permissions.
- **Personalised Student Dashboard:** Real-time KPI summary (Total, Pending, In Progress, Resolved) and recent complaint history computed directly from Firestore.
- **Hierarchical NMIET Location Selection:** Authoritative 3-step location flow (`Wing` → `Location Type` → `Configured Location`) covering **A Wing**, **B Wing**, and **C Wing** (supporting Computer Laboratories across all three wings and **Library** strictly under **C Wing**).
- **QR-Based Pre-Filled Reporting:** Supports location-specific query links (`/student/report?locationId=...&wing=...&type=...`) validated against the Firestore location catalog.
- **Duplicate Complaint Detection:** Checks non-PII `issueSignals` for similar unresolved complaints in the same wing/location/category and displays a non-blocking warning before submission.
- **Optional Evidence Photograph Upload:** Client- and rule-validated JPG/PNG/WEBP uploads (max 5 MB) via Firebase Storage.
- **AI Classification Preview & Transparent Tracking:** Real-time 4-stage status pipeline (`Pending` → `Under Review` → `In Progress` → `Resolved`) and immutable audit timeline.

### Administrator Console
- **Operations Dashboard:** Real-time database counts for Total, Critical, Pending, and Resolved complaints, Wing-wise breakdowns (A, B, C Wings), Computer Laboratory & C Wing Library counts, and category/priority/department distributions.
- **Complaint Management Console:** Search and multi-criteria filtering (Wing, Location, Category, Priority, Status), inline Quick Triage drawer, department & staff assignment, AI override controls, resolution notes, after-repair photo uploads, and filtered CSV export.
- **Analytics & Insights:** Interactive Recharts visualizations for Wing-wise open vs. resolved issues, Category distribution, Priority breakdown, Department workload, Recurring Issue Hotspots, and Resolution-Time analysis (`createdAt` to `resolvedAt`).
- **Location Directory & QR Code Generator:** Configure active NMIET campus locations under verified wings and generate printable SVG QR posters per facility.

---

## 4. Technology Stack

- **Frontend:** React 18, Vite, JavaScript, Tailwind CSS, React Router v6
- **Charts & Icons:** Recharts, Lucide React
- **QR Generation:** `qrcode.react`
- **Backend & Storage:** Firebase Authentication, Cloud Firestore, Firebase Storage
- **AI Engine:** Google Gemini API (`@google/genai` SDK, Interactions API with structured JSON schema) via Vercel Serverless Function (`/api/classify`) + rule-based fallback
- **Deployment & SCM:** Vercel, Git & GitHub (`main` branch)

---

## 5. Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                        React + Vite SPA (Frontend)                      │
│  Landing · Auth · Student Portal · Admin Console · Analytics · Settings │
└───────────────┬───────────────────────────────────┬─────────────────────┘
                │ Firebase Modular SDK              │ POST /api/classify
                │ (Auth, Firestore, Storage)        │ (Bearer Firebase ID Token)
                ▼                                   ▼
┌───────────────────────────────┐     ┌───────────────────────────────────┐
│     Firebase Platform         │     │  Vercel Serverless Function       │
│  - Firebase Auth (UID/JWT)    │     │  /api/classify.js                 │
│  - Cloud Firestore + Rules    │     │  - Validates input & NMIET wing   │
│  - Firebase Storage + Rules   │     │  - Verifies Firebase ID token     │
└───────────────────────────────┘     │  - Calls Gemini Interactions API  │
                                      │  - Structured JSON schema check   │
                                      │  - Deterministic Rule Fallback    │
                                      └───────────────────────────────────┘
```

### Static NMIET Visual Assets Policy
Supplied institutional photographs (`public/images/nmiet-main-building.webp`, `public/images/nmiet-a-wing.webp`, `public/images/nmiet-official-banner.webp`) are used **strictly for frontend UI presentation** and are never sent to AI models, database records, image recognition, or QR logic.

---

## 6. AI Implementation

When a complaint is submitted (or previewed), the client posts `{ title, description, wing, locationType, locationName }` to `/api/classify`:
1. **Server-Side Execution:** Reads `GEMINI_API_KEY` solely from server environment variables (`process.env.GEMINI_API_KEY`)—never exposed in the Vite client bundle.
2. **Structured JSON Output:** Invokes `client.interactions.create` using `gemini-4-hydrogen` (with automatic retry on `gemini-3.5-flash-lite`) and `response_format` JSON Schema covering the 9 supported categories, 4 priority/severity levels, maintenance department, concise technical summary, recommended action, and confidence score.
3. **Authoritative Location Preservation:** Prompt instructions and post-validation keep the student's selected Wing and Location authoritative without inventing room numbers, lab names, or floor counts.
4. **Validation & Fallback:** Invalid JSON, API errors, rate limits, or missing keys seamlessly fall back to `classifyComplaintRuleBased` in `src/services/classifierFallback.js`.
5. **Human Oversight:** AI never closes complaints automatically; administrators can override category, priority, severity, and department at any time.

---

## 7. Database Structure (Cloud Firestore)

- **`users/{uid}`**: `uid`, `name`, `email`, `role` (`"student"` | `"admin"`), `department`, `createdAt`, `updatedAt`
- **`locations/{locationId}`**: `locationId`, `campusId` (`"nmiet"`), `wing`, `locationType`, `locationName`, `isActive`, `createdAt`, `updatedAt`
- **`complaints/{complaintId}`**: `complaintId`, `ticketCode`, `userId`, `userName`, `userEmail`, `campusId`, `title`, `description`, `category`, `priority`, `severity`, `department`, `wing`, `locationId`, `locationName`, `locationType`, `imageUrl`, `resolutionImageUrl`, `status`, `assignedTo`, `resolutionNote`, `aiAnalysis`, `isDemo`, `createdAt`, `updatedAt`, `resolvedAt`
- **`statusHistory/{historyId}`**: `complaintId`, `complaintOwnerId`, `status`, `updatedBy`, `updatedByName`, `updatedByRole`, `note`, `timestamp` (append-only audit log)
- **`issueSignals/{signalId}`**: Non-PII duplicate-detection index (`complaintId`, `campusId`, `wing`, `locationId`, `locationType`, `category`, `keywords`, `status`, `createdAt`) containing zero student PII.

---

## 8. Security Approach

- **Firestore Security Rules (`firestore.rules`):**
  - Default-deny catch-all at root (`allow read, write: if false`).
  - Students can only create `users/{uid}` with `role == "student"` and cannot self-elevate to `"admin"`.
  - Students can read/create only their own `complaints` (must start as `Pending`, `assignedTo == null`, `isDemo == false`) and cannot view other students' private complaints or alter status/priority.
  - Only `admin` accounts (verified via persisted `users/{uid}.role == "admin"`) can list all complaints, assign departments, update statuses, manage locations, and update `issueSignals`.
  - `statusHistory` is strictly append-only (`update, delete: if false`).
- **Firebase Storage Rules (`storage.rules`):** Restricts image uploads to `image/jpeg`, `image/png`, `image/webp` at `<= 5 MB` under UID-scoped paths.
- **Server-Side AI Endpoint:** `GEMINI_API_KEY` stays strictly server-side and verifies Firebase Auth ID tokens when configured.

---

## 9. Installation Instructions

1. Clone the repository:
   ```bash
   git clone <your-public-repo-url>
   cd campus-fix
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy environment template and populate credentials:
   ```bash
   cp .env.example .env.local
   ```
4. Place the three verified NMIET WebP images inside `public/images/`:
   - `public/images/nmiet-main-building.webp`
   - `public/images/nmiet-a-wing.webp`
   - `public/images/nmiet-official-banner.webp`
5. Deploy Firestore & Storage rules to your Firebase project:
   ```bash
   npx -y firebase-tools@latest deploy --only firestore:rules,firestore:indexes,storage
   ```
6. Run locally:
   ```bash
   npm run dev
   ```

---

## 10. Environment Variables

Configure these in `.env.local` (locally) and in **Vercel → Project Settings → Environment Variables**:

| Variable | Scope | Description |
|---|---|---|
| `VITE_FIREBASE_API_KEY` | Client | Firebase Web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Client | Firebase Auth domain (`<project-id>.firebaseapp.com`) |
| `VITE_FIREBASE_PROJECT_ID` | Client | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Client | Firebase Storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Client | Firebase sender ID |
| `VITE_FIREBASE_APP_ID` | Client | Firebase Web App ID |
| `GEMINI_API_KEY` | Server-only | Google Gemini API key (never prefix with `VITE_`) |
| `GEMINI_MODEL` | Server-only | Optional model override (default: `gemini-4-hydrogen`) |

---

## 11. Deployment Instructions (Vercel)

1. Push the single `main` branch to a public GitHub repository.
2. Import the repository in Vercel (Framework Preset: **Vite**).
3. Add all environment variables listed above in Vercel Project Settings.
4. Ensure `vercel.json` is present so `/api/*` routes map to serverless functions and SPA routes rewrite to `/index.html`.
5. Deploy and verify the production URL.
6. Add the deployed Vercel domain (without `https://`) under **Firebase Console → Authentication → Settings → Authorized Domains**.
7. Provision an institutional administrator account by creating the user in Firebase Auth and setting `role: "admin"` on `users/{uid}` in Firestore Console.

---

## 12. Testing Approach

- Automated unit & API verification via Node's built-in test runner (`node --test tests/campusfix.test.mjs`):
  - Validates NMIET wing/facility hierarchy (Computer Laboratories across A/B/C Wings; Library restricted to C Wing).
  - Validates QR parameter resolution and invalid QR rejection.
  - Validates deterministic fallback classification and schema validator resilience.
  - Exercises `/api/classify` handler validation, error handling, and fallback responses.
- Production bundle verification via `npm run build`.
- End-to-end manual & browser QA against live Firebase + Vercel deployment covering student registration, login, role-restricted routes, complaint creation, AI classification, admin triage/override, status timeline updates, CSV export, and mobile responsiveness.

---

## 13. Assumptions, Limitations & Future Improvements

### Assumptions
- Institutional administrator privileges (`role: "admin"`) are provisioned directly in Cloud Firestore Console or via Admin SDK rather than self-registration.
- Baseline NMIET campus structure uses verified A, B, and C Wing facility groupings without invented room numbers or floor counts.

### Limitations
- Duplicate complaint detection relies on keyword overlap and location metadata (`issueSignals`) rather than vector semantic embeddings.
- Email/push notifications beyond in-app status tracking and password resets are not configured in this release.

### Future Improvements
- Embedding-based semantic duplicate similarity (`gemini-embedding-001`) within the server triage pipeline.
- Automated email/SMS alerts to maintenance supervisors on `Critical` severity escalations.
- Admin-managed verified room/lab sub-directory imported directly from NMIET facility records.
