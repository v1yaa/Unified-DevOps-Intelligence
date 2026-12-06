'use strict';

const express = require('express');
const router = express.Router();
const connectorController = require('../controllers/connectorController');

// Prometheus Connector Endpoints

// GET  /api/connectors/prometheus/status           — get prometheus connector status
router.get('/prometheus/status', connectorController.getPrometheusStatus);

// POST /api/connectors/prometheus/start            — start prometheus sync job
router.post('/prometheus/start', connectorController.startPrometheusSync);

// POST /api/connectors/prometheus/stop             — stop prometheus sync job
router.post('/prometheus/stop', connectorController.stopPrometheusSync);

// POST /api/connectors/prometheus/sync-now         — trigger immediate sync
router.post('/prometheus/sync-now', connectorController.syncPrometheusNow);

// POST /api/connectors/prometheus/import-historical — import last 7 days of prometheus data
router.post('/prometheus/import-historical', connectorController.importPrometheusHistorical);

// GitHub Connector Endpoints

// GET  /api/connectors/github/validate             — validate GitHub token
router.get('/github/validate', connectorController.validateGitHubToken);

// GET  /api/connectors/github/repo-info            — get GitHub repo info
router.get('/github/repo-info', connectorController.getGitHubRepoInfo);

// POST /api/connectors/github/import-releases      — import releases from GitHub
router.post('/github/import-releases', connectorController.importGitHubReleases);

// Datadog Connector Endpoints

// GET  /api/connectors/datadog/status              — get datadog connector status
router.get('/datadog/status', connectorController.getDatadogStatus);

// POST /api/connectors/datadog/validate            — validate Datadog credentials
router.post('/datadog/validate', connectorController.validateDatadogCredentials);

// GET  /api/connectors/datadog/infrastructure      — get infrastructure metrics
router.get('/datadog/infrastructure', connectorController.getDatadogInfrastructure);

// GET  /api/connectors/datadog/apm                 — get application performance metrics
router.get('/datadog/apm', connectorController.getDatadogAPM);

// GET  /api/connectors/datadog/logs                — query logs
router.get('/datadog/logs', connectorController.queryDatadogLogs);

// GET  /api/connectors/datadog/hosts               — get hosts
router.get('/datadog/hosts', connectorController.getDatadogHosts);

// GET  /api/connectors/datadog/monitors            — get monitors/alerts
router.get('/datadog/monitors', connectorController.getDatadogMonitors);

// New Relic Connector Endpoints

// GET  /api/connectors/newrelic/status             — get new relic connector status
router.get('/newrelic/status', connectorController.getNewRelicStatus);

// POST /api/connectors/newrelic/validate           — validate New Relic credentials
router.post('/newrelic/validate', connectorController.validateNewRelicCredentials);

// GET  /api/connectors/newrelic/applications       — get applications
router.get('/newrelic/applications', connectorController.getNewRelicApplications);

// GET  /api/connectors/newrelic/apm                — get application performance metrics
router.get('/newrelic/apm', connectorController.getNewRelicAPM);

// GET  /api/connectors/newrelic/infrastructure     — get infrastructure metrics
router.get('/newrelic/infrastructure', connectorController.getNewRelicInfrastructure);

// GET  /api/connectors/newrelic/incidents          — get alert incidents
router.get('/newrelic/incidents', connectorController.getNewRelicIncidents);

// GET  /api/connectors/newrelic/policies           — get alert policies
router.get('/newrelic/policies', connectorController.getNewRelicPolicies);

// GET  /api/connectors/newrelic/deployments        — get deployment events
router.get('/newrelic/deployments', connectorController.getNewRelicDeployments);

// GET  /api/connectors/newrelic/events             — get custom events
router.get('/newrelic/events', connectorController.getNewRelicEvents);

// Jenkins Connector Endpoints

// GET  /api/connectors/jenkins/status              — get jenkins connector status
router.get('/jenkins/status', connectorController.getJenkinsStatus);

// POST /api/connectors/jenkins/validate            — validate Jenkins connection
router.post('/jenkins/validate', connectorController.validateJenkinsConnection);

// POST /api/connectors/jenkins/import-builds       — import builds from job
router.post('/jenkins/import-builds', connectorController.importJenkinsBuilds);

// GET  /api/connectors/jenkins/jobs                — get jenkins jobs
router.get('/jenkins/jobs', connectorController.getJenkinsJobs);

// GET  /api/connectors/jenkins/queue               — get jenkins queue
router.get('/jenkins/queue', connectorController.getJenkinsQueue);

// GET  /api/connectors/jenkins/build-details       — get build details
router.get('/jenkins/build-details', connectorController.getJenkinsBuildDetails);

// GET  /api/connectors/jenkins/build-log           — get build log
router.get('/jenkins/build-log', connectorController.getJenkinsBuildLog);

// Kubernetes Connector Endpoints

// GET  /api/connectors/kubernetes/status           — get kubernetes connector status
router.get('/kubernetes/status', connectorController.getKubernetesStatus);

// POST /api/connectors/kubernetes/validate         — validate Kubernetes connection
router.post('/kubernetes/validate', connectorController.validateKubernetesConnection);

// POST /api/connectors/kubernetes/import-deployments — import deployments
router.post('/kubernetes/import-deployments', connectorController.importKubernetesDeployments);

// GET  /api/connectors/kubernetes/namespaces       — get namespaces
router.get('/kubernetes/namespaces', connectorController.getKubernetesNamespaces);

// GET  /api/connectors/kubernetes/pods             — get pods
router.get('/kubernetes/pods', connectorController.getKubernetesPods);

// GET  /api/connectors/kubernetes/services         — get services
router.get('/kubernetes/services', connectorController.getKubernetesServices);

// GET  /api/connectors/kubernetes/cluster-info     — get cluster info
router.get('/kubernetes/cluster-info', connectorController.getKubernetesClusterInfo);

module.exports = router;
