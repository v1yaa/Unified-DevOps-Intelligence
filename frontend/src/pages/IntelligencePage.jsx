import React, { useState } from 'react';
import toast from 'react-hot-toast';
import {
  Brain,
  Sliders,
  Award,
  BarChart2,
  CheckCircle,
  HelpCircle,
  Play,
  TrendingUp,
} from 'lucide-react';
import BarChart from '../charts/BarChart';
import RadarChart from '../charts/RadarChart';
import LoadingSpinner from '../components/LoadingSpinner';
import { calculateDecision } from '../services/api';

const DEFAULT_WEIGHTS = {
  performance: 0.25,
  cost: 0.15,
  reliability: 0.30,
  security: 0.20,
  scalability: 0.10,
};

const INITIAL_OPTIONS = [
  {
    name: 'Option A: Canary on AWS ECS',
    performance: 8.5,
    cost: 7.0,
    reliability: 9.0,
    security: 8.8,
    scalability: 8.0,
  },
  {
    name: 'Option B: Blue/Green on K8s EKS',
    performance: 9.5,
    cost: 5.5,
    reliability: 9.6,
    security: 9.2,
    scalability: 9.8,
  },
  {
    name: 'Option C: Rolling Update on EC2',
    performance: 6.8,
    cost: 9.0,
    reliability: 7.2,
    security: 7.5,
    scalability: 6.0,
  },
];

