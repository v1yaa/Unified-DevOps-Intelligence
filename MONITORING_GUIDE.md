# Grafana & Prometheus Monitoring Guide

## Status Overview

✅ **Prometheus** is successfully scraping metrics from the backend  
✅ **Grafana** datasource is configured and ready  
✅ **Live metrics** are flowing: CPU, Memory, Heap, Event Loop, HTTP Requests, Latency

---

## Quick Start

### Access the Services

| Service | URL | Credentials |
|---------|-----|-------------|
| **Prometheus** | http://localhost:9090 | No auth required |
| **Grafana** | http://localhost:3001 | admin / admin |
| **Backend Metrics Endpoint** | http://localhost:5001/metrics | Read-only |

---

## What Data is Being Collected?

### From Backend (`devops-backend` service)

The backend exposes **Prometheus-format metrics** at `/metrics` endpoint. Currently collected:

#### Node.js Runtime Metrics
- `process_cpu_user_seconds_total` — CPU time spent in user mode
- `process_resident_memory_bytes` — Current memory usage (bytes)
- `process_heap_size_total_bytes` — Heap size available
- `process_heap_size_used_bytes` — Heap currently used
- `nodejs_eventloop_lag_seconds` — Event loop delay (latency)
- `nodejs_gc_duration_seconds` — Garbage collection time

#### Application Metrics (Custom)
- `http_request_duration_seconds` — HTTP request latency (histogram with buckets)
- `http_requests_total` — Total request count by route/method/status
- `active_connections` — Current active connections

#### Example Values Collected
```
process_resident_memory_bytes 69496832              # ~66 MB
nodejs_eventloop_lag_seconds 0.013064427            # ~13ms
http_request_duration_seconds_bucket (p95) ~15ms   # 95th percentile latency
http_requests_total 2400+                           # Total requests since boot
```

---

## Prometheus Setup (Already Configured)

### Configuration File
**Location:** `monitoring/prometheus/prometheus.yml`

**Scrape Jobs Configured:**
1. **devops-backend** (✅ UP)
   - Target: `backend:5000/metrics`
   - Interval: 15 seconds
   - Status: **ACTIVELY SCRAPING**

2. **prometheus** (✅ UP)
   - Self-monitoring: `localhost:9090`
   - Interval: 30 seconds

3. **node-exporter** (❌ NOT DEPLOYED)
   - Target: `node-exporter:9100`
   - Status: Down (optional, not included in docker-compose)

### Verify Scraping is Working

**In Prometheus UI:**
1. Go to http://localhost:9090
2. Click **Status → Targets**
3. Verify `devops-backend` shows **UP** (green)

**Via API:**
```powershell
# Check target health
Invoke-RestMethod http://localhost:9090/api/v1/targets | jq '.data.activeTargets'

# Query a metric
Invoke-RestMethod "http://localhost:9090/api/v1/query?query=up"
```

---

## Grafana Setup (Already Configured)

### Datasource Configuration
**Location:** `monitoring/grafana/datasources.yaml`

**Configured Datasource:**
- **Name:** Prometheus
- **URL:** http://prometheus:9090 (internal Docker network)
- **Type:** Prometheus (native)
- **Default:** Yes
- **Scrape Interval:** 15 seconds

### Dashboards

#### 1. DevOps Backend Metrics Dashboard
**File:** `monitoring/grafana/dashboards/devops-metrics.json`

**Panels Included:**
- 📊 Memory Usage (MB) — Current process memory with gauge
- ⏱️ HTTP Request Latency (p95) — Request duration percentile
- 📈 Request Rate — Requests per second over time
- ❌ Error Requests — 4xx & 5xx error count
- 📉 Latency Distribution — p50, p95, p99 percentiles

**How to View:**
1. Log into Grafana: http://localhost:3001
2. Username: `admin` / Password: `admin`
3. Go to **Dashboards** (left sidebar)
4. Search for **"DevOps"** or **"Backend"**
5. Click **"DevOps Backend Metrics"**

#### 2. Import Dashboards Manually

If the dashboard doesn't appear automatically:

1. Go to Grafana → **Dashboards** → **New** → **Import**
2. Upload JSON file: `monitoring/grafana/dashboards/devops-metrics.json`
3. Select **Prometheus** as datasource
4. Click **Import**

---

## How to Query Metrics

### Via Prometheus UI (http://localhost:9090)

**Example Queries:**

```promql
# Current memory usage in MB
process_resident_memory_bytes / 1024 / 1024

# 95th percentile request latency (milliseconds)
histogram_quantile(0.95, http_request_duration_seconds_bucket) * 1000

# Request rate per second (last 5 minutes)
rate(http_requests_total[5m])

# Error rate (4xx & 5xx requests)
http_requests_total{status_code=~"[45].."}

# Event loop lag
nodejs_eventloop_lag_seconds

# Heap memory usage %
(nodejs_heap_size_used_bytes / nodejs_heap_size_total_bytes) * 100
```

