# System Architecture Specification

## 1. Executive Summary

The **Unified DevOps Intelligence Platform** merges two complementary paradigms:
1. **Resource-Efficient Cloud-Native Application Deployment with Intelligent Performance Monitoring and Optimization**
2. **Enterprise DevOps Release Orchestration and Deployment Automation using Release State Machine Algorithm**

The system provides deterministic release lifecycle control through a formal Finite State Machine (FSM), multi-criteria deployment ranking using a Weighted Sum Model (WSM), cryptographic artifact verification via SHA-256 digests, automated pipeline simulation, Prometheus metrics scraping, Grafana dashboards, and big data statistical anomaly detection powered by Python (Pandas/NumPy/SciPy).

---

## 2. High-Level Component Topology

```
+---------------------------------------------------------------------------------------+
|                                    PRESENTATION TIER                                   |
|   React 18 + Vite SPA | Chart.js 4 + React-Chartjs-2 | Lucide Icons | Dark Theme UI     |
|   Port: 3000 (Dev) / Port: 80 (Docker Nginx)                                          |
+-------------------------------------------+-------------------------------------------+
                                            |
                                 HTTP REST / WebSocket
                                            |
+-------------------------------------------v-------------------------------------------+
|                                    APPLICATION TIER                                   |
|   Node.js 18 + Express.js REST Engine | prom-client Metrics | node-cron Telemetry    |
|   Controllers: Releases (FSM), Pipeline (Sim), Deployments, Integrity (SHA-256),      |
|                Decisions (WSM), Metrics, Analytics Proxy                              |
|   Port: 5000                                                                          |
+----------------------+--------------------+--------------------+----------------------+
                       |                    |                    |
             Mongoose / BSON      HTTP Proxy / JSON      Prometheus Scrape (/metrics)
                       |                    |                    |
+----------------------v----+ +-------------v--------+ +---------v----------------------+
|       DATA TIER           | |   ANALYTICS ENGINE   | |     MONITORING & TELEMETRY     |
|   MongoDB 6.0             | |   Python 3.11        | |   Prometheus (Port 9090)       |
|   Port: 27017             | |   FastAPI + Uvicorn  | |   Grafana (Port 3001)          |
|   Collections:            | |   Pandas, NumPy,     | |   - Dashboard JSON Specs       |
|   - Releases              | |   SciPy              | |   - Scrape Config (15s poll)   |
|   - PipelineExecutions    | |   Z-Score Detection  | +--------------------------------+
|   - DeploymentHistories   | |   WSM Optimization   |
|   - IntegrityVerifications| |   Port: 8000         |
|   - PerformanceMetrics    | +----------------------+
|   - AnomalyRecords        |
|   - OptimizationRecs      |
+---------------------------+
```

---

## 2.1 Project 1: Resource-Efficient Cloud-Native Platform - Three Modules

### MODULE 1: Resource-Efficient Cloud-Native Deployment
**Purpose**: Deploy applications efficiently to cloud infrastructure with auto-scaling

**Components**:
- Kubernetes API client (`kubernetesConnector.js`)
- Deployment orchestration controller
- Container registry integration (GitHub Container Registry)
- Blue-green and canary deployment strategies
- Auto-scaling policies and cost optimization

**Data Flow**:
```
Release in PRODUCTION
        ↓
Deployment Trigger
        ↓
Kubernetes API → Deploy containers
        ↓
Monitor replica readiness
        ↓
Route traffic (blue-green/canary)
```

---

### MODULE 2: Automated CI/CD and Cloud Monitoring
**Purpose**: Automate build/test/deploy pipeline and monitor real-time system health

**Components**:
- **CI/CD Pipeline Orchestration**:
  - Jenkins integration (`jenkinsConnector.js`)
  - GitHub Actions workflows (test, deploy, security)
  - Build stage simulation
  - Artifact management
  
- **Real-Time Cloud Monitoring**:
  - Prometheus metrics scraping (15-second intervals)
  - Datadog integration (`datadogConnector.js`) - optional
  - New Relic integration (`newRelicConnector.js`) - optional
  - Alert management and incident response
  - CPU, Memory, Response Time, Error Rate tracking

**Data Flow**:
```
Code Push
  ↓
GitHub Actions Trigger
  ├→ Test (lint, unit tests, build)
  ├→ Build Docker images
  └→ Push to GitHub Container Registry
  
Deployment
  ↓
Jenkins/GitHub Actions Deploy
  ↓
Prometheus scrapes :5000/metrics every 15s
  ↓
Datadog/New Relic collect infrastructure metrics (optional)
  ↓
Real-time dashboards + alerts
```

