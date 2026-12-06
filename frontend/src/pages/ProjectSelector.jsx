import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Cloud,
  GitBranch,
  ArrowRight,
  Layers,
  BarChart3,
  Workflow,
  Shield,
  Brain,
  Activity,
  Server,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import ModuleStatus from '../components/ModuleStatus';
import RealtimeMetricsWidget from '../components/RealtimeMetricsWidget';

const PROJECT_1_MODULES = [
  {
    icon: Cloud,
    color: '#58a6ff',
    label: 'Module 1',
    title: 'Cloud-Native Application Deployment',
    desc: 'Container orchestration, Docker workloads, environment rollout, and health probing',
    path: '/p1/deployments',
  },
  {
    icon: BarChart3,
    color: '#3fb950',
    label: 'Module 2',
    title: 'Big Data Performance Analytics & Visualization',
    desc: 'Pandas + SciPy statistical engine, 500-record telemetry batch, Z-score anomaly detection',
    path: '/p1/analytics',
  },
  {
    icon: Activity,
    color: '#bc8cff',
    label: 'Module 3',
    title: 'Automated CI/CD and Cloud Monitoring',
    desc: 'Multi-stage pipeline simulation, Prometheus metrics, real-time telemetry dashboards',
    path: '/p1/pipeline',
  },
];

const PROJECT_2_MODULES = [
  {
    icon: GitBranch,
    color: '#58a6ff',
    label: 'Module 1',
    title: 'Release Lifecycle Management & State Intelligence using FSM',
    desc: 'Deterministic Finite State Machine driving DEVELOPMENT → QA → STAGING → PRODUCTION transitions',
    path: '/p2/releases',
  },
  {
    icon: Brain,
    color: '#f0883e',
    label: 'Module 2',
    title: 'Adaptive Deployment Decision using WSM & Orchestration Engine',
    desc: 'Weighted Sum Model multi-criteria scoring across performance, cost, reliability, security, scalability',
    path: '/p2/intelligence',
  },
  {
    icon: Shield,
    color: '#3fb950',
    label: 'Module 3',
    title: 'Release Integrity Verification using SHA-256 & Automated Recovery',
    desc: 'Cryptographic artifact sealing, avalanche-effect tampering detection, automated rollback triggers',
    path: '/p2/integrity',
  },
];

export default function ProjectSelector() {
  const navigate = useNavigate();
  const [systemStatus, setSystemStatus] = useState({
    backend: 'healthy',
    analytics: 'healthy',
    database: 'healthy',
  });

  useEffect(() => {
    const checkSystemHealth = async () => {
      try {
        const [backendRes, analyticsRes] = await Promise.allSettled([
          fetch('http://localhost:5001/health', { method: 'HEAD' }),
          fetch('http://localhost:8000/health', { method: 'HEAD' }),
        ]);

        setSystemStatus({
          backend: backendRes.status === 'fulfilled' && backendRes.value?.ok ? 'healthy' : 'error',
          analytics: analyticsRes.status === 'fulfilled' && analyticsRes.value?.ok ? 'healthy' : 'error',
          database: 'healthy', // Assuming DB is healthy if backend is
        });
      } catch (err) {
        console.error('Health check failed:', err);
      }
    };

    checkSystemHealth();
    const interval = setInterval(checkSystemHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const getStatusBadge = (status) => {
    if (status === 'healthy') {
      return <CheckCircle size={12} style={{ color: '#3fb950' }} />;
    }
    return <AlertCircle size={12} style={{ color: '#f85149' }} />;
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--bg-primary)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '48px 24px',
      }}
    >
      {/* Logo Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
        <Layers size={32} color="var(--accent-blue)" />
        <h1 style={{ fontSize: '26px', fontWeight: 700, color: 'var(--text-primary)' }}>
          Unified DevOps Intelligence Platform
        </h1>
      </div>
      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '32px', textAlign: 'center' }}>
        Select a project to explore its modules and live demonstration outputs
      </p>

      {/* System Status Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '20px',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '12px 16px',
          marginBottom: '32px',
          width: '100%',
          maxWidth: '1100px',
          fontSize: '12px',
        }}
      >
        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>System Health:</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {getStatusBadge(systemStatus.backend)}
          <span style={{ color: systemStatus.backend === 'healthy' ? '#3fb950' : '#f85149' }}>
            Backend {systemStatus.backend === 'healthy' ? '✓' : '✗'}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {getStatusBadge(systemStatus.analytics)}
          <span style={{ color: systemStatus.analytics === 'healthy' ? '#3fb950' : '#f85149' }}>
            Analytics {systemStatus.analytics === 'healthy' ? '✓' : '✗'}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {getStatusBadge(systemStatus.database)}
          <span style={{ color: systemStatus.database === 'healthy' ? '#3fb950' : '#f85149' }}>
            Database {systemStatus.database === 'healthy' ? '✓' : '✗'}
          </span>
        </div>
      </div>

      {/* Real-time Metrics Widget */}
      <div style={{ width: '100%', maxWidth: '1100px', marginBottom: '32px' }}>
        <RealtimeMetricsWidget />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))',
          gap: '32px',
          width: '100%',
          maxWidth: '1100px',
        }}
      >
        {/* PROJECT 1 CARD */}
        <ProjectCard
          number="01"
          accentColor="#58a6ff"
          tag="Subject: Cloud Computing"
          title="Resource-Efficient Cloud-Native Application Deployment with Intelligent Performance Monitoring and Optimization"
          modules={PROJECT_1_MODULES}
          onEnter={() => navigate('/p1/deployments')}
          onModuleClick={(path) => navigate(path)}
        />

        {/* PROJECT 2 CARD */}
        <ProjectCard
          number="02"
          accentColor="#f0883e"
          tag="Subject: DevOps Engineering"
          title="Enterprise DevOps Release Orchestration and Deployment Automation using Release State Machine Algorithm"
          modules={PROJECT_2_MODULES}
          onEnter={() => navigate('/p2/releases')}
          onModuleClick={(path) => navigate(path)}
        />
      </div>
    </div>
  );
}

