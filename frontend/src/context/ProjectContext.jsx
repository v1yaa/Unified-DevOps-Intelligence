import React, { createContext, useContext, useState } from 'react';

const ProjectContext = createContext(null);

export function ProjectProvider({ children }) {
  // null = on selector, 'p1' = Project 1, 'p2' = Project 2
  const [activeProject, setActiveProject] = useState(null);

  return (
    <ProjectContext.Provider value={{ activeProject, setActiveProject }}>
      {children}
    </ProjectContext.Provider>
  );
}

export function useProject() {
  return useContext(ProjectContext);
}

// Static metadata consumed by Sidebar and page banners
export const PROJECT_META = {
  p1: {
    id: 'p1',
    number: '01',
    accentColor: '#58a6ff',
    shortTitle: 'Cloud-Native DevOps',
    fullTitle:
      'Resource-Efficient Cloud-Native Application Deployment with Intelligent Performance Monitoring and Optimization',
    subject: 'Cloud Computing',
    modules: [
      {
        path: '/p1/deployments',
        label: 'Module 1 — Cloud-Native Application Deployment',
        shortLabel: 'Cloud Deployment',
        moduleNumber: 'M1',
        desc: 'Container orchestration, Docker workloads, environment rollout, health probing',
      },
      {
        path: '/p1/analytics',
        label: 'Module 2 — Big Data Performance Analytics & Visualization',
        shortLabel: 'Big Data Analytics',
        moduleNumber: 'M2',
        desc: 'Pandas + SciPy statistical engine, Z-score anomaly detection, 500-record telemetry',
      },
      {
        path: '/p1/pipeline',
        label: 'Module 3 — Automated CI/CD and Cloud Monitoring',
        shortLabel: 'CI/CD & Monitoring',
        moduleNumber: 'M3',
        desc: 'Multi-stage pipeline simulation, Prometheus metrics, real-time telemetry dashboards',
      },
      {
        path: '/p1/monitoring',
        label: 'Module 3 — Performance Monitoring',
        shortLabel: 'Performance Monitoring',
        moduleNumber: 'M3',
        desc: 'CPU, memory, latency, error-rate gauges with 24-hour history',
      },
      {
        path: '/p1/grafana',
        label: 'Module 3 — Grafana Dashboards',
        shortLabel: 'Grafana Dashboards',
        moduleNumber: 'M3',
        desc: 'Open-source visualization: Prometheus metrics, infrastructure health, alert state',
        isExternal: true,
        externalUrl: 'http://localhost:3001',
      },
      {
        path: '/p1/prometheus',
        label: 'Module 3 — Prometheus TSDB',
        shortLabel: 'Prometheus TSDB',
        moduleNumber: 'M3',
        desc: 'Time-series metrics database: real-time scraping, PromQL queries, alerting',
        isExternal: true,
        externalUrl: 'http://localhost:9090',
      },
    ],
  },
  p2: {
    id: 'p2',
    number: '02',
    accentColor: '#f0883e',
    shortTitle: 'Release State Machine',
    fullTitle:
      'Enterprise DevOps Release Orchestration and Deployment Automation using Release State Machine Algorithm',
    subject: 'DevOps Engineering',
    modules: [
      {
        path: '/p2/releases',
        label: 'Module 1 — Release Lifecycle Management & State Intelligence using FSM',
        shortLabel: 'FSM Release Lifecycle',
        moduleNumber: 'M1',
        desc: 'Deterministic FSM: DEVELOPMENT → QA → STAGING → PRODUCTION transitions with audit trail',
      },
      {
        path: '/p2/intelligence',
        label: 'Module 2 — Adaptive Deployment Decision using WSM & Orchestration Engine',
        shortLabel: 'WSM Decision Engine',
        moduleNumber: 'M2',
        desc: 'Weighted Sum Model multi-criteria scoring: performance, cost, reliability, security, scalability',
      },
      {
        path: '/p2/integrity',
        label: 'Module 3 — Release Integrity Verification using SHA-256 & Automated Recovery',
        shortLabel: 'SHA-256 Integrity',
        moduleNumber: 'M3',
        desc: 'Cryptographic artifact sealing, avalanche-effect tampering detection, automated rollback',
      },
      {
        path: '/p2/sample-app',
        label: 'Demo — Sample App Release Cycle',
        shortLabel: 'Sample App Demo',
        moduleNumber: 'DEMO',
        desc: 'Two app versions flowing through FSM: v1.0.0-bad (REJECTED), v2.0.0-stable (PRODUCTION)',
      },
    ],
  },
};
