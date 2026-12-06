# Real Data Integration Strategy - Unified DevOps Intelligence Platform

## Overview

This document outlines strategies to populate your Unified DevOps Intelligence Platform with **real data and records** from actual sources, replacing or augmenting the current CSV-based sample data.

---

## Current State

### **What You Have Now**
- ✅ CSV file with synthetic performance metrics (500 records)
- ✅ MongoDB collections ready for real data
- ✅ 7 REST API endpoints for data ingestion
- ✅ Python analytics engine processing data
- ✅ Real-time dashboard display

### **Current Data Sources**
```
analytics/data/performance_metrics.csv (500 rows, Oct 20-Nov 20, 2026)
  - CPU Usage (%)
  - Memory Usage (%)
  - Response Time (ms)
  - Request Count
  - Error Rate (%)
  - Availability (%)
```

---

## 🎯 Real Data Integration Options

### **Option 1: Import from Live Kubernetes/Cloud Infrastructure** ⭐ RECOMMENDED

**Use Case**: If you have existing Kubernetes clusters, cloud VMs, or microservices

**Data Sources**:
- Kubernetes metrics (via Prometheus scraping)
- AWS CloudWatch metrics
- GCP Cloud Monitoring
- Azure Monitor
- Docker container stats
- VM host metrics

**Implementation Steps**:

#### **Step 1a: Enable Prometheus Scraping from Real Cluster**
```yaml
# monitoring/prometheus/prometheus.yml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'kubernetes-cluster'
    kubernetes_sd_configs:
      - role: node
    relabel_configs:
      - source_labels: [__address__]
        regex: '([^:]+)(?::\d+)?'
        replacement: '${1}:9100'
        target_label: __address__

  - job_name: 'docker-host'
    static_configs:
      - targets: ['10.0.0.100:9100']  # Node exporter on your host
      
  - job_name: 'aws-cloudwatch'
    static_configs:
      - targets: ['localhost:9106']  # CloudWatch exporter
```

**Effort**: 2-4 hours  
**Data Volume**: Thousands of metrics per minute

---

#### **Step 1b: Create Data Ingestion Endpoint**
```javascript
// backend/controllers/metricsController.js - NEW ENDPOINT
const bulkIngestMetrics = async (req, res) => {
  const { metrics } = req.body;
  
  // Validate and store in MongoDB
  const records = await PerformanceMetric.insertMany(metrics);
  
  return sendSuccess(res, {
    imported: records.length,
    timestamp: new Date()
  }, `Imported ${records.length} metrics`);
};

// backend/routes/metrics.js
router.post('/bulk-ingest', bulkIngestMetrics);
```

**Usage**:
```bash
curl -X POST http://localhost:5001/api/metrics/bulk-ingest \
  -H "Content-Type: application/json" \
  -d '[
    {
      "timestamp": "2026-12-06T10:30:00Z",
      "cpu_usage": 45.2,
      "memory_usage": 62.1,
      "response_time": 185.4,
      "request_count": 1523,
      "error_rate": 0.8,
      "availability": 99.85,
      "source": "kubernetes-prod"
    }
  ]'
```

---

### **Option 2: Connect to Real Application Monitoring Tools**

**Use Case**: You have existing monitoring infrastructure

#### **2a: Datadog Integration**
```python
# analytics/integrations/datadog_connector.py
from datadog import initialize, api
import pandas as pd

options = {
    'api_key': os.getenv('DATADOG_API_KEY'),
    'app_key': os.getenv('DATADOG_APP_KEY')
}
initialize(**options)

def fetch_datadog_metrics(query, days=30):
    """Fetch metrics from Datadog for last N days"""
    end_time = int(time.time())
    start_time = end_time - (days * 86400)
    
    results = api.Metric.query(
        start=start_time,
        end=end_time,
        query=query  # e.g., "avg:system.cpu{*}"
    )
    
    # Transform to DataFrame
    data = []
    for point in results.get('series', []):
        for timestamp, value in point.get('pointlist', []):
            data.append({
                'timestamp': datetime.fromtimestamp(timestamp/1000),
                'metric': point['metric'],
                'value': value,
                'tags': point.get('tags', {})
            })
    
    return pd.DataFrame(data)

# Usage
cpu_metrics = fetch_datadog_metrics('avg:system.cpu{*}', days=30)
memory_metrics = fetch_datadog_metrics('avg:system.memory{*}', days=30)
```

**Effort**: 3-5 hours  
**Setup**:
```bash
pip install datadog
export DATADOG_API_KEY=your_key
export DATADOG_APP_KEY=your_app_key
```

---

