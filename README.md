<div align="center">



# UniVibe



<p>

  <a href="https://dotnet.microsoft.com/"><img src="https://img.shields.io/badge/.NET-ASP.NET%20Core-512BD4?logo=dotnet&logoColor=white" alt=".NET" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/Web-React%2019-61DAFB?logo=react&logoColor=black" alt="React 19" /></a>
  <a href="https://expo.dev/"><img src="https://img.shields.io/badge/Mobile-Expo-000020?logo=expo&logoColor=white" alt="Expo" /></a>
  <a href="https://www.postgresql.org/"><img src="https://img.shields.io/badge/Database-PostgreSQL-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL" /></a>
  <a href="https://www.docker.com/"><img src="https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker&logoColor=white" alt="Docker" /></a>
</p>
<p>

  <a href="https://univibe-three.vercel.app"><img src="https://img.shields.io/badge/Online-Demo-brightgreen?logo=vercel&logoColor=white" alt="Online Demo" /></a>
  <a href="https://k6.io/"><img src="https://img.shields.io/badge/Load%20Tests-k6-7D64FF?logo=k6&logoColor=white" alt="k6 Load Tests" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="License" /></a>
</p>



**Campus Event & Community Management Platform** — engineered around a layered **Clean Architecture** backend, a modern **React 19** web application, and a **React Native (Expo)** mobile client.



</div>



---



## News



- **01/2027:** Hardened backend state transitions, event cancellation guards, PII anonymization, and middleware logging pipeline (`RequestLoggingMiddleware` / `ExceptionHandlingMiddleware`).

- **12/2026:** Added **Grafana k6** load test suite (`loadtests/`), memory-cached lookup endpoints (`IMemoryCache`), and production deployment across **Render**, **Vercel**, and **Supabase**.

- **11/2026:** Completed IEEE Std 1016 Software Design Description and real-time event chat via **SignalR** (`/hubs/event-chat`).



---



## Overview



UniVibe is a multi-platform campus event and community management ecosystem engineered for university students, organizers, and administrators. The platform supports event discovery, capacity-safe attendance registration, real-time event chat, background job orchestration, and automated performance verification.



---



## Architecture & Repository Layout



```text

UNIVIBE/

├── UniVibe/                  # ASP.NET Core Web API, Application, Domain & Infrastructure layers

├── UniVibe.Web/              # Web frontend (React 19, TypeScript, Tailwind CSS)

├── UniVibe.Client/           # Mobile client (React Native, Expo)

├── loadtests/                # Grafana k6 load & performance test suites

├── Dockerfile                # Container build definition for API deployment

└── README.md

```



### Core Architectural Highlights

- **Layered Backend:** Separation across API controllers/hubs, Application use cases/DTOs/validators/middlewares, Domain entities/rules, and Infrastructure persistence/external integrations.

- **Real-Time Communication:** SignalR hub (`/hubs/event-chat`) for live event discussions.

- **Background Processing:** Hangfire jobs and recurring background services (e.g., periodic completed-event checks) decoupled from request threads.

- **Environment-Gated Diagnostics:** OpenAPI JSON, Scalar API Reference, and Hangfire Dashboard are restricted to `Development` environments (`ASPNETCORE_ENVIRONMENT=Development`).



---



## Tech Stack



### Backend & API

- **Runtime & Framework:** ASP.NET Core (.NET), C#

- **Architecture & Patterns:** Clean Architecture, DTOs, Middleware pipeline, Repository/Service abstractions

- **API Documentation & UI:** Microsoft OpenAPI (`MapOpenApi`), Scalar (`Scalar.AspNetCore`)

- **Authentication & Security:** JWT Bearer authentication, role-based authorization, rate limiting, CORS policies, centralized exception handling

- **Logging & Observability:** Serilog, ASP.NET Core Health Checks (`/health`)

- **Background Jobs:** Hangfire, hosted/background services

- **Real-Time:** ASP.NET Core SignalR



