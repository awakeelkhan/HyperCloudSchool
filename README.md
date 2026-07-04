# Al-Rayan ERP — School Management System

> **World-class school management software built for Al-Rayan Education System & Research Center, Buner.**
> Empowering administrators, teachers, students, and parents with a fast, offline-first desktop experience.

---

## 🎯 Vision

Build the most sophisticated, yet simple-to-use School ERP in the region — inspired by the world's best educational software — tailored specifically for Al-Rayan's culture, language, and operational needs.

> *"Education is the most powerful weapon which you can use to change the world."* — Nelson Mandela

---

## 🌐 World-Class School Software — Competitive Analysis

Before building, we studied what makes the world's best school software exceptional:

| Software | Strength | Inspiration Taken |
|---|---|---|
| **PowerSchool** (USA) | Industry-standard, comprehensive, used by 50M+ students | Role-based dashboards, unified data model |
| **Alma** (USA) | Beautiful modern UI, fast UX, clean navigation | Card-based design, sidebar navigation, color system |
| **Veracross** (USA) | Premium data integration, single-record architecture | Unified student record, parent portal concept |
| **Classter** (EU) | Modern SaaS, excellent UX, multi-school | Modular architecture, white-labeling approach |
| **ManageBac** (IB) | Clean interface, curriculum-focused, strong reports | Report cards, learning outcomes tracking |
| **DreamClass** | Simple, elegant for smaller institutions | Simplicity-first, no bloat |
| **Blackbaud** | Non-profit/private school focus, financial depth | Scholarship & bursary management |
| **FACTS** | Strong financial management, parent portal | Fee structure flexibility |
| **Schoology** | LMS-focused, assignment management | Assignment + submission workflow |

### What Makes Them World-Class
1. ⚡ **Instant performance** — sub-200ms response times
2. 🎨 **Purposeful design** — Apple-grade attention to UX detail
3. 📴 **Offline capability** — works without internet
4. 🔐 **Role-based access** — admins, teachers, parents see different views
5. 📊 **Data visualization** — charts, trends, heatmaps at a glance
6. 🤖 **Automation** — less manual work, smart defaults
7. 📱 **Mobile-ready** — accessible from any device

---

## 🏗 Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                   Al-Rayan ERP Desktop                   │
│                  (Electron + React)                      │
│                                                         │
│  ┌─────────────┐   ┌──────────────┐   ┌─────────────┐  │
│  │   Main      │   │   Renderer   │   │  Preload    │  │
│  │  Process    │   │  (React UI)  │   │  (Bridge)   │  │
│  │             │◄──│              │◄──│             │  │
│  │ ┌─────────┐ │   │  ┌────────┐ │   └─────────────┘  │
│  │ │ SQLite  │ │   │  │ Redux/ │ │                     │
│  │ │  (WAL)  │ │   │  │  State │ │                     │
│  │ └─────────┘ │   │  └────────┘ │                     │
│  │ ┌─────────┐ │   │  ┌────────┐ │                     │
│  │ │  Sync   │ │   │  │  Pages │ │                     │
│  │ │ Engine  │ │   │  │ & Comp │ │                     │
│  │ └─────────┘ │   │  └────────┘ │                     │
│  └─────────────┘   └──────────────┘                     │
└──────────────────────────┬──────────────────────────────┘
                           │
             ┌─────────────▼─────────────┐
             │   Optional Remote Server   │
             │   (PostgreSQL / Cloud)     │
             │   Sync when online         │
             └───────────────────────────┘
