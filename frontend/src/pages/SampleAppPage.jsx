import React, { useState } from 'react';
import { GitBranch, CheckCircle, XCircle, AlertCircle, Play, History } from 'lucide-react';

export default function SampleAppPage() {
  // App versions
  const apps = [
    {
      id: 'v1-bad',
      version: '1.0.0-beta',
      label: 'Bad Release',
      status: 'REJECTED',
      color: '#f85149',
      bgColor: '#f851491a',
      description: 'Contains critical memory leak in request handler',
      issues: [
        '⚠️ Memory leak detected in /api/users endpoint',
        '⚠️ Database connection pool not properly closed',
        '⚠️ Missing error boundaries in async handlers',
        '⚠️ Fails integrity check: SHA-256 hash mismatch',
      ],
    },
    {
      id: 'v2-good',
      version: '2.0.0-stable',
      label: 'Good Release',
      status: 'PRODUCTION',
      color: '#3fb950',
      bgColor: '#3fb9501a',
      description: 'All tests pass, integrity verified, ready for production',
      issues: [
        '✓ All unit tests passing (98 tests)',
        '✓ Integration tests passed (45 tests)',
        '✓ Performance benchmarks within SLA',
        '✓ Integrity verified: SHA-256 hash matches',
      ],
    },
  ];

  const [selectedApp, setSelectedApp] = useState('v1-bad');
  const app = apps.find((a) => a.id === selectedApp);

  // FSM states
  const fsmStates = [
    { name: 'DEVELOPMENT', step: 1, color: '#6e40aa' },
    { name: 'QA', step: 2, color: '#0969da' },
    { name: 'STAGING', step: 3, color: '#f0883e' },
    { name: 'PRODUCTION', step: 4, color: '#3fb950' },
    { name: 'REJECTED', step: 0, color: '#f85149' },
  ];

  // Determine FSM progression for selected app
  const getAppFsmPath = () => {
    if (selectedApp === 'v1-bad') {
      return [
        { state: 'DEVELOPMENT', completed: true, current: false },
        { state: 'QA', completed: true, current: false },
        { state: 'STAGING', completed: true, current: false },
        { state: 'REJECTED', completed: true, current: true, failed: true },
      ];
    } else {
      return [
        { state: 'DEVELOPMENT', completed: true, current: false },
        { state: 'QA', completed: true, current: false },
        { state: 'STAGING', completed: true, current: false },
        { state: 'PRODUCTION', completed: true, current: true },
      ];
    }
  };

  const fsmPath = getAppFsmPath();

  return (
    <div className="page-content">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2 className="page-title">Sample App Release Cycle Demo</h2>
          <p className="page-subtitle">
            Two app versions flowing through the Release State Machine: one rejected (bad), one promoted to production (good)
          </p>
        </div>
      </div>

      {/* App Version Selector */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
        {apps.map((a) => (
          <div
            key={a.id}
            onClick={() => setSelectedApp(a.id)}
            style={{
              padding: '16px',
              background: selectedApp === a.id ? a.bgColor : 'var(--bg-card)',
              border: `2px solid ${selectedApp === a.id ? a.color : 'var(--border-color)'}`,
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'none')}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '14px', fontWeight: 700, color: a.color }}>
                {a.version}
              </span>
              {a.status === 'REJECTED' ? (
                <XCircle size={20} color={a.color} />
              ) : (
                <CheckCircle size={20} color={a.color} />
              )}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {a.description}
            </div>
            <div
              style={{
                marginTop: '10px',
                paddingTop: '10px',
                borderTop: '1px solid var(--border-color)',
                fontSize: '11px',
                fontWeight: 600,
                color: a.color,
                letterSpacing: '0.05em',
              }}
            >
              STATUS: {a.status}
            </div>
          </div>
        ))}
      </div>

      {/* FSM State Machine Visualization */}
      <div
        className="card"
        style={{
          marginBottom: '24px',
          background: app.bgColor,
          border: `2px solid ${app.color}`,
        }}
      >
        <div className="card-header">
          <h3 className="card-title">Release State Machine (FSM) Flow</h3>
          <span className="badge" style={{ background: app.color, color: '#161b22' }}>
            {app.status}
          </span>
        </div>

        {/* FSM Diagram */}
        <div style={{ padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          {fsmPath.map((item, idx) => {
            const stateColor = fsmStates.find((s) => s.name === item.state)?.color || '#6e40aa';
            return (
              <React.Fragment key={item.state}>
                {/* State Box */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '8px',
                    flex: '0 0 auto',
                  }}
                >
                  <div
                    style={{
                      width: '80px',
                      height: '80px',
                      borderRadius: '8px',
                      background: stateColor + '22',
                      border: `2px solid ${stateColor}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: '11px',
                      textAlign: 'center',
                      color: stateColor,
                      padding: '6px',
                      opacity: item.completed ? 1 : 0.5,
                      position: 'relative',
                    }}
                  >
                    {item.completed && (
                      <CheckCircle
                        size={28}
                        color={stateColor}
                        style={{
                          position: 'absolute',
                          top: '-10px',
                          right: '-10px',
                          background: '#161b22',
                          borderRadius: '50%',
                        }}
                      />
                    )}
                    {item.failed && (
                      <XCircle
                        size={28}
                        color={stateColor}
                        style={{
                          position: 'absolute',
                          top: '-10px',
                          right: '-10px',
                          background: '#161b22',
                          borderRadius: '50%',
                        }}
                      />
                    )}
                    {item.state}
                  </div>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em' }}>
                    STEP {fsmStates.find((s) => s.name === item.state)?.step}
                  </span>
                </div>

                {/* Arrow (except after last state) */}
                {idx < fsmPath.length - 1 && (
                  <div
                    style={{
                      fontSize: '24px',
                      color: 'var(--text-muted)',
                      opacity: 0.6,
                    }}
                  >
                    →
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Outcome box */}
        <div
          style={{
            padding: '12px 16px',
            background: app.bgColor,
            borderTop: `1px solid ${app.color}`,
            borderRadius: '0 0 8px 8px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '12px',
            fontWeight: 600,
            color: app.color,
          }}
        >
          {app.status === 'REJECTED' ? (
            <>
              <XCircle size={18} />
              <span>Release REJECTED at STAGING — Integrity check failed</span>
            </>
          ) : (
            <>
              <CheckCircle size={18} />
              <span>Release PROMOTED to PRODUCTION — All checks passed</span>
            </>
          )}
        </div>
      </div>

      {/* Detailed Issues/Checks */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Quality & Integrity Checks</h3>
          <span className="badge" style={{ background: app.color + '22', color: app.color }}>
            {app.status}
          </span>
        </div>
        <div style={{ padding: '16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {app.issues.map((issue, idx) => (
              <div
                key={idx}
                style={{
                  padding: '10px 12px',
                  background: 'var(--bg-secondary)',
                  border: `1px solid ${issue.startsWith('✓') ? '#3fb95040' : '#f8514940'}`,
                  borderRadius: '6px',
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: issue.startsWith('✓') ? '#3fb950' : '#f85149',
                }}
              >
                {issue.startsWith('✓') ? (
                  <CheckCircle size={16} style={{ flexShrink: 0 }} />
                ) : (
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                )}
                <span style={{ fontSize: '11px' }}>{issue}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Deployment Recommendation */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Deployment Decision (WSM Multi-Criteria Scoring)</h3>
        </div>
        <div style={{ padding: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          {selectedApp === 'v1-bad' ? (
            <>
              <div style={{ padding: '10px', background: '#f8514915', borderRadius: '6px' }}>
                <div style={{ fontSize: '10px', fontWeight: 700, color: '#f85149', letterSpacing: '0.05em', marginBottom: '4px' }}>
                  STABILITY SCORE
                </div>
                <div style={{ fontSize: '18px', fontWeight: 700, color: '#f85149' }}>2.1 / 10</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Multiple critical issues detected
                </div>
              </div>
              <div style={{ padding: '10px', background: '#f8514915', borderRadius: '6px' }}>
                <div style={{ fontSize: '10px', fontWeight: 700, color: '#f85149', letterSpacing: '0.05em', marginBottom: '4px' }}>
                  INTEGRITY SCORE
                </div>
                <div style={{ fontSize: '18px', fontWeight: 700, color: '#f85149' }}>0 / 10</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  SHA-256 hash verification failed
                </div>
              </div>
            </>
          ) : (
            <>
              <div style={{ padding: '10px', background: '#3fb95015', borderRadius: '6px' }}>
                <div style={{ fontSize: '10px', fontWeight: 700, color: '#3fb950', letterSpacing: '0.05em', marginBottom: '4px' }}>
                  STABILITY SCORE
                </div>
                <div style={{ fontSize: '18px', fontWeight: 700, color: '#3fb950' }}>9.2 / 10</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  All unit & integration tests pass
                </div>
              </div>
              <div style={{ padding: '10px', background: '#3fb95015', borderRadius: '6px' }}>
                <div style={{ fontSize: '10px', fontWeight: 700, color: '#3fb950', letterSpacing: '0.05em', marginBottom: '4px' }}>
                  INTEGRITY SCORE
                </div>
                <div style={{ fontSize: '18px', fontWeight: 700, color: '#3fb950' }}>10 / 10</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  SHA-256 hash verification passed
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Deployment Action */}
      <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
        <button
          disabled={selectedApp === 'v1-bad'}
          style={{
            flex: 1,
            padding: '12px',
            background: selectedApp === 'v1-bad' ? '#f8514933' : '#3fb95033',
            border: selectedApp === 'v1-bad' ? '1px solid #f8514966' : '1px solid #3fb95066',
            color: selectedApp === 'v1-bad' ? '#f8514999' : '#3fb950',
            borderRadius: '6px',
            fontWeight: 600,
            fontSize: '12px',
            cursor: selectedApp === 'v1-bad' ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          <Play size={14} />
          {selectedApp === 'v1-bad' ? 'Deploy Blocked (Integrity Failed)' : 'Deploy to Production'}
        </button>
        <button
          disabled={selectedApp === 'v2-good'}
          style={{
            flex: 1,
            padding: '12px',
            background: selectedApp === 'v2-good' ? '#f8514933' : '#0969da33',
            border: selectedApp === 'v2-good' ? '1px solid #f8514966' : '1px solid #0969da66',
            color: selectedApp === 'v2-good' ? '#f8514999' : '#0969da',
            borderRadius: '6px',
            fontWeight: 600,
            fontSize: '12px',
            cursor: selectedApp === 'v2-good' ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          <History size={14} />
          {selectedApp === 'v2-good' ? 'Already in Production' : 'Rollback to Previous'}
        </button>
      </div>
    </div>
  );
}
