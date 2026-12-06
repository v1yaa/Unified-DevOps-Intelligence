import React, { useState, useEffect } from 'react';
import { CheckCircle, AlertCircle, Zap, Server } from 'lucide-react';

export default function ModuleStatus({ module }) {
  const [status, setStatus] = useState('loading');
  const [lastUpdate, setLastUpdate] = useState(null);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        // Simple health check - ping the backend
        const response = await fetch('http://localhost:5001/health', { method: 'HEAD' });
        if (response.ok) {
          setStatus('healthy');
          setLastUpdate(new Date().toLocaleTimeString());
        } else {
          setStatus('warning');
        }
      } catch (err) {
        setStatus('error');
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const statusConfig = {
    loading: { color: '#58a6ff', icon: Zap, label: 'Initializing', bg: '#58a6ff18' },
    healthy: { color: '#3fb950', icon: CheckCircle, label: 'Operational', bg: '#3fb95018' },
    warning: { color: '#f0883e', icon: AlertCircle, label: 'Degraded', bg: '#f0883e18' },
    error: { color: '#f85149', icon: AlertCircle, label: 'Offline', bg: '#f8514918' },
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '6px 10px',
        background: config.bg,
        borderRadius: '6px',
        fontSize: '11px',
        fontWeight: 600,
        color: config.color,
      }}
    >
      <Icon size={12} />
      <span>{config.label}</span>
      {lastUpdate && <span style={{ fontSize: '10px', opacity: 0.7 }}>• {lastUpdate}</span>}
    </div>
  );
}
