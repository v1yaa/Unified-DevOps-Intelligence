'use strict';

/**
 * Kubernetes Connector Service
 * Integrates with Kubernetes API for deployments, services, and pod status
 * Transforms deployments to Release model format with FSM states
 * 
 * Requires: KUBECONFIG environment variable or in-cluster authentication
 * Uses kubernetes npm client library or REST API
 */

const axios = require('axios');
const logger = require('../middleware/logger');

const KUBERNETES_HOST = process.env.KUBERNETES_HOST || 'https://kubernetes.default.svc.cluster.local';
const KUBERNETES_TOKEN = process.env.KUBERNETES_TOKEN;
const KUBERNETES_NAMESPACE = process.env.KUBERNETES_NAMESPACE || 'default';

let isConnected = false;

/**
 * Get Kubernetes API headers with authentication
 * @returns {Object} HTTP headers
 */
function getHeaders() {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (KUBERNETES_TOKEN) {
    headers.Authorization = `Bearer ${KUBERNETES_TOKEN}`;
  }

  return headers;
}

/**
 * Validate Kubernetes connection
 * @returns {Promise<boolean>} True if connection is valid
 */
async function validateConnection() {
  if (!KUBERNETES_HOST) {
    logger.warn('[KubernetesConnector] Missing KUBERNETES_HOST');
    return false;
  }

  try {
    const response = await axios.get(`${KUBERNETES_HOST}/api/v1/namespaces`, {
      headers: getHeaders(),
      timeout: 5000,
      httpsAgent: { rejectUnauthorized: false }, // For self-signed certs
    });

    if (response.data) {
      logger.info('[KubernetesConnector] Kubernetes connection validated');
      isConnected = true;
      return true;
    }
  } catch (err) {
    logger.error('[KubernetesConnector] Failed to validate connection:', err.message);
  }

  return false;
}

/**
 * Fetch Kubernetes deployments
 * @param {string} namespace - Kubernetes namespace
 * @returns {Promise<Array>} Array of deployment objects
 */
async function fetchDeployments(namespace = KUBERNETES_NAMESPACE) {
  try {
    const response = await axios.get(
      `${KUBERNETES_HOST}/apis/apps/v1/namespaces/${namespace}/deployments`,
      {
        headers: getHeaders(),
        timeout: 10000,
        httpsAgent: { rejectUnauthorized: false },
      }
    );

    return response.data.items || [];
  } catch (err) {
    logger.error(`[KubernetesConnector] Failed to fetch deployments:`, err.message);
    return [];
  }
}

/**
 * Transform Kubernetes deployment to Release model
 * @param {Object} deployment - Kubernetes deployment object
 * @returns {Object} Transformed release
 */
function transformDeployment(deployment) {
  const { metadata, spec, status } = deployment;
  const { name, namespace, creationTimestamp, labels } = metadata;
  const { replicas, selector } = spec;
  const { readyReplicas, updatedReplicas, availableReplicas } = status || {};

  // Determine FSM state based on deployment status
  let currentState = 'DEVELOPMENT';
  let stateReason = 'Deployment created';

  if (updatedReplicas === replicas && readyReplicas === replicas) {
    currentState = 'PRODUCTION';
    stateReason = `All ${replicas} replicas ready and updated`;
  } else if (readyReplicas > 0) {
    currentState = 'STAGING';
    stateReason = `Partial rollout: ${readyReplicas}/${replicas} replicas ready`;
  } else if (updatedReplicas > 0 && readyReplicas === 0) {
    currentState = 'QA';
    stateReason = `Waiting for replicas to be ready: ${updatedReplicas}/${replicas} updated`;
  }

  // Create transition history
  const transitionHistory = [
    {
      fromState: '',
      toState: 'DEVELOPMENT',
      triggeredBy: 'kubernetes',
      reason: 'Deployment created',
      notes: `Namespace: ${namespace}, Image: ${spec.template?.spec?.containers?.[0]?.image}`,
      timestamp: new Date(creationTimestamp),
    },
  ];

  if (currentState !== 'DEVELOPMENT') {
    transitionHistory.push({
      fromState: 'DEVELOPMENT',
      toState: currentState,
      triggeredBy: 'kubernetes',
      reason: stateReason,
      notes: `Ready: ${readyReplicas}/${replicas}, Updated: ${updatedReplicas}/${replicas}`,
      timestamp: new Date(),
    });
  }

  return {
    name: `${name} (${namespace})`,
    version: `${name}-${creationTimestamp?.split('T')[0]}`,
    description: `Kubernetes deployment of ${name} in namespace ${namespace}`,
    currentState,
    transitionHistory,
    tags: [
      'kubernetes-deployment',
      `namespace-${namespace}`,
      `app-${labels?.app || 'unknown'}`,
      currentState.toLowerCase(),
    ],
    metadata: {
      kubernetesName: name,
      namespace,
      replicas,
      readyReplicas: readyReplicas || 0,
      updatedReplicas: updatedReplicas || 0,
      availableReplicas: availableReplicas || 0,
      labels: labels || {},
      selector: selector?.matchLabels || {},
      image: spec.template?.spec?.containers?.[0]?.image,
      containerCount: spec.template?.spec?.containers?.length || 0,
    },
    createdBy: 'kubernetes-connector',
    lastModifiedBy: 'kubernetes-connector',
  };
}

/**
 * Import deployments from Kubernetes
 * @param {string} namespace - Kubernetes namespace
 * @param {number} limit - Maximum deployments to import
 * @returns {Promise<Object>} Import result
 */
