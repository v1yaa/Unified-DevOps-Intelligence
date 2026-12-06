'use strict';

/**
 * FSM: Allowed state transitions for the Release lifecycle.
 * Key = current state, Value = array of valid next states.
 */
const FSM_TRANSITIONS = {
  DEVELOPMENT: ['QA', 'FAILED', 'REJECTED'],
  QA: ['STAGING', 'FAILED', 'REJECTED', 'DEVELOPMENT'],
  STAGING: ['PRODUCTION', 'FAILED', 'ROLLBACK', 'QA', 'REJECTED'],
  PRODUCTION: ['ROLLBACK', 'FAILED'],
  ROLLBACK: ['DEVELOPMENT', 'STAGING', 'REJECTED'],
  FAILED: ['DEVELOPMENT', 'ROLLBACK', 'REJECTED'],
  REJECTED: ['DEVELOPMENT'], // allow restart or terminal
};

/**
 * FSM: All valid states.
 */
const FSM_STATES = Object.freeze({
  DEVELOPMENT: 'DEVELOPMENT',
  QA: 'QA',
  STAGING: 'STAGING',
  PRODUCTION: 'PRODUCTION',
  FAILED: 'FAILED',
  ROLLBACK: 'ROLLBACK',
  REJECTED: 'REJECTED',
});

/**
 * WSM: Default criteria weights for infrastructure option scoring.
 * Must sum to 1.0.
 */
const WSM_CRITERIA_WEIGHTS = Object.freeze({
  performance: 0.30,
  cost: 0.25,
  reliability: 0.20,
  security: 0.15,
  scalability: 0.10,
});

/**
 * WSM: Decision criteria weights for deployment options.
 */
const WSM_DEPLOYMENT_WEIGHTS = Object.freeze({
  cpuUtilization: 0.25,
  memoryUtilization: 0.20,
  responseTime: 0.20,
  errorRate: 0.15,
  resourceAvailability: 0.10,
  deploymentReliability: 0.10,
});

/**
 * WSM: Score normalization scale (0–10).
 */
const WSM_SCORE_SCALE = 10;

/**
 * Pipeline stage definitions and their order.
 */
const PIPELINE_STAGES = Object.freeze([
  'checkout',
  'install',
  'lint',
  'test',
  'build',
  'scan',
  'deploy-staging',
  'health-check',
  'deploy-production',
]);

/**
 * Stage statuses.
 */
const STAGE_STATUS = Object.freeze({
  PENDING: 'PENDING',
  RUNNING: 'RUNNING',
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
  SKIPPED: 'SKIPPED',
});

/**
 * Deployment environments.
 */
const ENVIRONMENTS = Object.freeze({
  DEVELOPMENT: 'development',
  STAGING: 'staging',
  PRODUCTION: 'production',
});

/**
 * Anomaly severity levels.
 */
const ANOMALY_SEVERITY = Object.freeze({
  LOW: 'LOW',           // zScore 2.0–2.5
  MEDIUM: 'MEDIUM',     // zScore 2.5–3.0
  HIGH: 'HIGH',         // zScore 3.0–3.5
  CRITICAL: 'CRITICAL', // zScore > 3.5
});

/**
 * Z-score thresholds for anomaly classification.
 */
const ANOMALY_THRESHOLDS = Object.freeze({
  LOW: 2.0,
  MEDIUM: 2.5,
  HIGH: 3.0,
  CRITICAL: 3.5,
});

/**
 * HTTP status codes (commonly used).
 */
const HTTP_STATUS = Object.freeze({
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
});

/**
 * Pagination defaults.
 */
const PAGINATION = Object.freeze({
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
});

module.exports = {
  FSM_TRANSITIONS,
  FSM_STATES,
  WSM_CRITERIA_WEIGHTS,
  WSM_DEPLOYMENT_WEIGHTS,
  WSM_SCORE_SCALE,
  PIPELINE_STAGES,
  STAGE_STATUS,
  ENVIRONMENTS,
  ANOMALY_SEVERITY,
  ANOMALY_THRESHOLDS,
  HTTP_STATUS,
  PAGINATION,
};