#### **2b: New Relic Integration**
```python
# analytics/integrations/newrelic_connector.py
import requests
import pandas as pd

NEWRELIC_API_KEY = os.getenv('NEWRELIC_API_KEY')
NEWRELIC_ACCOUNT_ID = os.getenv('NEWRELIC_ACCOUNT_ID')

def fetch_newrelic_metrics(nrql_query, days=30):
    """Fetch metrics via New Relic NRQL"""
    url = f'https://api.newrelic.com/v1/accounts/{NEWRELIC_ACCOUNT_ID}/nrql'
    
    headers = {
        'X-Query-Key': NEWRELIC_API_KEY,
        'Accept': 'application/json'
    }
    
    params = {
        'nrql': nrql_query,
        'timeout': 30
    }
    
    response = requests.get(url, headers=headers, params=params)
    results = response.json()
    
    # Transform results to DataFrame
    data = []
    for result in results.get('results', []):
        data.append({
            'timestamp': result.get('timestamp'),
            'cpu': result.get('cpuPercent'),
            'memory': result.get('memoryPercent'),
            'response_time': result.get('duration'),
            'error_rate': result.get('error_rate')
        })
    
    return pd.DataFrame(data)

# Usage: NRQL = "SELECT cpuPercent, memoryPercent, duration FROM Transaction SINCE 30 days ago"
df = fetch_newrelic_metrics(NRQL)
```

---

#### **2c: Grafana Datasource API**
```python
# analytics/integrations/grafana_connector.py
import requests
import pandas as pd

GRAFANA_URL = 'http://localhost:3001'
GRAFANA_API_KEY = os.getenv('GRAFANA_API_KEY')

def query_grafana_datasource(datasource_uid, target_query):
    """Query Grafana datasource (Prometheus, etc.)"""
    url = f'{GRAFANA_URL}/api/datasources/proxy/{datasource_uid}/query'
    
    headers = {
        'Authorization': f'Bearer {GRAFANA_API_KEY}',
        'Content-Type': 'application/json'
    }
    
    payload = {
        'queries': [
            {
                'refId': 'A',
                'expr': target_query  # PromQL expression
            }
        ],
        'from': 'now-30d',
        'to': 'now'
    }
    
    response = requests.post(url, json=payload, headers=headers)
    return response.json()

# Usage
cpu_data = query_grafana_datasource('prometheus-uid', 'rate(process_cpu_seconds_total[5m])')
```

**Effort**: 4-6 hours

---

### **Option 3: Real Production Database Integration** ⭐ PRODUCTION RECOMMENDED

**Use Case**: Connect directly to production logs and metrics database

#### **3a: ElasticSearch Integration**
```python
# analytics/integrations/elasticsearch_connector.py
from elasticsearch import Elasticsearch
import pandas as pd

es = Elasticsearch(['https://elastic.example.com:9200'], 
                   api_key=(os.getenv('ES_API_ID'), os.getenv('ES_API_KEY')))

def fetch_elasticsearch_metrics(index_pattern, days=30):
    """Fetch metrics from Elasticsearch"""
    
    query = {
        "size": 10000,
        "query": {
            "range": {
                "timestamp": {
                    "gte": f"now-{days}d",
                    "lte": "now"
                }
            }
        }
    }
    
    results = es.search(index=index_pattern, body=query)
    
    # Transform to DataFrame
    data = []
    for hit in results['hits']['hits']:
        source = hit['_source']
        data.append({
            'timestamp': source.get('timestamp'),
            'cpu_usage': source.get('cpu_usage'),
            'memory_usage': source.get('memory_usage'),
            'response_time': source.get('response_time'),
            'error_rate': source.get('error_rate'),
            'availability': source.get('availability'),
            'source': source.get('host', 'elasticsearch')
        })
    
    return pd.DataFrame(data)

# Usage
metrics_df = fetch_elasticsearch_metrics('logs-metrics-*', days=30)
```

---

#### **3b: PostgreSQL/MySQL Application Logs**
```python
# analytics/integrations/sql_connector.py
import pandas as pd
from sqlalchemy import create_engine

def fetch_application_metrics_from_db(db_url, table_name, days=30):
    """Fetch actual application metrics from production database"""
    
    engine = create_engine(db_url)
    
    query = f"""
    SELECT 
        timestamp,
        cpu_usage,
        memory_usage,
        response_time,
        request_count,
        error_rate,
        availability,
        host,
        environment
    FROM {table_name}
    WHERE timestamp >= NOW() - INTERVAL '{days} days'
    ORDER BY timestamp DESC
    LIMIT 10000
    """
    
    df = pd.read_sql(query, engine)
    return df

# Usage
db_url = 'postgresql://user:pass@db.example.com:5432/metrics_db'
metrics_df = fetch_application_metrics_from_db(db_url, 'performance_metrics', days=30)
```

