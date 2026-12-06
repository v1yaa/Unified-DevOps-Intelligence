'use strict';

const { v4: uuidv4 } = require('uuid');
const PipelineExecution = require('../models/PipelineExecution');
const { simulatePipeline } = require('../services/pipelineSimulator');
const { sendSuccess, sendError, parsePagination, buildPaginationMeta } = require('../utils/helpers');
const { STAGE_STATUS, HTTP_STATUS, PIPELINE_STAGES } = require('../utils/constants');

/**
 * GET /api/pipeline
 * List pipeline executions with pagination and filtering.
 */
const listExecutions = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.releaseId) filter.releaseId = req.query.releaseId;

    const [executions, total] = await Promise.all([
      PipelineExecution.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      PipelineExecution.countDocuments(filter),
    ]);

    return sendSuccess(res, executions, 'Executions retrieved', HTTP_STATUS.OK, buildPaginationMeta(total, page, limit));
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/pipeline
 * Trigger a new pipeline execution manually.
 */
const triggerExecution = async (req, res, next) => {
  try {
    const { releaseId, branch, commitSha, commitMessage, triggeredBy, triggerType } = req.body;
    if (!releaseId) return sendError(res, 'releaseId is required', HTTP_STATUS.BAD_REQUEST);

    const stages = PIPELINE_STAGES.map((name) => ({
      name,
      status: STAGE_STATUS.PENDING,
      logs: [],
    }));

    const execution = new PipelineExecution({
      executionId: uuidv4(),
      releaseId,
      branch: branch || 'main',
      commitSha: commitSha || '8f3a1c2',
      commitMessage: commitMessage || 'CI/CD execution trigger',
      triggeredBy: triggeredBy || 'api',
      triggerType: triggerType || 'manual',
      status: STAGE_STATUS.PENDING,
      stages,
      startedAt: new Date(),
    });

    await execution.save();
    return sendSuccess(res, execution, 'Pipeline execution triggered', HTTP_STATUS.CREATED);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/pipeline/simulate & POST /api/pipeline/run
 * Run an asynchronous simulated pipeline execution.
 */
const runSimulation = async (req, res, next) => {
  try {
    const { releaseId, triggeredBy, branch, commitMessage } = req.body;

    const stages = PIPELINE_STAGES.map((name) => ({
      name,
      status: STAGE_STATUS.PENDING,
      logs: [],
    }));

    const execution = new PipelineExecution({
      executionId: uuidv4(),
      releaseId: releaseId || 'demo-release',
      branch: branch || 'main',
      commitSha: '8f3a1c2',
      commitMessage: commitMessage || 'Simulated pipeline run',
      triggeredBy: triggeredBy || 'api',
      triggerType: 'manual',
      status: STAGE_STATUS.PENDING,
      stages,
      startedAt: new Date(),
    });

    await execution.save();

    // Run simulation in background
    simulatePipeline(execution.executionId).catch((err) => {
      console.error('Background pipeline simulation error:', err);
    });

    return sendSuccess(res, execution, 'Pipeline simulation started', HTTP_STATUS.CREATED);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/pipeline/stats
 * Aggregate pipeline execution statistics.
 */
const getStats = async (req, res, next) => {
  try {
    const total = await PipelineExecution.countDocuments();
    const successful = await PipelineExecution.countDocuments({ status: STAGE_STATUS.SUCCESS });
    const failed = await PipelineExecution.countDocuments({ status: STAGE_STATUS.FAILED });
    const running = await PipelineExecution.countDocuments({ status: STAGE_STATUS.RUNNING });

    const avgDurationResult = await PipelineExecution.aggregate([
      { $match: { totalDuration: { $exists: true, $gt: 0 } } },
      { $group: { _id: null, avg: { $avg: '$totalDuration' } } },
    ]);

    const lastRun = await PipelineExecution.findOne().sort({ createdAt: -1 }).lean();

    return sendSuccess(
      res,
      {
        total,
        successful,
        failed,
        running,
        successRate: total > 0 ? Math.round((successful / total) * 100) : 0,
        avgDuration: avgDurationResult[0]?.avg ? Math.round(avgDurationResult[0].avg) : 0,
        lastRun: lastRun?.createdAt || null,
      },
      'Pipeline stats'
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/pipeline/:id
 */
const getExecutionById = async (req, res, next) => {
  try {
    const execution = await PipelineExecution.findOne({ executionId: req.params.id }).lean();
    if (!execution) return sendError(res, 'Execution not found', HTTP_STATUS.NOT_FOUND);
    return sendSuccess(res, execution, 'Execution retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/pipeline/:id/stage
 */
const updateStage = async (req, res, next) => {
  try {
    const { stageName, status, logs, exitCode, error, artifacts } = req.body;
    if (!stageName || !status) return sendError(res, 'stageName and status are required', HTTP_STATUS.BAD_REQUEST);

    const execution = await PipelineExecution.findOne({ executionId: req.params.id });
    if (!execution) return sendError(res, 'Execution not found', HTTP_STATUS.NOT_FOUND);

    const stage = execution.stages.find((s) => s.name === stageName);
    if (!stage) return sendError(res, `Stage ${stageName} not found`, HTTP_STATUS.NOT_FOUND);

    stage.status = status;
    if (status === STAGE_STATUS.RUNNING) stage.startedAt = new Date();
    if ([STAGE_STATUS.SUCCESS, STAGE_STATUS.FAILED, STAGE_STATUS.SKIPPED].includes(status)) {
      stage.completedAt = new Date();
      if (stage.startedAt) stage.duration = Math.round((stage.completedAt - stage.startedAt) / 1000);
    }
    if (logs) stage.logs.push(...(Array.isArray(logs) ? logs : [logs]));
    if (exitCode !== undefined) stage.exitCode = exitCode;
    if (error) stage.error = error;
    if (artifacts) stage.artifacts.push(...(Array.isArray(artifacts) ? artifacts : [artifacts]));

    // Compute overall execution status
    const statuses = execution.stages.map((s) => s.status);
    if (statuses.includes(STAGE_STATUS.FAILED)) {
      execution.status = STAGE_STATUS.FAILED;
      execution.completedAt = new Date();
      if (execution.startedAt) execution.totalDuration = Math.round((execution.completedAt - execution.startedAt) / 1000);
    } else if (statuses.every((s) => [STAGE_STATUS.SUCCESS, STAGE_STATUS.SKIPPED].includes(s))) {
      execution.status = STAGE_STATUS.SUCCESS;
      execution.completedAt = new Date();
      if (execution.startedAt) execution.totalDuration = Math.round((execution.completedAt - execution.startedAt) / 1000);
    } else if (statuses.includes(STAGE_STATUS.RUNNING)) {
      execution.status = STAGE_STATUS.RUNNING;
    }

    await execution.save();
    return sendSuccess(res, execution, 'Stage updated');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/pipeline/:id/cancel
 */
const cancelExecution = async (req, res, next) => {
  try {
    const execution = await PipelineExecution.findOne({ executionId: req.params.id });
    if (!execution) return sendError(res, 'Execution not found', HTTP_STATUS.NOT_FOUND);
    if (execution.status === STAGE_STATUS.SUCCESS || execution.status === STAGE_STATUS.FAILED) {
      return sendError(res, 'Cannot cancel a completed execution', HTTP_STATUS.BAD_REQUEST);
    }
    execution.status = STAGE_STATUS.FAILED;
    execution.completedAt = new Date();
    await execution.save();
    return sendSuccess(res, execution, 'Execution cancelled');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/pipeline/:id/logs
 */
const getExecutionLogs = async (req, res, next) => {
  try {
    const execution = await PipelineExecution.findOne({ executionId: req.params.id }).select('executionId stages').lean();
    if (!execution) return sendError(res, 'Execution not found', HTTP_STATUS.NOT_FOUND);
    const logs = execution.stages.reduce((acc, s) => {
      acc[s.name] = s.logs;
      return acc;
    }, {});
    return sendSuccess(res, logs, 'Logs retrieved');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listExecutions,
  getPipelineExecutions: listExecutions,
  triggerExecution,
  runSimulation,
  runPipeline: runSimulation,
  getStats,
  getPipelineStats: getStats,
  getExecutionById,
  getPipelineById: getExecutionById,
  updateStage,
  cancelExecution,
  getExecutionLogs,
};
