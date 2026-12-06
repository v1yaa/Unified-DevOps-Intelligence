#!/usr/bin/env node
/**
 * Seed MongoDB with 10 sample releases at different FSM states
 * Creates realistic release lifecycle with state transitions
 */

const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

// Require from backend if running from scripts directory
require('dotenv').config({ path: '.env' });
require('dotenv').config({ path: './backend/.env' });
require('dotenv').config({ path: '../backend/.env' });

// Connect to MongoDB
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/devops-intelligence';

console.log(`🔗 Connecting to MongoDB: ${MONGODB_URI}\n`);

// Define the Release schema inline
const transitionHistorySchema = new mongoose.Schema({
  fromState: { type: String, default: '' },
  toState: { type: String, required: true },
  state: { type: String },
  triggeredBy: { type: String, default: 'system' },
  reason: { type: String, default: '' },
  notes: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now },
});

const releaseSchema = new mongoose.Schema(
  {
    releaseId: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    version: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    currentState: { type: String, enum: ['DEVELOPMENT', 'QA', 'STAGING', 'PRODUCTION', 'FAILED', 'ROLLBACK', 'REJECTED'], default: 'DEVELOPMENT', required: true, index: true },
    transitionHistory: [transitionHistorySchema],
    pipelineExecutionId: mongoose.Schema.Types.ObjectId,
    deploymentHistoryIds: [mongoose.Schema.Types.ObjectId],
    integrityVerificationId: mongoose.Schema.Types.ObjectId,
    tags: [{ type: String, trim: true }],
    metadata: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
    createdBy: { type: String, default: 'system' },
    lastModifiedBy: { type: String, default: 'system' },
  },
  { timestamps: true }
);

const Release = mongoose.model('Release', releaseSchema);

