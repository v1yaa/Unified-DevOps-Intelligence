import React from 'react';
import { useLocation } from 'react-router-dom';
import { useProject, PROJECT_META } from '../context/ProjectContext';

/**
 * Renders a slim coloured banner at the top of a page identifying:
 *   - which project this page belongs to
 *   - which module (by matching the current path)
 */
export default function ProjectBanner() {
  const { activeProject } = useProject();
  const { pathname } = useLocation();

  if (!activeProject) return null;

  const meta = PROJECT_META[activeProject];
  const mod = meta.modules.find((m) => pathname.startsWith(m.path));
  if (!mod) return null;

  const accent = meta.accentColor;

  return (
    <div
      style={{
        background: `${accent}0d`,
        borderBottom: `1px solid ${accent}30`,
        padding: '8px 24px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        fontSize: '12px',
        flexWrap: 'wrap',
      }}
    >
      {/* Project pill */}
      <span
        style={{
          background: `${accent}22`,
          color: accent,
          fontWeight: 700,
          fontSize: '10px',
          padding: '2px 8px',
          borderRadius: '4px',
          letterSpacing: '0.07em',
          whiteSpace: 'nowrap',
        }}
      >
        PROJECT {meta.number} · {meta.subject}
      </span>

      <span style={{ color: 'var(--border-color)' }}>›</span>

      {/* Module pill */}
      <span
        style={{
          background: 'var(--bg-secondary)',
          color: 'var(--text-secondary)',
          fontWeight: 600,
          fontSize: '10px',
          padding: '2px 8px',
          borderRadius: '4px',
          border: '1px solid var(--border-color)',
          whiteSpace: 'nowrap',
        }}
      >
        {mod.moduleNumber}
      </span>

      {/* Module full label */}
      <span style={{ color: 'var(--text-secondary)', flex: 1, minWidth: 0 }}>
        {mod.label}
      </span>

      {/* Brief description */}
      <span
        style={{
          color: 'var(--text-muted)',
          fontSize: '11px',
          display: 'none', // hidden on small viewports via inline — shown on wider screens
        }}
        className="banner-desc"
      >
        {mod.desc}
      </span>
    </div>
  );
}