export default function IntelligencePage() {
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
  const [options, setOptions] = useState(INITIAL_OPTIONS);
  const [computing, setComputing] = useState(false);
  const [decisionResult, setDecisionResult] = useState(null);

  const totalWeight = Object.values(weights).reduce((a, b) => a + Number(b), 0);

  const handleWeightChange = (key, val) => {
    setWeights((prev) => ({
      ...prev,
      [key]: parseFloat(val) || 0,
    }));
  };

  const handleOptionChange = (idx, field, val) => {
    setOptions((prev) => {
      const updated = [...prev];
      updated[idx] = {
        ...updated[idx],
        [field]: field === 'name' ? val : parseFloat(val) || 0,
      };
      return updated;
    });
  };

  const handleCalculate = async () => {
    if (Math.abs(totalWeight - 1.0) > 0.05) {
      toast.error(`Weights must sum to 1.0 (Current sum: ${totalWeight.toFixed(2)})`);
      return;
    }

    setComputing(true);
    try {
      const res = await calculateDecision({
        weights,
        options,
      });

      if (res?.data) {
        setDecisionResult(res.data);
      } else {
        // Calculate WSM client-side fallback
        const scored = options.map((opt) => {
          const score =
            opt.performance * weights.performance +
            opt.cost * weights.cost +
            opt.reliability * weights.reliability +
            opt.security * weights.security +
            opt.scalability * weights.scalability;
          return {
            ...opt,
            score: Number(score.toFixed(2)),
          };
        });

        scored.sort((a, b) => b.score - a.score);
        const winner = scored[0];

        setDecisionResult({
          rankedOptions: scored,
          winner: winner.name,
          bestScore: winner.score,
          explanation: `${winner.name} achieved the highest composite index score of ${winner.score} / 10.0, driven by outstanding reliability (${winner.reliability}) and security (${winner.security}).`,
        });
      }
      toast.success('WSM Optimal Decision Calculated!');
    } catch (err) {
      // If API fails, calculate mathematically
      const scored = options.map((opt) => {
        const score =
          opt.performance * weights.performance +
          opt.cost * weights.cost +
          opt.reliability * weights.reliability +
          opt.security * weights.security +
          opt.scalability * weights.scalability;
        return {
          ...opt,
          score: Number(score.toFixed(2)),
        };
      });

      scored.sort((a, b) => b.score - a.score);
      const winner = scored[0];

      setDecisionResult({
        rankedOptions: scored,
        winner: winner.name,
        bestScore: winner.score,
        explanation: `${winner.name} was chosen by the Weighted Sum Model with a composite score of ${winner.score} / 10.0.`,
      });
      toast.success('WSM Score Evaluated');
    } finally {
      setComputing(false);
    }
  };

  const criteriaKeys = ['performance', 'cost', 'reliability', 'security', 'scalability'];

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h2 className="page-title">WSM Deployment Decision Intelligence</h2>
          <p className="page-subtitle">
            Multi-Criteria Decision Making (MCDM) via Weighted Sum Model for automated deployment target selection
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={handleCalculate}
          disabled={computing}
        >
          <Play size={16} />
          <span>{computing ? 'Evaluating WSM...' : 'Calculate Decision'}</span>
        </button>
      </div>

      {/* Formula Explanation Banner */}
      <div className="card" style={{ background: 'linear-gradient(135deg, rgba(188, 140, 255, 0.08), rgba(28, 33, 40, 1))' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ background: 'rgba(188, 140, 255, 0.2)', padding: '12px', borderRadius: '8px', color: 'var(--accent-purple)' }}>
            <Brain size={24} />
          </div>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
              Mathematical Formulation: WSM Index
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', fontFamily: 'serif' }}>
              Score(A<sub>j</sub>) = &sum;<sub>i=1..m</sub> ( w<sub>i</sub> &times; r<sub>ij</sub> ) &nbsp;&nbsp;|&nbsp;&nbsp; where &sum; w<sub>i</sub> = 1.0
            </p>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
              Each candidate architecture is evaluated against normalized multi-dimensional constraints (0 - 10) weighted by operational priorities.
            </p>
          </div>
        </div>
      </div>

      {/* Weights Config and Candidate Options */}
      <div className="grid grid-2">
        {/* Left: Criteria Weights Configuration */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Priority Weights Configuration</h3>
            <span
              className={`badge ${Math.abs(totalWeight - 1.0) < 0.01 ? 'badge-success' : 'badge-danger'}`}
            >
              Sum: {totalWeight.toFixed(2)} / 1.00
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {criteriaKeys.map((c) => (
              <div key={c}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '12px' }}>
                  <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{c}</span>
                  <span style={{ color: 'var(--accent-blue)', fontFamily: 'monospace' }}>
                    {(weights[c] * 100).toFixed(0)}% ({weights[c]})
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="0.5"
                  step="0.05"
                  value={weights[c]}
                  onChange={(e) => handleWeightChange(c, e.target.value)}
                  style={{ width: '100%', accentColor: 'var(--accent-blue)', cursor: 'pointer' }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Right: Candidate Options Input Table */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Candidate Deployment Options</h3>
            <span className="badge badge-info">{options.length} Candidates</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {options.map((opt, idx) => (
              <div
                key={idx}
                style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  padding: '12px',
                }}
              >
                <input
                  type="text"
                  className="form-input"
                  style={{ fontWeight: 600, marginBottom: '8px' }}
                  value={opt.name}
                  onChange={(e) => handleOptionChange(idx, 'name', e.target.value)}
                />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '6px' }}>
                  {criteriaKeys.map((crit) => (
                    <div key={crit} style={{ textAlign: 'center' }}>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                        {crit.substring(0, 4)}
                      </span>
                      <input
                        type="number"
                        min="0"
                        max="10"
                        step="0.1"
                        className="form-input"
                        style={{ padding: '4px', textAlign: 'center', fontSize: '12px' }}
                        value={opt[crit]}
                        onChange={(e) => handleOptionChange(idx, crit, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Decision Results Panel */}
      {decisionResult && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Winner Recommendation Banner */}
          <div
            className="card"
            style={{
              borderColor: 'var(--success)',
              backgroundColor: 'rgba(63, 185, 80, 0.08)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <Award size={32} color="var(--success)" />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {decisionResult.winner}
                    </h3>
                    <span className="badge badge-success">RECOMMENDED TARGET</span>
                  </div>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    {decisionResult.explanation}
                  </p>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>WSM Score</div>
                <div style={{ fontSize: '28px', fontWeight: 700, color: 'var(--success)' }}>
                  {decisionResult.bestScore || decisionResult.rankedOptions?.[0]?.score}
                </div>
              </div>
            </div>
          </div>

          {/* Charts: Bar Comparison + Radar Multi-Axis */}
          <div className="grid grid-2">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Comparative WSM Final Scores</h3>
              </div>
              <BarChart
                labels={(decisionResult.rankedOptions || options).map((o) => o.name)}
                datasets={[
                  {
                    label: 'WSM Score (0 - 10)',
                    data: (decisionResult.rankedOptions || options).map((o) => o.score || 8.0),
                    backgroundColor: ['#3fb950', '#58a6ff', '#f0883e'],
                  },
                ]}
                height={260}
              />
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Multi-Dimensional Capability Radar</h3>
              </div>
              <RadarChart
                labels={['Performance', 'Cost-Efficiency', 'Reliability', 'Security', 'Scalability']}
                datasets={options.map((opt) => ({
                  label: opt.name,
                  data: [opt.performance, opt.cost, opt.reliability, opt.security, opt.scalability],
                }))}
                height={260}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
