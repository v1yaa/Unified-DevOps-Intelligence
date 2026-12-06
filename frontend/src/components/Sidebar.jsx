import React from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  GitBranch,
  Workflow,
  Server,
  Shield,
  Brain,
  Activity,
  BarChart3,
  Settings,
  Layers,
  ChevronLeft,
  Cloud,
  Home,
} from 'lucide-react';
import { useProject, PROJECT_META } from '../context/ProjectContext';

// Icon map — keyed by path segment
const ICON_MAP = {
  deployments: Server,
  analytics: BarChart3,
  pipeline: Workflow,
  monitoring: Activity,
  releases: GitBranch,
  intelligence: Brain,
  integrity: Shield,
  settings: Settings,
};

export default function Sidebar() {
  const { activeProject, setActiveProject } = useProject();
  const navigate = useNavigate();
  const location = useLocation();

  const handleHome = () => {
    setActiveProject(null);
    navigate('/');
  };

  // On the selector page — show minimal logo-only sidebar
  if (!activeProject) {
    return (
      <aside className="sidebar">
        <div className="sidebar-logo">
          <Layers size={22} color="var(--accent-blue)" />
          <h2>DevOps Intelligence</h2>
        </div>
        <div style={{ padding: '20px 16px', color: 'var(--text-muted)', fontSize: '12px' }}>
          Select a project to begin navigation.
        </div>
      </aside>
    );
  }

  const meta = PROJECT_META[activeProject];
  const accentColor = meta.accentColor;

  return (
    <aside className="sidebar">
      {/* Logo + Back */}
      <div className="sidebar-logo" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Layers size={20} color={accentColor} />
          <h2 style={{ fontSize: '13px' }}>DevOps Intelligence</h2>
        </div>
        <button
          onClick={handleHome}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: '5px',
            padding: '4px 10px',
            color: 'var(--text-secondary)',
            fontSize: '11px',
            cursor: 'pointer',
            width: '100%',
          }}
        >
          <Home size={12} />
          Switch Project
        </button>
      </div>

      {/* Project badge */}
      <div
        style={{
          margin: '0 12px 8px',
          padding: '8px 12px',
          background: `${accentColor}14`,
          border: `1px solid ${accentColor}40`,
          borderRadius: '6px',
        }}
      >
        <div style={{ fontSize: '10px', fontWeight: 700, color: accentColor, letterSpacing: '0.07em', marginBottom: '2px' }}>
          PROJECT {meta.number} · {meta.subject}
        </div>
        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
          {meta.shortTitle}
        </div>
      </div>

      {/* Module navigation */}
      <nav className="sidebar-nav">
        {meta.modules.map((mod) => {
          const segment = mod.path.split('/').pop();
          const Icon = ICON_MAP[segment] || Layers;

          if (mod.isExternal) {
            return (
              <a
                key={mod.path}
                href={mod.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '10px 16px',
                  borderRadius: '6px',
                  color: 'var(--text-secondary)',
                  textDecoration: 'none',
                  transition: 'color 0.15s',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = accentColor)}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
              >
                <Icon size={16} style={{ flexShrink: 0 }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', minWidth: 0 }}>
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 700,
                      color: accentColor,
                      letterSpacing: '0.05em',
                      lineHeight: 1,
                    }}
                  >
                    {mod.moduleNumber}
                  </span>
                  <span style={{ fontSize: '12px', lineHeight: 1.3 }}>{mod.shortLabel}</span>
                </div>
              </a>
            );
          }

          return (
            <NavLink
              key={mod.path}
              to={mod.path}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              style={({ isActive }) =>
                isActive
                  ? { borderLeft: `3px solid ${accentColor}`, paddingLeft: '13px', color: accentColor }
                  : {}
              }
            >
              <Icon size={16} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', minWidth: 0 }}>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    color: accentColor,
                    letterSpacing: '0.05em',
                    lineHeight: 1,
                  }}
                >
                  {mod.moduleNumber}
                </span>
                <span style={{ fontSize: '12px', lineHeight: 1.3 }}>{mod.shortLabel}</span>
              </div>
            </NavLink>
          );
        })}

        {/* Settings always present */}
        <NavLink
          to={`/${activeProject}/settings`}
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          style={{ marginTop: '8px', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}
        >
          <Settings size={16} />
          <span>Settings</span>
        </NavLink>
      </nav>

      <div
        style={{
          padding: '12px 16px',
          borderTop: '1px solid var(--border-color)',
          fontSize: '10px',
          color: 'var(--text-muted)',
          lineHeight: 1.5,
        }}
      >
        DevOps Platform 2.0 · 2026
        <br />
        All 6 containers healthy ✓
      </div>
    </aside>
  );
}
