'use strict';

const { sendSuccess, sendError } = require('../utils/helpers');
const { HTTP_STATUS } = require('../utils/constants');
const prometheusConnector = require('../services/prometheusConnector');

/**
 * GET /api/connectors/prometheus/status
 * Get Prometheus connector status
 */
const getPrometheusStatus = async (req, res, next) => {
  try {
    const status = prometheusConnector.getStatus();
    return sendSuccess(res, status, 'Prometheus connector status retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/connectors/prometheus/start
 * Start Prometheus sync job
 */
const startPrometheusSync = async (req, res, next) => {
  try {
    prometheusConnector.startSyncJob();
    const status = prometheusConnector.getStatus();
    return sendSuccess(res, status, 'Prometheus sync job started', HTTP_STATUS.OK);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/connectors/prometheus/stop
 * Stop Prometheus sync job
 */
const stopPrometheusSync = async (req, res, next) => {
  try {
    prometheusConnector.stopSyncJob();
    const status = prometheusConnector.getStatus();
    return sendSuccess(res, status, 'Prometheus sync job stopped', HTTP_STATUS.OK);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/connectors/prometheus/sync-now
 * Trigger immediate sync
 */
const syncPrometheusNow = async (req, res, next) => {
  try {
    const result = await prometheusConnector.syncMetrics();
    if (result.success) {
      return sendSuccess(res, result, 'Prometheus sync completed', HTTP_STATUS.OK);
    } else {
      return sendError(res, `Sync failed: ${result.error}`, HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/connectors/prometheus/import-historical
 * Import historical data from Prometheus
 */
const importPrometheusHistorical = async (req, res, next) => {
  try {
    const hours = parseInt(req.body?.hours || req.query?.hours, 10) || 168; // Default 7 days
    const result = await prometheusConnector.importHistoricalData(hours);
    
    if (result.success) {
      return sendSuccess(res, result, `Historical data import completed (${result.imported} records)`, HTTP_STATUS.OK);
    } else {
      return sendError(res, `Import failed: ${result.error}`, HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/connectors/github/import-releases
 * Import releases from GitHub repository
 */
const importGitHubReleases = async (req, res, next) => {
  try {
    const githubConnector = require('../services/githubConnector');
    
    const { owner, repo, limit } = req.body;
    
    if (!owner || !repo) {
      return sendError(res, 'owner and repo are required', HTTP_STATUS.BAD_REQUEST);
    }

    const result = await githubConnector.importGitHubReleases(owner, repo, limit || 50);

    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    // Store releases in MongoDB
    const Release = require('../models/Release');
    const { v4: uuidv4 } = require('uuid');

    const releasesToInsert = result.releases.map(r => ({
      releaseId: uuidv4(),
      ...r,
    }));

    const inserted = await Release.insertMany(releasesToInsert, { ordered: false });

    return sendSuccess(
      res,
      {
        imported: inserted.length,
        total: result.imported,
        repository: result.repository,
        timestamp: new Date().toISOString(),
      },
      `Successfully imported ${inserted.length} GitHub releases`,
      HTTP_STATUS.CREATED
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/github/validate
 * Validate GitHub token
 */
const validateGitHubToken = async (req, res, next) => {
  try {
    const githubConnector = require('../services/githubConnector');
    const isValid = await githubConnector.validateGitHubToken();
    
    return sendSuccess(
      res,
      { valid: isValid, hasToken: !!process.env.GITHUB_TOKEN },
      isValid ? 'GitHub token is valid' : 'GitHub token is invalid or not provided'
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/github/repo-info
 * Get GitHub repository info
 */
const getGitHubRepoInfo = async (req, res, next) => {
  try {
    const githubConnector = require('../services/githubConnector');
    
    const { owner, repo } = req.query;
    
    if (!owner || !repo) {
      return sendError(res, 'owner and repo query parameters are required', HTTP_STATUS.BAD_REQUEST);
    }

    const info = await githubConnector.getRepositoryInfo(owner, repo);
    
    if (!info.success) {
      return sendError(res, info.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, info, 'Repository info retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/datadog/status
 * Get Datadog connector status
 */
const getDatadogStatus = async (req, res, next) => {
  try {
    const datadogConnector = require('../services/datadogConnector');
    const status = datadogConnector.getStatus();
    return sendSuccess(res, status, 'Datadog connector status retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/connectors/datadog/validate
 * Validate Datadog credentials
 */
const validateDatadogCredentials = async (req, res, next) => {
  try {
    const datadogConnector = require('../services/datadogConnector');
    const isValid = await datadogConnector.validateCredentials();
    
    return sendSuccess(
      res,
      { valid: isValid, hasApiKey: !!process.env.DATADOG_API_KEY },
      isValid ? 'Datadog credentials are valid' : 'Datadog credentials are invalid or not provided'
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/datadog/infrastructure
 * Get infrastructure metrics from Datadog
 */
const getDatadogInfrastructure = async (req, res, next) => {
  try {
    const datadogConnector = require('../services/datadogConnector');
    const hours = parseInt(req.query.hours, 10) || 24;
    const result = await datadogConnector.getInfrastructureMetrics(hours);
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `Infrastructure metrics for last ${hours}h`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/datadog/apm
 * Get application performance metrics
 */
const getDatadogAPM = async (req, res, next) => {
  try {
    const datadogConnector = require('../services/datadogConnector');
    const { service } = req.query;
    const hours = parseInt(req.query.hours, 10) || 24;
    
    if (!service) {
      return sendError(res, 'service query parameter is required', HTTP_STATUS.BAD_REQUEST);
    }

    const result = await datadogConnector.getAPMMetrics(service, hours);
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `APM metrics for service: ${service}`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/datadog/logs
 * Query logs from Datadog
 */
const queryDatadogLogs = async (req, res, next) => {
  try {
    const datadogConnector = require('../services/datadogConnector');
    const { query } = req.query;
    const hours = parseInt(req.query.hours, 10) || 24;
    
    if (!query) {
      return sendError(res, 'query parameter is required', HTTP_STATUS.BAD_REQUEST);
    }

    const result = await datadogConnector.queryLogs(query, hours);
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `Found ${result.logsCount} matching logs`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/datadog/hosts
 * Get hosts from Datadog
 */
const getDatadogHosts = async (req, res, next) => {
  try {
    const datadogConnector = require('../services/datadogConnector');
    const result = await datadogConnector.getHosts();
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `Retrieved ${result.hostCount} hosts`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/datadog/monitors
 * Get monitors (alerts) from Datadog
 */
const getDatadogMonitors = async (req, res, next) => {
  try {
    const datadogConnector = require('../services/datadogConnector');
    const result = await datadogConnector.getMonitors();
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `Retrieved ${result.totalMonitors} monitors`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/newrelic/status
 * Get New Relic connector status
 */
const getNewRelicStatus = async (req, res, next) => {
  try {
    const newRelicConnector = require('../services/newRelicConnector');
    const status = newRelicConnector.getStatus();
    return sendSuccess(res, status, 'New Relic connector status retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/connectors/newrelic/validate
 * Validate New Relic credentials
 */
const validateNewRelicCredentials = async (req, res, next) => {
  try {
    const newRelicConnector = require('../services/newRelicConnector');
    const isValid = await newRelicConnector.validateCredentials();
    
    return sendSuccess(
      res,
      { valid: isValid, hasApiKey: !!process.env.NEW_RELIC_API_KEY },
      isValid ? 'New Relic credentials are valid' : 'New Relic credentials are invalid or not provided'
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/newrelic/apm
 * Get application performance metrics
 */
const getNewRelicAPM = async (req, res, next) => {
  try {
    const newRelicConnector = require('../services/newRelicConnector');
    const { appId } = req.query;
    const hours = parseInt(req.query.hours, 10) || 24;
    
    if (!appId) {
      return sendError(res, 'appId query parameter is required', HTTP_STATUS.BAD_REQUEST);
    }

    const result = await newRelicConnector.getAPMMetrics(appId, hours);
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `APM metrics for app: ${appId}`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/newrelic/infrastructure
 * Get infrastructure metrics
 */
const getNewRelicInfrastructure = async (req, res, next) => {
  try {
    const newRelicConnector = require('../services/newRelicConnector');
    const hours = parseInt(req.query.hours, 10) || 24;
    
    const result = await newRelicConnector.getInfrastructureMetrics(hours);
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `Infrastructure metrics for last ${hours}h`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/newrelic/applications
 * Get list of applications
 */
const getNewRelicApplications = async (req, res, next) => {
  try {
    const newRelicConnector = require('../services/newRelicConnector');
    const result = await newRelicConnector.getApplications();
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `Retrieved ${result.count} applications`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/newrelic/incidents
 * Get alert incidents
 */
const getNewRelicIncidents = async (req, res, next) => {
  try {
    const newRelicConnector = require('../services/newRelicConnector');
    const hours = parseInt(req.query.hours, 10) || 24;
    
    const result = await newRelicConnector.getIncidents(hours);
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `Retrieved ${result.count} incidents`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/newrelic/policies
 * Get alert policies
 */
const getNewRelicPolicies = async (req, res, next) => {
  try {
    const newRelicConnector = require('../services/newRelicConnector');
    const result = await newRelicConnector.getAlertPolicies();
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `Retrieved ${result.count} alert policies`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/newrelic/deployments
 * Get deployment events
 */
const getNewRelicDeployments = async (req, res, next) => {
  try {
    const newRelicConnector = require('../services/newRelicConnector');
    const { appId } = req.query;
    const hours = parseInt(req.query.hours, 10) || 24;
    
    if (!appId) {
      return sendError(res, 'appId query parameter is required', HTTP_STATUS.BAD_REQUEST);
    }

    const result = await newRelicConnector.getDeployments(appId, hours);
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `Retrieved ${result.count} deployments`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/newrelic/events
 * Get custom events
 */
const getNewRelicEvents = async (req, res, next) => {
  try {
    const newRelicConnector = require('../services/newRelicConnector');
    const { eventType } = req.query;
    const hours = parseInt(req.query.hours, 10) || 24;
    
    if (!eventType) {
      return sendError(res, 'eventType query parameter is required', HTTP_STATUS.BAD_REQUEST);
    }

    const result = await newRelicConnector.getCustomEvents(eventType, hours);
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `Retrieved ${result.count} custom events`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/jenkins/status
 * Get Jenkins connector status
 */
const getJenkinsStatus = async (req, res, next) => {
  try {
    const jenkinsConnector = require('../services/jenkinsConnector');
    const status = jenkinsConnector.getStatus();
    return sendSuccess(res, status, 'Jenkins connector status retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/connectors/jenkins/validate
 * Validate Jenkins connection
 */
const validateJenkinsConnection = async (req, res, next) => {
  try {
    const jenkinsConnector = require('../services/jenkinsConnector');
    const isValid = await jenkinsConnector.validateConnection();
    
    return sendSuccess(
      res,
      { valid: isValid, hasUrl: !!process.env.JENKINS_URL },
      isValid ? 'Jenkins connection is valid' : 'Jenkins connection failed or not configured'
    );
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/connectors/jenkins/import-builds
 * Import builds from Jenkins job
 */
const importJenkinsBuilds = async (req, res, next) => {
  try {
    const jenkinsConnector = require('../services/jenkinsConnector');
    
    const { jobName, limit } = req.body;
    
    if (!jobName) {
      return sendError(res, 'jobName is required', HTTP_STATUS.BAD_REQUEST);
    }

    const result = await jenkinsConnector.importBuilds(jobName, limit || 50);

    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    // Store releases in MongoDB
    const Release = require('../models/Release');
    const { v4: uuidv4 } = require('uuid');

    const releasesToInsert = result.releases.map(r => ({
      releaseId: uuidv4(),
      ...r,
    }));

    const inserted = await Release.insertMany(releasesToInsert, { ordered: false });

    return sendSuccess(
      res,
      {
        imported: inserted.length,
        total: result.imported,
        jobName: result.jobName,
        timestamp: new Date().toISOString(),
      },
      `Successfully imported ${inserted.length} Jenkins builds`,
      HTTP_STATUS.CREATED
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/jenkins/jobs
 * Get Jenkins jobs list
 */
const getJenkinsJobs = async (req, res, next) => {
  try {
    const jenkinsConnector = require('../services/jenkinsConnector');
    const result = await jenkinsConnector.getJobs();
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `Retrieved ${result.count} Jenkins jobs`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/jenkins/queue
 * Get Jenkins queue status
 */
const getJenkinsQueue = async (req, res, next) => {
  try {
    const jenkinsConnector = require('../services/jenkinsConnector');
    const result = await jenkinsConnector.getQueue();
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `${result.count} items in queue`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/jenkins/build-details
 * Get build details
 */
const getJenkinsBuildDetails = async (req, res, next) => {
  try {
    const jenkinsConnector = require('../services/jenkinsConnector');
    const { jobName, buildNumber } = req.query;
    
    if (!jobName || !buildNumber) {
      return sendError(res, 'jobName and buildNumber query parameters are required', HTTP_STATUS.BAD_REQUEST);
    }

    const result = await jenkinsConnector.getBuildDetails(jobName, buildNumber);
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result.build, 'Build details retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/jenkins/build-log
 * Get build log
 */
const getJenkinsBuildLog = async (req, res, next) => {
  try {
    const jenkinsConnector = require('../services/jenkinsConnector');
    const { jobName, buildNumber } = req.query;
    
    if (!jobName || !buildNumber) {
      return sendError(res, 'jobName and buildNumber query parameters are required', HTTP_STATUS.BAD_REQUEST);
    }

    const result = await jenkinsConnector.getBuildLog(jobName, buildNumber);
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    // Return log as text (not JSON)
    return res.setHeader('Content-Type', 'text/plain').send(result.log);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/kubernetes/status
 * Get Kubernetes connector status
 */
const getKubernetesStatus = async (req, res, next) => {
  try {
    const kubernetesConnector = require('../services/kubernetesConnector');
    const status = kubernetesConnector.getStatus();
    return sendSuccess(res, status, 'Kubernetes connector status retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/connectors/kubernetes/validate
 * Validate Kubernetes connection
 */
const validateKubernetesConnection = async (req, res, next) => {
  try {
    const kubernetesConnector = require('../services/kubernetesConnector');
    const isValid = await kubernetesConnector.validateConnection();
    
    return sendSuccess(
      res,
      { valid: isValid, hasHost: !!process.env.KUBERNETES_HOST },
      isValid ? 'Kubernetes connection is valid' : 'Kubernetes connection failed or not configured'
    );
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/connectors/kubernetes/import-deployments
 * Import deployments from Kubernetes
 */
const importKubernetesDeployments = async (req, res, next) => {
  try {
    const kubernetesConnector = require('../services/kubernetesConnector');
    
    const { namespace, limit } = req.body;
    const ns = namespace || process.env.KUBERNETES_NAMESPACE || 'default';

    const result = await kubernetesConnector.importDeployments(ns, limit || 50);

    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    // Store releases in MongoDB
    const Release = require('../models/Release');
    const { v4: uuidv4 } = require('uuid');

    const releasesToInsert = result.releases.map(r => ({
      releaseId: uuidv4(),
      ...r,
    }));

    const inserted = await Release.insertMany(releasesToInsert, { ordered: false });

    return sendSuccess(
      res,
      {
        imported: inserted.length,
        total: result.imported,
        namespace: result.namespace,
        timestamp: new Date().toISOString(),
      },
      `Successfully imported ${inserted.length} Kubernetes deployments`,
      HTTP_STATUS.CREATED
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/kubernetes/namespaces
 * Get Kubernetes namespaces
 */
const getKubernetesNamespaces = async (req, res, next) => {
  try {
    const kubernetesConnector = require('../services/kubernetesConnector');
    const result = await kubernetesConnector.getNamespaces();
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `Retrieved ${result.count} namespaces`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/kubernetes/pods
 * Get pods in namespace
 */
const getKubernetesPods = async (req, res, next) => {
  try {
    const kubernetesConnector = require('../services/kubernetesConnector');
    const { namespace } = req.query;
    const ns = namespace || process.env.KUBERNETES_NAMESPACE || 'default';
    
    const result = await kubernetesConnector.getPods(ns);
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `Retrieved ${result.count} pods from ${ns}`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/kubernetes/services
 * Get services in namespace
 */
const getKubernetesServices = async (req, res, next) => {
  try {
    const kubernetesConnector = require('../services/kubernetesConnector');
    const { namespace } = req.query;
    const ns = namespace || process.env.KUBERNETES_NAMESPACE || 'default';
    
    const result = await kubernetesConnector.getServices(ns);
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, `Retrieved ${result.count} services from ${ns}`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/connectors/kubernetes/cluster-info
 * Get cluster information
 */
const getKubernetesClusterInfo = async (req, res, next) => {
  try {
    const kubernetesConnector = require('../services/kubernetesConnector');
    const result = await kubernetesConnector.getClusterInfo();
    
    if (!result.success) {
      return sendError(res, result.error, HTTP_STATUS.BAD_REQUEST);
    }

    return sendSuccess(res, result, 'Cluster information retrieved');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPrometheusStatus,
  startPrometheusSync,
  stopPrometheusSync,
  syncPrometheusNow,
  importPrometheusHistorical,
  importGitHubReleases,
  validateGitHubToken,
  getGitHubRepoInfo,
  getDatadogStatus,
  validateDatadogCredentials,
  getDatadogInfrastructure,
  getDatadogAPM,
  queryDatadogLogs,
  getDatadogHosts,
  getDatadogMonitors,
  getNewRelicStatus,
  validateNewRelicCredentials,
  getNewRelicAPM,
  getNewRelicInfrastructure,
  getNewRelicApplications,
  getNewRelicIncidents,
  getNewRelicPolicies,
  getNewRelicDeployments,
  getNewRelicEvents,
  getJenkinsStatus,
  validateJenkinsConnection,
  importJenkinsBuilds,
  getJenkinsJobs,
  getJenkinsQueue,
  getJenkinsBuildDetails,
  getJenkinsBuildLog,
  getKubernetesStatus,
  validateKubernetesConnection,
  importKubernetesDeployments,
  getKubernetesNamespaces,
  getKubernetesPods,
  getKubernetesServices,
  getKubernetesClusterInfo,
};
