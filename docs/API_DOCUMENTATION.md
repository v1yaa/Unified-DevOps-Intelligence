# Unified DevOps Intelligence Platform - REST API Documentation

Base URL: `http://localhost:5000/api`

All JSON responses follow the standard envelope:
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... },
  "meta": { "total": 100, "page": 1, "limit": 20 }
}
```

---

## 1. Release Lifecycle Management (`/releases`)

### `GET /api/releases`
- **Description**: Returns paginated list of releases.
- **Query Params**: `page` (int), `limit` (int), `state` (string: DEVELOPMENT|QA|STAGING|PRODUCTION|FAILED|ROLLBACK|REJECTED).
- **Response**: Array of release objects.

### `POST /api/releases`
- **Description**: Initiates a new release in `DEVELOPMENT` state.
- **Body**:
  ```json
  {
    "name": "Payments-Service-v2",
    "version": "2.4.0",
    "description": "Payment gateway upgrade",
    "createdBy": "devops-engineer",
    "tags": ["critical", "fintech"]
  }
  ```
- **Response**: Created release with `releaseId` UUID and initial state history.

### `GET /api/releases/:id`
- **Description**: Retrieve release details by `releaseId`.

### `POST /api/releases/:id/transition`
- **Description**: Evaluates and applies an FSM state transition.
- **Body**:
  ```json
  {
    "targetState": "QA",
    "triggeredBy": "ci-runner",
    "notes": "Unit tests and SonarQube quality gate passed"
  }
  ```
- **Error (400)**: If transition is forbidden by FSM transition matrix.

### `POST /api/releases/:id/rollback`
- **Description**: Rolls back release to previous stable state (`PRODUCTION` or `STAGING`).
- **Body**: `{ "triggeredBy": "site-reliability-engineer", "reason": "5xx latency spike" }`

### `GET /api/releases/:id/history`
- **Description**: Returns complete audit trail of state transitions with timestamps.

---

## 2. CI/CD Pipeline Automation (`/pipeline`)

### `GET /api/pipeline`
- **Description**: List all pipeline execution runs.

### `POST /api/pipeline`
- **Description**: Triggers a new pipeline execution with 8 stages initialized.
- **Body**:
  ```json
  {
    "releaseId": "rel-uuid-1234",
    "branch": "main",
    "commitSha": "e4f8a1c9",
    "triggeredBy": "webhook"
  }
  ```

### `POST /api/pipeline/simulate`
- **Description**: Executes background pipeline simulation through all 8 stages with delays, logs, and simulated pass/fail conditions.

### `GET /api/pipeline/:id`
- **Description**: Retrieve execution run by ID including real-time stage states and timing.

### `GET /api/pipeline/stats`
- **Description**: Returns aggregate pipeline analytics:
  ```json
  {
    "total": 42,
    "successful": 38,
    "failed": 4,
    "successRate": 90,
    "avgDuration": 12,
    "lastRun": "2026-11-20T00:54:00.000Z"
  }
  ```

---

## 3. Cloud Deployment Management (`/deployments`)

### `GET /api/deployments`
- **Description**: List deployment history across environments (`development`, `staging`, `production`).

### `POST /api/deployments/deploy`
- **Description**: Triggers an application container deployment.
- **Body**:
  ```json
  {
    "releaseId": "rel-uuid-1234",
    "environment": "staging",
    "imageTag": "devops-platform:v2.4.0"
  }
  ```

### `GET /api/deployments/container-status`
- **Description**: Queries live Docker container statuses via engine or simulated microservice status.

### `GET /api/deployments/health`
- **Description**: Performs active HTTP health check and reports latency, uptime, and database connectivity.

---

## 4. Release Cryptographic Integrity (`/integrity`)

### `POST /api/integrity`
- **Description**: Computes SHA-256 digest of artifact payload and stores baseline verification record.
- **Body**:
  ```json
  {
    "releaseId": "rel-uuid-1234",
    "artifactName": "dist-package.tar.gz",
    "originalHash": "3f4a... (or computed from data field)",
    "data": "raw payload or artifact representation string"
  }
  ```

### `POST /api/integrity/hash`
- **Description**: Utility endpoint to calculate SHA-256 of any arbitrary data string.

### `POST /api/integrity/demonstrate-tamper`
- **Description**: Live demonstration endpoint. Hashes the original data, mutates 1 byte, computes the tampered hash, and proves cryptographic divergence.
- **Body**: `{ "data": "Release artifact binary contents v2.4.0" }`

---

## 5. Deployment Intelligence - Weighted Sum Model (`/decisions`)

### `POST /api/decisions`
- **Description**: Executes multi-criteria WSM ranking across candidate deployment options.
- **Body**:
  ```json
  {
    "title": "Staging Cluster Scale Selection",
    "options": [
      {
        "name": "AWS us-east-1 Standard",
        "scores": { "performance": 8.5, "cost": 6.0, "reliability": 9.0, "security": 9.2, "scalability": 8.0 }
      },
      {
        "name": "GCP us-central Spot Pool",
        "scores": { "performance": 9.0, "cost": 9.5, "reliability": 7.5, "security": 8.8, "scalability": 9.5 }
      }
    ],
    "weights": {
      "performance": 0.30,
      "cost": 0.25,
      "reliability": 0.20,
      "security": 0.15,
      "scalability": 0.10
    }
  }
  ```
- **Response**: Full rank list, weighted sum calculation breakdown, winner identification.

### `GET /api/decisions/weights`
- **Description**: Fetches current active WSM criterion weights.

### `PUT /api/decisions/weights`
- **Description**: Updates default criterion weights (validated to sum to 1.0).

---

## 6. Performance Telemetry & Monitoring (`/metrics`)

### `GET /api/metrics`
- **Description**: Returns recent telemetry data points. Auto-seeds 100 historical points if database is empty.

### `GET /api/metrics/history?hours=24`
- **Description**: Time-series telemetry points for CPU, memory, latency, and error rate.

### `POST /api/metrics/seed`
- **Description**: Populates 500 realistic historical monitoring records over the past 30 days.

### `GET /api/metrics/health`
- **Description**: Calculates aggregate composite system health score (0-100%).

---

## 7. Big Data Analytics & Anomaly Detection (`/analytics`)

### `POST /api/analytics/process`
- **Description**: Triggers Python FastAPI engine to analyze monitoring dataset, compute statistical parameters, run Z-score anomaly detection, and return findings. Fallback to embedded JavaScript analyzer if Python service is stopped.

### `GET /api/analytics/anomalies`
- **Description**: Returns detected anomalies categorized by severity (`low`, `medium`, `high`, `critical`).

### `GET /api/analytics/recommendations`
- **Description**: Prescriptive optimization recommendations based on metric distributions.

