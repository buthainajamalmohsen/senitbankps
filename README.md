# 🏦 SentiBank — AI-Powered Customer Sentiment Monitoring System

> Graduation Project (**Grade: 94/100**) — Real-time Arabic NLP sentiment monitoring, WhatsApp Cloud API routing, and intelligent support dashboard built for **Palestine Islamic Bank**.

[![Portfolio](https://img.shields.io/badge/Live_Portfolio-Buthaina_Mohsen-E62345?style=for-the-badge)](https://buthainajamalmohsen.github.io/buthaina-portfolio/)
[![Frontend](https://img.shields.io/badge/Frontend-React_+_Vite_+_TS-61DAFB?style=for-the-badge&logo=react&logoColor=black)](#tech-stack)
[![Backend](https://img.shields.io/badge/Backend-Node.js_+_Express-339933?style=for-the-badge&logo=node.js&logoColor=white)](#tech-stack)
[![AI](https://img.shields.io/badge/NLP-FastAPI_+_AraBERT_+_CAMeL-009688?style=for-the-badge&logo=fastapi&logoColor=white)](#tech-stack)

---

## 📌 Overview

SentiBank analyzes every incoming customer message through WhatsApp, classifies its **sentiment** and **category** using Arabic NLP models with LLM fallback, routes conversations to the right employee, sends SLA/CSAT alerts, and provides AI-generated reply suggestions — all through a centralized role-based dashboard for employees, managers, and admins.

---

## ✨ Features

- 📨 **Real-time WhatsApp integration** via Meta WhatsApp Cloud API
- 🧠 **Arabic sentiment & category classification** using AraBERT + CAMeL-BERT with multi-model fallback (Gemini 2.0 Flash / DeepSeek)
- 💬 **AI-suggested replies** in Palestinian dialect powered by OpenRouter / Groq
- 📊 **Analytics dashboard** with sentiment trends, KPIs, and daily AI summaries (Palestine timezone `Asia/Gaza`)
- ⭐ **Auto-Evaluation & CSAT** — automated quality scoring and post-chat satisfaction surveys
- ⏱️ **SLA monitoring** — alerts supervisors when customer messages remain unanswered
- 👥 **Role-based access** — Employee, Manager, and Admin roles with Supabase Row Level Security (RLS)
- 🔔 **Realtime notifications** via Supabase Realtime
- 🔒 **Hardened API** — CORS whitelist, rate limiting, and server-side secret isolation

---

## 📂 Actual Repository Structure

```text
senitbankps/
├── src/                  # React + Vite + TypeScript + Tailwind + shadcn/ui frontend
├── public/               # Static frontend assets
├── server/               # Node.js + Express REST API, WhatsApp webhook, cron, SLA/CSAT
├── hf-space/             # FastAPI Arabic NLP inference service (Dockerfile for Hugging Face Space)
├── modal-service/        # Alternative serverless classifier deployment (Modal)
├── supabase/             # Database migrations & Edge Functions
├── scripts/
│   ├── ml/               # Training, evaluation & dataset scripts
│   └── archive/          # Archived one-off debug, sync & test scripts
├── docs/                 # SRS documentation, test cases & technical references
├── .env.example          # Frontend env template
├── server/.env.example   # Backend env template
└── vercel.json           # SPA rewrite config for Vercel deployment
```

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui, Recharts, i18next, React Query |
| **Backend** | Node.js, Express, Rate Limiting, CORS whitelist, Luxon, Tesseract OCR, FFmpeg |
| **AI / NLP** | Python FastAPI, AraBERT (`bert-base-arabertv02`), CAMeL-BERT, Gemini 2.0 Flash, DeepSeek, Groq API |
| **Database & Auth** | Supabase (PostgreSQL, Auth, Realtime, Storage, Row Level Security) |
| **Messaging** | Meta WhatsApp Cloud API |
| **Deployment** | **Vercel** (Frontend) · **Render** (Node API) · **Hugging Face Space** (Python NLP) · **Supabase** |

---

## 🚀 Getting Started

### Prerequisites

- Node.js ≥ 18
- Python ≥ 3.10 (optional, only if running the classifier locally)
- A Supabase project
- A Meta WhatsApp Business API app
- An OpenRouter / Groq API key

### 1. Clone & Configure Environment

```bash
git clone https://github.com/buthainajamalmohsen/senitbankps.git
cd senitbankps

# Frontend env (root)
cp .env.example .env

# Backend env (server/)
cp server/.env.example server/.env
```

> **Security note:** Never commit `.env` or `server/.env`. Seed scripts require `SEED_DEFAULT_PASSWORD` to be set via environment variable (no hardcoded passwords).

### 2. Install & Run Locally

```bash
# Terminal 1 — Frontend (root directory)
npm install
npm run dev

# Terminal 2 — Backend API (server/)
cd server
npm install
npm run dev

# Terminal 3 (optional) — Python NLP Classifier (hf-space/)
cd hf-space
pip install -r requirements.txt
uvicorn app:app --reload --port 8001
```

---

## ☁️ Deployment Guide

| Component | Folder | Host | Notes |
|---|---|---|---|
| **Frontend** | `/` (root) | **Vercel** | Auto-detects Vite + uses `vercel.json` SPA rewrites |
| **Backend API** | `/server` | **Render** | Build: `npm install`, Start: `node index.js`, set `ALLOWED_ORIGINS` to your Vercel URL |
| **NLP Classifier** | `/hf-space` | **Hugging Face Spaces** | Docker Space (`hf-space/DEPLOY.md`), set `CLASSIFY_URL` / `EMBED_URL` in Render |
| **Database & Auth** | `/supabase` | **Supabase** | Apply migrations & keep `SUPABASE_SERVICE_ROLE_KEY` on the backend only |

---

## 👥 User Roles

| Role | Access |
|---|---|
| **Employee** | View assigned conversations, get AI reply suggestions, send replies |
| **Manager** | Full analytics, auto-evaluation, employee performance, export reports |
| **Admin** | User management, role assignment, system settings |

---

## 📋 Project Info

| Field | Detail |
|---|---|
| **Student** | Buthaina Mohsen — 22212162 |
| **Grade** | **94 / 100** |
| **Advisor** | Dr. Saeed Salah |
| **Supervisor** | Akram Dar Saleh |
| **Department** | Dual Studies in Information Technology (DSIT), Al-Quds University |
| **Academic Year** | 2026 |

---

## 📄 License

Graduation project developed for the Department of Dual Studies in Information Technology (DSIT), Al-Quds University (2026). All rights reserved.
