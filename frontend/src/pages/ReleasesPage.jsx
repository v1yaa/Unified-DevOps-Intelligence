import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  GitBranch,
  Plus,
  RotateCcw,
  Clock,
  ArrowRight,
  CheckCircle2,
  XCircle,
  FileText,
  Tag,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmModal from '../components/ConfirmModal';
import {
  getReleases,
  createRelease,
  transitionRelease,
  rollbackRelease,
} from '../services/api';

const FSM_TRANSITIONS = {
  DEVELOPMENT: ['QA', 'REJECTED'],
  QA: ['STAGING', 'DEVELOPMENT', 'REJECTED'],
  STAGING: ['PRODUCTION', 'ROLLBACK', 'REJECTED'],
  PRODUCTION: ['ROLLBACK'],
  FAILED: ['ROLLBACK'],
  ROLLBACK: ['DEVELOPMENT'],
  REJECTED: [],
};

const ALL_STATES = ['DEVELOPMENT', 'QA', 'STAGING', 'PRODUCTION', 'ROLLBACK', 'FAILED', 'REJECTED'];

export default function ReleasesPage() {
  const [releases, setReleases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRelease, setSelectedRelease] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showTransitionModal, setShowTransitionModal] = useState(false);
  const [targetState, setTargetState] = useState('');
  const [transitionNotes, setTransitionNotes] = useState('');
  const [showRollbackModal, setShowRollbackModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Create form state
  const [newRelease, setNewRelease] = useState({
    name: '',
    version: '',
    description: '',
    tags: 'core,api',
  });

  const loadReleases = async () => {
    try {
      const res = await getReleases();
      if (res?.data && Array.isArray(res.data)) {
        setReleases(res.data);
      } else {
        // Fallback default sample data if empty
        setReleases([
          {
            releaseId: 'rel-101',
            name: 'API Gateway Microservices',
            version: 'v2.4.0',
            description: 'Major update for authentication and distributed tracing',
            currentState: 'STAGING',
            createdAt: new Date().toISOString(),
            stateHistory: [
              { state: 'DEVELOPMENT', timestamp: new Date(Date.now() - 86400000 * 3).toISOString(), notes: 'Initial commit' },
              { state: 'QA', timestamp: new Date(Date.now() - 86400000 * 2).toISOString(), notes: 'Regression testing passed' },
              { state: 'STAGING', timestamp: new Date(Date.now() - 86400000).toISOString(), notes: 'Canary deployment initiated' },
            ],
          },
          {
            releaseId: 'rel-102',
            name: 'Web Dashboard Revamp',
            version: 'v2.3.9',
            description: 'Performance enhancements and dark mode overhaul',
            currentState: 'PRODUCTION',
            createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
            stateHistory: [
              { state: 'DEVELOPMENT', timestamp: new Date(Date.now() - 86400000 * 5).toISOString() },
              { state: 'QA', timestamp: new Date(Date.now() - 86400000 * 4).toISOString() },
              { state: 'STAGING', timestamp: new Date(Date.now() - 86400000 * 2).toISOString() },
              { state: 'PRODUCTION', timestamp: new Date(Date.now() - 86400000).toISOString(), notes: 'Production cutover complete' },
            ],
          },
          {
            releaseId: 'rel-103',
            name: 'Telemetry Aggregator',
            version: 'v2.5.0-beta',
            description: 'Kafka integration for streaming logs and metrics',
            currentState: 'DEVELOPMENT',
            createdAt: new Date().toISOString(),
            stateHistory: [
              { state: 'DEVELOPMENT', timestamp: new Date().toISOString(), notes: 'Feature branch development' },
            ],
          },
        ]);
      }
    } catch (err) {
      console.error('Failed to load releases:', err);
      toast.error('Failed to fetch releases from backend');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReleases();
  }, []);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!newRelease.name.trim() || !newRelease.version.trim()) {
      toast.error('Release name and version are required');
      return;
    }

    setActionLoading(true);
    try {
      const payload = {
        name: newRelease.name,
        version: newRelease.version,
        description: newRelease.description,
        tags: newRelease.tags.split(',').map((t) => t.trim()).filter(Boolean),
      };
      await createRelease(payload);
      toast.success(`Release ${newRelease.version} created!`);
      setShowCreateModal(false);
      setNewRelease({ name: '', version: '', description: '', tags: 'core,api' });
      await loadReleases();
    } catch (err) {
      toast.error(err.message || 'Error creating release');
    } finally {
      setActionLoading(false);
    }
  };

  const openTransitionModal = (release, state) => {
    setSelectedRelease(release);
    setTargetState(state);
    setTransitionNotes('');
    setShowTransitionModal(true);
  };

  const handleTransitionSubmit = async () => {
    if (!selectedRelease || !targetState) return;

    setActionLoading(true);
    try {
      const releaseId = selectedRelease.releaseId || selectedRelease._id;
      await transitionRelease(releaseId, {
        targetState,
        notes: transitionNotes || `Transitioned to ${targetState}`,
        triggeredBy: 'web-user',
      });
      toast.success(`Successfully transitioned to ${targetState}`);
      setShowTransitionModal(false);
      await loadReleases();
    } catch (err) {
      toast.error(err.message || 'Transition failed: Invalid FSM state path');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRollbackConfirm = async () => {
    if (!selectedRelease) return;

    setActionLoading(true);
    try {
      const releaseId = selectedRelease.releaseId || selectedRelease._id;
      await rollbackRelease(releaseId);
      toast.success(`Rollback initiated for ${selectedRelease.version}`);
      setShowRollbackModal(false);
      await loadReleases();
    } catch (err) {
      toast.error(err.message || 'Rollback failed');
    } finally {
      setActionLoading(false);
    }
  };

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  if (loading) {
    return <LoadingSpinner message="Loading Release Management..." />;
  }

  return (
    <div className="page-content">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2 className="page-title">Release Management & FSM</h2>
          <p className="page-subtitle">
            Deterministic Finite State Machine tracking lifecycle from DEVELOPMENT through PRODUCTION
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          <Plus size={16} />
          <span>Create Release</span>
        </button>
      </div>

      {/* FSM Visual Architecture Diagram */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Finite State Machine Topology</h3>
          <span className="badge badge-info">Deterministic Engine</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', padding: '12px 0' }}>
          {ALL_STATES.map((state, idx) => (
            <React.Fragment key={state}>
              <div
                style={{
                  padding: '8px 14px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <StatusBadge status={state} />
              </div>
              {idx < ALL_STATES.length - 1 && (
                <ArrowRight size={14} color="var(--text-muted)" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Releases Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Release Directory ({releases.length})</h3>
        </div>

        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}></th>
                <th>Version</th>
                <th>Name</th>
                <th>State</th>
                <th>Created</th>
                <th>Allowed Actions</th>
              </tr>
            </thead>
            <tbody>
              {releases.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No releases found. Click "Create Release" to start.
                  </td>
                </tr>
              ) : (
                releases.map((rel) => {
                  const id = rel.releaseId || rel._id || rel.version;
                  const isExpanded = expandedId === id;
                  const validTransitions = FSM_TRANSITIONS[rel.currentState] || [];
                  const canRollback = ['PRODUCTION', 'STAGING'].includes(rel.currentState);

                  return (
                    <React.Fragment key={id}>
                      <tr onClick={() => toggleExpand(id)} style={{ cursor: 'pointer' }}>
                        <td>
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </td>
                        <td style={{ fontWeight: 700, color: 'var(--accent-blue)' }}>{rel.version}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{rel.name}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                            {rel.description?.substring(0, 50)}...
                          </div>
                        </td>
                        <td>
                          <StatusBadge status={rel.currentState} />
                        </td>
                        <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                          {rel.createdAt ? new Date(rel.createdAt).toLocaleDateString() : 'Today'}
                        </td>
                        <td>
                          <div
                            style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            {validTransitions.map((nxt) => (
                              <button
                                key={nxt}
                                className="btn btn-secondary btn-sm"
                                onClick={() => openTransitionModal(rel, nxt)}
                              >
                                &rarr; {nxt}
                              </button>
                            ))}
                            {canRollback && (
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() => {
                                  setSelectedRelease(rel);
                                  setShowRollbackModal(true);
                                }}
                              >
                                <RotateCcw size={12} />
                                Rollback
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Expanded FSM Details and Timeline */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={6} style={{ backgroundColor: 'var(--bg-secondary)', padding: '20px' }}>
                            <div className="grid grid-2">
                              {/* Left: Transition Controls */}
                              <div>
                                <h4 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '12px' }}>
                                  FSM Transition Console
                                </h4>
                                <div style={{ marginBottom: '12px' }}>
                                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Current State: </span>
                                  <StatusBadge status={rel.currentState} />
                                </div>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                  {validTransitions.length === 0 ? (
                                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                      Terminal state (no further transitions possible).
                                    </span>
                                  ) : (
                                    validTransitions.map((t) => (
                                      <button
                                        key={t}
                                        className="btn btn-primary btn-sm"
                                        onClick={() => openTransitionModal(rel, t)}
                                      >
                                        Transition to {t}
                                      </button>
                                    ))
                                  )}
                                  {canRollback && (
                                    <button
                                      className="btn btn-danger btn-sm"
                                      onClick={() => {
                                        setSelectedRelease(rel);
                                        setShowRollbackModal(true);
                                      }}
                                    >
                                      Trigger Rollback
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Right: State History Timeline */}
                              <div>
                                <h4 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '12px' }}>
                                  State History Audit Trail
                                </h4>
                                <div className="timeline">
                                  {(rel.stateHistory || []).map((hist, idx) => (
                                    <div key={idx} className="timeline-item">
                                      <div className="timeline-dot" />
                                      <div className="timeline-content">
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                          <StatusBadge status={hist.state} size="small" />
                                          <span className="timeline-time">
                                            {hist.timestamp ? new Date(hist.timestamp).toLocaleString() : ''}
                                          </span>
                                        </div>
                                        {hist.notes && <div className="timeline-notes">{hist.notes}</div>}
                                      </div>
                                    </div>
                                  ))}
                                </div>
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

      {/* Modal: Create Release */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Create New Release</h3>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Release Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Authentication Service Refactor"
                    value={newRelease.name}
                    onChange={(e) => setNewRelease({ ...newRelease, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">SemVer Version</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="v1.0.0"
                    value={newRelease.version}
                    onChange={(e) => setNewRelease({ ...newRelease, version: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    placeholder="Provide release scope, ticket numbers, and changelog highlights..."
                    value={newRelease.description}
                    onChange={(e) => setNewRelease({ ...newRelease, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Tags (comma-separated)</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="core, backend, security"
                    value={newRelease.tags}
                    onChange={(e) => setNewRelease({ ...newRelease, tags: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                  {actionLoading ? 'Creating...' : 'Initialize Release'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: State Transition */}
      {showTransitionModal && (
        <div className="modal-overlay" onClick={() => setShowTransitionModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Confirm State Transition</h3>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '14px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                Move release <strong style={{ color: 'var(--accent-blue)' }}>{selectedRelease?.version}</strong> from{' '}
                <StatusBadge status={selectedRelease?.currentState} size="small" /> to{' '}
                <StatusBadge status={targetState} size="small" />
              </p>
              <div className="form-group">
                <label className="form-label">Transition Justification / Notes</label>
                <textarea
                  className="form-textarea"
                  placeholder="e.g., Code reviewed by team lead, all unit tests passed in CI"
                  value={transitionNotes}
                  onChange={(e) => setTransitionNotes(e.target.value)}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowTransitionModal(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleTransitionSubmit}
                disabled={actionLoading}
              >
                {actionLoading ? 'Transitioning...' : `Transition to ${targetState}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Rollback Confirmation */}
      <ConfirmModal
        isOpen={showRollbackModal}
        title="Trigger Emergency Rollback"
        message={`Are you sure you want to rollback release ${selectedRelease?.version}? Traffic will be rerouted to the previously verified stable deployment.`}
        confirmText="Execute Rollback"
        confirmVariant="danger"
        isLoading={actionLoading}
        onConfirm={handleRollbackConfirm}
        onCancel={() => setShowRollbackModal(false)}
      />
    </div>
  );
}
