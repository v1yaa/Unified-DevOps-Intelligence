'use strict';

const express = require('express');
const router = express.Router();
const pipelineController = require('../controllers/pipelineController');

// GET  /api/pipeline                 — list all pipeline executions
router.get('/', pipelineController.listExecutions);

// POST /api/pipeline                 — trigger a new pipeline execution
router.post('/', pipelineController.triggerExecution);

// POST /api/pipeline/simulate        — simulate an execution
router.post('/simulate', pipelineController.runSimulation);

// POST /api/pipeline/run             — run simulation
router.post('/run', pipelineController.runSimulation);

// GET  /api/pipeline/stats           — aggregate pipeline execution statistics
router.get('/stats', pipelineController.getStats);

// GET  /api/pipeline/:id             — get execution details
router.get('/:id', pipelineController.getExecutionById);

// PUT  /api/pipeline/:id/stage       — update a stage status/logs
router.put('/:id/stage', pipelineController.updateStage);

// POST /api/pipeline/:id/cancel      — cancel running execution
router.post('/:id/cancel', pipelineController.cancelExecution);

// GET  /api/pipeline/:id/logs        — retrieve logs for execution
router.get('/:id/logs', pipelineController.getExecutionLogs);

module.exports = router;