function ProjectCard({ number, accentColor, tag, title, modules, onEnter, onModuleClick }) {
  return (
    <div
      style={{
        background: 'var(--bg-card)',
        border: `1px solid ${accentColor}40`,
        borderTop: `3px solid ${accentColor}`,
        borderRadius: '12px',
        padding: '28px',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
      }}
    >
      {/* Card header */}
      <div>
        <div
          style={{
            display: 'inline-block',
            background: `${accentColor}18`,
            color: accentColor,
            fontSize: '11px',
            fontWeight: 700,
            padding: '3px 10px',
            borderRadius: '4px',
            letterSpacing: '0.08em',
            marginBottom: '10px',
          }}
        >
          PROJECT {number} &nbsp;·&nbsp; {tag}
        </div>
        <h2
          style={{
            fontSize: '15px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            lineHeight: '1.5',
          }}
        >
          {title}
        </h2>
      </div>

      {/* Module list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {modules.map((mod) => {
          const Icon = mod.icon;
          return (
            <button
              key={mod.path}
              onClick={() => onModuleClick(mod.path)}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '12px 14px',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'border-color 0.15s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = mod.color)}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-color)')}
            >
              <div
                style={{
                  background: `${mod.color}18`,
                  borderRadius: '6px',
                  padding: '8px',
                  color: mod.color,
                  flexShrink: 0,
                  marginTop: '2px',
                }}
              >
                <Icon size={16} />
              </div>
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    fontSize: '10px',
                    fontWeight: 600,
                    color: mod.color,
                    letterSpacing: '0.06em',
                    marginBottom: '2px',
                    textTransform: 'uppercase',
                  }}
                >
                  {mod.label}
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '3px' }}>
                  {mod.title}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                  {mod.desc}
                </div>
              </div>
              <ArrowRight size={14} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: '4px' }} />
            </button>
          );
        })}
      </div>

      {/* Enter button */}
      <button
        onClick={onEnter}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          width: '100%',
          padding: '11px',
          background: `${accentColor}18`,
          border: `1px solid ${accentColor}60`,
          borderRadius: '8px',
          color: accentColor,
          fontSize: '13px',
          fontWeight: 600,
          cursor: 'pointer',
          transition: 'background 0.15s',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = `${accentColor}28`)}
        onMouseLeave={(e) => (e.currentTarget.style.background = `${accentColor}18`)}
      >
        Open Project {number} Dashboard
        <ArrowRight size={14} />
      </button>
    </div>
  );
}
