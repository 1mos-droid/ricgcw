# 🏛️ RICGCW Church Management System (v2.2)

A bespoke, high-performance digital headquarters for the **Redeemed Christian Church of God, Word Assembly (RICGCW)**. This platform combines elite administrative governance with real-time departmental automation.

---

## ✨ Primary Enhancements

### 🎨 Authentic Church Branding
*   **Logo-Driven UI:** The application’s color palette is precision-matched to the official RICGCW logo—featuring **Metallic Gold**, **Globe Blue**, and **Deep Space** black.
*   **Executive Typography:** Utilizing **Playfair Display** (Serif) for authoritative headings and high-contrast weights for 100% legibility across all devices.
*   **Refined Design:** Premium glassmorphism effects blended with high-opacity surfaces to ensure a professional, non-distracting user experience.

### 🤖 Registry Automation ("Self-Healing" Data)
*   **Age-Based Categorization:** Members are automatically assigned to departments based on their birthday.
    *   **< 13 Years:** Automatically moved to the **Children's Court**.
    *   **13 - 35 Years:** Automatically moved to the **Youth Ministry**.
*   **Silent Background Sync:** The system automatically scans and "ages up" members whenever an admin views the dashboard.
*   **Manual Override:** Full database synchronization tools available in the Developer panel.

### 🛡️ Administrative Governance (Dev Tools)
*   **Maintenance Mode:** Lock the entire platform for non-admin users with a single toggle. Perfect for database maintenance or critical updates.
*   **Identity Mimicry:** Admins can "mimic" any member or branch leader to troubleshoot specific views or verify permissions exactly as the end-user sees them.
*   **System Health:** Real-time monitoring of active roles, identities, and environment status.

---

## 📊 Core Modules

| Module | Features |
| :--- | :--- |
| **Intelligent Dashboard** | Real-time membership growth, financial trajectories, and automated birthday detection. |
| **Treasury (Finance)** | Detailed ledger with **date-flexible entries** (backdating/future dating) and professional PDF/Excel exporting. |
| **Children's Court** | A dedicated, secure environment for managing our youngest members (formerly Children's Department). |
| **Youth Ministry** | Specialized workspace for departmental records and engagement tracking. |
| **Command Center** | "Quick Switch" between Sanctuary, Youth, and Children's Court environments with enforced data partitioning. |
| **Legal & Privacy** | Comprehensive Terms of Service and Privacy Policy compliant with Ghana Data Protection Act 2012. |
| **Cookie & Consent** | Transparent user consent dialog with persistent session privacy preferences. |

---

## 🛠️ Technology Stack

*   **Frontend:** React 19 + Vite (Turbo-charged performance)
*   **Design:** Material UI (MUI) + Framer Motion (Fluid animations)
*   **Backend:** Firebase Authentication & Cloud Firestore (Real-time DB)
*   **Utilities:** Recharts (Analytics), jsPDF (Reports), date-fns (Age Logic)

---

## 🎬 Demo Videos

Recorded with [Showrun](https://github.com/1mos-droid/showrun). Everyone shown is made up, and so are the figures. Click a preview to open the full video.

### Sign in and look around
Sign in, see the week at a glance on the dashboard, then find a member and open their profile.

[![Signing in, the dashboard and a member's profile](demos/tour.webp)](demos/tour.mp4)

### Take attendance
Pick a branch, tap the people in the room and save. Past services stay on record.

[![Marking members present and saving attendance](demos/attendance.webp)](demos/attendance.mp4)

### Check in on a phone
Members scan the code at the door and check themselves in.

[![A member checking in on a phone](demos/check-in.webp)](demos/check-in.mp4)

### Record an offering
Record money in or out, then find the entry in the ledger. Deposits need two signatures.

[![Recording an offering and finding it in the ledger](demos/finance.webp)](demos/finance.mp4)

### Year in review
The year's income, highest attendance and most regular members in each branch, played as a story.

[![Playing the year in review](demos/year-in-review.webp)](demos/year-in-review.mp4)

---

## 📸 Screenshots

The same made-up church as in the videos.

### Dashboard
![Dashboard with last Sunday's numbers, giving, attendance trend and upcoming events](screenshots/dashboard.webp)

### Member profile
![A member's profile with their check-in code and attendance history](screenshots/member-profile.webp)

### Attendance
![Marking members present for a service at one branch](screenshots/attendance.webp)

### Finance
![Income, expenses and a deposit waiting for its second signature](screenshots/finance.webp)

### Year in review
![The year's totals and the people who came most often in each branch](screenshots/year-in-review.webp)

### Self check-in on a phone
<img src="screenshots/phone-check-in.webp" alt="Finding your name on the self check-in page" width="320">

---

## 🚀 Deployment & Setup

### 1. Requirements
*   Node.js v18+
*   Firebase Project (Firestore enabled)
*   Appwrite Project

### 2. Quick Install
```bash
git clone <repository_url>
cd ricgcw
npm install --legacy-peer-deps
npm run dev
```

### 3. Environment Config (`.env`)
Ensure your `.env` contains:
*   `VITE_APPWRITE_PROJECT_ID`
*   `VITE_FIREBASE_API_KEY`
*   (See `.env.example` for the full list of required keys)

---

## 📜 Permissions Overview

*   **Developer:** Master system access. Only role capable of accessing **Master Control** tools and bypassing **Maintenance Mode**.
*   **Admin:** Comprehensive governance, including registry automation, member management, and global reports. Restricted from technical developer tools.
*   **Branch Admin:** Manage branch-specific members, finances, and attendance.
*   **Minister:** Read-only access to relevant departmental insights.

---

## 📱 Progressive Web App (PWA)
This application is fully optimized for mobile installation. Open the portal in your browser and select **"Add to Home Screen"** for a native, full-screen experience.

---

**© 2026 Rhema Inner Court Gospel Church - IT Administration Team**