**Supported Databases**:
- PostgreSQL
- MySQL
- SQL Server
- Oracle
- MongoDB (native)

---

### **Option 4: Real Release/Deployment Data**

**Use Case**: Import actual release history and deployment records

#### **4a: GitOps Integration (GitHub, GitLab)**
```python
# backend/services/gitops_connector.js
const axios = require('axios');

async function fetchGitHubReleases(owner, repo) {
  const releases = await axios.get(
    `https://api.github.com/repos/${owner}/${repo}/releases`,
    {
      headers: { 'Authorization': `token ${process.env.GITHUB_TOKEN}` }
    }
  );
  
  // Transform to Release model
  const releaseRecords = releases.data.map(r => ({
    name: r.tag_name,
    version: r.tag_name.replace('v', ''),
    description: r.body,
    createdBy: r.author.login,
    state: 'PRODUCTION',
    tags: r.prerelease ? ['prerelease'] : ['stable'],
    releaseDate: new Date(r.published_at),
    artifacts: r.assets.map(a => ({
      name: a.name,
      size: a.size,
      downloadUrl: a.browser_download_url
    }))
  }));
  
  return releaseRecords;
}

// Usage
const releases = await fetchGitHubReleases('my-org', 'my-app');
await Release.insertMany(releases);
```

#### **4b: Jenkins Pipeline Integration**
```python
# analytics/integrations/jenkins_connector.py
import requests
import pandas as pd
from datetime import datetime

class JenkinsConnector:
    def __init__(self, jenkins_url, username, token):
        self.jenkins_url = jenkins_url
        self.auth = (username, token)
    
    def fetch_pipeline_builds(self, job_name, limit=100):
        """Fetch actual pipeline build history"""
        url = f'{self.jenkins_url}/job/{job_name}/api/json'
        
        response = requests.get(url, auth=self.auth)
        job_data = response.json()
        
        builds = []
        for build in job_data['builds'][:limit]:
            build_detail = requests.get(
                f'{self.jenkins_url}/job/{job_name}/{build["number"]}/api/json',
                auth=self.auth
            ).json()
            
            builds.append({
                'executionId': build['number'],
                'jobName': job_name,
                'status': 'SUCCESS' if build_detail['result'] == 'SUCCESS' else 'FAILED',
                'startTime': datetime.fromtimestamp(build_detail['startTime']/1000),
                'duration': build_detail['duration'],
                'triggeredBy': build_detail.get('actions', [{}])[0].get('causes', [{}])[0].get('userName', 'automation'),
                'stages': [
                    {
                        'name': stage['name'],
                        'duration': stage['durationMillis'],
                        'status': stage['status']
                    }
                    for stage in build_detail.get('stages', [])
                ]
            })
        
        return pd.DataFrame(builds)

# Usage
jenkins = JenkinsConnector('https://jenkins.example.com', 'user', 'token')
builds_df = jenkins.fetch_pipeline_builds('production-deploy', limit=50)
```

#### **4c: ArgoCD/FluxCD Integration**
```python
# backend/services/gitops_sync.js
const kubernetes = require('@kubernetes/client-node');

async function syncArgoApplications() {
  const kc = new kubernetes.KubeConfig();
  kc.loadFromDefault();
  
  const k8sApi = kc.makeApiClient(kubernetes.CustomObjectsApi);
  
  // Fetch all Argo applications
  const response = await k8sApi.listNamespacedCustomObject(
    'argoproj.io',
    'v1alpha1',
    'argocd',
    'applications'
  );
  
  const deployments = response.items.map(app => ({
    applicationName: app.metadata.name,
    version: app.spec.source.targetRevision,
    environment: app.metadata.namespace,
    status: app.status.operationState?.phase || 'Unknown',
    health: app.status.health?.status || 'Unknown',
    syncedAt: app.status.operationState?.finishedAt,
    commits: app.status.sourceStatuses?.map(s => s.commit) || []
  }));
  
  return deployments;
}
```

---

### **Option 5: Generate Realistic Synthetic Data** (If No Real Data Available)

**Use Case**: Create realistic-looking data that mimics production patterns

```python
# analytics/data_generators/realistic_generator.py
import pandas as pd
import numpy as np
from datetime import datetime, timedelta

