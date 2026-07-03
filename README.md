# 🏦 SentiBank — AI-Powered Customer Sentiment Monitoring System

> A real-time sentiment monitoring and intelligent support platform built for Palestinian Islamic Bank's WhatsApp-based customer service channel.

---

## 📌 Overview

SentiBank automatically analyzes every incoming customer message through WhatsApp, classifies its sentiment and category using locally-run Arabic NLP models, routes conversations to the right employee, and provides AI-generated reply suggestions — all through a centralized dashboard for employees, managers, and admins.

---

## ✨ Features

- 📨 **Real-time WhatsApp integration** via Meta WhatsApp Cloud API
- 🧠 **Arabic sentiment analysis** using AraBERT + CAMeL-BERT (runs locally, no API call)
- 💬 **AI-suggested replies** in Palestinian dialect powered by Gemini 2.0 via OpenRouter
- 📊 **Analytics dashboard** with sentiment trends, KPIs, and periodic reports
- ⭐ **Auto-Evaluation** — AI-generated 10-point quality score for every conversation
- 👥 **Role-based access** — Employee, Manager, and Admin roles with full RLS enforcement
- 🔔 **Realtime notifications** via Supabase Realtime
- 🔒 **Threat-modeled security** — JWT auth, Row Level Security, webhook HMAC verification

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| React + Vite | UI framework and build tool |
| TypeScript | Type-safe component development |
| Tailwind CSS | Utility-first styling |
| shadcn/ui | Accessible UI component library |
| Recharts | Analytics charts and data visualization |

### Backend
| Technology | Purpose |
|---|---|
| Node.js + Express | Primary REST API server |
| TypeScript | Type-safe backend logic |
| Python + FastAPI | Local Arabic NLP inference server |
| Zod | Runtime schema validation on all routes |

### Database & Services
| Technology | Purpose |
|---|---|
| Supabase (PostgreSQL) | Main relational database |
| Supabase Auth | JWT-based authentication |
| Supabase Realtime | Live push notifications |
| Supabase Storage | Customer media files (images, audio) |
| Row Level Security | Role-scoped data access enforcement |

### AI & Machine Learning
| Model | Purpose |
|---|---|
| AraBERT (bert-base-arabertv02) | Arabic sentiment classification |
| CAMeL-BERT DA | Palestinian dialect category classification |
| Gemini 2.0 via OpenRouter | Reply suggestions, Auto-Evaluation, OCR/STT |

### External Integration
| Service | Purpose |
|---|---|
| Meta WhatsApp Cloud API | Sole communication channel — receive & send messages |

---

## 🗂️ Database Schema

```
EMPLOYEES         → staff accounts and roles
CONVERSATIONS     → customer chat sessions with sentiment + category labels
MESSAGES          → individual messages within each conversation
NOTIFICATIONS     → real-time alerts routed to employees
ANALYTICS_LOGS    → daily KPI aggregates
EVALUATIONS       → AI-generated quality scores per conversation
SENTIMENT_ANALYSIS → per-message AraBERT + CAMeL inference results
MODEL_TRAINING    → BERT model version registry
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js ≥ 18
- Python ≥ 3.10
- A Supabase project
- A Meta WhatsApp Business API app
- An OpenRouter API key

### Installation

```bash
# Clone the repository
git clone https://github.com/buthainajamalmohsen/senitbankps.git
cd senitbankps
```

```bash
# Install frontend dependencies
cd frontend
npm install
```

```bash
# Install backend dependencies
cd ../backend
npm install
```

```bash
# Install Python NLP inference server dependencies
cd ../ai-service
pip install -r requirements.txt
```

### Environment Variables

Create a `.env` file in the `backend/` directory:

```env
# Supabase
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Meta WhatsApp
WHATSAPP_TOKEN=your_whatsapp_token
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_VERIFY_TOKEN=your_webhook_verify_token
WHATSAPP_APP_SECRET=your_app_secret

# OpenRouter
OPENROUTER_API_KEY=your_openrouter_key

# App
PORT=3000
JWT_SECRET=your_jwt_secret
```

### Running the App

```bash
# Start the backend API server
cd backend
npm run dev

# Start the AI inference server (separate terminal)
cd ai-service
uvicorn main:app --reload --port 8000

# Start the frontend
cd frontend
npm run dev
```

The app will be available at `http://localhost:5173`

---

## 🏗️ System Architecture

```
Customer (WhatsApp)
       │
       ▼
Meta WhatsApp Cloud API
       │  webhook
       ▼
P1: Webhook Receiver  →  P2: Media Processor (OCR/STT)
       │
       ▼
P3: Sentiment Classifier (AraBERT + CAMeL-BERT, local)
       │
       ▼
P4: Routing Engine  →  P5: Realtime Notifier
       │
       ▼
Employee Dashboard (React UI)
  ├── P7: AI Suggest (Gemini 2.0 via OpenRouter)
  └── P6: Reply Handler → Meta WA API → Customer

Manager Dashboard
  ├── P8: Analytics Aggregator
  └── P10: Auto-Evaluator (Gemini 2.0 via OpenRouter)

Admin Dashboard
  └── P9: Auth Guard (Zod + JWT + RLS)
```

---

## 👥 User Roles

| Role | Access |
|---|---|
| **Employee** | View assigned conversations, get AI reply suggestions, send replies |
| **Manager** | Full analytics, auto-evaluation, employee performance, export CSV |
| **Admin** | User management, role assignment, system settings |

---

## 🔒 Security

- Webhook HMAC-SHA256 signature verification on every incoming request
- RS256 JWT authentication with 15-minute access token TTL
- Supabase Row Level Security scoping all data access by user role
- Zod schema validation on every API route input
- HttpOnly + SameSite=Strict cookies for refresh tokens
- Strict Content-Security-Policy blocking inline script execution
- Append-only audit log for all mutating actions

---

## 📋 Project Info

| Field | Detail |
|---|---|
| **Student** | Buthaina Mohsen — 22212162 |
| **Advisor** | Dr. Saeed Salah |
| **Supervisor** | Akram Dar Saleh |
| **Department** | Dual Studies in Information Technology (DSIT) |
| **Academic Year** | 2026 |
| **Document** | Software Requirements Specification |

---

## 📄 License

This project was developed as a graduation project for the Department of Dual Studies in Information Technology (DSIT), Academic Year 2026. All rights reserved.
