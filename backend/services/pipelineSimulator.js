'use strict';

const PipelineExecution = require('../models/PipelineExecution');
const { STAGE_STATUS } = require('../utils/constants');

const STAGE_LOGS = {
  checkout: [
    'Cloning repository from git://github.com/devops/unified-platform.git...',
    'Checking out branch main',
    'HEAD is now at 8f3a1c2 chore(release): update dependencies',
    'Submodules initialized',
    'Checkout completed in 240ms',
  ],
  install: [
    'Running npm ci --prefer-offline...',
    'Audited 847 packages in 2.1s',
    'Found 0 vulnerabilities',
    'Dependencies installed successfully',
  ],
  lint: [
    'Running ESLint on 48 source files...',
    'Checking code formatting with Prettier...',
    '0 errors, 0 warnings',
    'Linting passed',
  ],
  test: [
    'Running Jest test suite...',
    'PASS src/tests/api.test.js (12 tests, 310ms)',
    'PASS src/tests/models.test.js (8 tests, 180ms)',
    'PASS src/tests/fsm.test.js (6 tests, 95ms)',
    'Coverage: Statements 89%, Branches 84%, Functions 91%, Lines 89%',
    'All tests passed successfully',
  ],
  build: [
    'Building Docker image devops-platform:latest...',
    'Step 1/8: FROM node:18-alpine',
    'Step 2/8: WORKDIR /app',
    'Step 3/8: COPY package*.json ./',
    'Step 4/8: RUN npm ci --only=production',
    'Step 5/8: COPY . .',
    'Step 6/8: EXPOSE 5000',
    'Step 7/8: USER node',
    'Step 8/8: CMD ["node", "server.js"]',
    'Successfully built image a1b2c3d4e5f6',
    'Image size: 142.4 MB',
  ],
  scan: [
    'Running Trivy security vulnerability scan...',
    'Target: devops-platform:latest (alpine 3.18.4)',
    'CRITICAL: 0, HIGH: 0, MEDIUM: 2, LOW: 5',
    'Threshold check: No CRITICAL or HIGH vulnerabilities found',
    'Security scan passed',
  ],
  'deploy-staging': [
    'Connecting to Staging Kubernetes cluster...',
    'Applying manifests: deployment-staging.yaml, service-staging.yaml',
    'Container devops-staging-68df9f9-x7k9p started',
    'Ingress route updated: staging.devops-intel.internal -> port 5000',
    'Staging deployment completed successfully',
  ],
  'health-check': [
    'Running synthetic health checks on staging endpoint...',
    'GET http://staging.devops-intel.internal/health -> 200 OK (38ms)',
    'Database connection: ACTIVE (ping 2ms)',
    'Memory usage: 48MB / 512MB limit',
    'All health checks passed (3/3 checks healthy)',
  ],
  'deploy-production': [
    'Initiating Blue-Green zero-downtime deployment to Production...',
    'Deploying Green environment (v1.2.0)...',
    'Warming up containers...',
    'Routing 10% traffic to Green...',
    'Canary checks healthy. Routing 100% traffic to Green...',
    'Draining Blue environment...',
    'Production deployment completed successfully',
  ],
};

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Simulate the 8-9 stages of pipeline execution with realistic logs and timings.
 * @param {string} executionId
 */
async function simulatePipeline(executionId) {
  try {
    const execution = await PipelineExecution.findOne({ executionId });
    if (!execution) return;

    execution.status = STAGE_STATUS.RUNNING;
    execution.startedAt = new Date();
    await execution.save();

    const durations = {
      checkout: 300,
      install: 600,
      lint: 300,
      test: 800,
      build: 1200,
      scan: 500,
      'deploy-staging': 400,
      'health-check': 300,
      'deploy-production': 600,
    };

    for (let i = 0; i < execution.stages.length; i++) {
      const stage = execution.stages[i];
      stage.status = STAGE_STATUS.RUNNING;
      stage.startedAt = new Date();
      await execution.save();

      const stageDuration = durations[stage.name] || 400;
      await delay(stageDuration);

      // 10% chance of failure on test stage for demo resilience
      const shouldFail = stage.name === 'test' && Math.random() < 0.1;

      if (shouldFail) {
        stage.status = STAGE_STATUS.FAILED;
        stage.completedAt = new Date();
        stage.duration = Math.max(1, Math.round((stage.completedAt - stage.startedAt) / 1000));
        stage.logs = [
          'Running tests...',
          'FAIL src/tests/api.test.js',
          '  ● Release Transition › should reject invalid FSM transition',
          '    expect(400).toBe(200)',
          'Tests failed with exit code 1',
        ];
        stage.exitCode = 1;
        stage.error = 'Unit test assertion failed';

        execution.status = STAGE_STATUS.FAILED;
        execution.completedAt = new Date();
        execution.totalDuration = Math.max(1, Math.round((execution.completedAt - execution.startedAt) / 1000));
        await execution.save();
        return;
      }

      stage.status = STAGE_STATUS.SUCCESS;
      stage.completedAt = new Date();
      stage.duration = Math.max(1, Math.round((stage.completedAt - stage.startedAt) / 1000));
      stage.logs = STAGE_LOGS[stage.name] || ['Stage executed successfully'];
      stage.exitCode = 0;

      await execution.save();
    }

    execution.status = STAGE_STATUS.SUCCESS;
    execution.completedAt = new Date();
    execution.totalDuration = Math.max(1, Math.round((execution.completedAt - execution.startedAt) / 1000));
    await execution.save();
  } catch (err) {
    console.error(`Error simulating pipeline ${executionId}:`, err);
  }
}

module.exports = { simulatePipeline, STAGE_LOGS };
