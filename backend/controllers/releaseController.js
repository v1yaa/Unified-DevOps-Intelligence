'use strict';

const { v4: uuidv4 } = require('uuid');
const Release = require('../models/Release');
const {
  sendSuccess,
  sendError,
  isValidTransition,
  getAllowedTransitions,
  parsePagination,
  buildPaginationMeta,
} = require('../utils/helpers');
const { FSM_STATES, HTTP_STATUS } = require('../utils/constants');

/**
 * GET /api/releases
 * List releases with pagination and optional state filter.
 */
const listReleases = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.state) filter.currentState = req.query.state;
    if (req.query.version) filter.version = req.query.version;

    const [releases, total] = await Promise.all([
      Release.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Release.countDocuments(filter),
    ]);

    return sendSuccess(res, releases, 'Releases retrieved', HTTP_STATUS.OK, buildPaginationMeta(total, page, limit));
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/releases
 * Create a new release (enters DEVELOPMENT state).
 */
const createRelease = async (req, res, next) => {
  try {
    const { name, version, description, tags, metadata } = req.body;
    if (!name || !version) {
      return sendError(res, 'name and version are required', HTTP_STATUS.BAD_REQUEST);
    }

    const release = new Release({
      releaseId: uuidv4(),
      name,
      version,
      description,
      tags,
      metadata,
      currentState: FSM_STATES.DEVELOPMENT,
      transitionHistory: [
        {
          fromState: '',
          toState: FSM_STATES.DEVELOPMENT,
          state: FSM_STATES.DEVELOPMENT,
          triggeredBy: req.body.triggeredBy || req.user?.id || 'system',
          reason: 'Initial creation in DEVELOPMENT state',
          notes: 'Initial creation in DEVELOPMENT state',
          timestamp: new Date(),
        },
      ],
      createdBy: req.user?.id || 'api',
      lastModifiedBy: req.user?.id || 'api',
    });

    await release.save();
    return sendSuccess(res, release, 'Release created', HTTP_STATUS.CREATED);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/releases/:id
 */
const getReleaseById = async (req, res, next) => {
  try {
    const release = await Release.findOne({ releaseId: req.params.id }).lean();
    if (!release) {
      return sendError(res, 'Release not found', HTTP_STATUS.NOT_FOUND);
    }
    return sendSuccess(res, release, 'Release retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/releases/:id
 */
const updateRelease = async (req, res, next) => {
  try {
    const { name, description, tags, metadata } = req.body;
    const release = await Release.findOneAndUpdate(
      { releaseId: req.params.id },
      { $set: { name, description, tags, metadata, lastModifiedBy: req.user?.id || 'api' } },
      { new: true, runValidators: true }
    );
    if (!release) return sendError(res, 'Release not found', HTTP_STATUS.NOT_FOUND);
    return sendSuccess(res, release, 'Release updated');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/releases/:id/transition
 * Trigger an FSM state transition.
 */
const transitionRelease = async (req, res, next) => {
  try {
    const targetState = req.body.targetState || req.body.state;
    const { reason, notes, triggeredBy } = req.body;
    if (!targetState) {
      return sendError(res, 'targetState is required', HTTP_STATUS.BAD_REQUEST);
    }

    const release = await Release.findOne({ releaseId: req.params.id });
    if (!release) return sendError(res, 'Release not found', HTTP_STATUS.NOT_FOUND);

    if (!isValidTransition(release.currentState, targetState)) {
      const allowed = getAllowedTransitions(release.currentState);
      return sendError(
        res,
        `Invalid transition: ${release.currentState} → ${targetState}. Allowed: [${allowed.join(', ')}]`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    release.addTransition(release.currentState, targetState, triggeredBy || 'api', reason || notes || '');
    release.lastModifiedBy = triggeredBy || 'api';
    await release.save();

    return sendSuccess(res, release, `Release transitioned to ${targetState}`);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/releases/:id/rollback
 * Rollback release to previous viable state.
 */
const rollbackRelease = async (req, res, next) => {
  try {
    const release = await Release.findOne({ releaseId: req.params.id });
    if (!release) return sendError(res, 'Release not found', HTTP_STATUS.NOT_FOUND);

    // Find last PRODUCTION or STAGING state in history
    const history = [...(release.transitionHistory || release.stateHistory || [])].reverse();
    const lastGood = history.find(
      (h) => ['PRODUCTION', 'STAGING'].includes(h.toState || h.state) && (h.toState || h.state) !== release.currentState
    );

    const targetState = lastGood ? (lastGood.toState || lastGood.state) : 'DEVELOPMENT';

    release.addTransition(
      release.currentState,
      'ROLLBACK',
      req.body.triggeredBy || 'api',
      req.body.notes || `Rolling back from ${release.currentState} towards ${targetState}`
    );
    release.lastModifiedBy = req.body.triggeredBy || 'api';
    await release.save();

    return sendSuccess(res, release, `Rollback initiated towards ${targetState}`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/releases/:id/history
 */
const getTransitionHistory = async (req, res, next) => {
  try {
    const release = await Release.findOne({ releaseId: req.params.id })
      .select('releaseId name version transitionHistory')
      .lean();
    if (!release) return sendError(res, 'Release not found', HTTP_STATUS.NOT_FOUND);
    return sendSuccess(res, release.transitionHistory, 'Transition history retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/releases/:id
 */
const deleteRelease = async (req, res, next) => {
  try {
    const release = await Release.findOneAndDelete({ releaseId: req.params.id });
    if (!release) return sendError(res, 'Release not found', HTTP_STATUS.NOT_FOUND);
    return sendSuccess(res, { releaseId: req.params.id }, 'Release deleted');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listReleases,
  getAllReleases: listReleases,
  createRelease,
  getReleaseById,
  updateRelease,
  transitionRelease,
  rollbackRelease,
  getTransitionHistory,
  getReleaseHistory: getTransitionHistory,
  deleteRelease,
};
