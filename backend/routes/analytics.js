'use strict';

const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');

// POST /api/analytics/process         — submit metrics batch for processing (Python or JS fallback)
router.post('/process', analyticsController.processAnalytics);

// GET  /api/analytics/anomalies       — get detected anomalies
router.get('/anomalies', analyticsController.listAnomalies);

// GET  /api/analytics/recommendations — get recommendations (GET)
router.get('/recommendations', analyticsController.getRecommendations);

// POST /api/analytics/recommendations — get recommendations (POST)
router.post('/recommendations', analyticsController.getRecommendations);

// GET  /api/analytics/summary         — get summary
router.get('/summary', analyticsController.getStats);

// GET  /api/analytics/stats           — get stats
router.get('/stats', analyticsController.getStats);

// POST /api/analytics/generate-report — generate full JSON report
router.post('/generate-report', analyticsController.generateReport);

// GET  /api/analytics/optimize        — list optimization recommendations
router.get('/optimize', analyticsController.listOptimizations);

// GET  /api/analytics/anomalies/:id   — get single anomaly details
router.get('/anomalies/:id', analyticsController.getAnomalyById);

// PUT  /api/analytics/anomalies/:id/resolve — resolve an anomaly
router.put('/anomalies/:id/resolve', analyticsController.resolveAnomaly);

module.exports = router;
