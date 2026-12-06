# Quick Monitoring Reference Card

## 🚀 Quick Links

| Service | URL | Purpose |
|---------|-----|---------|
| **Prometheus** | http://localhost:9090 | Query metrics in PromQL |
| **Grafana** | http://localhost:3001 | View dashboards (admin/admin) |
| **Backend Metrics** | http://localhost:5001/metrics | Raw Prometheus format metrics |
| **Frontend Monitoring** | http://localhost:3000/p1/monitoring | Embedded Prometheus & Grafana |

---

## 📊 What's Collecting Data?

✅ **Backend (Node.js)** exposes metrics at `http://localhost:5001/metrics`  
✅ **Prometheus** scrapes backend every 15 seconds  
✅ **Grafana** queries Prometheus and displays in dashboards  
✅ **Frontend** embeds both Grafana and Prometheus UIs  

**Status:** All live and collecting now!

---

## 🔍 How to Query Metrics

### Option 1: Prometheus UI (http://localhost:9090)
1. Go to **Graph** tab
2. Enter a query (examples below)
3. Click **Execute**

### Option 2: Grafana Dashboard (http://localhost:3001)
1. Login: admin / admin
2. Click **Dashboards** → Search **"DevOps"**
3. Open **"DevOps Backend Metrics"**
4. All panels are pre-built and auto-updating

### Option 3: Frontend (http://localhost:3000/p1/monitoring)
1. Click **"Prometheus"** tab
2. Embedded interface works same as localhost:9090

---

## 💡 Common Queries (Copy & Paste into Prometheus)

### Memory
```promql
# Current memory in MB
process_resident_memory_bytes / 1024 / 1024
```

### CPU
```promql
# CPU time spent
rate(process_cpu_user_seconds_total[5m])
```

### HTTP Latency
```promql
# 95th percentile request latency (milliseconds)
histogram_quantile(0.95, http_request_duration_seconds_bucket) * 1000

# 99th percentile
histogram_quantile(0.99, http_request_duration_seconds_bucket) * 1000
```

### Request Rate
```promql
# Requests per second (last 1 minute average)
rate(http_requests_total[1m])
```

### Error Rate
```promql
# 4xx & 5xx errors
http_requests_total{status_code=~"[45].."}

# Error rate as percentage
(sum(rate(http_requests_total{status_code=~"[45].."}[1m])) / sum(rate(http_requests_total[1m]))) * 100
```

### Event Loop
```promql
# Node.js event loop lag
nodejs_eventloop_lag_seconds
```

---

## 📈 Grafana Dashboard Panels

**Dashboard:** "DevOps Backend Metrics"  
**Auto-refreshes:** Every 10 seconds

| Panel | Type | Shows |
|-------|------|-------|
| Memory Usage | Gauge | Current MB used |
| HTTP Request Latency (p95) | TimeSeries | 95th percentile over time |
| Request Rate | TimeSeries | Requests/sec by endpoint |
| Error Requests | TimeSeries | 4xx & 5xx count |
| Latency Percentiles | TimeSeries | p50, p95, p99 trends |

---

## 🛠️ Troubleshooting

### "Prometheus shows no data"
```bash
# Check backend is exposing metrics
curl http://localhost:5001/metrics | head -20

# Check Prometheus can reach backend
docker compose logs prometheus | grep backend
```

### "Grafana dashboard is empty"
1. Go to Grafana: http://localhost:3001
2. Click **Configuration** (gear icon) → **Data Sources**
3. Click **Prometheus**
4. Click **Test** button
5. Should say "Data source is working"

### "Metrics not updating"
- Prometheus scrapes every 15 seconds (wait 30s)
- Generate traffic: `curl http://localhost:5001/health` (repeat 5+ times)
- Wait 30 seconds, then query again

---

## 📝 Metrics Being Collected

### From Backend

| Metric | Type | Example Value |
|--------|------|---|
| `process_resident_memory_bytes` | Gauge | 69,496,832 bytes (~66 MB) |
| `process_cpu_user_seconds_total` | Counter | 198.75 seconds |
| `nodejs_eventloop_lag_seconds` | Gauge | 0.013 seconds |
| `http_request_duration_seconds` | Histogram | Buckets: 0.001, 0.005, 0.015, 0.05, 0.1, 0.2, 0.5, 1, 2, 5s |
| `http_requests_total` | Counter | 2,400+ requests |

---

## 🔧 Configuration Files

| File | Purpose |
|------|---------|
| `monitoring/prometheus/prometheus.yml` | Prometheus scrape config |
| `monitoring/grafana/datasources.yaml` | Grafana data source (Prometheus) |
| `monitoring/grafana/dashboards/devops-metrics.json` | Dashboard definition |
| `MONITORING_GUIDE.md` | Full documentation |

---

## 📞 Need Help?

1. **Check MONITORING_GUIDE.md** for full documentation
2. **Prometheus Docs:** https://prometheus.io/docs/
3. **Grafana Docs:** https://grafana.com/docs/
4. **PromQL Tutorial:** https://prometheus.io/docs/prometheus/latest/querying/basics/

---

## ✅ Verification Checklist

- [ ] Prometheus is running: `docker compose ps | grep prometheus`
- [ ] Grafana is running: `docker compose ps | grep grafana`
- [ ] Backend is scraping: http://localhost:9090 → Status → Targets (backend = UP)
- [ ] Metrics exist: http://localhost:9090 → Graph → Enter `up` query
- [ ] Grafana datasource works: http://localhost:3001 → Configuration → Data Sources → Test
- [ ] Dashboard loads: http://localhost:3001 → Dashboards → Search "DevOps"

---

**All systems GO! 🚀**
