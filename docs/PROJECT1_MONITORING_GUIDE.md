# Project 1: Cloud-Native Deployment - Monitoring & Observability Guide

## 🎯 Overview

Project 1 (Cloud-Native Application Deployment with Intelligent Performance Monitoring and Optimization) includes real-time monitoring via Prometheus and Grafana dashboards. This guide explains how to access and interpret the monitoring data.

---

## 📊 Quick Access Links

| Component | URL | Purpose |
|-----------|-----|---------|
| **Grafana Dashboard** | http://localhost:3001/d/d88de7e1-75ac-400e-a763-05d93becfa2d | Cloud-Native Analytics Dashboard |
| **Grafana Home** | http://localhost:3001 | All dashboards (admin/admin) |
| **Prometheus UI** | http://localhost:9090 | Metrics query interface |
| **Prometheus Targets** | http://localhost:9090/targets | Scrape status |
| **Backend Metrics** | http://localhost:5001/metrics | Raw Prometheus metrics |
| **Project 1 Frontend** | http://localhost:3000/p1/monitoring | Monitoring page with embedded dashboards |

**Credentials:**
- Grafana Username: `admin`
- Grafana Password: `admin`

---

## 🔄 Data Flow Architecture

```
Node.js Backend (port 5001)
  ↓
  Exposes metrics at /metrics endpoint
  ├─ process_resident_memory_bytes
  ├─ process_cpu_seconds_total
  ├─ nodejs_eventloop_lag_seconds
  ├─ nodejs_heap_size_bytes
  ├─ http_request_duration_seconds (histogram)
  ├─ http_requests_total (counter)
  └─ active_connections (gauge)
  
  ↓ (Scraped every 15 seconds)
  
Prometheus (port 9090)
  ↓
  Stores time-series data
  Keeps 15 days of historical data
  
  ↓ (Queries via REST API)
  
Grafana (port 3001)
  ↓
  Visualizes metrics on dashboard
  Auto-refreshes every 10 seconds
```

---

## 📈 Dashboard Panels Explained

### **Panel 1: Memory Usage (MB)**
**What it shows**: Real-time resident memory usage of the Node.js backend process

**Metric**: `process_resident_memory_bytes / 1024 / 1024`

**Why it matters**:
- Monitor memory leaks
- Detect runaway processes
- Capacity planning

**Healthy Range**: 100-500 MB (depending on workload)

**Alert Threshold**: > 800 MB

---

### **Panel 2: HTTP Request Rate (req/s)**
**What it shows**: Number of incoming HTTP requests per second

**Metric**: `rate(http_requests_total[1m])`

**Why it matters**:
- Understand application load
- Detect traffic spikes
- Monitor API usage patterns

**Healthy Range**: Varies by workload (0-1000+ req/s)

**Useful for**:
- Capacity planning
- Identifying traffic anomalies
- Performance baseline establishment

---

### **Panel 3: API Response Latency p95 (ms)**
**What it shows**: 95th percentile response time (p95 latency)

**Metric**: `histogram_quantile(0.95, http_request_duration_seconds_bucket) * 1000`

**Why it matters**:
- Measure API performance
- Detect slowdowns
- Track SLA compliance

**Healthy Range**: 10-100 ms

**Alert Threshold**: > 500 ms

**What p95 means**: 95% of requests complete within this time; 5% take longer

---

### **Panel 4: HTTP Errors (4xx & 5xx)**
**What it shows**: Rate of client errors (4xx) and server errors (5xx)

**Metric**: `rate(http_requests_total{status_code=~"4..|5.."}[1m])`

**Why it matters**:
- Detect API issues
- Monitor application health
- Identify problematic endpoints

**Healthy Range**: 0-10 errors/second (depends on volume)

**Alert Threshold**: > 50 errors/second or > 5% error rate

---

### **Panel 5: Active Connections**
**What it shows**: Current number of active client connections

