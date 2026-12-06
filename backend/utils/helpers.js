'use strict';

const crypto = require('crypto');
const { FSM_TRANSITIONS, WSM_CRITERIA_WEIGHTS, WSM_SCORE_SCALE, ANOMALY_THRESHOLDS, ANOMALY_SEVERITY, PAGINATION } = require('./constants');

// ─── Cryptography Helpers ──────────────────────────────────────────────────────

/**
 * Compute SHA-256 hash of a string or Buffer.
 * @param {string|Buffer} data
 * @returns {string} hex digest
 */
const sha256 = (data) => {
  return crypto.createHash('sha256').update(data).digest('hex');
};

/**
 * Compute SHA-256 of an object (JSON-serialized, keys sorted).
 * @param {Object} obj
 * @returns {string} hex digest
 */
const sha256Object = (obj) => {
  const sorted = JSON.stringify(obj, Object.keys(obj).sort());
  return sha256(sorted);
};

/**
 * Verify that a computed hash matches the expected hash.
 * @param {string} data - raw data to hash
 * @param {string} expectedHash - previously stored hash
 * @returns {{ isValid: boolean, computedHash: string }}
 */
const verifyIntegrity = (data, expectedHash) => {
  const computedHash = sha256(data);
  return {
    isValid: computedHash === expectedHash,
    computedHash,
  };
};

// ─── FSM Helpers ───────────────────────────────────────────────────────────────

/**
 * Check if a state transition is valid.
 * @param {string} fromState
 * @param {string} toState
 * @returns {boolean}
 */
const isValidTransition = (fromState, toState) => {
  const allowed = FSM_TRANSITIONS[fromState];
  if (!allowed) return false;
  return allowed.includes(toState);
};

/**
 * Get allowed next states from the current state.
 * @param {string} currentState
 * @returns {string[]}
 */
const getAllowedTransitions = (currentState) => {
  return FSM_TRANSITIONS[currentState] || [];
};

// ─── WSM Helpers ───────────────────────────────────────────────────────────────

/**
 * Normalize a raw score to 0–10 scale given min/max bounds.
 * For "lower is better" criteria (like cost), pass lowerIsBetter=true.
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @param {boolean} lowerIsBetter
 * @returns {number}
 */
const normalizeScore = (value, min, max, lowerIsBetter = false) => {
  if (max === min) return WSM_SCORE_SCALE / 2;
  const normalized = ((value - min) / (max - min)) * WSM_SCORE_SCALE;
  return lowerIsBetter ? WSM_SCORE_SCALE - normalized : normalized;
};

/**
 * Run WSM evaluation over a list of options.
 * @param {Array<{ name: string, scores: Object }>} options - each option has a name and a scores map
 * @param {Object} weights - criteria-to-weight map (defaults to WSM_CRITERIA_WEIGHTS)
 * @returns {{ ranked: Array, winner: Object }}
 */
const runWSM = (options, weights = WSM_CRITERIA_WEIGHTS) => {
  if (!options || options.length === 0) {
    throw new Error('WSM requires at least one option');
  }

  const criteria = Object.keys(weights);

  // Compute weighted sum for each option
  const scored = options.map((option) => {
    const weightedSum = criteria.reduce((sum, criterion) => {
      const score = option.scores[criterion] || 0;
      const weight = weights[criterion] || 0;
      return sum + score * weight;
    }, 0);
    return { ...option, weightedSum: parseFloat(weightedSum.toFixed(4)) };
  });

  // Sort descending by weighted sum
  scored.sort((a, b) => b.weightedSum - a.weightedSum);

  return {
    ranked: scored,
    winner: scored[0],
  };
};

// ─── Anomaly Helpers ───────────────────────────────────────────────────────────

/**
 * Compute z-score for a single value given population mean and std deviation.
 * @param {number} value
 * @param {number} mean
 * @param {number} stdDev
 * @returns {number}
 */
const computeZScore = (value, mean, stdDev) => {
  if (stdDev === 0) return 0;
  return (value - mean) / stdDev;
};

/**
 * Classify anomaly severity based on z-score magnitude.
 * @param {number} zScore
 * @returns {string|null} severity or null if not anomalous
 */
const classifyAnomaly = (zScore) => {
  const abs = Math.abs(zScore);
  if (abs >= ANOMALY_THRESHOLDS.CRITICAL) return ANOMALY_SEVERITY.CRITICAL;
  if (abs >= ANOMALY_THRESHOLDS.HIGH) return ANOMALY_SEVERITY.HIGH;
  if (abs >= ANOMALY_THRESHOLDS.MEDIUM) return ANOMALY_SEVERITY.MEDIUM;
  if (abs >= ANOMALY_THRESHOLDS.LOW) return ANOMALY_SEVERITY.LOW;
  return null;
};

// ─── Response Helpers ──────────────────────────────────────────────────────────

/**
 * Send a successful JSON response.
 */
const sendSuccess = (res, data, message = 'Success', statusCode = 200, meta = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      ...meta,
    },
  });
};

/**
 * Send an error JSON response.
 */
const sendError = (res, message = 'Error', statusCode = 500, errors = null) => {
  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
    meta: {
      timestamp: new Date().toISOString(),
    },
  });
};

/**
 * Parse and validate pagination query params.
 * @param {Object} query - req.query
 * @returns {{ page: number, limit: number, skip: number }}
 */
const parsePagination = (query) => {
  let page = parseInt(query.page, 10) || PAGINATION.DEFAULT_PAGE;
  let limit = parseInt(query.limit, 10) || PAGINATION.DEFAULT_LIMIT;
  if (page < 1) page = 1;
  if (limit < 1) limit = 1;
  if (limit > PAGINATION.MAX_LIMIT) limit = PAGINATION.MAX_LIMIT;
  return { page, limit, skip: (page - 1) * limit };
};

/**
 * Build pagination meta for responses.
 */
const buildPaginationMeta = (total, page, limit) => ({
  total,
  page,
  limit,
  totalPages: Math.ceil(total / limit),
  hasNextPage: page * limit < total,
  hasPrevPage: page > 1,
});

module.exports = {
  sha256,
  sha256Object,
  verifyIntegrity,
  isValidTransition,
  getAllowedTransitions,
  normalizeScore,
  runWSM,
  computeZScore,
  classifyAnomaly,
  sendSuccess,
  sendError,
  parsePagination,
  buildPaginationMeta,
};
