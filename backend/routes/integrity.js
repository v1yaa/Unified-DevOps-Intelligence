'use strict';

const express = require('express');
const router = express.Router();
const integrityController = require('../controllers/integrityController');

// GET  /api/integrity                     — list all verifications
router.get('/', integrityController.listVerifications);

// POST /api/integrity                     — create/store a new verification
router.post('/', integrityController.createVerification);

// POST /api/integrity/verify              — verify artifact by payload
router.post('/verify', integrityController.verifyArtifact);

// POST /api/integrity/:id/verify          — verify artifact by ID
router.post('/:id/verify', integrityController.verifyArtifact);

// POST /api/integrity/demonstrate-tamper  — demonstrate tampering detection
router.post('/demonstrate-tamper', integrityController.demonstrateTampering);

// POST /api/integrity/:id/tamper          — demonstrate tampering by ID
router.post('/:id/tamper', integrityController.demonstrateTampering);

// POST /api/integrity/hash                — compute hash only (no DB record)
router.post('/hash', integrityController.computeHash);

// GET  /api/integrity/:id                 — get verification by ID
router.get('/:id', integrityController.getVerificationById);

// GET  /api/integrity/release/:releaseId   — all verifications for a release
router.get('/release/:releaseId', integrityController.getVerificationsByRelease);

module.exports = router;
