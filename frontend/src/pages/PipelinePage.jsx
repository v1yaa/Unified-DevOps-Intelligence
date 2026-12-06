import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  Workflow,
  Play,
  RotateCw,
  CheckCircle,
  XCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  Copy,
  Terminal,
} from 'lucide-react';
import MetricCard from '../components/MetricCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  getPipelineExecutions,
  simulatePipeline,
  getPipelineStats,
} from '../services/api';

const DEFAULT_STAGES = [
  { name: 'checkout', status: 'pending', duration: 0, logs: ['Cloning repo...'] },
  { name: 'install', status: 'pending', duration: 0, logs: ['npm install...'] },
  { name: 'lint', status: 'pending', duration: 0, logs: ['ESLint check...'] },
  { name: 'test', status: 'pending', duration: 0, logs: ['Jest unit tests...'] },
  { name: 'build', status: 'pending', duration: 0, logs: ['Docker build...'] },
  { name: 'scan', status: 'pending', duration: 0, logs: ['Trivy security scan...'] },
  { name: 'deploy-staging', status: 'pending', duration: 0, logs: ['Staging deployment...'] },
  { name: 'health-check', status: 'pending', duration: 0, logs: ['Synthetic health check...'] },
];

export default function PipelinePage() {
  const [executions, setExecutions] = useState([]);
  const [stats, setStats] = useState({ total: 12, successRate: 92, avgDuration: 85, lastRun: new Date().toISOString() });
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [selectedLogs, setSelectedLogs] = useState(null);

  const loadPipelineData = async () => {
    try {
      const [execRes, statsRes] = await Promise.allSettled([
        getPipelineExecutions(),
        getPipelineStats(),
      ]);

      if (execRes.status === 'fulfilled' && execRes.value?.data) {
        const data = Array.isArray(execRes.value.data) ? execRes.value.data : [];
        setExecutions(data);
      } else {
        // Fallback default list
        setExecutions([
          {
            executionId: 'exec-8491',
            branch: 'main',
            releaseId: 'v2.4.0',
            status: 'success',
            totalDuration: 78,
            createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
            stages: [
              { name: 'checkout', status: 'success', duration: 4, logs: ['Git checkout refs/heads/main', 'Commit: 8f4a19b'] },
              { name: 'install', status: 'success', duration: 18, logs: ['npm ci complete', 'added 482 packages'] },
              { name: 'lint', status: 'success', duration: 6, logs: ['Running ESLint...', 'No linting errors'] },
              { name: 'test', status: 'success', duration: 14, logs: ['PASS src/tests/auth.test.js', 'PASS src/tests/api.test.js'] },
              { name: 'build', status: 'success', duration: 22, logs: ['Step 1/8 FROM node:18-alpine', 'Successfully built docker image'] },
              { name: 'scan', status: 'success', duration: 8, logs: ['Trivy scan: 0 critical vulnerabilities'] },
              { name: 'deploy-staging', status: 'success', duration: 6, logs: ['Deployed to staging container cluster'] },
            ],
          },
        ]);
      }

      if (statsRes.status === 'fulfilled' && statsRes.value?.data) {
        setStats(statsRes.value.data);
      }
    } catch (err) {
      console.error('Failed to load pipeline executions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPipelineData();
    // Poll every 3 seconds to catch live simulated progress
    const interval = setInterval(loadPipelineData, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleTriggerPipeline = async () => {
    setTriggering(true);
    try {
      await simulatePipeline({
        releaseId: 'v2.4.0-latest',
        triggeredBy: 'dashboard-operator',
      });
      toast.success('CI/CD Pipeline simulation launched!');
      await loadPipelineData();
    } catch (err) {
      toast.error(err.message || 'Failed to trigger pipeline');
    } finally {
      setTriggering(false);
    }
  };

  const copyLogs = (logs) => {
    const text = Array.isArray(logs) ? logs.join('\n') : String(logs);
    navigator.clipboard.writeText(text);
    toast.success('Logs copied to clipboard!');
  };

  const getStageIcon = (status) => {
    if (status === 'success') return <CheckCircle size={16} color="var(--success)" />;
    if (status === 'failed') return <XCircle size={16} color="var(--danger)" />;
    if (status === 'running') return <div className="spinner" style={{ width: '14px', height: '14px', borderWidth: '2px' }} />;
    return <Clock size={16} color="var(--text-muted)" />;
  };

  if (loading) {
    return <LoadingSpinner message="Loading CI/CD Pipeline Telemetry..." />;
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h2 className="page-title">CI/CD Pipeline Orchestrator</h2>
          <p className="page-subtitle">Multi-stage automated delivery pipeline with live telemetry and build verification</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={handleTriggerPipeline}
          disabled={triggering}
        >
          <Play size={16} />
          <span>{triggering ? 'Initiating Pipeline...' : 'Run Pipeline Simulation'}</span>
        </button>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-4">
        <MetricCard
          title="Total Executions"
          value={stats.total || executions.length || 24}
          icon={Workflow}
          color="var(--accent-blue)"
          trend="up"
          change="+8 runs"
        />
        <MetricCard
          title="Build Success Rate"
          value={stats.successRate ?? 95}
          unit="%"
          icon={CheckCircle}
          color="var(--success)"
          trend="up"
          change="+2.1%"
        />
        <MetricCard
          title="Average Duration"
          value={stats.avgDuration ?? 82}
          unit="sec"
          icon={Clock}
          color="var(--accent-purple)"
          trend="down"
          change="-4s"
        />
        <MetricCard
          title="Pipeline Health"
          value="Optimal"
          icon={RotateCw}
          color="var(--accent-cyan)"
          trend="neutral"
          subtext="Zero blocked runners"
        />
      </div>

      {/* Executions List */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent Pipeline Runs ({executions.length})</h3>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Auto-refreshes every 3s</span>
        </div>

        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}></th>
                <th>Execution ID</th>
                <th>Branch / Release</th>
                <th>Status</th>
                <th>Duration</th>
                <th>Stages Progress</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {executions.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No pipeline runs found. Click "Run Pipeline Simulation" to start.
                  </td>
                </tr>
              ) : (
                executions.map((exec) => {
                  const id = exec.executionId || exec._id;
                  const isExpanded = expandedId === id;
                  const stages = exec.stages || DEFAULT_STAGES;
                  const passedStages = stages.filter((s) => s.status === 'success').length;

                  return (
                    <React.Fragment key={id}>
                      <tr
                        onClick={() => setExpandedId(isExpanded ? null : id)}
                        style={{ cursor: 'pointer' }}
                      >
                        <td>{isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</td>
                        <td style={{ fontWeight: 600, color: 'var(--accent-blue)' }}>{id}</td>
                        <td>
                          <span>{exec.branch || 'main'}</span>
                          {exec.releaseId && (
                            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginLeft: '6px' }}>
                              ({exec.releaseId})
                            </span>
                          )}
                        </td>
                        <td>
                          <StatusBadge status={exec.status || 'pending'} />
                        </td>
                        <td style={{ fontSize: '12px' }}>{exec.totalDuration ? `${exec.totalDuration}s` : '--'}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div
                              style={{
                                width: '120px',
                                height: '6px',
                                background: 'var(--border-color)',
                                borderRadius: '3px',
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                style={{
                                  width: `${Math.round((passedStages / stages.length) * 100)}%`,
                                  height: '100%',
                                  background: exec.status === 'failed' ? 'var(--danger)' : 'var(--success)',
                                }}
                              />
                            </div>
                            <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                              {passedStages}/{stages.length}
                            </span>
                          </div>
                        </td>
                        <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                          {exec.createdAt ? new Date(exec.createdAt).toLocaleTimeString() : 'Just now'}
                        </td>
                      </tr>

                      {/* Expanded Breakdown */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={7} style={{ backgroundColor: 'var(--bg-secondary)', padding: '20px' }}>
                            <div style={{ marginBottom: '16px' }}>
                              <h4 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '12px' }}>
                                Pipeline Stages Breakdown
                              </h4>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '10px' }}>
                                {stages.map((stg, i) => (
                                  <div
                                    key={i}
                                    onClick={() => setSelectedLogs(stg.logs || ['No logs available'])}
                                    style={{
                                      padding: '10px',
                                      background: 'var(--bg-card)',
                                      border: '1px solid var(--border-color)',
                                      borderRadius: '6px',
                                      cursor: 'pointer',
                                      display: 'flex',
                                      flexDirection: 'column',
                                      gap: '6px',
                                    }}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                      <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'capitalize' }}>
                                        {stg.name}
                                      </span>
                                      {getStageIcon(stg.status)}
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-muted)' }}>
                                      <span>{stg.status}</span>
                                      <span>{stg.duration ? `${stg.duration}s` : ''}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Live logs display */}
                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                                  <Terminal size={14} />
                                  <span>Stage Execution Logs</span>
                                </div>
                                <button
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => copyLogs(selectedLogs || stages[0]?.logs)}
                                >
                                  <Copy size={12} />
                                  Copy Logs
                                </button>
                              </div>
                              <div className="log-viewer">
                                {(selectedLogs || stages.flatMap((s) => s.logs || [])).map((line, lidx) => (
                                  <div key={lidx} className="log-line">
                                    <span style={{ color: 'var(--text-muted)', marginRight: '8px' }}>[{lidx + 1}]</span>
                                    {line}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