**Metric**: `active_connections`

**Why it matters**:
- Monitor concurrent load
- Detect connection leaks
- Capacity planning

**Healthy Range**: 0-500 (depends on workload)

---

### **Panel 6: CPU Usage (%)**
**What it shows**: CPU utilization percentage of the Node.js process

**Metric**: `rate(process_cpu_seconds_total[5m]) * 100`

**Why it matters**:
- Detect CPU bottlenecks
- Monitor computational load
- Identify inefficient code

**Healthy Range**: 5-50%

**Alert Threshold**: > 80%

---

### **Panel 7: Event Loop Lag (ms)**
**What it shows**: JavaScript event loop delay (Node.js specific)

**Metric**: `nodejs_eventloop_lag_seconds * 1000`

**Why it matters**:
- Measure application responsiveness
- Detect blocking operations
- Identify performance issues

**Healthy Range**: < 50 ms

**Alert Threshold**: > 200 ms (indicates slow event loop)

**What it means**: If > 100 ms, Node.js is not processing async operations quickly

---

### **Panel 8: Heap Memory (MB)**
**What it shows**: V8 heap memory allocated to the Node.js process

**Metric**: `nodejs_heap_size_bytes / 1024 / 1024`

**Why it matters**:
- Monitor garbage collection behavior
- Detect memory pressure
- Understand memory allocation patterns

**Healthy Range**: 50-500 MB

**Alert Threshold**: > 1000 MB (potential memory leak)

---

## 🛠️ Prometheus Query Examples

### **Query: Request Latency Over Time**
```promql
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))
```
Shows 95th percentile latency for requests over the last 5 minutes.

### **Query: Request Rate by Method**
```promql
sum(rate(http_requests_total[1m])) by (method)
```
Groups request rate by HTTP method (GET, POST, etc.).

### **Query: Error Rate Percentage**
```promql
(sum(rate(http_requests_total{status_code=~"5.."}[1m])) / sum(rate(http_requests_total[1m]))) * 100
```
Shows 5xx error rate as percentage of total requests.

### **Query: Memory Growth Trend**
```promql
delta(process_resident_memory_bytes[1h])
```
Shows change in memory over last hour (positive = growing, negative = shrinking).

### **Query: CPU Usage Trend**
```promql
rate(process_cpu_seconds_total[5m]) * 100
```
Shows average CPU usage over 5-minute window.

---

## 📋 Interpreting the Dashboard

### **Normal/Healthy State**
✅ Memory usage stable (not increasing over time)  
✅ Request rate consistent or expected variation  
✅ Latency p95 < 100 ms  
✅ Error rate < 1%  
✅ Event loop lag < 50 ms  
✅ CPU usage 5-50%  

### **Warning Signs** ⚠️
- Memory increasing over time → potential memory leak
- Latency spiking > 500 ms → performance degradation
- Error rate rising → application issues
- Event loop lag > 100 ms → blocking operations
- CPU usage > 80% → computational bottleneck

### **Critical Issues** 🔴
- Memory > 1 GB or constantly growing → immediate investigation needed
- Error rate > 5% → potential outage
- Latency > 1 second → SLA violation
- Event loop lag > 200 ms → severe performance degradation

---

## 🔧 Manual Metric Queries

### **Via Prometheus Web UI**

1. Go to http://localhost:9090
2. Click "Graph" tab
3. Enter query (e.g., `process_resident_memory_bytes`)
4. Click "Execute"
5. View graph and raw data

### **Sample Queries to Try**

**Current Memory (MB)**:
```promql
process_resident_memory_bytes / 1024 / 1024
```

**Request Rate (5-min avg)**:
```promql
rate(http_requests_total[5m])
```

**P50 Latency**:
```promql
histogram_quantile(0.50, http_request_duration_seconds_bucket)
```

**P99 Latency**:
```promql
histogram_quantile(0.99, http_request_duration_seconds_bucket)
```