---

### MODULE 3: Big Data Performance Analytics and Visualization
**Purpose**: Analyze collected metrics for anomalies, trends, and optimization recommendations

**Components**:
- **Data Collection & Processing**:
  - Synthetic metrics generator (90-day historical)
  - Real metrics from Prometheus sync
  - Pandas DataFrame transformation
  - NumPy numerical analysis
  
- **Analytics Engine** (Python FastAPI):
  - Z-score anomaly detection (σ > 2.5)
  - Statistical analysis (mean, median, std, percentiles)
  - Trend identification
  - Performance baseline calculations
  
- **Visualization & Insights**:
  - React dashboard with Chart.js
  - 4 real-time gauge charts (CPU, Memory, Response Time, Error Rate)
  - 24-hour historical trends
  - Anomaly severity classification
  - AI optimization recommendations
  - SciPy trend analysis

**Data Flow**:
```
5,385+ Performance Metrics
  ↓
Pandas DataFrame
  ↓
Statistical Analysis (mean, std, etc.)
  ↓
Z-Score Calculation → Anomaly Detection
  ↓
Classification (Low/Med/High/Critical)
  ↓
React Dashboard Visualization
  ↓
Optimization Recommendations
```

---

## 3. Data Flow Architecture

### 3.1 Release Lifecycle Orchestration (FSM Flow)
```
Developer / Release Lead
          |
          v
[POST /api/releases] ------------> Validated by Release Model (State = DEVELOPMENT)
          |
          v
[POST /api/releases/:id/transition]
          |
          +---> Invariant Check: Allowed next states from FSM_TRANSITIONS table
          +---> If Invalid: HTTP 400 Bad Request with rejected transition rationale
          +---> If Valid: Updates currentState, appends timestamped entry to stateHistory
          +---> Broadcasts updated entity to Audit Log
```

### 3.2 Cryptographic Integrity Pipeline (SHA-256)
```
Artifact Package (Binary/Tarball/Manifest)
          |
          v
[POST /api/integrity] ------------> Computes SHA-256 hex digest: H = crypto.createHash('sha256')
          |                         Stores originalHash in IntegrityVerification collection
          v
Deployment Pre-flight Gate -------> Computes live artifact digest: H'
          |                         Evaluates invariant H == H'
          +---> Matches: Proceed with deployment to target cluster
          +---> Mismatch: Rejects deployment, triggers rollback, flags security incident
```

### 3.3 Weighted Sum Model (WSM) Decision Flow
```
Candidate Deployment Options (e.g., Staging Node A, Cluster Canary, Blue-Green Prod)
          |
          v
Input Normalization Matrix:
  - Higher-is-better metrics (availability, reliability): r_ij = (x_ij - min) / (max - min)
  - Lower-is-better metrics (CPU, RAM, response time, error rate): r_ij = (max - x_ij) / (max - min)
          |
          v
Weight Vector Multiplication:
  Score(A_i) = SUM_j [ w_j * r_ij ] where SUM [ w_j ] = 1.0
          |
          v
Ranks alternatives, flags winning configuration, provides automated rationale breakdown
```

### 3.4 Telemetry and Machine Learning Anomaly Detection
```
Target Node / Application Runtime
          |
          v
Background Generator (Node.js) / Live System Probes
          | (Every 30 seconds)
          v
Stored into MongoDB `PerformanceMetrics` collection
          |
          +---> Polled by FastAPI Python Engine (/api/analytics/process)
          |     - Constructs Pandas DataFrame
          |     - Calculates statistical parameters (mean, median, std, percentiles)
          |     - Applies Z-score computation: z_i = (x_i - mu) / sigma
          |     - Flags observations where |z_i| > 2.5
          |     - Classifies severity: Low (2.5-3.0), Med (3.0-3.5), High (3.5-4.0), Critical (>4.0)
          |     - Generates prescriptive remediation advice
          |
          +---> Scraped by Prometheus at :5000/metrics
                - Observed in Grafana dashboard
```

---

## 4. Containerization and Docker Topology

The entire platform is orchestrated via `docker-compose.yml`:
- **backend**: Node.js 18 container running Express, exposing port 5000.
- **frontend**: Multi-stage build producing static assets served by Nginx on port 80/3000.
- **analytics**: Python 3.11 slim container running Uvicorn/FastAPI on port 8000.
- **mongo**: Official MongoDB 6.0 engine on port 27017 with persistent volume mapping.
- **prometheus**: Official Prometheus image with custom scrape configuration on port 9090.
- **grafana**: Official Grafana image provisioned with automated Prometheus datasource and dashboard on port 3001.

