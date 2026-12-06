import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Activity, Clock } from 'lucide-react';

export default function Header({ systemStatus = 'operational' }) {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="top-header">
      <div className="header-left">
        <h1 className="header-title">Unified DevOps Intelligence</h1>
        <span className="badge badge-info" style={{ fontSize: '10px' }}>v2.4.0</span>
      </div>

      <div className="header-right">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: systemStatus === 'operational' ? 'var(--success)' : 'var(--danger)',
              boxShadow: systemStatus === 'operational' ? '0 0 8px var(--success)' : '0 0 8px var(--danger)',
              display: 'inline-block',
            }}
          />
          <span style={{ color: 'var(--text-secondary)' }}>
            {systemStatus === 'operational' ? 'All Systems Operational' : 'System Degraded'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>
          <Clock size={14} />
          <span>{format(currentTime, 'yyyy-MM-dd HH:mm:ss')}</span>
        </div>
      </div>
    </header>
  );
}