### Data, Caching & Storage

- **Database:** PostgreSQL (hosted on Supabase)

- **ORM / Data Access:** Entity Framework Core (including split queries and projection patterns), Npgsql

- **Caching:** `IMemoryCache` for high-read lookup endpoints (e.g., universities/faculties/departments)

- **Media & Messaging Integrations:** External image storage (e.g., Cloudinary) and transactional email delivery services



### Frontend (Web & Mobile)

- **Web (`UniVibe.Web`):** React 19, TypeScript, Tailwind CSS

- **Mobile (`UniVibe.Client`):** React Native, Expo



### Load Testing, DevOps & Tooling

- **Performance & Load Testing:** Grafana k6 (`loadtests/` suite)

- **Containerization & Hosting:** Docker (`Dockerfile`), Render (API hosting), Vercel (Web hosting)

- **Version Control:** Git / GitHub



---



## Local Setup & Configuration



### Prerequisites

- .NET SDK (matching the `UniVibe` solution target)

- Node.js & npm (for `UniVibe.Web` and `UniVibe.Client`)

- PostgreSQL / Supabase connection string

- Grafana k6 (optional, for running `loadtests/`)



### 1. Backend API (`UniVibe`)

Configure connection strings, JWT settings, CORS origins, and external service keys via environment variables or User Secrets (never commit production secrets):



```bash

cd UniVibe

dotnet restore

ASPNETCORE_ENVIRONMENT=Development dotnet run

```



When running in `Development`, key diagnostic endpoints are available locally:

- OpenAPI spec: `/openapi/v1.json`

- Scalar UI: `/scalar`

- Hangfire Dashboard: `/hangfire`

- Health check: `/health`



### 2. Web Application (`UniVibe.Web`)

```bash

cd UniVibe.Web

npm install

npm run dev

```



### 3. Mobile Client (`UniVibe.Client`)

```bash

cd UniVibe.Client

npm install

npx expo start

```



---



## Load Testing & Performance Findings



The `loadtests/` directory contains k6 scripts to benchmark read latency, cache effectiveness, and concurrency bottlenecks:



| Script | Purpose | Auth |

| --- | --- | --- |

| `loadtests/get-events.js` | Baseline/smoke test for `GET /api/events` | Bearer token |

| `loadtests/slow-candidates.js` | Comparison across statistics, joined events, detail, and messages | Bearer token + Event ID |

| `loadtests/get-events-ramp.js` | Ramped concurrency stress test for `GET /api/events` | Bearer token |

| `loadtests/get-events-diag.js` | Status & timeout breakdown (`200`, `4xx`, `5xx`, timeouts) | Bearer token |

| `loadtests/test-universities.js` | Cache-backed lookup validation on `GET /api/universities` | Anonymous |



### Key Engineering Takeaways

- **Cache Absorption:** Memory-cached lookup endpoints sustained high concurrency (`250 VUs`, `0%` error rate in benchmark runs) without exhausting database connections.

- **Database Pool Pressure:** Uncached, multi-query list endpoints under heavy concurrency surfaced connection/authentication cancellation symptoms (`Npgsql` open/SASL timeouts), motivating query projections, short-TTL read caching, connection pooling hygiene, and read-path indexing.



Example run against a local instance:



```powershell

k6 run -e API_URL=http://localhost:5000 -e TOKEN="YOUR_JWT_TOKEN" loadtests/get-events.js

```



---



## Deployment & Production Hardening Checklist



- Set `ASPNETCORE_ENVIRONMENT=Production` on hosted API instances so `/openapi`, `/scalar`, and `/hangfire` remain disabled externally.

- Enforce HTTPS, strict `FrontendPolicy` CORS origins, rate limiting, and JWT secret rotation.

- Prefer pooled PostgreSQL connections (e.g., Transaction pooler where applicable) and monitor `/health` alongside structured Serilog logs.

- Keep tokens, real identifiers, and raw load-test dumps out of Git history.