async function importDeployments(namespace = KUBERNETES_NAMESPACE, limit = 50) {
  try {
    logger.info(`[KubernetesConnector] Importing deployments from namespace: ${namespace}`);

    const deployments = await fetchDeployments(namespace);

    if (!deployments || deployments.length === 0) {
      return { success: false, error: 'No deployments found', imported: 0 };
    }

    // Transform deployments to releases
    const transformedReleases = deployments
      .slice(0, limit)
      .map(dep => transformDeployment(dep));

    logger.info(`[KubernetesConnector] Transformed ${transformedReleases.length} deployments`);

    return {
      success: true,
      releases: transformedReleases,
      imported: transformedReleases.length,
      namespace,
    };
  } catch (err) {
    logger.error('[KubernetesConnector] Import failed:', err.message);
    return { success: false, error: err.message, imported: 0 };
  }
}

/**
 * Get Kubernetes namespaces
 * @returns {Promise<Object>} Namespaces list
 */
async function getNamespaces() {
  try {
    const response = await axios.get(`${KUBERNETES_HOST}/api/v1/namespaces`, {
      headers: getHeaders(),
      timeout: 10000,
      httpsAgent: { rejectUnauthorized: false },
    });

    return {
      success: true,
      namespaces: response.data.items?.map(ns => ns.metadata.name) || [],
      count: response.data.items?.length || 0,
    };
  } catch (err) {
    logger.error('[KubernetesConnector] Failed to fetch namespaces:', err.message);
    return { success: false, error: err.message, count: 0 };
  }
}

/**
 * Get pods in namespace
 * @param {string} namespace - Kubernetes namespace
 * @returns {Promise<Object>} Pods list
 */
async function getPods(namespace = KUBERNETES_NAMESPACE) {
  try {
    const response = await axios.get(
      `${KUBERNETES_HOST}/api/v1/namespaces/${namespace}/pods`,
      {
        headers: getHeaders(),
        timeout: 10000,
        httpsAgent: { rejectUnauthorized: false },
      }
    );

    const pods = response.data.items || [];
    const byPhase = {
      Running: pods.filter(p => p.status.phase === 'Running').length,
      Pending: pods.filter(p => p.status.phase === 'Pending').length,
      Failed: pods.filter(p => p.status.phase === 'Failed').length,
      Succeeded: pods.filter(p => p.status.phase === 'Succeeded').length,
      Unknown: pods.filter(p => p.status.phase === 'Unknown').length,
    };

    return {
      success: true,
      pods: pods.map(p => ({
        name: p.metadata.name,
        namespace: p.metadata.namespace,
        phase: p.status.phase,
        containers: p.spec.containers.length,
        image: p.spec.containers[0]?.image,
        restartCount: p.status.containerStatuses?.[0]?.restartCount || 0,
      })),
      byPhase,
      count: pods.length,
    };
  } catch (err) {
    logger.error('[KubernetesConnector] Failed to fetch pods:', err.message);
    return { success: false, error: err.message, count: 0 };
  }
}

/**
 * Get services in namespace
 * @param {string} namespace - Kubernetes namespace
 * @returns {Promise<Object>} Services list
 */
async function getServices(namespace = KUBERNETES_NAMESPACE) {
  try {
    const response = await axios.get(
      `${KUBERNETES_HOST}/api/v1/namespaces/${namespace}/services`,
      {
        headers: getHeaders(),
        timeout: 10000,
        httpsAgent: { rejectUnauthorized: false },
      }
    );

    return {
      success: true,
      services: response.data.items?.map(svc => ({
        name: svc.metadata.name,
        type: svc.spec.type,
        clusterIp: svc.spec.clusterIP,
        ports: svc.spec.ports?.map(p => `${p.name}:${p.port}`) || [],
        selector: svc.spec.selector || {},
      })) || [],
      count: response.data.items?.length || 0,
    };
  } catch (err) {
    logger.error('[KubernetesConnector] Failed to fetch services:', err.message);
    return { success: false, error: err.message, count: 0 };
  }
}

/**
 * Get cluster info
 * @returns {Promise<Object>} Cluster information
 */
async function getClusterInfo() {
  try {
    const [namespaces, nodes] = await Promise.all([
      axios.get(`${KUBERNETES_HOST}/api/v1/namespaces`, {
        headers: getHeaders(),
        timeout: 10000,
        httpsAgent: { rejectUnauthorized: false },
      }),
      axios.get(`${KUBERNETES_HOST}/api/v1/nodes`, {
        headers: getHeaders(),
        timeout: 10000,
        httpsAgent: { rejectUnauthorized: false },
      }),
    ]);

    return {
      success: true,
      clusterVersion: 'unknown', // Would need v1/version endpoint
      namespaceCount: namespaces.data.items?.length || 0,
      nodeCount: nodes.data.items?.length || 0,
      nodes: nodes.data.items?.map(n => ({
        name: n.metadata.name,
        status: n.status.conditions?.find(c => c.type === 'Ready')?.status || 'Unknown',
        capacity: n.status.capacity,
      })) || [],
    };
  } catch (err) {
    logger.error('[KubernetesConnector] Failed to fetch cluster info:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Get connector status
 * @returns {Object} Status object
 */
function getStatus() {
  return {
    connected: isConnected,
    kubernetesHost: KUBERNETES_HOST,
    hasToken: !!KUBERNETES_TOKEN,
    namespace: KUBERNETES_NAMESPACE,
    timestamp: new Date().toISOString(),
  };
}

module.exports = {
  validateConnection,
  fetchDeployments,
  importDeployments,
  getNamespaces,
  getPods,
  getServices,
  getClusterInfo,
  getStatus,
  transformDeployment,
};