```

### Database Strategy
- **Local SQLite** (default) — Works 100% offline, installed per machine
- **Remote Server** (optional) — PostgreSQL on school's own server or cloud
- **Sync Engine** — Auto-syncs when connected, conflict resolution built-in
- **Switch anytime** — Settings panel to connect/disconnect from remote DB

---

## 🚀 Feature Roadmap

### ✅ Phase 0 — Foundation (Current: v0.1.0)
- [x] Electron app scaffold (electron-vite + React + TypeScript)
- [x] TailwindCSS design system with school branding
- [x] SQLite local database (WAL mode, offline-first)
- [x] World-class Login screen
- [x] Admin Dashboard with live stats
- [x] Custom titlebar + window controls
- [x] DB Settings panel (local ↔ remote switch)
- [x] Auto-seeded admin user

### 🔄 Phase 1 — Core Operations (v0.2 – v0.5)
- [ ] **Student Management** — Admission, profiles, guardian info, transfer
- [ ] **Class & Section** — Create, assign, manage academic structure
- [ ] **Attendance System** — Daily, by class, manual + QR code support
- [ ] **Fee Management** — Structure, challan generation, collection, receipts
- [ ] **Staff Directory** — Employee records, roles, subjects

### 📚 Phase 2 — Academics (v0.6 – v1.0)
- [ ] **Timetable Builder** — Drag-and-drop period scheduling
- [ ] **Homework Tracker** — Assign, submit, grade
- [ ] **Exam Module** — Paper setup, marks entry, result processing
- [ ] **Report Cards** — Auto-generated PDF, subject-wise results
- [ ] **Syllabus Tracker** — Coverage progress per teacher

### 💼 Phase 3 — Operations (v1.1 – v1.5)
- [ ] **HR & Payroll** — Salary slips, leave management, appraisals
- [ ] **Library Management** — Book catalog, issue/return, fines
- [ ] **Hostel Management** — Room allocation, hostel fees, attendance
- [ ] **Transport Routes** — Bus routes, student assignments
- [ ] **Inventory** — School assets, lab equipment tracking

### 📱 Phase 4 — Communication & Portals (v1.6 – v2.0)
- [ ] **SMS/WhatsApp Notifications** — Attendance alerts, fee reminders
- [ ] **Parent Portal** — Web/mobile access to child's progress
- [ ] **Student Portal** — Homework, results, timetable access
- [ ] **Notice Board** — Announcements, events calendar
- [ ] **Email Integration** — Automated reports to parents

### 🤖 Phase 5 — AI & Analytics (v2.0+)
- [ ] **AI School Assistant** — Natural language queries ("Show me low-attendance students")
- [ ] **Predictive Analytics** — At-risk student detection
- [ ] **Auto Lesson Planning** — AI-generated lesson plans from syllabus
- [ ] **Quiz Generator** — AI-generated quizzes from topics
- [ ] **Executive Dashboard** — KPIs, trends, forecasts
- [ ] **Multi-School Support** — Central dashboard for chain schools
- [ ] **Cloud Sync** — Full cloud deployment option
- [ ] **Mobile Apps** — iOS/Android companion apps

---

## 🛠 Technology Stack

```
Layer            Technology
─────────────────────────────────────────────────────
Desktop Shell    Electron 29+
Build Tool       electron-vite + Vite 5
Frontend         React 18 + TypeScript 5
Styling          TailwindCSS 3 + Custom Design Tokens
Animations       Framer Motion 11
Icons            Lucide React
Local DB         better-sqlite3 (WAL mode)
Settings         electron-store
State            React useState + Context (Phase 1: Zustand)
Remote DB        PostgreSQL (optional, Phase 2+)
ORM              (Phase 2+) Drizzle ORM
Auth             JWT + bcrypt (Phase 1)
Reports/PDF      (Phase 1) jsPDF + html2canvas
Charts           (Phase 2) Recharts
AI               (Phase 5) OpenAI API / Amazon Bedrock
Packaging        electron-builder (NSIS for Windows)
```

---

## 📁 Project Structure

```
al-rayan-erp/
├── README.md
├── package.json
├── electron-vite.config.ts
├── tsconfig.json
├── tailwind.config.js
├── resources/
│   ├── icon.ico             # Windows installer icon
│   └── icon.png             # App icon
├── src/
│   ├── main/                # Electron main process
│   │   ├── index.ts         # App entry, IPC handlers
│   │   └── db.ts            # SQLite init, schema, seed
│   ├── preload/
│   │   └── index.ts         # contextBridge API exposure
│   └── renderer/
│       ├── index.html
│       └── src/
│           ├── App.tsx      # Root component + routing
│           ├── main.tsx     # React DOM mount
│           ├── index.css    # Global styles + Tailwind
│           ├── env.d.ts     # Window API type declarations
│           └── pages/
│               ├── Login.tsx
│               └── Dashboard.tsx
```

---

## ⚡ Getting Started

### Prerequisites
- Node.js 18+ (LTS recommended)
- npm 9+ or pnpm 8+
- Windows 10/11 (primary target)

### Installation

```bash
# Clone the repository
git clone https://github.com/al-rayan/erp.git
cd al-rayan-erp

# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for Windows
npm run build:win
```

### Default Credentials
```
Username: admin
Password: admin123
```
> ⚠️ Change these immediately after first login in production.

---

## 🗄 Database Configuration

### Local SQLite (Default)
No configuration needed. Database is automatically created at:
```
Windows: %APPDATA%\Al-Rayan ERP\database\alrayan.db
```

### Remote Server (Optional)
1. Open the app → Click **DB Settings** on the login screen
2. Enter your server details:
   - Host: `192.168.1.100` (your server IP)
   - Port: `5432`
   - Database: `alrayan_erp`
   - Username / Password
3. Click **Test Connection** → **Save**

The app will sync data between local SQLite and the remote server automatically.

---

## 🎨 Design System

### Color Palette
```
Primary Blue    #1B4F72   — Trust, authority, academic
Forest Green    #145A32   — Growth, nature, Islamic heritage  
Gold Accent     #D4AC0D   — Excellence, achievement
Background      #F7F9FC   — Clean, light, professional
Surface White   #FFFFFF   — Cards, panels
Text Primary    #1A2332   — Main content
Text Muted      #6B7A8D   — Secondary info
```

### Typography
- System font stack: `-apple-system, BlinkMacSystemFont, 'Segoe UI'`
- Headings: Bold, tight tracking
- Body: Regular, comfortable line-height

---

## 📜 License

Proprietary — Al-Rayan Education System & Research Center, Buner, KPK, Pakistan.

---

*Built with ❤️ for Al-Rayan Education — Empowering minds, shaping futures.*
