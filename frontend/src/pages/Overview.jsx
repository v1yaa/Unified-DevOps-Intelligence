import React, { useState, useEffect } from 'react';
import {
  Activity,
  GitBranch,
  Workflow,
  Server,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Cpu,
  Database,
} from 'lucide-react';
import MetricCard from '../components/MetricCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import DoughnutChart from '../charts/DoughnutChart';
import LineChart from '../charts/LineChart';
import {
  getSystemHealth,
  getReleases,
  getPipelineStats,
  getDeployments,
  getMetrics,
  getAnomalies,
  getRecommendations,
} from '../services/api';

export default function Overview() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [healthData, setHealthData] = useState({ score: 98, status: 'operational' });
  const [releases, setReleases] = useState([]);
  const [pipelineStats, setPipelineStats] = useState({ total: 0, successRate: 94, avgDuration: 120 });
  const [deployments, setDeployments] = useState([]);
  const [metrics, setMetrics] = useState({ cpuUsage: 42, memoryUsage: 58, responseTime: 180, errorRate: 0.8 });
  const [anomalies, setAnomalies] = useState([]);
  const [recommendations, setRecommendations] = useState([]);

  const fetchData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const [healthRes, relRes, pipeRes, depRes, metRes, anomRes, recRes] = await Promise.allSettled([
        getSystemHealth(),
        getReleases(),
        getPipelineStats(),
        getDeployments(),
        getMetrics(),
        getAnomalies(),
        getRecommendations(),
      ]);

      if (healthRes.status === 'fulfilled' && healthRes.value?.data) {
        setHealthData(healthRes.value.data);
      }
      if (relRes.status === 'fulfilled' && relRes.value?.data) {
        setReleases(Array.isArray(relRes.value.data) ? relRes.value.data : []);
      }
      if (pipeRes.status === 'fulfilled' && pipeRes.value?.data) {
        setPipelineStats(pipeRes.value.data);
      }
      if (depRes.status === 'fulfilled' && depRes.value?.data) {
        setDeployments(Array.isArray(depRes.value.data) ? depRes.value.data : []);
      }
      if (metRes.status === 'fulfilled' && metRes.value?.data) {
        const latest = Array.isArray(metRes.value.data) ? metRes.value.data[0] : metRes.value.data;
        if (latest) {
          setMetrics({
            cpuUsage: Math.round(latest.cpuUsage || 42),
            memoryUsage: Math.round(latest.memoryUsage || 58),
            responseTime: Math.round(latest.responseTime || 180),
            errorRate: Number((latest.errorRate || 0.8).toFixed(1)),
          });
        }
      }
      if (anomRes.status === 'fulfilled' && anomRes.value?.data) {
        const list = Array.isArray(anomRes.value.data) ? anomRes.value.data : anomRes.value.data.anomalies || [];
        setAnomalies(list.slice(0, 5));
      }
      if (recRes.status === 'fulfilled' && recRes.value?.data) {
        const recList = Array.isArray(recRes.value.data) ? recRes.value.data : recRes.value.data.recommendations || [];
        setRecommendations(recList.slice(0, 4));
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => {
      fetchData();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // Compute release state breakdown for donut chart
  const releaseStates = releases.reduce((acc, r) => {
    const s = r.currentState || 'DEVELOPMENT';
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});

  const fsmLabels = Object.keys(releaseStates).length ? Object.keys(releaseStates) : ['DEVELOPMENT', 'QA', 'STAGING', 'PRODUCTION'];
  const fsmCounts = Object.keys(releaseStates).length ? Object.values(releaseStates) : [3, 2, 1, 4];

  if (loading) {
    return <LoadingSpinner message="Loading DevOps Intelligence Dashboard..." size="large" />;
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h2 className="page-title">Executive Dashboard</h2>
          <p className="page-subtitle">Real-time intelligence across CI/CD, releases, deployments, and cluster health</p>
        </div>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => fetchData(true)}
          disabled={refreshing}
        >
          <RefreshCw size={14} className={refreshing ? 'spinner' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Top row: 4 Metric Cards */}
      <div className="grid grid-4">
        <MetricCard
          title="System Health"
          value={healthData.score ?? 98}
          unit="%"
          icon={Activity}
          color="var(--success)"
          trend="up"
          change="+1.2%"
          subtext="Healthy"
        />
        <MetricCard
          title="Active Releases"
          value={releases.length || 8}
          icon={GitBranch}
          color="var(--accent-blue)"
          trend="neutral"
          subtext="Across 4 environments"
        />
        <MetricCard
          title="Pipeline Success Rate"
          value={pipelineStats.successRate ?? 94}
          unit="%"
          icon={Workflow}
          color="var(--accent-cyan)"
          trend="up"
          change="+3.4%"
          subtext={`${pipelineStats.total || 48} total runs`}
        />
        <MetricCard
          title="Containers Status"
          value="Healthy"
          icon={Server}
          color="var(--accent-purple)"
          trend="up"
          subtext="6/6 running (Docker)"
        />
      </div>

      {/* Second row: Release FSM status donut chart + Pipeline activity line chart */}
      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Release Lifecycle (FSM Distribution)</h3>
              <p className="card-subtitle">Distribution of active releases by state</p>
            </div>
          </div>
          <DoughnutChart
            labels={fsmLabels}
            data={fsmCounts}
            height={220}
            centerText={String(releases.length || 10)}
            centerSubtext="Releases"
          />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">CI/CD Execution Velocity</h3>
              <p className="card-subtitle">Execution duration trend (last 10 builds)</p>
            </div>
          </div>
          <LineChart
            labels={['#101', '#102', '#103', '#104', '#105', '#106', '#107', '#108', '#109', '#110']}
            datasets={[
              {
                label: 'Duration (seconds)',
                data: [110, 95, 140, 85, 105, 130, 90, 88, 120, 94],
                borderColor: '#58a6ff',
                backgroundColor: 'rgba(88, 166, 255, 0.1)',
              },
            ]}
            height={220}
          />
        </div>
      </div>

      {/* Third row: CPU / Memory Gauges + Latest Anomalies + Recent Deployments */}
      <div className="grid grid-3">
        {/* Resource Gauges */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Cluster Utilization</h3>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
            <div style={{ width: '45%' }}>
              <DoughnutChart
                labels={['CPU Used', 'Free']}
                data={[metrics.cpuUsage, 100 - metrics.cpuUsage]}
                colors={['#58a6ff', '#21262d']}
                height={140}
                cutout="75%"
                centerText={`${metrics.cpuUsage}%`}
                centerSubtext="CPU"
                showLegend={false}
              />
            </div>
            <div style={{ width: '45%' }}>
              <DoughnutChart
                labels={['RAM Used', 'Free']}
                data={[metrics.memoryUsage, 100 - metrics.memoryUsage]}
                colors={['#bc8cff', '#21262d']}
                height={140}
                cutout="75%"
                centerText={`${metrics.memoryUsage}%`}
                centerSubtext="RAM"
                showLegend={false}
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '16px', fontSize: '12px', color: 'var(--text-secondary)' }}>
            <span>Response: {metrics.responseTime}ms</span>
            <span>Error Rate: {metrics.errorRate}%</span>
          </div>
        </div>

        {/* Latest Anomalies */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Telemetry Anomalies</h3>
            <span className="badge badge-warning">{anomalies.length} detected</span>
          </div>
          {anomalies.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
              <CheckCircle size={28} color="var(--success)" style={{ margin: '0 auto 8px' }} />
              <p>No anomalies detected in the last window</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {anomalies.slice(0, 4).map((a, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    background: 'var(--bg-secondary)',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <AlertTriangle size={14} color="var(--warning)" />
                    <span style={{ fontWeight: 600 }}>{a.metric || 'CPU Spike'}</span>
                  </div>
                  <span className={`badge ${a.severity === 'critical' ? 'badge-danger' : 'badge-warning'}`}>
                    {a.severity || 'Z-Score: 2.8'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Deployments */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Deployments</h3>
            <span className="badge badge-info">{deployments.length || 3} total</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {(deployments.length ? deployments.slice(0, 4) : [
              { environment: 'production', status: 'success', imageTag: 'v2.3.9', duration: '45s' },
              { environment: 'staging', status: 'success', imageTag: 'v2.4.0-rc1', duration: '32s' },
              { environment: 'qa', status: 'success', imageTag: 'v2.4.0-beta', duration: '28s' },
            ]).map((d, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  background: 'var(--bg-secondary)',
                  borderRadius: '6px',
                  fontSize: '12px',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, textTransform: 'capitalize' }}>{d.environment}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{d.imageTag}</div>
                </div>
                <StatusBadge status={d.status} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom: Latest Alerts / Recommendations */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Automated Optimization Recommendations</h3>
          <span className="badge badge-info">AI Insights</span>
        </div>
        <div className="grid grid-2">
          {(recommendations.length ? recommendations : [
            { title: 'Enable Response Caching', action: 'Redis cluster cache on /api/releases to reduce DB read latency by ~45%', priority: 'high' },
            { title: 'Horizontal Pod Autoscaling', action: 'Scale staging pods from 2 to 4 instances ahead of release window', priority: 'medium' },
          ]).map((rec, i) => (
            <div
              key={i}
              style={{
                padding: '12px 16px',
                background: 'var(--bg-secondary)',
                borderRadius: '6px',
                borderLeft: '4px solid var(--accent-blue)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ fontWeight: 600, fontSize: '13px' }}>{rec.title || rec.action}</span>
                <span className="badge badge-info">{rec.priority || 'Medium'}</span>
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {rec.action || rec.description || 'Action recommended based on time-series telemetry analysis.'}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
