import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import { ProjectProvider, useProject } from './context/ProjectContext';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import ProjectBanner from './components/ProjectBanner';

// Pages
import ProjectSelector from './pages/ProjectSelector';
import Overview        from './pages/Overview';
import ReleasesPage    from './pages/ReleasesPage';
import PipelinePage    from './pages/PipelinePage';
import DeploymentsPage from './pages/DeploymentsPage';
import IntegrityPage   from './pages/IntegrityPage';
import IntelligencePage from './pages/IntelligencePage';
import MonitoringPage  from './pages/MonitoringPage';
import AnalyticsPage   from './pages/AnalyticsPage';
import SettingsPage    from './pages/SettingsPage';
import SampleAppPage   from './pages/SampleAppPage';

// Syncs the activeProject state with the current URL prefix (/p1 or /p2)
function ProjectSync() {
  const { activeProject, setActiveProject } = useProject();
  const location = useLocation();

  useEffect(() => {
    if (location.pathname.startsWith('/p1') && activeProject !== 'p1') {
      setActiveProject('p1');
    } else if (location.pathname.startsWith('/p2') && activeProject !== 'p2') {
      setActiveProject('p2');
    } else if (location.pathname === '/' && activeProject !== null) {
      setActiveProject(null);
    }
  }, [location.pathname]);

  return null;
}

function AppLayout() {
  return (
    <div className="app-layout">
      <ProjectSync />
      <Sidebar />
      <div className="main-content">
        <Header />
        <ProjectBanner />
        <main style={{ flex: 1 }}>
          <Routes>
            {/* ── Selector ───────────────────────────────────────── */}
            <Route path="/" element={<ProjectSelector />} />

            {/* ── Project 1: Cloud-Native DevOps ─────────────────── */}
            {/* Module 1 — Cloud-Native Application Deployment */}
            <Route path="/p1/deployments" element={<DeploymentsPage />} />
            {/* Module 2 — Big Data Analytics & Visualization */}
            <Route path="/p1/analytics"   element={<AnalyticsPage />} />
            {/* Module 3 — CI/CD Pipeline + Monitoring (two views) */}
            <Route path="/p1/pipeline"    element={<PipelinePage />} />
            <Route path="/p1/monitoring"  element={<MonitoringPage />} />
            {/* Overview for P1 */}
            <Route path="/p1"             element={<Navigate to="/p1/deployments" replace />} />
            <Route path="/p1/settings"    element={<SettingsPage />} />

            {/* ── Project 2: Release State Machine ───────────────── */}
            {/* Module 1 — FSM Release Lifecycle */}
            <Route path="/p2/releases"    element={<ReleasesPage />} />
            {/* Module 2 — WSM Decision Engine */}
            <Route path="/p2/intelligence" element={<IntelligencePage />} />
            {/* Module 3 — SHA-256 Integrity */}
            <Route path="/p2/integrity"   element={<IntegrityPage />} />
            {/* Demo — Sample App */}
            <Route path="/p2/sample-app"  element={<SampleAppPage />} />
            {/* Overview for P2 */}
            <Route path="/p2"             element={<Navigate to="/p2/releases" replace />} />
            <Route path="/p2/settings"    element={<SettingsPage />} />

            {/* ── Legacy / unknown routes → home ─────────────────── */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ProjectProvider>
        <AppLayout />
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#161b22',
              color: '#c9d1d9',
              border: '1px solid #30363d',
              fontSize: '13px',
              borderRadius: '6px',
              boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
            },
            success: { iconTheme: { primary: '#3fb950', secondary: '#161b22' } },
            error:   { iconTheme: { primary: '#f85149', secondary: '#161b22' } },
          }}
        />
      </ProjectProvider>
    </BrowserRouter>
  );
}