### Via Frontend (http://localhost:3000)

**Project 1 → Module 3 → Performance Monitoring Tab:**
- **Live Metrics Tab** — Shows current metrics as gauges + 24-hour chart
- **Grafana Dashboards Tab** — Embedded Grafana dashboard
- **Prometheus Tab** — Embedded Prometheus query interface

---

## Create Custom Dashboards

### Step 1: Create in Grafana UI
1. Go to **Dashboards** → **New Dashboard**
2. Click **Add Panel**
3. Select **Prometheus** datasource
4. Enter a query (e.g., `http_request_duration_seconds_bucket`)
5. Configure visualization (Timeseries, Stat, Gauge, etc.)
6. Save dashboard

### Step 2: Export as JSON (Optional)
1. Click **Dashboard Settings** (gear icon)
2. Click **Export dashboard**
3. Choose format: **For sharing externally** (to get clean JSON)
4. Save as JSON file in `monitoring/grafana/dashboards/`

### Step 3: Auto-Load on Next Restart
Grafana will automatically import all `.json` files from the `dashboards` volume on container restart.

---

## Alerting (Optional - Not Yet Configured)

### To Add Alerts:

1. **Grafana UI:** Dashboard → Click panel → **Alert** tab → Configure threshold
2. **Prometheus Rules:** Add `.yml` files to `monitoring/prometheus/rules/` and reference in `prometheus.yml`

Example rule (for future use):
```yaml
groups:
  - name: devops-rules
    rules:
      - alert: HighMemoryUsage
        expr: (process_resident_memory_bytes / 1024 / 1024) > 150
        for: 5m
        annotations:
          summary: "Backend memory > 150MB"
```

---

## Troubleshooting

### Prometheus Shows No Data
1. Verify backend is running: `docker compose ps | grep backend`
2. Check backend metrics endpoint: `curl http://localhost:5001/metrics`
3. Verify backend can reach Prometheus: `docker compose logs prometheus | grep -i backend`

### Grafana Dashboard is Empty
1. Check datasource: **Grafana** → **Configuration** → **Data Sources** → **Prometheus**
2. Click **Test** button
3. Run a query manually in Prometheus UI
4. If Prometheus has data but Grafana doesn't: refresh Grafana datasource cache

### Metrics Not Updating
1. Check scrape interval: Prometheus takes 15s to scrape (configured in `prometheus.yml`)
2. Generate traffic to backend: `curl http://localhost:5001/health` (repeating)
3. Wait 30 seconds, then query in Prometheus UI

---

## Data Retention

### Prometheus
- **Storage Location:** Docker volume `prometheus-storage`
- **Retention:** 15 days (default)
- **To Change:** Edit `prometheus.yml` add `--storage.tsdb.retention.time=30d`

### Grafana
- **Storage Location:** Docker volume `grafana-storage`
- **Dashboards:** Stored in `monitoring/grafana/dashboards/` (persistent)
- **Datasources:** Stored in `monitoring/grafana/datasources/` (persistent)

---

## Next Steps

1. ✅ **Verify Data Flow:**
   - Open http://localhost:9090 → Status → Targets
   - Confirm `devops-backend` is UP

2. ✅ **View Metrics:**
   - Open http://localhost:3001 (Grafana)
   - Login: admin / admin
   - Search for "DevOps Backend Metrics" dashboard

3. ✅ **Query Metrics:**
   - Use http://localhost:9090 query interface
   - Paste any `promql` query from examples above

4. ✅ **Create Custom Dashboards:**
   - Build custom panels in Grafana UI
   - Export and save to `monitoring/grafana/dashboards/`

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Docker Network                            │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  Backend (Node.js)  ──/metrics──→  Prometheus (TSDB)        │
│  :5000/metrics                      :9090 (internal)         │
│    ↓ (data collection)              ↓ (scrapes every 15s)    │
│    │                                └──→ Query API           │
│    │                                                          │
│    └──────────────→ Grafana ◄──── Prometheus API           │
│                     :3000           (internal)               │
│                                                               │
│    Frontend (React)                                          │
│    :3000                                                     │
│      ↓ (embeds)                                             │
│    Grafana iframe ← http://localhost:3001                   │
│    Prometheus iframe ← http://localhost:9090                │
│                                                               │
└─────────────────────────────────────────────────────────────┘

External Access:
  - Prometheus: http://localhost:9090
  - Grafana: http://localhost:3001
  - Frontend Monitoring: http://localhost:3000/p1/monitoring
```

---

## Support

- **Prometheus Docs:** https://prometheus.io/docs/
- **Grafana Docs:** https://grafana.com/docs/
- **PromQL Guide:** https://prometheus.io/docs/prometheus/latest/querying/basics/

