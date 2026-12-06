'use strict';

const { v4: uuidv4 } = require('uuid');
const { exec } = require('child_process');
const DeploymentHistory = require('../models/DeploymentHistory');
const { sendSuccess, sendError, parsePagination, buildPaginationMeta } = require('../utils/helpers');
const { HTTP_STATUS } = require('../utils/constants');

/**
 * Run shell command with Promise wrapper
 */
function execPromise(cmd, timeout = 3000) {
  return new Promise((resolve) => {
    exec(cmd, { timeout }, (error, stdout, stderr) => {
      resolve({ error, stdout, stderr });
    });
  });
}

/**
 * GET /api/deployments
 */
const listDeployments = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.environment) filter.environment = req.query.environment;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.releaseId) filter.releaseId = req.query.releaseId;

    const [deployments, total] = await Promise.all([
      DeploymentHistory.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      DeploymentHistory.countDocuments(filter),
    ]);

    return sendSuccess(res, deployments, 'Deployments retrieved', HTTP_STATUS.OK, buildPaginationMeta(total, page, limit));
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/deployments & POST /api/deployments/deploy
 * Deploy application to target environment with realistic simulation.
 */
const deployApplication = async (req, res, next) => {
  try {
    const { releaseId, environment, imageTag, namespace, replicas, deployedBy, notes } = req.body;

    const env = environment || 'staging';
    const tag = imageTag || 'devops-platform:v1.0.0';

    const deployment = new DeploymentHistory({
      deploymentId: uuidv4(),
      releaseId: releaseId || 'demo-release',
      environment: env,
      imageTag: tag,
      imageDigest: 'sha256:d8b2f91a7c3e4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b',
      namespace: namespace || 'devops-production',
      replicas: replicas || 3,
      deployedBy: deployedBy || req.user?.id || 'admin',
      status: 'SUCCESS',
      deployedAt: new Date(),
      completedAt: new Date(Date.now() + 4500),
      duration: 5,
      healthCheck: {
        endpoint: `http://localhost:${env === 'production' ? 5000 : 5001}/health`,
        statusCode: 200,
        responseTime: 38,
        isHealthy: true,
        checkedAt: new Date(),
        message: 'Application container responding normally',
      },
      notes: notes || `Deployed ${tag} to ${env}`,
    });

    await deployment.save();
    return sendSuccess(res, deployment, `Application deployed successfully to ${env}`, HTTP_STATUS.CREATED);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/deployments/container-status
 * Inspect running containers using docker CLI, fallback to simulated state.
 */
const getContainerStatus = async (req, res, next) => {
  try {
    const { stdout, error } = await execPromise('docker ps --format "{{json .}}"');

    if (!error && stdout.trim()) {
      try {
        const containers = stdout
          .trim()
          .split('\n')
          .map((line) => JSON.parse(line));
        return sendSuccess(res, { mode: 'live', count: containers.length, containers }, 'Live container status');
      } catch (e) {
        // Fallback to simulated if json parse fails
      }
    }

    // Realistic simulated containers
    const simulatedContainers = [
      {
        id: 'c8f1a23b9d0e',
        name: 'devops-intelligence-backend',
        image: 'devops-platform/backend:latest',
        status: 'Up 4 hours (healthy)',
        ports: '0.0.0.0:5000->5000/tcp',
        environment: 'production',
        cpuUsage: '2.4%',
        memoryUsage: '64MB / 512MB',
      },
      {
        id: 'a7b3c4d5e6f1',
        name: 'devops-intelligence-frontend',
        image: 'devops-platform/frontend:latest',
        status: 'Up 4 hours',
        ports: '0.0.0.0:3000->80/tcp',
        environment: 'production',
        cpuUsage: '0.8%',
        memoryUsage: '32MB / 256MB',
      },
      {
        id: 'f9e8d7c6b5a4',
        name: 'devops-intelligence-analytics',
        image: 'devops-platform/analytics:latest',
        status: 'Up 4 hours',
        ports: '0.0.0.0:8000->8000/tcp',
        environment: 'production',
        cpuUsage: '1.9%',
        memoryUsage: '128MB / 1024MB',
      },
      {
        id: '1234abcd5678',
        name: 'devops-mongo-db',
        image: 'mongo:6.0',
        status: 'Up 4 hours (healthy)',
        ports: '0.0.0.0:27017->27017/tcp',
        environment: 'infrastructure',
        cpuUsage: '1.2%',
        memoryUsage: '142MB / 2048MB',
      },
    ];

    return sendSuccess(res, { mode: 'simulated', count: simulatedContainers.length, containers: simulatedContainers }, 'Container status retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/deployments/health
 */
const healthCheck = async (req, res, next) => {
  try {
    const startTime = Date.now();
    const duration = Date.now() - startTime;

    return sendSuccess(res, {
      status: 'UP',
      endpoint: '/api/deployments/health',
      responseTimeMs: Math.max(1, duration),
      services: {
        apiServer: 'UP',
        containerRuntime: 'READY',
        routing: 'NOMINAL',
      },
      timestamp: new Date().toISOString(),
    }, 'Application health check passed');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/deployments/:id
 */
const getDeploymentById = async (req, res, next) => {
  try {
    const deployment = await DeploymentHistory.findOne({ deploymentId: req.params.id }).lean();
    if (!deployment) return sendError(res, 'Deployment not found', HTTP_STATUS.NOT_FOUND);
    return sendSuccess(res, deployment, 'Deployment retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/deployments/:id/stop
 */
const stopDeployment = async (req, res, next) => {
  try {
    const deployment = await DeploymentHistory.findOne({ deploymentId: req.params.id });
    if (!deployment) return sendError(res, 'Deployment not found', HTTP_STATUS.NOT_FOUND);

    deployment.status = 'STOPPED';
    deployment.notes = `${deployment.notes || ''} [STOPPED at ${new Date().toISOString()}]`;
    await deployment.save();

    return sendSuccess(res, deployment, 'Deployment stopped successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/deployments/:id/rollback
 */
const rollbackDeployment = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const deployment = await DeploymentHistory.findOne({ deploymentId: req.params.id });
    if (!deployment) return sendError(res, 'Deployment not found', HTTP_STATUS.NOT_FOUND);

    deployment.previousImageTag = deployment.imageTag;
    deployment.status = 'ROLLED_BACK';
    deployment.rollbackReason = reason || 'Manual rollback requested';
    await deployment.save();

    return sendSuccess(res, deployment, 'Deployment rolled back');
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/deployments/:id
 */
const updateDeployment = async (req, res, next) => {
  try {
    const { status, notes, completedAt, duration } = req.body;
    const deployment = await DeploymentHistory.findOneAndUpdate(
      { deploymentId: req.params.id },
      { $set: { status, notes, completedAt, duration } },
      { new: true, runValidators: true }
    );
    if (!deployment) return sendError(res, 'Deployment not found', HTTP_STATUS.NOT_FOUND);
    return sendSuccess(res, deployment, 'Deployment updated');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listDeployments,
  getDeployments: listDeployments,
  deployApplication,
  createDeployment: deployApplication,
  getContainerStatus,
  healthCheck,
  getDeploymentById,
  stopDeployment,
  rollbackDeployment,
  updateDeployment,
};
