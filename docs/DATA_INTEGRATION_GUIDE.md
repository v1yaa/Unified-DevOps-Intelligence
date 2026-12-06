# Data Integration Guide - Hybrid Real Data Strategy

## Overview

This guide explains how to populate the Unified DevOps Intelligence Platform with real and realistic data for both Project 1 (Cloud-Native + Big Data Analytics) and Project 2 (Release State Machine FSM).

**Strategy**: Hybrid approach combining Week 1 (quick 6-hour setup with synthetic + Prometheus) and Week 2 (production integration with Datadog, New Relic, Jenkins, Kubernetes).

---

## Week 1: Quick Setup (6 hours)

### Project 1: Performance Metrics (Module 2 - Big Data Analytics)

#### Option A: Synthetic Metrics (Recommended for quick start)

Generate 90 days of realistic synthetic metrics with business hour patterns, incident spikes, and memory growth:

```bash
# Generate metrics (creates JSON and CSV files)
node scripts/generate-realistic-metrics.js

# Output:
# - analytics/data/realistic-metrics.json (0.58 MB, 2,160 records)
# - analytics/data/realistic-metrics.csv (188.85 KB)
```

**Characteristics**:
- CPU: 17.56%-98.40% (avg 40.16%)
- Memory: 41.36%-96.74% (avg 60.53%)
- Response Time: 50-723ms (avg 155.86ms)
- Error Rate: 0-32.32% (avg 1.74%)
- Availability: 85%-99.47% (avg 97.40%)
- Incident patterns: Every 10 days, 8-hour incident windows

#### Option B: Import Synthetic Metrics to MongoDB

```bash
# Method 1: Via REST API bulk-ingest
node scripts/import-metrics.js

# Method 2: Via mongoimport (if MongoDB CLI available)
mongoimport --db devops-intelligence --collection performancemetrics \
  --file analytics/data/realistic-metrics.json --jsonArray
```

**Result**: Dashboard displays 90 days of realistic metric trends.

#### Option C: Prometheus Real-Time Sync (Automatic)

The backend automatically syncs metrics from Prometheus every 15 minutes:

```bash
# Check connector status
curl http://localhost:5001/api/connectors/prometheus/status

# Trigger immediate sync
curl -X POST http://localhost:5001/api/connectors/prometheus/sync-now

# Import last 7 days of historical Prometheus data
curl -X POST http://localhost:5001/api/connectors/prometheus/import-historical \
  -H "Content-Type: application/json" \
  -d '{"hours": 168}'
```

**Prerequisites**:
- Prometheus running on `http://localhost:9090`
- Backend metrics already being scraped at `http://backend:5000/metrics`

---

### Project 2: Release State Machine (FSM)

#### Option A: Seed Sample Releases (Recommended for quick start)

Create 10 sample releases with realistic FSM state transitions:

```bash
# From workspace root
cd backend
NODE_PATH=./node_modules node ../scripts/seed-releases.js

# Output: 10 releases distributed across FSM states:
# - 3 in PRODUCTION (Platform Core, Analytics Engine, Cache Layer)
# - 2 in STAGING (Deployment Scheduler, Log Aggregation)
# - 2 in QA (API Gateway, Service Mesh)
# - 1 in DEVELOPMENT (Monitoring Dashboard)
# - 1 in FAILED (Security Audit Tool)
# - 1 in ROLLBACK (Database Migration)
```

**Features**:
- Complete transition histories with timestamps
- Realistic reasons and triggeredBy values
- Component metadata and severity levels
- Failure and rollback scenarios

#### Option B: Import from GitHub (Real releases)

Import real releases from any GitHub repository:

```bash
# Method 1: Via CLI script
node scripts/import-github-releases.js kubernetes kubernetes --limit 10

# Method 2: Via REST API
curl -X POST http://localhost:5001/api/connectors/github/import-releases \
  -H "Content-Type: application/json" \
  -d '{
    "owner": "nodejs",
    "repo": "node",
    "limit": 20
  }'

# Method 3: Validate token first
curl http://localhost:5001/api/connectors/github/validate

# Method 4: Get repo info
curl http://localhost:5001/api/connectors/github/repo-info?owner=docker&repo=cli
```

