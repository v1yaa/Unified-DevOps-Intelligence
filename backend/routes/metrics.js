'use strict';

const express = require('express');
const router = express.Router();
const metricsController = require('../controllers/metricsController');

// GET  /api/metrics             — list performance metrics (paginated + filtered, auto-seeds)
router.get('/', metricsController.listMetrics);

// POST /api/metrics             — record a new performance metric
router.post('/', metricsController.recordMetric);

// POST /api/metrics/seed        — seed 500 simulated metric records
router.post('/seed', metricsController.seedMetrics);

// POST /api/metrics/bulk-ingest — bulk ingest metrics from Prometheus or file (CSV/JSON)
router.post('/bulk-ingest', metricsController.bulkIngest);

// GET  /api/metrics/history     — historical metrics for charting (with ?hours=24)
router.get('/history', metricsController.getMetricsHistory);

// GET  /api/metrics/health      — overall system health score and sub-status
router.get('/health', metricsController.getSystemHealth);

// GET  /api/metrics/latest      — get latest metric per source
router.get('/latest', metricsController.getLatestMetrics);

// GET  /api/metrics/summary     — aggregated summary stats
router.get('/summary', metricsController.getSummary);

// GET  /api/metrics/stats       — pipeline/monitoring stats
router.get('/stats', metricsController.getStats);

// GET  /api/metrics/:id         — get metric by ID
router.get('/:id', metricsController.getMetricById);

// DELETE /api/metrics/:id       — delete a metric record
router.delete('/:id', metricsController.deleteMetric);

module.exports = router;
