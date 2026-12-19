# CloudWise — Service-Model & Cost Advisor

## 1. Project Overview
- **Project Name:** CloudWise
- **Name & Roll Number:** Vishal Yadav (`2500320101326`)
- **Problem Chosen:** Problem 2 — CloudWise
- **Summary:** Cloud advisor recommending service models, comparing ABES Cloud costs, and simulating 24-hour elasticity.

## 2. System Parameters
All fixed system parameters are defined in a single config file: `app/config/abesCloud.ts`
- **Target utilisation:** `70%` per instance
- **Minimum instances:** `1` at every hour
- **Scale-up delay:** `1 hour` (a new instance serves traffic only from the next hour)
- **Formula:** `max(1, ceil(requests_per_second / (instance_capacity * 0.70)))`

## 3. Technical Architecture
![Architecture Diagram](./architecture.png)
- **Frontend:** Next.js on Vercel (PaaS / Serverless) — hosts the workload form, cost comparison, elasticity bar chart, and "How we decide" page with zero server management.
- **Backend API:** Next.js API Routes on Vercel Serverless Functions (PaaS / FaaS) — stateless REST endpoints (`GET /health`, `POST /api/estimate`) that scale to zero.
- **Database:** Neon Postgres Free Tier (DBaaS / SaaS) — planned/configured for persisting saved scenarios with shareable URLs (`/scenario/{id}`).
- **Object Storage:** Not needed for this problem.

## 4. Proof of Zero Cost
- **Vercel (Hobby):** Free tier (no card entered)
- **GitHub (Public Repo):** Free tier (no card entered)
- **Neon Postgres:** Free tier (if connected)
- *Confirmation:* No credit or debit card was entered on any platform, and no paid plan or trial was started.

## 5. Scaling to 800 Users
If all 800 students use CloudWise at the same time:
- **What fails first:** Database connection limits on the serverless Postgres free tier if every request opens a new connection, plus cold-start latency after scale-to-zero.
- **How elasticity handles it:** Vercel serverless functions scale horizontally per request with zero manual provisioning. Keeping the API completely stateless and using connection pooling prevents memory or connection exhaustion.

## 6. Setup and API
Run locally:
```bash
npm install
npm run dev