**Prerequisites**:
- Optional: Set `GITHUB_TOKEN` environment variable for higher rate limits
  - Create token at: https://github.com/settings/tokens (repo:read scope)
  - Add to `.env` or `.env.local`: `GITHUB_TOKEN=github_pat_xxxx`

**Rate Limits**:
- Without token: 60 requests/hour
- With token: 5000 requests/hour

#### Option C: Combine Both

Seed 10 sample releases + import real GitHub releases:

```bash
# Step 1: Seed samples (provides FSM test data)
cd backend
NODE_PATH=./node_modules node ../scripts/seed-releases.js

# Step 2: Import real releases (adds production data)
node ../scripts/import-github-releases.js kubernetes kubernetes --limit 20
```

---

## API Reference

### Connectors Endpoints

#### Prometheus Connector

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/connectors/prometheus/status` | GET | Get connector status and config |
| `/api/connectors/prometheus/start` | POST | Start 15-minute sync job |
| `/api/connectors/prometheus/stop` | POST | Stop sync job |
| `/api/connectors/prometheus/sync-now` | POST | Trigger immediate sync |
| `/api/connectors/prometheus/import-historical` | POST | Import last N hours of data |

**Example**: Import 7 days of historical data

```bash
curl -X POST http://localhost:5001/api/connectors/prometheus/import-historical \
  -H "Content-Type: application/json" \
  -d '{"hours": 168}'
```

#### GitHub Connector

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/connectors/github/validate` | GET | Check GitHub token validity |
| `/api/connectors/github/repo-info` | GET | Get repository information |
| `/api/connectors/github/import-releases` | POST | Import releases from repo |

**Example**: Import Kubernetes releases

```bash
curl -X POST http://localhost:5001/api/connectors/github/import-releases \
  -H "Content-Type: application/json" \
  -d '{
    "owner": "kubernetes",
    "repo": "kubernetes",
    "limit": 20
  }'
```

### Metrics Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/metrics` | GET | List all metrics (paginated) |
| `/api/metrics/bulk-ingest` | POST | Bulk import metrics array |
| `/api/metrics/health` | GET | System health score |
| `/api/metrics/history` | GET | Historical metrics for charts |
| `/api/metrics/latest` | GET | Latest metrics per source |
| `/api/metrics/summary` | GET | Aggregated statistics |

### Releases Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/releases` | GET | List all releases |
| `/api/releases` | POST | Create new release |
| `/api/releases/:id` | GET | Get release details |
| `/api/releases/:id` | PUT | Update release |
| `/api/releases/:id/transition` | POST | Execute FSM transition |

---

## Implementation Timeline

### Week 1 (6 hours) - Quick Setup

| Task | Time | Status | Files |
|------|------|--------|-------|
| Generate synthetic metrics | 15 min | ✅ | `scripts/generate-realistic-metrics.js` |
| Create Prometheus connector | 45 min | ✅ | `services/prometheusConnector.js` |
| Seed sample releases | 30 min | ✅ | `scripts/seed-releases.js` |
| Build GitHub importer | 60 min | ✅ | `services/githubConnector.js` |
| **Total** | **~2.5 hours** | ✅ | 7 new files |

### Week 2 (Deferred) - Production Integration

| Task | Time | Status |
|------|------|--------|
| Add Datadog connector | 2 hours | ⏳ |
| Add New Relic connector | 2 hours | ⏳ |
| Add Jenkins build importer | 2 hours | ⏳ |
| Add Kubernetes sync | 2 hours | ⏳ |
| **Total** | **~8 hours** | ⏳ |

---

## Data Sources & Transformations

### Project 1: Metrics

| Source | Collection | Transform | Records |
|--------|-----------|-----------|---------|
| Synthetic Generator | performancemetrics | Direct JSON | 2,160 |
| Prometheus | performancemetrics | Range query → metrics | ~672 (7 days @15min) |
| Datadog (Week 2) | performancemetrics | API export → metrics | Variable |
| New Relic (Week 2) | performancemetrics | API export → metrics | Variable |

**Schema**: `PerformanceMetric`
- cpu: { usage%, cores, loadAvg1m/5m/15m }
- memory: { usage%, usedMB, totalMB, heapUsedMB }
- responseTime: { avg, p50, p95, p99, max }
- errorRate, availability, requestCount
- source, environment, timestamp

