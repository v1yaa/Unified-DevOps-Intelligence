# Unified DevOps Intelligence Platform

An enterprise-grade, end-to-end DevOps intelligence and observability platform combining finite-state-machine (FSM) release lifecycle governance, multi-criteria decision making (WSM), cryptographic artifact integrity verification, machine-learning anomaly detection, interactive pipeline simulations, and Prometheus/Grafana monitoring.

---

## Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Prerequisites](#prerequisites)
3. [Quick Start with Docker Compose](#quick-start-with-docker-compose)
4. [Running Locally (Individual Services)](#running-locally-individual-services)
   - [1. MongoDB](#1-mongodb)
   - [2. Backend Service (Node.js & Express)](#2-backend-service-nodejs--express)
   - [3. Analytics Service (FastAPI & Python)](#3-analytics-service-fastapi--python)
   - [4. Frontend Application (React & Vite)](#4-frontend-application-react--vite)
   - [5. Monitoring Stack (Prometheus & Grafana)](#5-monitoring-stack-prometheus--grafana)
5. [Core Modules & Design](#core-modules--design)
   - [FSM Release Lifecycle Management](#1-fsm-release-lifecycle-management)
   - [WSM Multi-Criteria Decision Engine](#2-wsm-multi-criteria-decision-engine)
   - [Cryptographic Integrity Verification](#3-cryptographic-integrity-verification)
   - [Python ML Anomaly Detection](#4-python-ml-anomaly-detection)
   - [Automated Pipeline Simulator](#5-automated-pipeline-simulator)
6. [API Endpoints Reference](#api-endpoints-reference)
7. [Comprehensive Demo Guide (All 7 Demos)](#comprehensive-demo-guide-all-7-demos)
   - [Demo 1: FSM State Machine & Rollback Governance](#demo-1-fsm-state-machine--rollback-governance)
   - [Demo 2: Real-time CI/CD Pipeline Simulator](#demo-2-real-time-cicd-pipeline-simulator)
   - [Demo 3: Cryptographic Integrity & Tamper Detection](#demo-3-cryptographic-integrity--tamper-detection)
   - [Demo 4: WSM Multi-Criteria Deployment Intelligence](#demo-4-wsm-multi-criteria-deployment-intelligence)
   - [Demo 5: Real-time Infrastructure Monitoring & Metric Seeding](#demo-5-real-time-infrastructure-monitoring--metric-seeding)
   - [Demo 6: Python ML Anomaly Detection Engine](#demo-6-python-ml-anomaly-detection-engine)
   - [Demo 7: Containerized Deployment & Health Audits](#demo-7-containerized-deployment--health-audits)
8. [Project Structure](#project-structure)
9. [Configuration & Environment Variables](#configuration--environment-variables)
10. [License](#license)

---

## Architecture Overview

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        Frontend UI (React 18 + Vite)                   │
│                            http://localhost:3000                       │
│  - 9 Dashboards: Overview, Releases, Pipeline, Deployments, Integrity, │
│    WSM Intelligence, Monitoring, ML Analytics, System Settings         │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ REST API
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                      Backend API (Node.js / Express)                   │
│                            http://localhost:5000                       │
│  - FSM State Machine Engine       - WSM Scoring Calculator             │
│  - SHA-256 Tamper Audit Engine    - Pipeline Simulation Engine         │
│  - Background Synthetic Metrics   - Prometheus Scrape (/metrics)       │
└───────────────────┬───────────────────────────────┬────────────────────┘
                    │                               │
                    ▼                               ▼
┌───────────────────────────────┐   ┌────────────────────────────────────┐
│      MongoDB Database         │   │   Analytics Engine (Python/FastAPI)│
│       port 27017              │   │         http://localhost:8000      │
│  - 7 Schemas & Persistence    │   │  - Z-Score Anomaly Detector        │
│  - Full Audit History         │   │  - 500-Row Correlated Dataset      │
└───────────────────────────────┘   └────────────────────────────────────┘
                                    ┌────────────────────────────────────┐
                                    │      Observability Stack           │
                                    │  - Prometheus: http://localhost:9090
                                    │  - Grafana:    http://localhost:3001
                                    └────────────────────────────────────┘
```

---

## Prerequisites

- **Node.js**: v18.0.0 or higher
- **Python**: v3.11 or higher
- **Docker & Docker Compose**: v2.20+ (recommended for full-stack launch)
- **MongoDB**: v6.0+ (if running without Docker)
- **Git**

---

## Quick Start with Docker Compose

Launch the entire stack (MongoDB, Backend, Analytics, Frontend, Prometheus, and Grafana) with a single command:

```bash
docker compose up -d --build
```

### Accessing Stack Services:
| Component | URL | Credentials / Notes |
|---|---|---|
| **Frontend UI** | [http://localhost:3000](http://localhost:3000) | Full SPA interface |
| **Backend REST API** | [http://localhost:5000](http://localhost:5000) | Health endpoint: `/health` |
| **Metrics Exporter** | [http://localhost:5000/metrics](http://localhost:5000/metrics) | Prometheus format |
| **Python Analytics** | [http://localhost:8000](http://localhost:8000) | OpenAPI docs: `/docs` |
| **Prometheus Web UI**| [http://localhost:9090](http://localhost:9090) | Targets & query engine |
| **Grafana Dashboards**| [http://localhost:3001](http://localhost:3001) | User: `admin` / Password: `admin` |
| **MongoDB** | `mongodb://localhost:27017/devops-intelligence` | Default database |

To shut down the stack:
```bash
docker compose down -v
```

---

## Running Locally (Individual Services)

### 1. MongoDB
Start a local MongoDB instance on port 27017:
```bash
docker run -d --name devops-mongo -p 27017:27017 mongo:7.0
```

### 2. Backend Service (Node.js & Express)
```bash
cd backend
npm install
npm run dev
# or for production mode:
npm start
```
The backend initializes on port 5000 and starts background metrics generation.

### 3. Analytics Service (FastAPI & Python)
```bash
cd analytics
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
Interactive Swagger documentation is available at [http://localhost:8000/docs](http://localhost:8000/docs).

### 4. Frontend Application (React & Vite)
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application with live hot-reloading.

To compile production assets:
```bash
npm run build
```

### 5. Monitoring Stack (Prometheus & Grafana)
If running monitoring outside docker compose:
```bash
# Prometheus:
prometheus --config.file=monitoring/prometheus/prometheus.yml --web.listen-address=:9090

# Grafana:
grafana-server --config=monitoring/grafana/datasources.yaml
```

---

## Core Modules & Design

### 1. FSM Release Lifecycle Management
Enforces strict lifecycle transitions across release states:
- `DEVELOPMENT` ➔ `QA` or `REJECTED`
- `QA` ➔ `STAGING`, `DEVELOPMENT`, or `REJECTED`
- `STAGING` ➔ `PRODUCTION`, `ROLLBACK`, or `REJECTED`
- `PRODUCTION` ➔ `ROLLBACK`
- `FAILED` ➔ `ROLLBACK`
- `ROLLBACK` ➔ `DEVELOPMENT`
Includes immutable transition history and rollback targeting.

### 2. WSM Multi-Criteria Decision Engine
Evaluates infrastructure choices using the Weighted Sum Model:
$$\text{Score}(A_i) = \sum_{j=1}^{n} w_j \cdot r_{ij}$$
- Weights $w_j$ sum to $1.0$ across 5 criteria (Performance, Cost, Reliability, Security, Scalability).
- Normalizes cost and latency metrics where lower values represent superior performance.
- Automatically selects and badges the winning configuration.

### 3. Cryptographic Integrity Verification
- Computes canonical SHA-256 checksums over deployment artifacts, configuration manifests, and release scripts.
- Prevents supply chain tampering by verifying stored digests against runtime hashes.
- Includes interactive tamper detection demonstrating cryptographic divergence.

### 4. Python ML Anomaly Detection
- Scans CPU utilization, memory pressure, response times, and error rates using parametric Z-score statistics:
  $$Z = \frac{x - \mu}{\sigma}$$
- Categorizes alerts by severity: `Low` ($|Z| \ge 2.0$), `Medium` ($|Z| \ge 2.5$), `High` ($|Z| \ge 3.0$), and `Critical` ($|Z| \ge 3.5$).
- Ingests a pre-generated 500-sample historical dataset simulating correlated outage spikes.

### 5. Automated Pipeline Simulator
- Simulates an asynchronous 8-stage CI/CD execution (`checkout`, `install`, `lint`, `test`, `build`, `scan`, `deploy-staging`, `health-check`, `deploy-production`).
- Emits real-time build logs, step latencies, exit codes, and failure edge cases.

---

## API Endpoints Reference

### Releases (`/api/releases`)
- `GET /api/releases` — List all releases with their current FSM state
- `POST /api/releases` — Create a new release candidate
- `GET /api/releases/:id` — Retrieve release metadata and transition audit trail
- `PUT /api/releases/:id/transition` — Execute a validated FSM state transition
- `POST /api/releases/:id/rollback` — Trigger automated rollback to previous healthy state
- `GET /api/releases/:id/history` — Get historical state transitions

### Pipeline (`/api/pipeline`)
- `GET /api/pipeline` — List pipeline runs
- `POST /api/pipeline` — Trigger a pipeline execution
- `POST /api/pipeline/simulate` — Launch an asynchronous 8-stage CI/CD simulation
- `GET /api/pipeline/stats` — Fetch summary stats (success rate, average duration, total runs)
- `GET /api/pipeline/:id` — Fetch detailed status, timings, and logs per stage
- `PUT /api/pipeline/:id/stage` — Update stage status manually
- `POST /api/pipeline/:id/cancel` — Abort a running pipeline

### Deployments (`/api/deployments`)
- `GET /api/deployments` — List deployment records across environments
- `POST /api/deployments` — Trigger container deployment
- `GET /api/deployments/status` — Live status of Docker containers
- `GET /api/deployments/health` — Probe deployment health check endpoints

### Integrity Verification (`/api/integrity`)
- `GET /api/integrity` — List recorded artifact hash verifications
- `POST /api/integrity/verify` — Store artifact content and calculate SHA-256 digest
- `POST /api/integrity/demonstrate-tamper` — Execute tamper demonstration showing hash mismatch

### Decision Intelligence (`/api/decisions`)
- `POST /api/decisions/evaluate` — Calculate WSM scores and rank deployment options
- `GET /api/decisions` — Retrieve history of past evaluated decisions
- `GET /api/decisions/weights` — Get active criteria weight configuration

### Infrastructure Metrics (`/api/metrics`)
- `GET /api/metrics` — Get latest infrastructure metrics
- `POST /api/metrics` — Ingest metric sample
- `POST /api/metrics/seed` — Seed 500 synthetic historical metric samples
- `GET /api/metrics/history` — Query time-series telemetry (default 24 hours)
- `GET /api/metrics/stats` — Get aggregate CPU, memory, latency, and error averages
- `GET /api/metrics/health` — Get composite system health score (0-100)

### Analytics Engine (`/api/analytics`)
- `POST /api/analytics/process` — Trigger ML statistical analysis and anomaly detection
- `GET /api/analytics/anomalies` — List classified anomalies
- `GET /api/analytics/recommendations` — Fetch auto-generated remediation recommendations
- `GET /api/analytics/summary` — High-level anomaly and distribution summary
- `GET /api/analytics/generate-report` — Generate comprehensive JSON operations report

---

## Comprehensive Demo Guide (All 7 Demos)

### Demo 1: FSM State Machine & Rollback Governance
1. Navigate to **Releases** (`/releases`).
2. Click **Create Release** and enter:
   - Name: `Release v2.4.0`
   - Version: `2.4.0`
   - Description: `Microservices gateway migration`
3. Notice the initial state is `DEVELOPMENT`.
4. Click the row to expand the FSM controller panel:
   - Click **Transition to QA** (notes: `Unit and integration tests passed`). Status updates immediately.
   - Click **Transition to STAGING** (notes: `Approved by QA team`).
   - Click **Transition to PRODUCTION** (notes: `Production release window`).
5. Now test FSM error protection: Attempting an illegal transition (e.g. attempting to jump backwards to QA from Production without rollback) is rejected by the FSM validator.
6. Click **Rollback**: Observe the release transition to `ROLLBACK`, restoring deployment stability and recording the event in the immutable audit log.

### Demo 2: Real-time CI/CD Pipeline Simulator
1. Navigate to **Pipelines** (`/pipeline`).
2. Click the **Simulate Pipeline** button.
3. Watch the 8-stage progress tracker transition dynamically:
   - `checkout` (Cloning repository & inspecting HEAD)
   - `install` (Installing dependencies)
   - `lint` (Running code style analysis)
   - `test` (Executing unit test suites)
   - `build` (Compiling production containers)
   - `scan` (Trivy security and CVE scanner)
   - `deploy-staging` (Spinning up staging containers)
   - `health-check` (Probing HTTP status endpoints)
4. Expand any stage to inspect real-time execution logs and exact stage durations.
5. Notice the **Success Rate** and **Average Duration** metrics update automatically in the top header.

### Demo 3: Cryptographic Integrity & Tamper Detection
1. Navigate to **Integrity** (`/integrity`).
2. Under **Register & Hash Artifact**, input:
   - Artifact Name: `auth-service-v1.2.0.tar.gz`
   - Artifact Content: `sha256-payload-contents-binary-signature-manifest-2026`
3. Click **Compute & Store Hash**. The backend calculates and stores the SHA-256 digest:
   `c9d7...` with verification status `VALID`.
4. Now click **🔴 Demonstrate Tampering**:
   - The system injects a single unauthorized byte/character into the payload.
   - View the side-by-side comparison:
     - Original Hash vs. Tampered Hash
     - Visual difference highlighting
     - Immediate rejection with security alert: `Tampering detected! SHA-256 hashes do not match.`

### Demo 4: WSM Multi-Criteria Deployment Intelligence
1. Navigate to **Intelligence** (`/intelligence`).
2. Review the 5 active criteria weights:
   - Performance ($0.25$), Cost ($0.20$), Reliability ($0.25$), Security ($0.15$), Scalability ($0.15$).
3. Examine the preloaded deployment options:
   - *Option A: Multi-Region Kubernetes (EKS)*
   - *Option B: Single-Region Serverless (ECS Fargate)*
   - *Option C: Hybrid VM Cluster (Bare Metal + Cloud)*
4. Click **Calculate WSM Score**.
5. Observe the results:
   - Visual Bar Chart and Multi-axis Radar Chart comparisons.
   - Breakdown of raw vs. normalized scores.
   - Automated recommendation banner highlighting the highest scoring strategy.

### Demo 5: Real-time Infrastructure Monitoring & Metric Seeding
1. Navigate to **Monitoring** (`/monitoring`).
2. Click **Seed Metrics Data** to generate 500 historical data points with correlated anomalies.
3. Observe the 4 real-time gauge widgets:
   - **CPU Usage %** (warning threshold: $>80\%$)
   - **Memory Usage %** (warning threshold: $>85\%$)
   - **Normalized Response Time** (baseline 120ms)
   - **Error Rate %** (baseline $<1\%$)
4. Scroll to view the interactive time-series line chart displaying historical telemetry.
5. Notice the live background worker updates metrics continuously every 30 seconds.

### Demo 6: Python ML Anomaly Detection Engine
1. Navigate to **Analytics** (`/analytics`).
2. Verify that the Python FastAPI engine status shows `Connected (Port 8000)`.
3. Click **Run Analytics**.
4. The Python engine computes mean, standard deviation, and parametric Z-scores over the 500-sample dataset:
   - Identifies statistical outliers ($|Z| > 2.0$).
   - Categorizes findings into Low, Medium, High, and Critical severity.
5. Review the **Actionable Recommendations** generated by the optimization engine (e.g. autoscale policies, thread pool expansions, cache tuning).
6. Click **Generate Operations Report** to view or export a full JSON audit summary.

### Demo 7: Containerized Deployment & Health Audits
1. Navigate to **Deployments** (`/deployments`).
2. View active environments: `Development`, `Staging`, `Production`.
3. Check container orchestration status:
   - Container names, image tags, uptime, and exposed ports.
4. Trigger a simulated rolling deployment to Staging:
   - Observe blue-green traffic switch.
   - Automated health check audit verifying HTTP status codes and response latencies.
5. Open Grafana at [http://localhost:3001](http://localhost:3001) to explore the 10-panel provisioned **DevOps Intelligence Dashboard**.

---

## Project Structure

```text
Unified-DevOps-Intelligence/
├── docker-compose.yml              # Multi-container orchestration specification
├── Dockerfile                      # Standalone backend container definition
├── README.md                       # Comprehensive system documentation
│
├── frontend/                       # React 18 + Vite Frontend Application
│   ├── index.html                  # HTML entry point
│   ├── vite.config.js              # Vite configuration with API proxying
│   ├── package.json                # Frontend dependencies & scripts
│   └── src/
│       ├── main.jsx                # Application root mounting
│       ├── App.jsx                 # Route navigation configuration
│       ├── styles/globals.css      # Dark-themed enterprise stylesheet
│       ├── services/api.js         # Axios HTTP client connecting to backend
│       ├── components/             # Reusable UI components
│       │   ├── Header.jsx          # System status header
│       │   ├── Sidebar.jsx         # Left navigation bar
│       │   ├── MetricCard.jsx      # KPI display card
│       │   ├── StatusBadge.jsx     # FSM & execution status badge
│       │   ├── LoadingSpinner.jsx  # SVG loading spinner
│       │   ├── ConfirmModal.jsx    # Action confirmation dialog
│       │   └── DataTable.jsx       # Paginated sortable table
│       ├── charts/                 # Chart.js visualizers
│       │   ├── LineChart.jsx       # Time-series telemetry
│       │   ├── BarChart.jsx        # Comparative category rankings
│       │   ├── DoughnutChart.jsx   # Resource utilization gauges
│       │   └── RadarChart.jsx      # Multi-criteria WSM footprint
│       └── pages/                  # 9 Dedicated Dashboard Views
│           ├── Overview.jsx        # Platform executive summary
│           ├── ReleasesPage.jsx    # FSM state machine lifecycle
│           ├── PipelinePage.jsx    # CI/CD simulator & logs
│           ├── DeploymentsPage.jsx # Container deployments & health
│           ├── IntegrityPage.jsx   # SHA-256 tamper verification
│           ├── IntelligencePage.jsx# WSM multi-criteria decision maker
│           ├── MonitoringPage.jsx  # Real-time infrastructure telemetry
│           ├── AnalyticsPage.jsx   # Python ML anomaly detection
│           └── SettingsPage.jsx    # Connectivity & system controls
│
├── backend/                        # Node.js + Express API Backend
│   ├── server.js                   # Express server entry point & middleware
│   ├── package.json                # Dependencies: express, mongoose, etc.
│   ├── .env                        # Port and database configuration
│   ├── models/                     # Mongoose Schemas (7 Models)
│   │   ├── Release.js              # FSM release model with history
│   │   ├── PipelineExecution.js    # CI/CD run stages and logs
│   │   ├── DeploymentHistory.js    # Environments and container status
│   │   ├── IntegrityVerification.js# Cryptographic hashes and audit state
│   │   ├── PerformanceMetric.js    # Telemetry data records
│   │   ├── AnomalyRecord.js        # Detected anomalies and Z-scores
│   │   └── OptimizationRecommendation.js # WSM scores and recommendations
│   ├── controllers/                # REST API Business Logic
│   │   ├── releaseController.js    # FSM state transitions & rollbacks
│   │   ├── pipelineController.js   # Pipeline runs & simulator trigger
│   │   ├── deploymentController.js # Deployments & health verification
│   │   ├── integrityController.js  # SHA-256 computation & tamper demo
│   │   ├── decisionController.js   # WSM evaluation & ranking
│   │   ├── metricsController.js    # Metrics ingestion, history, & health
│   │   └── analyticsController.js  # Python analytics bridge & JS fallback
│   ├── routes/                     # Express Router Mounts (7 Routers)
│   │   ├── releases.js
│   │   ├── pipeline.js
│   │   ├── deployments.js
│   │   ├── integrity.js
│   │   ├── decisions.js
│   │   ├── metrics.js
│   │   └── analytics.js
│   ├── services/                   # Background & Automation Services
│   │   ├── metricsService.js       # Periodic synthetic metric generator
│   │   └── pipelineSimulator.js    # 8-stage asynchronous CI/CD simulator
│   ├── middleware/                 # Middleware Functions
│   │   ├── errorHandler.js         # Unified HTTP error response handler
│   │   └── logger.js               # Winston logging configurations
│   └── utils/                      # Utilities & Constants
│       ├── constants.js            # FSM valid transitions & WSM criteria
│       └── helpers.js              # Cryptographic hashing & response helpers
│
├── analytics/                      # Python FastAPI Analytics Engine
│   ├── main.py                     # FastAPI application & REST endpoints
│   ├── requirements.txt            # Dependencies: fastapi, uvicorn, pandas, etc.
│   ├── .env                        # Analytics service configuration
│   ├── data/
│   │   └── performance_metrics.csv # 500-sample correlated performance dataset
│   ├── processing/
│   │   └── data_processor.py       # Data cleaning, statistics, & aggregation
│   ├── anomaly_detection/
│   │   └── detector.py             # Z-score statistical anomaly detection
│   └── optimization/
│       └── recommender.py          # Rule-based heuristics & WSM scorer
│
├── monitoring/                     # Observability Stack Configuration
│   ├── prometheus/
│   │   └── prometheus.yml          # Prometheus scrape target specifications
│   └── grafana/
│       ├── datasources.yaml        # Automated Prometheus datasource link
│       └── dashboards/
│           └── devops-dashboard.json # 10-panel provisioned Grafana dashboard
│
├── ci-cd/                          # Continuous Integration & Delivery
│   ├── Jenkinsfile                 # Declarative multi-stage Jenkins pipeline
│   └── github-actions/
│       └── deploy.yml              # GitHub Actions lint, test, build, & deploy
│
└── docker/                         # Containerization Assets
    ├── Dockerfile.backend          # Production Node.js Alpine image
    ├── Dockerfile.frontend         # Multi-stage Vite build + Nginx runner
    ├── Dockerfile.analytics        # Python 3.11 slim image
    └── nginx.conf                  # Nginx reverse proxy configuration
```

---

## Configuration & Environment Variables

### Backend (`backend/.env`)
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/devops-intelligence
ANALYTICS_URL=http://localhost:8000
CORS_ORIGIN=http://localhost:3000
JWT_SECRET=devops-secret-key-change-in-production
```

### Analytics (`analytics/.env`)
```env
PORT=8000
MONGO_URI=mongodb://localhost:27017/devops-intelligence
DATA_PATH=./data/performance_metrics.csv
```

---

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