class RealisticDataGenerator:
    def __init__(self, days=90):
        self.days = days
    
    def generate_metrics(self):
        """Generate realistic metrics with patterns"""
        
        timestamps = pd.date_range(
            start=datetime.now() - timedelta(days=self.days),
            end=datetime.now(),
            freq='1H'
        )
        
        data = []
        for i, ts in enumerate(timestamps):
            # Realistic patterns:
            # - Higher CPU during business hours (9-18)
            # - Memory growth pattern
            # - Occasional spikes (incidents)
            # - Weekend lower traffic
            
            hour = ts.hour
            day_of_week = ts.weekday()
            
            # Base traffic pattern
            base_traffic = 1000
            if 9 <= hour <= 18 and day_of_week < 5:  # Business hours, weekday
                traffic_multiplier = 1.5
            elif 12 <= hour <= 14:  # Lunch peak
                traffic_multiplier = 1.8
            else:
                traffic_multiplier = 0.6
            
            request_count = int(base_traffic * traffic_multiplier + np.random.normal(0, 100))
            
            # CPU usage
            cpu_base = 40 + (hour - 9) * 2 if 9 <= hour <= 18 else 30
            cpu = cpu_base + np.random.normal(0, 5)
            
            # Memory with slight growth trend
            memory_base = 55 + (i / len(timestamps)) * 10  # Gradual growth
            memory = memory_base + np.random.normal(0, 3)
            
            # Response time (increases with load)
            response_time = 150 + (request_count / 1000) * 100 + np.random.normal(0, 20)
            
            # Error rate (usually low, spikes occasionally)
            if np.random.random() < 0.05:  # 5% chance of incident
                error_rate = np.random.uniform(5, 20)
            else:
                error_rate = np.random.uniform(0.1, 1.5)
            
            # Availability (high, drops during incidents)
            availability = 100 - error_rate - np.random.uniform(0, 2)
            
            data.append({
                'timestamp': ts,
                'cpu_usage': max(0, min(100, cpu)),
                'memory_usage': max(0, min(100, memory)),
                'response_time': max(0, response_time),
                'request_count': max(0, request_count),
                'error_rate': max(0, min(100, error_rate)),
                'availability': max(0, min(100, availability)),
                'source': 'synthetic-generator',
                'environment': 'production'
            })
        
        return pd.DataFrame(data)

# Usage
generator = RealisticDataGenerator(days=90)
realistic_metrics = generator.generate_metrics()

# Save or import to MongoDB
mongodb_docs = realistic_metrics.to_dict('records')
await PerformanceMetric.insertMany(mongodb_docs)
```

---

## 📊 Data Import Implementation Examples

### **Example 1: Import CSV with Timestamps**
```bash
# From command line
docker exec devops-backend node -e "
const fs = require('fs');
const csv = require('csv-parser');
const PerformanceMetric = require('./models/PerformanceMetric');

fs.createReadStream('analytics/data/performance_metrics.csv')
  .pipe(csv())
  .on('data', async (row) => {
    await PerformanceMetric.create({
      timestamp: new Date(row.timestamp),
      cpu_usage: parseFloat(row.cpu_usage),
      memory_usage: parseFloat(row.memory_usage),
      response_time: parseFloat(row.response_time),
      request_count: parseInt(row.request_count),
      error_rate: parseFloat(row.error_rate),
      availability: parseFloat(row.availability),
      source: 'csv-import'
    });
  });
"
```

### **Example 2: Automated Data Sync Scheduler**
```javascript
// backend/services/dataSync.js
const cron = require('node-cron');
const { fetchPrometheusMetrics } = require('./prometheus-connector');
const PerformanceMetric = require('../models/PerformanceMetric');

// Run every 15 minutes
cron.schedule('*/15 * * * *', async () => {
  console.log('Running data sync from Prometheus...');
  
  try {
    const metrics = await fetchPrometheusMetrics();
    
    for (const metric of metrics) {
      await PerformanceMetric.create(metric);
    }
    
    console.log(`Synced ${metrics.length} metrics`);
  } catch (err) {
    console.error('Data sync failed:', err);
  }
});
```

### **Example 3: Bulk Import Endpoint**
```bash
curl -X POST http://localhost:5001/api/metrics/bulk-ingest \
  -H "Content-Type: application/json" \
  -d @metrics-batch.json
