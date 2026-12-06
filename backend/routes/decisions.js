'use strict';

const express = require('express');
const router = express.Router();
const decisionController = require('../controllers/decisionController');

// POST /api/decisions/calculate  — calculate WSM score and store recommendation
router.post('/calculate', decisionController.calculateDecision);

// POST /api/decisions/evaluate   — alias for calculate
router.post('/evaluate', decisionController.calculateDecision);

// GET  /api/decisions            — list all past decisions
router.get('/', decisionController.listDecisions);

// GET  /api/decisions/weights    — get current WSM default weights
router.get('/weights', decisionController.getWeights);

// PUT  /api/decisions/weights    — update WSM weights
router.put('/weights', decisionController.updateWeights);

// GET  /api/decisions/:id        — get decision details
router.get('/:id', decisionController.getDecisionById);

// PUT  /api/decisions/:id/apply  — mark a recommendation as applied
router.put('/:id/apply', decisionController.applyDecision);

module.exports = router;