// Sample release data
const sampleReleases = [
  {
    name: 'Platform Core v1.0.0',
    version: '1.0.0',
    description: 'Initial stable release with core features and documentation',
    currentState: 'PRODUCTION',
    transitionHistory: [
      { fromState: '', toState: 'DEVELOPMENT', triggeredBy: 'jenkins-ci', reason: 'Initial creation', timestamp: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      { fromState: 'DEVELOPMENT', toState: 'QA', triggeredBy: 'jenkins-ci', reason: 'Development complete, ready for QA testing', timestamp: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000) },
      { fromState: 'QA', toState: 'STAGING', triggeredBy: 'qa-team', reason: 'QA passed all test cases', timestamp: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000) },
      { fromState: 'STAGING', toState: 'PRODUCTION', triggeredBy: 'devops-team', reason: 'Staging validation passed, ready for production', timestamp: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000) },
    ],
    tags: ['stable', 'production', 'core'],
    metadata: { component: 'platform-core', severity: 'high', rollout: '100%' },
    createdBy: 'automation',
  },
  {
    name: 'Analytics Engine v2.1.0',
    version: '2.1.0',
    description: 'Enhanced analytics with real-time processing and ML insights',
    currentState: 'PRODUCTION',
    transitionHistory: [
      { fromState: '', toState: 'DEVELOPMENT', triggeredBy: 'jenkins-ci', reason: 'Feature branch merged', timestamp: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000) },
      { fromState: 'DEVELOPMENT', toState: 'QA', triggeredBy: 'jenkins-ci', reason: 'Development phase complete', timestamp: new Date(Date.now() - 18 * 24 * 60 * 60 * 1000) },
      { fromState: 'QA', toState: 'STAGING', triggeredBy: 'qa-team', reason: 'All critical bugs fixed', timestamp: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) },
      { fromState: 'STAGING', toState: 'PRODUCTION', triggeredBy: 'devops-team', reason: 'Performance benchmarks passed', timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) },
    ],
    tags: ['analytics', 'ml', 'production'],
    metadata: { component: 'analytics-engine', severity: 'medium', rollout: '50%' },
    createdBy: 'automation',
  },
  {
    name: 'Deployment Scheduler v1.5.0',
    version: '1.5.0',
    description: 'Kubernetes-native deployment scheduler with autoscaling',
    currentState: 'STAGING',
    transitionHistory: [
      { fromState: '', toState: 'DEVELOPMENT', triggeredBy: 'github-actions', reason: 'Pull request merged', timestamp: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000) },
      { fromState: 'DEVELOPMENT', toState: 'QA', triggeredBy: 'jenkins-ci', reason: 'Integration tests passed', timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) },
      { fromState: 'QA', toState: 'STAGING', triggeredBy: 'qa-team', reason: 'UAT approved', timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) },
    ],
    tags: ['kubernetes', 'scheduler', 'infra'],
    metadata: { component: 'deployment-scheduler', severity: 'high', rollout: '0%' },
    createdBy: 'automation',
  },
  {
    name: 'API Gateway v3.0.0',
    version: '3.0.0',
    description: 'Complete rewrite with gRPC support and distributed tracing',
    currentState: 'QA',
    transitionHistory: [
      { fromState: '', toState: 'DEVELOPMENT', triggeredBy: 'jenkins-ci', reason: 'Major version development started', timestamp: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000) },
      { fromState: 'DEVELOPMENT', toState: 'QA', triggeredBy: 'jenkins-ci', reason: 'All development tasks completed', timestamp: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000) },
    ],
    tags: ['api', 'gateway', 'grpc'],
    metadata: { component: 'api-gateway', severity: 'high', rollout: '0%' },
    createdBy: 'automation',
  },
  {
    name: 'Monitoring Dashboard v1.8.0',
    version: '1.8.0',
    description: 'Real-time dashboards with custom metrics and alerts',
    currentState: 'DEVELOPMENT',
    transitionHistory: [
      { fromState: '', toState: 'DEVELOPMENT', triggeredBy: 'github-actions', reason: 'Feature branch created', timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) },
    ],
    tags: ['monitoring', 'dashboard', 'observability'],
    metadata: { component: 'monitoring-dashboard', severity: 'low', rollout: '0%' },
    createdBy: 'automation',
  },
  {
    name: 'Security Audit Tool v2.3.0',
    version: '2.3.0',
    description: 'Enhanced vulnerability scanning with SBOM generation',
    currentState: 'FAILED',
    transitionHistory: [
      { fromState: '', toState: 'DEVELOPMENT', triggeredBy: 'jenkins-ci', reason: 'Security enhancement request', timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) },
      { fromState: 'DEVELOPMENT', toState: 'QA', triggeredBy: 'jenkins-ci', reason: 'Development complete', timestamp: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000) },
      { fromState: 'QA', toState: 'STAGING', triggeredBy: 'qa-team', reason: 'QA approved for staging', timestamp: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000) },
      { fromState: 'STAGING', toState: 'FAILED', triggeredBy: 'devops-team', reason: 'Performance degradation detected - 45% CPU increase', timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) },
    ],
    tags: ['security', 'audit', 'vulnerability'],
    metadata: { component: 'security-audit', severity: 'critical', rollout: '0%', failureReason: 'High CPU utilization' },
    createdBy: 'automation',
  },
  {
    name: 'Database Migration v1.2.0',
    version: '1.2.0',
    description: 'Migration from PostgreSQL to MongoDB with zero-downtime',
    currentState: 'ROLLBACK',
    transitionHistory: [
      { fromState: '', toState: 'DEVELOPMENT', triggeredBy: 'jenkins-ci', reason: 'Migration task created', timestamp: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000) },
      { fromState: 'DEVELOPMENT', toState: 'QA', triggeredBy: 'jenkins-ci', reason: 'Migration scripts tested', timestamp: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000) },
      { fromState: 'QA', toState: 'STAGING', triggeredBy: 'qa-team', reason: 'Data consistency verified', timestamp: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000) },
      { fromState: 'STAGING', toState: 'PRODUCTION', triggeredBy: 'devops-team', reason: 'Ready for production migration', timestamp: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000) },
      { fromState: 'PRODUCTION', toState: 'ROLLBACK', triggeredBy: 'devops-team', reason: 'Data inconsistency detected, rolling back to PostgreSQL', timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) },
    ],
    tags: ['database', 'migration', 'infrastructure'],
    metadata: { component: 'db-migration', severity: 'critical', rollout: '0%', rollbackReason: 'Data mismatch detected' },
    createdBy: 'automation',
  },
  {
    name: 'Cache Layer v1.0.0',
    version: '1.0.0',
    description: 'Redis-based distributed caching with auto-invalidation',
    currentState: 'PRODUCTION',
    transitionHistory: [
      { fromState: '', toState: 'DEVELOPMENT', triggeredBy: 'github-actions', reason: 'Cache optimization initiative', timestamp: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000) },
      { fromState: 'DEVELOPMENT', toState: 'QA', triggeredBy: 'jenkins-ci', reason: 'Development phase complete', timestamp: new Date(Date.now() - 22 * 24 * 60 * 60 * 1000) },
      { fromState: 'QA', toState: 'STAGING', triggeredBy: 'qa-team', reason: 'Load testing passed', timestamp: new Date(Date.now() - 18 * 24 * 60 * 60 * 1000) },
      { fromState: 'STAGING', toState: 'PRODUCTION', triggeredBy: 'devops-team', reason: 'Performance improved by 40%', timestamp: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000) },
    ],
    tags: ['cache', 'redis', 'performance'],
    metadata: { component: 'cache-layer', severity: 'medium', rollout: '100%' },
    createdBy: 'automation',
  },
  {
    name: 'Log Aggregation Service v2.0.0',
    version: '2.0.0',
    description: 'ELK stack upgrade with better parsing and retention',
    currentState: 'STAGING',
    transitionHistory: [
      { fromState: '', toState: 'DEVELOPMENT', triggeredBy: 'jenkins-ci', reason: 'Log system enhancement', timestamp: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000) },
      { fromState: 'DEVELOPMENT', toState: 'QA', triggeredBy: 'jenkins-ci', reason: 'Development complete', timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      { fromState: 'QA', toState: 'STAGING', triggeredBy: 'qa-team', reason: 'Functionality verified', timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) },
    ],
    tags: ['logging', 'elk', 'observability'],
    metadata: { component: 'log-aggregation', severity: 'medium', rollout: '0%' },
    createdBy: 'automation',
  },
  {
    name: 'Service Mesh Integration v1.3.0',
    version: '1.3.0',
    description: 'Istio service mesh with traffic management and security policies',
    currentState: 'QA',
    transitionHistory: [
      { fromState: '', toState: 'DEVELOPMENT', triggeredBy: 'github-actions', reason: 'Service mesh adoption', timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      { fromState: 'DEVELOPMENT', toState: 'QA', triggeredBy: 'jenkins-ci', reason: 'Integration testing started', timestamp: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000) },
    ],
    tags: ['service-mesh', 'istio', 'networking'],
    metadata: { component: 'service-mesh', severity: 'medium', rollout: '0%' },
    createdBy: 'automation',
  },
];

