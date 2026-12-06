import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

export default function MetricCard({
  title,
  value,
  unit = '',
  icon: Icon,
  color = 'var(--accent-blue)',
  trend,
  change,
  subtext,
}) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span className="metric-label">{title}</span>
        {Icon && (
          <div
            className="metric-icon-box"
            style={{
              backgroundColor: `${color}20`,
              color: color,
            }}
          >
            <Icon size={18} />
          </div>
        )}
      </div>

      <div className="metric-value-container">
        <span className="metric-value">{value ?? '--'}</span>
        {unit && <span className="metric-unit">{unit}</span>}
      </div>

      <div className="metric-bottom" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {trend && (
          <div className={`metric-trend ${trend === 'up' ? 'trend-up' : trend === 'down' ? 'trend-down' : ''}`}>
            {trend === 'up' && <ArrowUpRight size={14} />}
            {trend === 'down' && <ArrowDownRight size={14} />}
            {trend === 'neutral' && <Minus size={14} />}
            {change && <span>{change}</span>}
          </div>
        )}
        {subtext && <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{subtext}</span>}
      </div>
    </div>
  );
}