```

---

## 🎯 Recommended Implementation Path

### **Phase 1: Quick Start (Immediate - 2 hours)**
```
✅ Use existing CSV data
✅ Generate realistic synthetic data for 90-day history
✅ Seed MongoDB with both
✅ Run analytics on real-looking dataset
```

### **Phase 2: Connect to Existing Infrastructure (Optional - 4-8 hours)**
```
✅ Enable Prometheus scraping from real cluster
✅ Configure bulk ingestion endpoint
✅ Set up automated 15-minute sync job
✅ Import 30 days of historical data
```

### **Phase 3: Production Integration (Optional - 1-2 weeks)**
```
✅ Connect to actual monitoring tools (Datadog, New Relic)
✅ Import real release/deployment history
✅ Sync with production database
✅ Set up real-time streaming
```

---

## 📋 Data Models to Populate

### **1. PerformanceMetrics**
```javascript
{
  timestamp: Date,
  cpu_usage: Number,        // 0-100 %
  memory_usage: Number,     // 0-100 %
  response_time: Number,    // ms
  request_count: Number,    // count
  error_rate: Number,       // %
  availability: Number,     // %
  source: String,           // 'kubernetes', 'prometheus', 'synthetic'
  environment: String,      // 'production', 'staging', 'development'
  host: String,             // optional
  service: String           // optional
}
```

### **2. Releases**
```javascript
{
  name: String,             // 'v2.0.0'
  version: String,
  description: String,
  createdBy: String,
  state: String,            // 'DEVELOPMENT', 'QA', 'STAGING', 'PRODUCTION', 'REJECTED'
  tags: [String],           // ['stable', 'tested']
  releaseDate: Date,
  artifacts: [{
    name: String,
    size: Number,
    downloadUrl: String
  }]
}
```

### **3. PipelineExecutions**
```javascript
{
  executionId: String,
  jobName: String,
  status: String,           // 'SUCCESS', 'FAILED'
  startTime: Date,
  duration: Number,         // ms
  triggeredBy: String,
  stages: [{
    name: String,
    duration: Number,
    status: String,
    logs: String
  }]
}
```

### **4. DeploymentHistories**
```javascript
{
  deploymentId: String,
  releaseId: String,
  environment: String,      // 'production', 'staging'
  status: String,           // 'SUCCESS', 'FAILED', 'ROLLED_BACK'
  startTime: Date,
  completionTime: Date,
  imageTag: String,
  previousVersion: String,
  rollbackReason: String    // if rolled back
}
```

---

## 🚀 Quick Implementation: Real Data This Week

### **Day 1-2: Seed MongoDB**
```bash
# Generate realistic 90-day synthetic data
node scripts/generate-realistic-data.js --days=90 --output=data.json

# Import to MongoDB
docker exec devops-mongo mongoimport \
  --db devops-intelligence \
  --collection performancemetrics \
  --file data.json \
  --jsonArray
```

### **Day 3: Connect Live Source**
Choose one:
- Prometheus scraping → REST endpoint → MongoDB
- Elasticsearch → Data processor → MongoDB
- PostgreSQL → Python connector → MongoDB

### **Day 4-5: Real Release Data**
- Import GitHub releases
- Fetch Jenkins builds
- Seed deployment history

---

## 📈 Expected Results

After implementing any of these strategies:

✅ **Dashboard will show**:
- Real historical trends
- Actual anomaly patterns
- Production incident records
- Real performance baselines

✅ **Analytics will detect**:
- Actual performance degradation patterns
- Real incident patterns
- Actual resource utilization
- Real error rate trends

✅ **Reports will show**:
- Actual performance statistics
- Real anomaly records
- Actual recommendations based on real data

---

## 💡 My Recommendation

**Start with Option 5 (Realistic Synthetic Data)** combined with **Option 1a (Prometheus scraping)**:

1. **This week**: Generate 90 days of realistic synthetic data, seed MongoDB
2. **Next week**: Connect to actual Prometheus or monitoring tool
3. **Later**: Link to production systems (releases, deployments, database)

This gives you realistic-looking data immediately while building the infrastructure for real data integration.

---

## ❓ Questions to Consider

Before implementing, answer:

1. **Do you have existing monitoring infrastructure?** (Prometheus, Datadog, New Relic)
2. **Do you have production data sources?** (Kubernetes, cloud providers, application logs)
3. **Do you have release/deployment history?** (GitHub, GitLab, Jenkins, ArgoCD)
4. **What's your priority?** (Demo purposes vs. production integration)
5. **How much historical data do you need?** (30 days, 90 days, 1 year)

---

## Next Steps

Would you like me to:
1. **Generate realistic synthetic data** and seed MongoDB immediately?
2. **Build a data ingestion endpoint** for bulk imports?
3. **Create a Prometheus connector** for real metrics?
4. **Implement a specific integration** (GitHub, Jenkins, etc.)?
5. **All of the above**?

Let me know your priority and I'll implement it right away! 🚀
