'use strict';

const express = require('express');
const router = express.Router();
const deploymentController = require('../controllers/deploymentController');

// GET  /api/deployments                  — list all deployments
router.get('/', deploymentController.listDeployments);

// POST /api/deployments                  — create / deploy application
router.post('/', deploymentController.deployApplication);

// POST /api/deployments/deploy           — trigger deployment
router.post('/deploy', deploymentController.deployApplication);

// GET  /api/deployments/container-status — get running container status
router.get('/container-status', deploymentController.getContainerStatus);

// GET  /api/deployments/health           — application health check
router.get('/health', deploymentController.healthCheck);

// GET  /api/deployments/:id              — get deployment by ID
router.get('/:id', deploymentController.getDeploymentById);

// PUT  /api/deployments/:id              — update deployment
router.put('/:id', deploymentController.updateDeployment);

// POST /api/deployments/:id/stop         — stop deployment
router.post('/:id/stop', deploymentController.stopDeployment);

// POST /api/deployments/:id/rollback     — rollback deployment
router.post('/:id/rollback', deploymentController.rollbackDeployment);

module.exports = router;