### Project 2: Releases

| Source | Collection | Transform | Records |
|--------|-----------|-----------|---------|
| Seeded Samples | releases | Direct model | 10 |
| GitHub API | releases | Tag → Release model | 20-50 |
| Jenkins (Week 2) | releases | Build → Release model | Variable |
| Kubernetes (Week 2) | releases | Deployment → Release | Variable |

**Schema**: `Release`
- releaseId, name, version, description
- currentState: DEVELOPMENT/QA/STAGING/PRODUCTION/FAILED/ROLLBACK/REJECTED
- transitionHistory: [ { fromState, toState, triggeredBy, reason, timestamp } ]
- metadata: { component, severity, rollout%, gitHubUrl, etc }

---

## Verification Checklist

### Project 1 Data
- [ ] Metrics API returns data: `GET /api/metrics`
- [ ] Dashboard displays charts with 90-day data
- [ ] Prometheus sync runs every 15 minutes
- [ ] Health score calculated and displayed
- [ ] Analytics module processes metrics

### Project 2 Data
- [ ] Releases API returns 10+ releases: `GET /api/releases`
- [ ] Releases distributed across FSM states
- [ ] Release detail pages show transition history
- [ ] State machine visualization works
- [ ] Transition history timestamps are realistic

### Both Projects
- [ ] No MongoDB connection errors
- [ ] API rate limiting not hit
- [ ] Data freshness within expected bounds
- [ ] Dashboard loads without errors
- [ ] Historical data properly sorted

---

## Troubleshooting

### Metrics Not Importing

```bash
# Check backend connectivity
curl http://localhost:5001/health

# Check MongoDB
mongo localhost:27017/devops-intelligence

# Check metrics endpoint
curl http://localhost:5001/api/metrics

# View backend logs
docker logs $(docker ps -q -f name=backend)
```

### GitHub Import Failing

```bash
# Check token validity
curl http://localhost:5001/api/connectors/github/validate

# Check repo exists
curl http://localhost:5001/api/connectors/github/repo-info?owner=kubernetes&repo=kubernetes

# View detailed error
NODE_DEBUG=axios node scripts/import-github-releases.js owner repo
```

### Prometheus Sync Not Running

```bash
# Check connector status
curl http://localhost:5001/api/connectors/prometheus/status

# Check if Prometheus is reachable
curl http://localhost:9090/-/healthy

# Trigger manual sync
curl -X POST http://localhost:5001/api/connectors/prometheus/sync-now

# View backend logs
docker logs $(docker ps -q -f name=backend) | grep Prometheus
```

---

## Configuration

### Environment Variables

Create `.env` or `.backend/.env`:

```bash
# MongoDB
MONGODB_URI=mongodb://localhost:27017/devops-intelligence

# GitHub (optional, for higher rate limits)
GITHUB_TOKEN=github_pat_your_token_here

# Prometheus
PROMETHEUS_URL=http://localhost:9090
PROMETHEUS_ENABLED=true
PROMETHEUS_SYNC_INTERVAL=15

# Backend
PORT=5001
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
```

### Docker Compose

All services run via `docker-compose.yml`:

```bash
# Start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f backend
docker-compose logs -f prometheus
docker-compose logs -f grafana
```

---

## Next Steps

1. **Week 1 (Complete)**: 
   - ✅ Synthetic metrics generated
   - ✅ Prometheus connector active
   - ✅ Sample releases seeded
   - ✅ GitHub importer available

2. **Immediate**: 
   - Import synthetic metrics: `node scripts/import-metrics.js`
   - Import sample releases: `NODE_PATH=./backend/node_modules node scripts/seed-releases.js`
   - Import GitHub releases: `node scripts/import-github-releases.js kubernetes kubernetes`

3. **Week 2 (Planned)**:
   - Add Datadog connector
   - Add New Relic connector  
   - Add Jenkins integration
   - Add Kubernetes sync

---

## Support

For issues or questions:
- Check logs: `docker-compose logs -f backend`
- API docs: `http://localhost:5001/api` (Swagger coming soon)
- GitHub issues: [Project repo]
