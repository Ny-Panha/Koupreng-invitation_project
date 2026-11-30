<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/banners/hero-dark.svg">
  <img src="docs/assets/readme/banners/hero-light.svg" alt="Koupreng — Celebrate Tradition. Connect Digitally." width="100%">
</picture>

<div align="center">

[![CI Pipeline](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/workflows/ci.yml/badge.svg)](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/workflows/ci.yml)
[![CodeQL](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/workflows/codeql.yml/badge.svg)](https://github.com/KoeurngVireakk/Koupreng-invitation_project/actions/workflows/codeql.yml)
![Java](https://img.shields.io/badge/Java_25-ED8B00?style=flat&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot_4-6DB33F?style=flat&logo=spring&logoColor=white)
![React](https://img.shields.io/badge/React_19-087EA4?style=flat&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-38BDF8?style=flat&logo=tailwindcss&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL_8-4479A1?style=flat&logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat&logo=docker&logoColor=white)

**[🇰🇭 ភាសាខ្មែរ](README.kh.md)** · **[Features](#-features)** · **[Screenshots](#-product-showcase)** · **[Architecture](#️-system-architecture)** · **[Tech Stack](#-technology-stack)** · **[Setup](#-getting-started)**

</div>

---

## 🌺 About Koupreng · គូព្រេង

**Koupreng** (គូព្រេង) is a Cambodian digital invitation and event management platform that bridges the richness of Khmer tradition with the precision of modern technology. Designed for weddings, ceremonies, and significant life celebrations, Koupreng enables event hosts to create beautiful bilingual digital invitations, manage their guests with care, and deliver a seamless event experience from the first invitation to the final farewell.

### The Problem We Address

Traditional Cambodian celebrations are deeply ceremonial — but coordinating dozens of paper invitations, manually managing hundreds of guests, and gathering RSVPs through phone calls is time-consuming, error-prone, and disconnected from modern expectations. Koupreng digitalises this experience without stripping away the cultural soul that makes Cambodian celebrations unique.

### Who Is Koupreng For?

| Audience | Use Case |
|----------|----------|
| **Cambodian couples & families** | Create and share digital wedding invitations that honour Khmer tradition |
| **Event coordinators** | Manage guest lists, RSVPs, seating, and check-in from one platform |
| **Guests** | Receive beautifully crafted digital invitations and confirm attendance with ease |
| **Administrators** | Manage templates, subscriptions, and platform content |

### Cultural Relevance

Cambodia's vibrant celebration culture deserves a platform that speaks its language — literally and aesthetically. Koupreng is built bilingual-first (Khmer and English), features Khmer-inspired invitation templates with traditional Kbach ornamentation, and is designed to feel as ceremonial as the events it serves.

---

## ✨ Features

<details open>
<summary><strong>🎨 Invitation Experience</strong></summary>

| Feature | Status | Description |
|---------|--------|-------------|
| Digital Invitations | ✅ Implemented | Create and share beautifully designed digital invitations |
| Invitation Studio | ✅ Implemented | Full-featured editor with live preview and template selection |
| Khmer Floral Gold Template | ✅ Implemented | Premium traditional Khmer-aesthetic invitation template |
| Floral Template | ✅ Implemented | Botanical floral invitation design |
| Ivory & Minimal Templates | ✅ Implemented | Contemporary invitation styles |
| Template Categories | ✅ Implemented | Traditional, Modern, Minimalist, Luxury, Floral, Contemporary |
| Invitation Customization | ✅ Implemented | Personalize event details, media, and guest messaging |
| Event Information | ✅ Implemented | Ceremony location, date, time, and program details |
| Media Galleries | ✅ Implemented | Photo and video galleries on invitations |
| Shareable Invitations | ✅ Implemented | Share via link, QR code, or direct delivery |
| QR Code Sharing | ✅ Implemented | Unique QR codes per invitation |
| Guest Wishes Wall | ✅ Implemented | Public well-wishes from guests |

</details>

<details open>
<summary><strong>📋 Event Management</strong></summary>

| Feature | Status | Description |
|---------|--------|-------------|
| Wedding & Event Creation | ✅ Implemented | Multi-step guided event creation wizard |
| Guest Management | ✅ Implemented | Full guest CRUD with CSV import and categorization |
| RSVP Management | ✅ Implemented | Track RSVPs with response distribution analytics |
| Invitation Delivery | ✅ Implemented | Track and manage invitation delivery status |
| Digital Tickets | ✅ Implemented | Styled per-guest QR digital tickets |
| Seating Arrangements | ✅ Implemented | Table layout and seat assignment management |
| Guest Check-In | ✅ Implemented | QR code scanner for real-time event check-in |
| Attendance Tracking | ✅ Implemented | Live attendance monitoring dashboard |
| Attendance Analytics | ✅ Implemented | Charts, response distribution, and event reports |
| Budget Management | ✅ Implemented | Event budget planning with expense tracking |
| Gift Management | ✅ Implemented | Track received gifts and acknowledgements |
| Event Reports | ✅ Implemented | Comprehensive event summary reports |

</details>

<details open>
<summary><strong>🌐 Platform Experience</strong></summary>

| Feature | Status | Description |
|---------|--------|-------------|
| Khmer & English | ✅ Implemented | Full bilingual interface throughout |
| Light & Dark Mode | ✅ Implemented | Complete theme support |
| Responsive Design | ✅ Implemented | Optimized for phone, tablet, and desktop |
| User Profile Management | ✅ Implemented | Profile, preferences, and account settings |
| Notifications | ✅ Implemented | In-app and event notifications |
| Subscription Management | ✅ Implemented | Subscription tiers and plan management |
| Payment Experience | ✅ Implemented | Integrated payment for subscriptions |
| Telegram Integration | ✅ Implemented | Bilingual Telegram bot for event alerts and notifications |
| AI Event Assistant | ✅ Implemented | AI-powered suggestions and event guidance |
| Administrative Panel | ✅ Implemented | Platform management, templates, and content moderation |

</details>

---

## 📸 Product Showcase

> **Screenshot Note:** The following screenshots are genuine QA captures of the application rendered with synthetic demonstration data. No real customer or personal information is shown.

### 🎟️ Digital Invitation Tickets

The Koupreng Invitation Studio produces elegantly styled per-guest digital tickets with QR codes for event check-in.

<table>
  <tr>
    <td align="center" width="33%">
      <strong>Khmer Floral Gold</strong><br>
      <img src="docs/assets/readme/screenshots/ticket-floral-desktop.png" alt="Khmer Floral Gold invitation ticket — desktop" width="100%">
    </td>
    <td align="center" width="33%">
      <strong>Gold Elegance</strong><br>
      <img src="docs/assets/readme/screenshots/ticket-gold-desktop.png" alt="Gold Elegance invitation ticket — desktop" width="100%">
    </td>
    <td align="center" width="33%">
      <strong>Minimal Contemporary</strong><br>
      <img src="docs/assets/readme/screenshots/ticket-minimal-desktop.png" alt="Minimal Contemporary invitation ticket — desktop" width="100%">
    </td>
  </tr>
  <tr>
    <td colspan="3" align="center">
      <sub>Digital tickets are generated per-guest with unique QR codes for contactless check-in · Demonstration data only</sub>
    </td>
  </tr>
</table>

### 📱 Mobile Invitation Experience

<div align="center">
  <img src="docs/assets/readme/screenshots/ticket-floral-mobile.png" alt="Khmer Floral Gold invitation ticket — mobile view" width="340">
  <br>
  <sub>Floral invitation template on mobile — responsive, touch-optimized, and culturally authentic</sub>
</div>

---

## 🗺️ User Experience Journey

From the first creative decision to the moment a guest is welcomed through the door, Koupreng guides hosts through every step.

```
Create Event        → Define the event: name, date, venue, program
       │
Choose Template     → Browse Khmer traditional, modern, minimal, floral, luxury
       │
Customize Studio    → Edit invitation content, media, guest messaging
       │
Manage Guests       → Import via CSV, categorize, assign tables
       │
Send Invitations    → Deliver digitally, generate QR codes, track delivery
       │
Collect RSVPs       → Monitor responses with analytics and distribution charts
       │
Print Tickets       → Generate styled per-guest QR tickets
       │
Day-of Check-In     → Scan QR codes for real-time contactless check-in
       │
Post-Event Reports  → Attendance, budget, gifts, and event summary reports
```

---

## 🏗️ System Architecture

<div align="center">
  <img src="docs/assets/readme/diagrams/architecture-overview.svg" alt="Koupreng system architecture — conceptual overview showing client, presentation, application, and data layers" width="100%">
</div>

> **Note:** This is a conceptual, public-safe overview. Internal infrastructure details, hostnames, credentials, and deployment topology are not disclosed.

### Architecture Principles

- **Separation of concerns** — Frontend applications, backend API, and bot service are independently deployable
- **API-first design** — Spring Boot REST API with OpenAPI documentation
- **Bilingual-first** — Khmer and English support baked into every layer, from database to UI
- **Security-by-default** — OAuth2 Resource Server, Spring Security, JWT authentication, and CodeQL static analysis
- **Data integrity** — Flyway versioned migrations, USD/KHR financial separation, and transactional consistency
- **Automated quality** — GitHub Actions CI with Gitleaks secret scanning, Vitest unit tests, and Playwright E2E

---

## 🔧 Technology Stack

### Frontend

| Technology | Version | Role |
|-----------|---------|------|
| **React** | 19 | UI framework |
| **Vite** | Latest | Build tool and dev server |
| **Tailwind CSS** | 4 | Utility-first styling |
| **Zustand** | 5 | State management |
| **Framer Motion** | 14 | Animation and transitions |
| **ECharts** | 6 | Analytics charts |
| **React Router** | 7 | Client-side routing |
| **Lucide React** | Latest | Icon system |

### Backend

| Technology | Version | Role |
|-----------|---------|------|
| **Java** | 25 | Application language |
| **Spring Boot** | 4.1 | Application framework |
| **Spring Security** | 6 | Authentication and authorization |
| **Spring Data JPA** | — | Data access layer |
| **Flyway** | — | Database versioned migrations |
| **Redis** | — | Caching and session management |
| **Spring Mail** | — | Email notifications |

### Data & Infrastructure

| Technology | Role |
|-----------|------|
| **MySQL 8** | Primary relational database |
| **Docker Compose** | Local development orchestration |
| **GitHub Actions** | CI/CD pipeline |
| **CodeQL** | Static security analysis |
| **Gitleaks** | Secret scanning |
| **Dependabot** | Automated dependency updates |

### Testing

| Tool | Scope |
|------|-------|
| **Vitest** | Frontend unit and component tests |
| **Playwright** | End-to-end browser tests with accessibility checks |
| **Testing Library** | React component testing |
| **axe-core/playwright** | Automated accessibility testing |
| **JUnit + Spring Test** | Backend integration tests |
| **JaCoCo** | Backend code coverage |

---

## 🛡️ Security & Privacy

Koupreng is designed with security and data privacy at the core.

<details>
<summary><strong>Security Principles (click to expand)</strong></summary>

**Authentication & Authorization**
- JWT-based authentication via OAuth2 Resource Server
- Role-based access control (guests, hosts, administrators)
- Server-enforced subscription entitlements and pricing

**Data Protection**
- Sensitive credentials managed via environment variables — never hard-coded
- Financial data maintains USD/KHR separation with server-side validation
- Personal information (guest names, contact details) is scoped to authorized event owners only

**Supply Chain Security**
- Dependabot automated dependency updates
- CodeQL static analysis on every pull request
- Gitleaks secret scanning integrated into CI pipeline
- Pinned GitHub Actions by commit SHA

**Payment Security**
- Payment verification handled server-side
- No payment credentials are stored client-side
- Webhook validation enforced at the application layer

</details>

**To report a security vulnerability**, please follow the process described in [SECURITY.md](SECURITY.md). Do not open a public GitHub issue for security-sensitive concerns.

---

## 📊 Quality Assurance

| Check | Scope | Integration |
|-------|-------|-------------|
| Vitest unit tests | Frontend logic, state, components | GitHub Actions CI |
| Playwright E2E | Critical user journeys | GitHub Actions CI |
| axe-core accessibility | Key UI surfaces | Playwright suite |
| JUnit + Spring Test | Backend services and APIs | GitHub Actions CI |
| JaCoCo coverage | Backend code coverage | CI artifact |
| CodeQL analysis | Java and JavaScript | GitHub Actions CI |
| Gitleaks scan | Secret detection across tracked files | GitHub Actions CI |
| ESLint | Frontend code quality | CI |

---

## 🗂️ Project Status

| Area | Status | Notes |
|------|--------|-------|
| Core invitation platform | ✅ Active development | Invitation Studio, templates, and delivery |
| Event management | ✅ Active development | Guests, RSVP, seating, check-in, analytics |
| Budget & gift tracking | ✅ Active development | Full ledger and gift management |
| Digital tickets | ✅ Active development | Styled QR tickets across templates |
| Telegram integration | ✅ Active development | Bilingual notification bot |
| AI event assistant | ✅ Active development | In-platform AI guidance |
| Administrative panel | ✅ Active development | Template and subscription management |
| Payment integration | ✅ Active development | Subscription payment processing |

---

## 🚀 Getting Started

### Prerequisites

- **Java 25** or later
- **Node.js 20** or later
- **Docker & Docker Compose**
- A configured `.env` file — see `.env.example` for required variables

### Local Development

```bash
# Clone the repository
git clone https://github.com/KoeurngVireakk/Koupreng-invitation_project.git
cd Koupreng-invitation_project

# Start the full local stack (database, backend, frontend)
# Windows
.\run-local-stack.ps1

# Install frontend dependencies
cd apps/frontend-user
npm install
npm run dev
```

> **Note:** A complete local setup guide is included in `CODEX.md`. Local development requires environment variables configured from `.env.example` — never commit a real `.env` file.

### Development Scripts (Windows)

| Script | Purpose |
|--------|---------|
| `run-local-stack.ps1` | Start the full local stack |
| `setup-local-stack.ps1` | First-time local environment setup |
| `Setup-Local.cmd` | Windows CMD alternative for setup |

---

## 📚 Documentation

| Document | Audience | Description |
|----------|----------|-------------|
| [CODEX.md](CODEX.md) | Developers | Workflow commands, development guide |
| [DESIGN.md](DESIGN.md) | Contributors | Design system, brand, and UI standards |
| [SECURITY.md](SECURITY.md) | All | Vulnerability reporting policy |
| [AGENTS.md](AGENTS.md) | AI agents | Agent routing and skill guidance |
| [.env.example](.env.example) | Developers | Required environment variable reference |
| [.github/workflows/](.github/workflows/) | DevOps | CI/CD pipeline definitions |

---

## 🎓 Academic Context

Koupreng is developed as a **final-year Information Technology project** demonstrating the design and implementation of a full-stack, production-quality web application. The project integrates:

- Modern React frontend architecture with comprehensive testing
- Enterprise Spring Boot backend with clean architecture and security
- Database design with versioned migrations (Flyway)
- CI/CD pipeline with automated secret scanning, static analysis, and browser testing
- Bilingual software engineering supporting Khmer and English
- Cultural sensitivity in UX design for Cambodian traditional celebrations

The project addresses a genuine product need in the Cambodian digital landscape and is designed to meet professional engineering standards appropriate for real-world deployment.

---

## 👥 Contributors

<div align="center">

| Role | Contribution |
|------|-------------|
| **Project Lead & Full-Stack Developer** | Architecture, backend, frontend, design, testing |

*Public contributor information only. Project developed as an individual final-year IT capstone.*

</div>

---

## 📄 License

This project's licensing terms are defined in the repository. Please review the license file before use, reproduction, or distribution. This project is **not declared as open source** — all rights are reserved unless otherwise explicitly stated.

---

<div align="center">

<img src="docs/assets/readme/banners/footer.svg" alt="Rooted in Cambodian culture. Designed for the digital future." width="100%">

<br>

**[🇰🇭 ភ្ជាប់ទៅ README ភាសាខ្មែរ →](README.kh.md)**

<sub>Built with pride for Cambodia's celebration culture · គូព្រេង © 2024–2026</sub>

</div>
