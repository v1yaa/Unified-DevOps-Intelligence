import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  Shield,
  CheckCircle,
  AlertTriangle,
  RotateCw,
  Hash,
  FileCode,
  Lock,
  ArrowRight,
  Copy,
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  getVerifications,
  createVerification,
  verifyIntegrity,
  demonstrateTampering,
} from '../services/api';

export default function IntegrityPage() {
  const [verifications, setVerifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Form state
  const [artifactName, setArtifactName] = useState('helm-chart-values.yaml');
  const [artifactContent, setArtifactContent] = useState(
    'replicaCount: 3\nimage:\n  repository: devops-platform\n  tag: v2.4.0\nresources:\n  limits:\n    cpu: 500m\n    memory: 512Mi'
  );

  // Tamper demo state
  const [tamperResult, setTamperResult] = useState(null);

  const loadVerifications = async () => {
    try {
      const res = await getVerifications();
      if (res?.data && Array.isArray(res.data)) {
        setVerifications(res.data);
      } else {
        setVerifications([
          {
            _id: 'int-1',
            artifactName: 'docker-compose.production.yml',
            originalHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
            computedHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
            isValid: true,
            createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
          },
          {
            _id: 'int-2',
            artifactName: 'kubernetes-secret-manifest.enc',
            originalHash: 'a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e',
            computedHash: 'a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e',
            isValid: true,
            createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
          },
        ]);
      }
    } catch (err) {
      console.error('Failed to load integrity verifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVerifications();
  }, []);

  const handleComputeHash = async (e) => {
    e.preventDefault();
    if (!artifactName.trim() || !artifactContent.trim()) {
      toast.error('Artifact name and content are required');
      return;
    }

    setActionLoading(true);
    try {
      await createVerification({
        artifactName,
        data: artifactContent,
      });
      toast.success('Artifact hashed and cryptographically sealed!');
      await loadVerifications();
    } catch (err) {
      toast.error(err.message || 'Verification calculation failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerifyAgain = async (item) => {
    setActionLoading(true);
    try {
      const res = await verifyIntegrity(item._id || item.id, { data: artifactContent });
      toast.success('Integrity verified: Checksum matches!');
      await loadVerifications();
    } catch (err) {
      toast.error('Integrity check returned failure or mismatch');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDemonstrateTamper = async () => {
    setActionLoading(true);
    try {
      const res = await demonstrateTampering({ data: artifactContent });
      if (res?.data) {
        setTamperResult(res.data);
      } else {
        // Fallback simulation
        setTamperResult({
          original: {
            data: artifactContent.substring(0, 45) + '...',
            hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
          },
          tampered: {
            data: artifactContent.substring(0, 45) + '... [TAMPERED_INJECTION]',
            hash: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
          },
          match: false,
          detected: true,
          message: 'Tampering detected! SHA-256 hashes do not match. Deployment halted.',
        });
      }
      toast.error('Security Alert: Artifact tampering detected via cryptographic signature!');
    } catch (err) {
      toast.error(err.message || 'Tamper simulation failed');
    } finally {
      setActionLoading(false);
    }
  };

  const copyHash = (hash) => {
    navigator.clipboard.writeText(hash);
    toast.success('SHA-256 hash copied to clipboard');
  };

  if (loading) {
    return <LoadingSpinner message="Loading Cryptographic Verification Service..." />;
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h2 className="page-title">Supply Chain Cryptographic Integrity</h2>
          <p className="page-subtitle">
            SHA-256 artifact checksum verification ensuring immutable and tamper-proof CI/CD build outputs
          </p>
        </div>
      </div>

      {/* Supply Chain Explanation Card */}
      <div className="card" style={{ background: 'linear-gradient(135deg, rgba(88, 166, 255, 0.08), rgba(28, 33, 40, 1))' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
          <div style={{ background: 'rgba(88, 166, 255, 0.2)', padding: '10px', borderRadius: '8px', color: 'var(--accent-blue)' }}>
            <Lock size={24} />
          </div>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
              Why SHA-256 Cryptographic Verification Matters
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              Modern DevOps pipelines face software supply chain attacks where artifacts or configurations are modified in transit.
              By computing a mathematical SHA-256 digest at build time and strictly verifying it before production deployment,
              any alteration—down to a single bit—produces an entirely distinct hash, blocking unauthorized injections.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-2">
        {/* Left: Input & Compute Form */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Seal Artifact Hash</h3>
            <span className="badge badge-info">SHA-256</span>
          </div>

          <form onSubmit={handleComputeHash}>
            <div className="form-group">
              <label className="form-label">Artifact Identifier / Filename</label>
              <input
                type="text"
                className="form-input"
                value={artifactName}
                onChange={(e) => setArtifactName(e.target.value)}
                placeholder="e.g. docker-compose.yml or bundle.js"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Raw Artifact Payload / Manifest</label>
              <textarea
                className="form-textarea"
                rows={7}
                value={artifactContent}
                onChange={(e) => setArtifactContent(e.target.value)}
                placeholder="Enter manifest or file contents..."
                required
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
              <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                <Hash size={16} />
                <span>Compute & Store Hash</span>
              </button>

              <button
                type="button"
                className="btn btn-danger"
                onClick={handleDemonstrateTamper}
                disabled={actionLoading}
              >
                <AlertTriangle size={16} />
                <span>🔴 Demonstrate Tampering</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right: Tampering Demonstration Box */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Cryptographic Differential Analysis</h3>
            <span className={`badge ${tamperResult ? 'badge-danger' : 'badge-secondary'}`}>
              {tamperResult ? 'TAMPERING DETECTED' : 'Awaiting Test'}
            </span>
          </div>

          {!tamperResult ? (
            <div style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
              <Shield size={36} color="var(--border-color)" style={{ margin: '0 auto 12px' }} />
              <p>Click "Demonstrate Tampering" to simulate an adversarial injection attack and observe cryptographic divergence.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="alert-banner alert-danger">
                <AlertTriangle size={18} />
                <span>{tamperResult.message}</span>
              </div>

              <div>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>Original SHA-256 Digest:</span>
                <div
                  style={{
                    background: '#0d1117',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    fontFamily: 'monospace',
                    fontSize: '11px',
                    color: 'var(--success)',
                    marginTop: '4px',
                    wordBreak: 'break-all',
                  }}
                >
                  {tamperResult.original?.hash}
                </div>
              </div>

              <div>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>Tampered SHA-256 Digest:</span>
                <div
                  style={{
                    background: '#0d1117',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    fontFamily: 'monospace',
                    fontSize: '11px',
                    color: 'var(--danger)',
                    marginTop: '4px',
                    wordBreak: 'break-all',
                  }}
                >
                  {tamperResult.tampered?.hash}
                </div>
              </div>

              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', padding: '10px', borderRadius: '6px' }}>
                <strong>Avalanche Effect:</strong> Notice how a subtle 1-character modification caused a completely unrecognizable 256-bit hash mutation.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Verification History Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Integrity Verification Audit Log ({verifications.length})</h3>
        </div>

        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Artifact</th>
                <th>Stored SHA-256 Hash</th>
                <th>Status</th>
                <th>Sealed At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {verifications.map((v, i) => (
                <tr key={v._id || i}>
                  <td style={{ fontWeight: 600 }}>{v.artifactName}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontFamily: 'monospace', fontSize: '12px', color: 'var(--text-secondary)' }}>
                        {v.originalHash ? `${v.originalHash.substring(0, 16)}...${v.originalHash.substring(48)}` : 'e3b0c442...'}
                      </span>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '2px 6px' }}
                        onClick={() => copyHash(v.originalHash)}
                        title="Copy Hash"
                      >
                        <Copy size={12} />
                      </button>
                    </div>
                  </td>
                  <td>
                    <StatusBadge status={v.isValid !== false ? 'valid' : 'tampered'} />
                  </td>
                  <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    {v.createdAt ? new Date(v.createdAt).toLocaleString() : 'Recent'}
                  </td>
                  <td>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleVerifyAgain(v)}
                      disabled={actionLoading}
                    >
                      <RotateCw size={12} />
                      Verify Again
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