async function seedReleases() {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    console.log('✅ Connected to MongoDB\n');

    // Clear existing releases
    const existingCount = await Release.countDocuments();
    if (existingCount > 0) {
      console.log(`⚠️  Found ${existingCount} existing releases`);
      console.log('🗑️  Clearing existing releases...\n');
      await Release.deleteMany({});
    }

    // Create sample releases
    const releases = sampleReleases.map(release => ({
      releaseId: uuidv4(),
      ...release,
    }));

    const result = await Release.insertMany(releases);
    console.log(`✅ Seeded ${result.length} sample releases\n`);

    // Display summary
    console.log('📊 RELEASES SUMMARY:\n');
    const stateGrouped = {};
    result.forEach(r => {
      if (!stateGrouped[r.currentState]) {
        stateGrouped[r.currentState] = [];
      }
      stateGrouped[r.currentState].push(r);
    });

    Object.entries(stateGrouped).forEach(([state, releases]) => {
      console.log(`${state}: ${releases.length} release(s)`);
      releases.forEach(r => {
        console.log(`  • ${r.name} (v${r.version})`);
      });
      console.log();
    });

    // Display sample release details
    console.log('📋 SAMPLE RELEASE DETAILS:\n');
    const productionRelease = result.find(r => r.currentState === 'PRODUCTION');
    if (productionRelease) {
      console.log(`Release: ${productionRelease.name} (v${productionRelease.version})`);
      console.log(`Current State: ${productionRelease.currentState}`);
      console.log(`Transitions (${productionRelease.transitionHistory.length}):`);
      productionRelease.transitionHistory.forEach((t, i) => {
        const from = t.fromState || 'START';
        console.log(`  ${i + 1}. ${from} → ${t.toState} (${t.reason})`);
      });
      console.log();
    }

    console.log('════════════════════════════════════════════════════════════════');
    console.log('✨ SAMPLE RELEASES SEEDED SUCCESSFULLY!');
    console.log('════════════════════════════════════════════════════════════════\n');
    console.log('Next steps:');
    console.log('  1. View releases at: http://localhost:5001/api/releases');
    console.log('  2. Dashboard at: http://localhost:3000');
    console.log('  3. Next task: Import GitHub releases\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
    process.exit(1);
  }
}

seedReleases();
