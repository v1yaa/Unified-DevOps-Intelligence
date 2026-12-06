'use strict';

const express = require('express');
const router = express.Router();
const releaseController = require('../controllers/releaseController');

// GET  /api/releases                 — list all releases (paginated)
router.get('/', releaseController.listReleases);

// POST /api/releases                 — create a new release
router.post('/', releaseController.createRelease);

// GET  /api/releases/:id             — get release by ID
router.get('/:id', releaseController.getReleaseById);

// PUT  /api/releases/:id             — update release metadata
router.put('/:id', releaseController.updateRelease);

// POST /api/releases/:id/transition — trigger FSM transition
router.post('/:id/transition', releaseController.transitionRelease);

// POST /api/releases/:id/rollback   — rollback release to previous viable state
router.post('/:id/rollback', releaseController.rollbackRelease);

// GET  /api/releases/:id/history     — get transition history
router.get('/:id/history', releaseController.getTransitionHistory);

// DELETE /api/releases/:id           — delete a release
router.delete('/:id', releaseController.deleteRelease);

module.exports = router;
