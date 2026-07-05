<div align="center">

# 🚀 Alok Kushwaha — Portfolio

**NLP & ML Engineer · Published Researcher · MSc Data Science**

A production-grade portfolio and interactive resume built with React, TypeScript, and modern web technologies.

[![Live Site](https://img.shields.io/badge/🌐_Live_Site-portfolio--data--omega.vercel.app-6366f1?style=for-the-badge)](https://portfolio-data-omega.vercel.app)
[![GitHub](https://img.shields.io/badge/GitHub-Alok--Fusion-181717?style=for-the-badge&logo=github)](https://github.com/Alok-Fusion)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-akushwaha--j-0A66C2?style=for-the-badge&logo=linkedin)](https://linkedin.com/in/akushwaha-j)
[![Medium](https://img.shields.io/badge/Medium-@alokk9833-000000?style=for-the-badge&logo=medium)](https://medium.com/@alokk9833)

</div>

---

## ✨ Overview

This is a single-page portfolio application with two views:

| View | Description |
|------|-------------|
| **Portfolio** | Immersive, animation-rich experience with 3D particles, GSAP scroll animations, and interactive tilt cards |
| **Resume** | Clean, print-ready professional resume with Framer Motion transitions — accessible via `#resume` hash |

Both views are powered by a **single source of truth** — [`portfolioContent.ts`](src/data/portfolioContent.ts) — ensuring data consistency across the entire application.

---

## 🏗️ Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Framework** | React 19 · TypeScript · Vite 7 |
| **Styling** | Tailwind CSS 3 · CSS Variables · Dark Mode |
| **Animation** | GSAP + ScrollTrigger · Framer Motion |
| **3D** | Three.js · React Three Fiber · Drei |
| **UI Components** | Radix UI Primitives · shadcn/ui · Lucide Icons |
| **Deployment** | Vercel (auto-deploy from `main`) |

---

## 📂 Project Structure

```
src/
├── App.tsx                    # Root — switches between Portfolio and Resume views
├── data/
│   └── portfolioContent.ts    # Single source of truth for all content
├── sections/                  # Portfolio view sections
│   ├── Hero.tsx               # Animated hero with 3D particle background
│   ├── About.tsx              # Bio and proof points
│   ├── Skills.tsx             # 8 skill category cards with icons
│   ├── Projects.tsx           # Filterable project grid (8 projects)
│   ├── Research.tsx           # Published paper showcase
│   ├── Experience.tsx         # Professional timeline
│   ├── Education.tsx          # Academic credentials
│   ├── Hackathons.tsx         # Competition highlights
│   ├── Writing.tsx            # Medium articles
│   └── Contact.tsx            # Contact form and links
├── components/
│   ├── Navigation.tsx         # Top nav with Portfolio/Resume toggle
│   ├── ResumeTab.jsx          # Full resume view (print-ready)
│   ├── ParticleBackground.tsx # WebGL particle field
│   ├── Hero3DScene.tsx        # Three.js hero scene
│   ├── TiltCard.tsx           # 3D tilt-on-hover card component
│   ├── MagneticButton.tsx     # Magnetic cursor-following button
│   ├── Footer.tsx             # Site footer
│   └── ui/                    # shadcn/ui primitives
└── context/
    └── ThemeContext.tsx        # Dark/light theme provider
```

---

## 🎯 Featured Projects

| # | Project | Category | Highlight |
|---|---------|----------|-----------|
| 1 | **[ClauseWise](https://github.com/Alok-Fusion/clausewise)** | Research | Published in INDJCST 2026 — Legal-BERT + GNN contract risk |
| 2 | **[SureVision AI](https://github.com/Alok-Fusion/surevision_ai)** | GenAI | Deployed decision intelligence platform with Gemini |
| 3 | **[SHL Recommender](https://github.com/Alok-Fusion/shl-assessment-recommender)** | NLP | Live RAG API on Render — [Demo](https://shl-assignment-aeq2.onrender.com) |
| 4 | **[graph-finance](https://github.com/Alok-Fusion/graph-finance)** | Graph ML | GNN-based financial risk modeling |
| 5 | **[Schedulix](https://github.com/Alok-Fusion/schedulix)** | Full Stack | Concurrency-safe booking SaaS — built in 24 hrs |
| 6 | **[predeploy-check](https://github.com/Alok-Fusion/predeploy_check)** | OSS Tool | Live on [npm](https://www.npmjs.com/package/predeploy-check) · 59 tests · v1.2.0 |
| 7 | **[Hawkathon Segmentation](https://github.com/Alok-Fusion/hawkathon-2026)** | CV | DeepLabV3+ offroad terrain pipeline |
| 8 | **[JavaPad](https://github.com/Alok-Fusion/JavaPad)** | Software | Desktop text editor with clean OOP design |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **npm** ≥ 9

### Installation

```bash
# Clone the repository
git clone https://github.com/Alok-Fusion/portfolio-data.git
cd portfolio-data

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`.

### Build for Production

```bash
npm run build
npm run preview    # Preview the production build locally
```

---

## 🎨 Key Features

- **Dual View Architecture** — Portfolio (immersive) and Resume (print-ready) modes with hash-based routing
- **Single Source of Truth** — All content managed from one TypeScript data file
- **GSAP Scroll Animations** — Heading reveals, staggered card entrances, and 3D card flips on scroll
- **Interactive 3D Effects** — Particle background (Three.js), tilt-on-hover cards, magnetic buttons
- **Responsive Design** — Fully responsive across mobile, tablet, and desktop
- **Print-Optimized Resume** — The Resume tab includes custom `@media print` styles for clean PDF exports
- **Accessibility** — Respects `prefers-reduced-motion`, semantic HTML, proper heading hierarchy
- **Project Filtering** — Filter projects by category with animated transitions
- **Dark Theme** — Carefully crafted dark color system with CSS variables

---

## 📝 Writing

Published on [Medium](https://medium.com/@alokk9833) in **AI in Plain English** (3.5M monthly readers):

- [Contracts are networks, not lists — I built an AI that finally gets that](https://medium.com/ai-in-plain-english/contracts-are-networks-not-lists-i-built-an-ai-that-finally-gets-that-3e1a9d83ff60)
- [AI cannibalism: when artificial intelligence feeds on itself](https://medium.com/@alokk9833/ai-cannibalism-when-artificial-intelligence-feeds-on-itself-ccb73196c3bf)
- [RAG: the intelligence layer that will redefine AI's future](https://medium.com/ai-in-plain-english/rag-future-ai-2025-e94223ed3c34)
- [2026: the year quantum computing changes everything](https://medium.com/ai-in-plain-english/2026-the-year-quantum-computing-changes-everything-481ea79f7c52)

---

## 📄 License

This project is open source and available for reference and inspiration.

---

<div align="center">

**Built with precision by [Alok Kushwaha](https://portfolio-data-omega.vercel.app)**

*Researcher. Engineer. Builder.*

</div>