---

## 📡 Scrape Configuration

**File**: `monitoring/prometheus/prometheus.yml`

**Targets**:
```yaml
- job_name: 'devops-backend'
  static_configs:
    - targets: ['backend:5000']
  scrape_interval: 15s
  scrape_timeout: 10s
```

**Scrape Schedule**: Every 15 seconds  
**Retention**: 15 days of data  
**Current Target Status**: http://localhost:9090/targets

---

## 🚨 Setting Up Alerts (Optional)

### **Example: Memory Alert**

Create `monitoring/prometheus/alerts.yml`:
```yaml
groups:
  - name: app_alerts
    interval: 1m
    rules:
      - alert: HighMemoryUsage
        expr: process_resident_memory_bytes / 1024 / 1024 > 500
        for: 5m
        annotations:
          summary: "High memory usage: {{ $value }} MB"

      - alert: HighErrorRate
        expr: (sum(rate(http_requests_total{status_code=~"5.."}[5m])) / sum(rate(http_requests_total[5m]))) * 100 > 5
        for: 2m
        annotations:
          summary: "High error rate: {{ $value }}%"
```

Add to `prometheus.yml`:
```yaml
alerting:
  alertmanagers:
    - static_configs:
        - targets: ['alertmanager:9093']

rule_files:
  - "alerts.yml"
```

---

## 🔍 Troubleshooting

### **Q: Dashboard shows no data**

**A:** Check if Prometheus is scraping:
1. Go to http://localhost:9090/targets
2. Verify backend target shows "UP"
3. If DOWN: Check backend is running (`docker ps`)
4. Wait 15 seconds for first scrape

### **Q: Backend metrics endpoint returns 404**

**A:** Verify backend is running:
```bash
docker exec devops-backend curl http://localhost:5000/metrics
```

### **Q: Grafana shows "No data"**

**A:** 
1. Verify Prometheus datasource is configured: http://localhost:3001/admin/datasources
2. Check if data exists: http://localhost:9090/graph?expr=up
3. Wait for metrics to be scraped (15 seconds)

### **Q: How to export dashboard?**

**A:** In Grafana:
1. Click dashboard title
2. Click "Share"
3. Click "Export"
4. Choose "Save JSON to file"

---

## 📊 Real-World Monitoring Workflow

1. **Daily**: Review dashboard for anomalies
2. **Weekly**: Check memory trends for leaks
3. **Monthly**: Review error rate patterns
4. **Quarterly**: Analyze performance trends and capacity

### **Typical Investigation Flow**

🔴 **Alert triggered** → ⚠️ **Check dashboard panel** → 🔍 **Query Prometheus** → 📝 **Review logs** → ✅ **Fix issue**

---

## 🎓 Learning Resources

- [Prometheus Documentation](https://prometheus.io/docs/)
- [Grafana Dashboard Guide](https://grafana.com/docs/grafana/latest/dashboards/)
- [PromQL Query Language](https://prometheus.io/docs/prometheus/latest/querying/basics/)
- [Node.js Metrics](https://nodejs.org/en/docs/guides/simple-profiling/)

---

## ✅ Project 1 Modules Coverage

This monitoring setup covers all three Project 1 modules:

### **Module 1: Cloud-Native Application Deployment**
- Container health checks
- Deployment success rates
- Container startup metrics

### **Module 2: Big Data Performance Analytics & Visualization**
- Real-time metrics visualization
- Historical data analysis
- Performance trend detection

### **Module 3: Automated CI/CD and Cloud Monitoring**
- Pipeline execution metrics
- Deployment success tracking
- System health indicators

---

## 📞 Support

For issues or questions:
1. Check Prometheus targets status: http://localhost:9090/targets
2. Verify backend is running: `docker ps | grep backend`
3. Check backend logs: `docker logs devops-backend`
4. Restart stack: `docker compose down && docker compose up -d`

