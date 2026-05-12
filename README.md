# NestJS BullMQ Resilient Background Processing

A production-ready NestJS application demonstrating robust background job processing using **BullMQ** and **Redis**, accompanied by an interactive **React (Vite + Tailwind CSS)** dashboard.

---

## Architecture Overview

This project showcases asynchronous job delegation, retry policies, event tracking, and scheduled job management across three dedicated worker queues.

```
┌────────────────────────────────────────────────────────┐
│                   Client Layer                         │
│    React Dashboard (Vite)  /  REST API Consumers       │
└──────────────────────────┬─────────────────────────────┘
                           │ HTTP Requests
                           ▼
┌────────────────────────────────────────────────────────┐
│             NestJS Application Layer                   │
│                                                        │
│  Controllers (Producers)                               │
│   ├── /email  (welcome, reset, bulk notifications)    │
│   ├── /image  (resize, thumbnail generation)          │
│   ├── /report (on-demand & repeatable reports)         │
│   └── /health (Redis connection probes)                │
└──────────────────────────┬─────────────────────────────┘
                           │ Enqueue Jobs
                           ▼
┌────────────────────────────────────────────────────────┐
│               Redis 7 (Persistence & State)            │
│         Queues • Locks • Delayed Jobs • Retention       │
└──────────────────────────┬─────────────────────────────┘
                           │ Consume Jobs
                           ▼
┌────────────────────────────────────────────────────────┐
│             BullMQ Workers (Processors)                │
│                                                        │
│  ├── EmailProcessor   (exponential backoff, retries)   │
│  ├── ImageProcessor   (media transformation & status)  │
│  └── ReportProcessor  (heavy compute & cron schedules) │
│                                                        │
│  Event Listeners:                                      │
│  └── EmailQueueEventsListener (active, completed, fail)│
└────────────────────────────────────────────────────────┘
```

---

## Key Features & Production Patterns

### 1. Dedicated Queues & Processors
* **Email Queue (`email-queue`)**: Handles transactional notifications (welcome emails, password resets) and bulk email operations without blocking HTTP requests.
* **Image Queue (`image-queue`)**: Asynchronous media processing and thumbnail generation with per-job status lookups (`/image/status/:jobId`).
* **Report Queue (`report-queue`)**: Heavy data aggregation supporting both on-demand requests and repeatable cron-based schedules with programmatic cancellation.

### 2. Resilience & Fault Tolerance
* **Exponential Backoff**: Configured with 3 retry attempts and exponential backoff (`delay: 1000ms`, `factor: 2`).
* **Job Retention & Clean-up**: Prevents Redis memory exhaustion using strict retention policies (`removeOnComplete: 100`, `removeOnFail: 500`).
* **Queue Lifecycle Management**: Built-in support to pause, resume, and retry failed dead-letter jobs dynamically (`/email/pause`, `/email/resume`, `/email/retry-failed`).
* **Graceful Shutdown**: Enabled NestJS shutdown hooks (`app.enableShutdownHooks()`) ensuring workers finish active jobs before termination.

### 3. Queue Observability & Event Streaming
* **Global Queue Events**: `QueueEventsListener` tracks lifecycle events (`active`, `completed`, `failed`, `stalled`) in real time.
* **Health Probes**: `/health` endpoint checks Redis liveness and queue connectivity.
* **Interactive UI**: React-based dashboard for dispatching jobs, checking queue metrics, and viewing processor logs.

---

## Tech Stack

* **Backend**: [NestJS 10](https://nestjs.com/) (TypeScript)
* **Queue Engine**: [BullMQ 5](https://docs.bullmq.io/)
* **In-Memory Store**: [Redis 7](https://redis.io/)
* **Frontend**: React 18, Vite, Tailwind CSS, Lucide Icons
* **DevOps**: Docker, Docker Compose

---

## Project Structure

```text
nestjs-bullmq/
├── frontend/                     # React + Vite dashboard
│   ├── src/
│   │   ├── components/           # EmailPanel, ImagePanel, ReportPanel, HealthPanel
│   │   └── lib/api.ts            # Client API bindings
│   └── vite.config.ts
├── src/
│   ├── config/
│   │   └── queue.config.ts       # BullMQ & Redis configuration loader
│   ├── constants/
│   │   └── queue.constants.ts    # Queue identifiers and job tokens
│   ├── email/                    # Email queue, processor, controller & event listener
│   ├── health/                   # Redis health probes and connectivity checks
│   ├── image/                    # Image transformation jobs and status tracking
│   ├── report/                   # On-demand and repeatable scheduled reports
│   ├── app.module.ts             # Global module composition & BullModule setup
│   └── main.ts                   # Application bootstrap & validation pipes
├── docker-compose.yml            # Multi-container Redis & app setup
├── Dockerfile                    # Multi-stage production container build
├── .env.example                  # Environment configuration template
└── package.json
```

---

## Getting Started

### Prerequisites
* [Node.js](https://nodejs.org/) (v20+)
* [Docker & Docker Compose](https://www.docker.com/)

### Option A: Run via Docker Compose (Recommended)

1. Clone the repository:
   ```bash
   git clone https://github.com/KovalBohdan-0/nestjs-bullmq.git
   cd nestjs-bullmq
   ```

2. Start Redis and the NestJS application:
   ```bash
   docker compose up --build
   ```

3. Access the services:
   * **NestJS API**: `http://localhost:3000`
   * **Redis**: `localhost:6379`

---

### Option B: Local Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start a local Redis instance (if not running):
   ```bash
   docker run -d --name redis-local -p 6379:6379 redis:7.2-alpine
   ```

3. Setup environment variables:
   ```bash
   cp .env.example .env
   ```

4. Start the backend in development mode:
   ```bash
   npm run start:dev
   ```

5. (Optional) Run the frontend dashboard:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173` to interact with the queue dashboard.

---

## API Reference

### Health
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Check API and Redis connection status |

### Email Queue
| Method | Endpoint | Payload / Params | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/email/welcome` | `{ "to": "user@example.com", "name": "Alex" }` | Queue a welcome email |
| `POST` | `/email/password-reset`| `{ "to": "user@example.com", "resetToken": "abc" }` | Queue password reset email |
| `POST` | `/email/bulk` | `[{ "to": "...", "subject": "..." }]` | Queue batch notification jobs |
| `GET` | `/email/metrics` | — | Get queue counts (waiting, active, failed) |
| `POST` | `/email/pause` | — | Pause job processing |
| `POST` | `/email/resume` | — | Resume job processing |
| `POST` | `/email/retry-failed` | — | Re-queue failed dead-letter jobs |

### Image Queue
| Method | Endpoint | Payload / Params | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/image/resize` | `{ "sourcePath": "...", "width": 800, "height": 600 }` | Queue an image resize job |
| `POST` | `/image/thumbnail`| `{ "sourcePath": "..." }` | Generate 150x150 thumbnail |
| `GET` | `/image/status/:jobId` | `:jobId` | Poll job completion status |

### Report Queue
| Method | Endpoint | Payload / Params | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/report/on-demand` | `{ "userId": "123", "type": "financial" }` | Trigger heavy background calculation |
| `GET` | `/report/scheduled` | — | List active repeatable/cron jobs |
| `DELETE`| `/report/scheduled/:key` | `:key` | Remove a repeatable scheduled job |

---

## Testing

```bash
# Unit tests
npm run test

# Linting
npm run lint
```

## License

This project is licensed under the [MIT License](LICENSE).
