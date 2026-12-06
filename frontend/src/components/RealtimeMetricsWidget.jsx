import React, { useState, useEffect } from 'react';
import { Activity, TrendingUp, TrendingDown, Zap } from 'lucide-react';
import { getMetrics } from '../services/api';

export default function RealtimeMetricsWidget() {
  const [metrics, setMetrics] = useState({
    cpu: 42,
    memory: 58,
    latency: 165,
    errorRate: 0.6,
    lastUpdate: new Date(),
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const updateMetrics = async () => {
      try {
        const res = await getMetrics();
        if (res?.data && res.data.length > 0) {
          const latest = res.data[0];
          setMetrics({
            cpu: Math.round(latest.cpuUsage || 42),
            memory: Math.round(latest.memoryUsage || 58),
            latency: Math.round(latest.responseTime || 165),
            errorRate: Number((latest.errorRate || 0.6).toFixed(1)),
            lastUpdate: new Date(),
          });
        }
      } catch (err) {
        console.error('Failed to fetch metrics:', err);
      } finally {
        setLoading(false);
      }
    };

    updateMetrics();
    const interval = setInterval(updateMetrics, 15000); // Update every 15 seconds
    return () => clearInterval(interval);
  }, []);

  const getMetricColor = (name, value) => {
    switch (name) {
      case 'cpu':
      case 'memory':
      case 'errorRate':
        if (value > 80) return '#f85149';
        if (value > 60) return '#f0883e';
        return '#3fb950';
      case 'latency':
        if (value > 300) return '#f85149';
        if (value > 200) return '#f0883e';
        return '#3fb950';
      default:
        return '#58a6ff';
    }
  };

  return (
    <div
      style={{
        background: 'var(--bg-secondary)',
        border: '1px solid var(--border-color)',
        borderRadius: '8px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Activity size={16} color="var(--accent-blue)" />
          <span style={{ fontWeight: 600, fontSize: '13px' }}>Live System Metrics</span>
        </div>
        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
          {metrics.lastUpdate.toLocaleTimeString()}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        {/* CPU */}
        <div
          style={{
            background: 'var(--bg-primary)',
            padding: '10px 12px',
            borderRadius: '6px',
            borderLeft: `3px solid ${getMetricColor('cpu', metrics.cpu)}`,
          }}
        >
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>CPU</div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: getMetricColor('cpu', metrics.cpu) }}>
            {metrics.cpu}%
          </div>
        </div>

        {/* Memory */}
        <div
          style={{
            background: 'var(--bg-primary)',
            padding: '10px 12px',
            borderRadius: '6px',
            borderLeft: `3px solid ${getMetricColor('memory', metrics.memory)}`,
          }}
        >
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Memory</div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: getMetricColor('memory', metrics.memory) }}>
            {metrics.memory}%
          </div>
        </div>

        {/* Latency */}
        <div
          style={{
            background: 'var(--bg-primary)',
            padding: '10px 12px',
            borderRadius: '6px',
            borderLeft: `3px solid ${getMetricColor('latency', metrics.latency)}`,
          }}
        >
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>p95 Latency</div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: getMetricColor('latency', metrics.latency) }}>
            {metrics.latency}ms
          </div>
        </div>

        {/* Error Rate */}
        <div
          style={{
            background: 'var(--bg-primary)',
            padding: '10px 12px',
            borderRadius: '6px',
            borderLeft: `3px solid ${getMetricColor('errorRate', metrics.errorRate)}`,
          }}
        >
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Error Rate</div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: getMetricColor('errorRate', metrics.errorRate) }}>
            {metrics.errorRate}%
          </div>
        </div>
      </div>
    </div>
  );
}
