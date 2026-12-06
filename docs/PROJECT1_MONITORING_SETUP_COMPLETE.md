# Project 1: Prometheus & Grafana - Setup Complete ✅

## Overview

Prometheus and Grafana have been successfully configured for **Project 1: Cloud-Native Deployment with Intelligent Performance Monitoring and Optimization**.

---

## 📊 Dashboard Details

| Property | Value |
|----------|-------|
| **Dashboard Name** | Project 1: Cloud-Native Deployment Analytics |
| **Dashboard ID** | 2 |
| **Dashboard UID** | d88de7e1-75ac-400e-a763-05d93becfa2d |
| **URL** | http://localhost:3001/d/d88de7e1-75ac-400e-a763-05d93becfa2d |
| **Panels** | 8 (real-time monitoring) |
| **Refresh Rate** | Every 10 seconds |
| **Data Source** | Prometheus (http://prometheus:9090) |

---

## 🔄 Data Collection Pipeline

```
Backend (/metrics)
    ↓ (Scrapes every 15 seconds)
Prometheus (port 9090)
    ↓ (Queries every 10 seconds)
Grafana Dashboard (port 3001)
    ↓ (Displays real-time data)
Browser (auto-refresh)
```

**Scrape Configuration:**
- **Interval**: 15 seconds
- **Timeout**: 10 seconds
- **Target**: Backend service at `backend:5000/metrics`
- **Data Retention**: 15 days

---

## 📈 Dashboard Panels (8 Total)

### **Panel 1: Memory Usage (MB)**
- **Metric**: `process_resident_memory_bytes / 1024 / 1024`
- **What it shows**: Node.js process memory consumption
- **Healthy Range**: 100-500 MB
- **Alert Threshold**: > 800 MB
- **Significance**: Detect memory leaks and capacity issues

### **Panel 2: HTTP Request Rate (req/s)**
- **Metric**: `rate(http_requests_total[1m])`
- **What it shows**: Incoming requests per second
- **Healthy Range**: Varies by workload
- **Significance**: Monitor application load and traffic patterns

### **Panel 3: API Response Latency p95 (ms)**
- **Metric**: `histogram_quantile(0.95, http_request_duration_seconds_bucket) * 1000`
- **What it shows**: 95th percentile response time
- **Healthy Range**: 10-100 ms
- **Alert Threshold**: > 500 ms
- **Significance**: Performance monitoring, SLA compliance

### **Panel 4: HTTP Errors (4xx & 5xx)**
- **Metric**: `rate(http_requests_total{status_code=~"4..|5.."}[1m])`
- **What it shows**: Client and server error rates
- **Healthy Range**: < 1% of total requests
- **Alert Threshold**: > 50 errors/sec or > 5% error rate
- **Significance**: Application health indicator

### **Panel 5: Active Connections**
- **Metric**: `active_connections`
- **What it shows**: Current concurrent client connections
- **Healthy Range**: 0-500 (workload dependent)
- **Significance**: Concurrent load monitoring

### **Panel 6: CPU Usage (%)**
- **Metric**: `rate(process_cpu_seconds_total[5m]) * 100`
- **What it shows**: Process CPU utilization percentage
- **Healthy Range**: 5-50%
- **Alert Threshold**: > 80%
- **Significance**: Computational load and bottleneck detection

### **Panel 7: Event Loop Lag (ms)**
- **Metric**: `nodejs_eventloop_lag_seconds * 1000`
- **What it shows**: JavaScript event loop latency (Node.js specific)
- **Healthy Range**: < 50 ms
- **Alert Threshold**: > 200 ms
- **Significance**: Application responsiveness indicator

### **Panel 8: Heap Memory (MB)**
- **Metric**: `nodejs_heap_size_bytes / 1024 / 1024`
- **What it shows**: V8 heap memory allocated
- **Healthy Range**: 50-500 MB
- **Alert Threshold**: > 1000 MB
- **Significance**: Memory allocation patterns, GC behavior

---

## 🎯 Access Points

| Component | URL | Purpose |
|-----------|-----|---------|
| **Grafana Dashboard** | http://localhost:3001/d/d88de7e1-75ac-400e-a763-05d93becfa2d | Main monitoring dashboard |
| **Grafana Home** | http://localhost:3001 | All available dashboards |
| **Prometheus UI** | http://localhost:9090 | Metrics query interface |
| **Prometheus Targets** | http://localhost:9090/targets | Scrape status and health |
| **Backend Metrics** | http://localhost:5001/metrics | Raw Prometheus metrics |
| **Project 1 Frontend** | http://localhost:3000/p1/monitoring | UI with embedded dashboards |

**Grafana Credentials:**
- Username: `admin`
- Password: `admin`

---

## 📊 Healthy Baseline Metrics

| Metric | Healthy | Warning | Critical |
|--------|---------|---------|----------|
| Memory (MB) | 100-500 | 500-800 | > 800 |
| Request Rate | Varies | - | - |
| Latency p95 (ms) | 10-100 | 100-500 | > 500 |
| Error Rate | < 1% | 1-5% | > 5% |
| CPU (%) | 5-50 | 50-80 | > 80 |
| Event Loop Lag (ms) | < 50 | 50-200 | > 200 |
| Heap Memory (MB) | 50-500 | 500-1000 | > 1000 |

---

## 🔧 Available Prometheus Metrics

All metrics exposed by the backend:

**Process Metrics:**
- `process_resident_memory_bytes` - Resident memory
- `process_virtual_memory_bytes` - Virtual memory
- `process_cpu_seconds_total` - CPU time accumulated
- `process_uptime_seconds` - Process uptime

**Node.js Metrics:**
- `nodejs_eventloop_lag_seconds` - Event loop lag
- `nodejs_heap_size_bytes` - Heap memory
- `nodejs_heap_size_limit_bytes` - Heap limit
- `nodejs_external_memory_bytes` - External memory

**HTTP Metrics:**
- `http_request_duration_seconds` - Request latency (histogram)
- `http_requests_total` - Total requests (counter)
- `active_connections` - Active connections (gauge)

**Histogram Buckets (for http_request_duration_seconds):**
- 0.001s, 0.005s, 0.015s, 0.05s, 0.1s, 0.2s, 0.5s, 1s, 2s, 5s

---

## 📝 Created Files

| File | Purpose |
|------|---------|
| `create-p1-dashboard.ps1` | PowerShell script to create dashboard via Grafana API |
| `docs/PROJECT1_MONITORING_GUIDE.md` | Comprehensive monitoring guide with examples |
| `PROJECT1_MONITORING_QUICKSTART.txt` | Quick reference card |
| `docs/PROJECT1_MONITORING_SETUP_COMPLETE.md` | This file |

---

## 🔍 Sample Prometheus Queries

### **Request Metrics**
```promql
# Request rate (5-minute average)
rate(http_requests_total[5m])

# Error rate percentage
(sum(rate(http_requests_total{status_code=~"5.."}[1m])) / sum(rate(http_requests_total[1m]))) * 100

# Request latency percentiles
histogram_quantile(0.50, http_request_duration_seconds_bucket)  # p50
histogram_quantile(0.95, http_request_duration_seconds_bucket)  # p95
histogram_quantile(0.99, http_request_duration_seconds_bucket)  # p99
```

### **Resource Metrics**
```promql
# Memory in MB
process_resident_memory_bytes / 1024 / 1024

# CPU usage percentage (5-min average)
rate(process_cpu_seconds_total[5m]) * 100

# Memory growth over 1 hour
delta(process_resident_memory_bytes[1h])
```

### **Application Health**
```promql
# Event loop lag
nodejs_eventloop_lag_seconds * 1000

# Heap memory
nodejs_heap_size_bytes / 1024 / 1024

# Active connections
active_connections
```

---

## ✅ Verification Checklist

- ✅ Prometheus running (port 9090)
- ✅ Grafana running (port 3001)
- ✅ Backend exposing metrics (port 5001/metrics)
- ✅ Prometheus scraping backend (target UP)
- ✅ Dashboard created with 8 panels
- ✅ Dashboard auto-refreshing every 10 seconds
- ✅ All metrics flowing through pipeline
- ✅ Documentation completed

---

## 🚀 Getting Started

### **Step 1: Access Grafana**
Open http://localhost:3001/d/d88de7e1-75ac-400e-a763-05d93becfa2d in your browser

### **Step 2: Wait for Data**
First scrape takes ~15 seconds. Dashboard auto-refreshes every 10 seconds.

### **Step 3: Monitor Metrics**
Watch all 8 panels update in real-time:
- Memory, Requests, Latency, Errors
- Connections, CPU, Event Loop, Heap

### **Step 4: Custom Queries**
Use Prometheus (http://localhost:9090) for custom PromQL queries

### **Step 5: Refer to Guides**
- Quick reference: `PROJECT1_MONITORING_QUICKSTART.txt`
- Full guide: `docs/PROJECT1_MONITORING_GUIDE.md`

---

## 🔧 Troubleshooting

### **Dashboard shows no data?**
1. Wait 15 seconds for first Prometheus scrape
2. Check Prometheus targets: http://localhost:9090/targets
3. Verify backend is running: `docker ps | grep backend`

### **Backend target showing DOWN?**
1. Restart backend: `docker restart devops-backend`
2. Check logs: `docker logs devops-backend`
3. Verify metrics endpoint: `curl http://localhost:5001/metrics`

### **Metrics endpoint not responding?**
1. Check backend: `docker ps | grep backend`
2. If not running, restart: `docker compose up -d backend`
3. Check port: `netstat -an | grep 5001`

---

## 📊 Project 1 Modules Coverage

This monitoring setup covers all three Project 1 modules:

### **Module 1: Cloud-Native Application Deployment**
- Container health indicators
- Deployment success metrics
- Performance baseline establishment

### **Module 2: Big Data Performance Analytics & Visualization**
- Real-time metrics visualization (Grafana)
- Historical data analysis (Prometheus)
- Performance trend detection

### **Module 3: Automated CI/CD and Cloud Monitoring**
- Pipeline execution metrics
- Deployment health tracking
- Continuous monitoring indicators

---

## 📋 Integration with Project 1 UI

The Project 1 frontend at http://localhost:3000/p1/monitoring includes:
- **Live Metrics Tab** - Real-time application metrics
- **Grafana Dashboards Tab** - Embedded dashboard (this one)
- **Prometheus Tab** - Embedded Prometheus query interface

---

## 🎓 Next Steps

1. **Monitor Daily**: Review dashboard for anomalies
2. **Set Alerts**: Configure Prometheus alert rules
3. **Custom Dashboards**: Create additional dashboards for specific use cases
4. **Performance Baselines**: Establish and track performance metrics over time
5. **Integration**: Connect to incident management system

---

## 📞 Support & Documentation

- **Quick Reference**: `PROJECT1_MONITORING_QUICKSTART.txt`
- **Full Guide**: `docs/PROJECT1_MONITORING_GUIDE.md`
- **Prometheus Docs**: https://prometheus.io/docs/
- **Grafana Docs**: https://grafana.com/docs/grafana/latest/

---

**Setup Date**: November 2026  
**Status**: ✅ Complete and Operational  
**All Services**: Running and Healthy
