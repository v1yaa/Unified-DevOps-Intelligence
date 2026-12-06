'use strict';

/**
 * New Relic Connector Service
 * Integrates with New Relic API for APM, infrastructure, and insights
 * 
 * Requires: NEW_RELIC_API_KEY environment variable (REST API Key)
 * Optional: NEW_RELIC_ACCOUNT_ID, NEW_RELIC_GRAPHQL_KEY for GraphQL
 */

const axios = require('axios');
const logger = require('../middleware/logger');

const NEW_RELIC_API_KEY = process.env.NEW_RELIC_API_KEY;
const NEW_RELIC_ACCOUNT_ID = process.env.NEW_RELIC_ACCOUNT_ID;
const NEW_RELIC_GRAPHQL_KEY = process.env.NEW_RELIC_GRAPHQL_KEY || NEW_RELIC_API_KEY;
const NEW_RELIC_API_BASE = 'https://api.newrelic.com';
const NEW_RELIC_GRAPHQL_BASE = 'https://api.newrelic.com/graphql';

let isConnected = false;

/**
 * Validate New Relic API credentials
 * @returns {Promise<boolean>} True if credentials are valid
 */
async function validateCredentials() {
  if (!NEW_RELIC_API_KEY) {
    logger.warn('[NewRelicConnector] Missing NEW_RELIC_API_KEY');
    return false;
  }

  try {
    // Test with a simple query
    const response = await axios.get(`${NEW_RELIC_API_BASE}/v2/accounts.json`, {
      headers: {
        'X-Api-Key': NEW_RELIC_API_KEY,
      },
      timeout: 5000,
    });

    if (response.data && response.data.accounts) {
      logger.info('[NewRelicConnector] New Relic credentials validated');
      isConnected = true;
      return true;
    }
  } catch (err) {
    logger.error('[NewRelicConnector] Failed to validate credentials:', err.message);
  }

  return false;
}

/**
 * Query New Relic metrics via GraphQL
 * @param {string} nrql - NRQL query string
 * @param {number} hours - Hours to query
 * @returns {Promise<Object>} Query results
 */
async function queryMetrics(nrql, hours = 24) {
  try {
    const query = `
      {
        actor {
          account(id: ${NEW_RELIC_ACCOUNT_ID}) {
            nrql(query: "${nrql.replace(/"/g, '\\"')} SINCE ${hours} hours ago") {
              results
              totalResult
            }
          }
        }
      }
    `;

    const response = await axios.post(
      NEW_RELIC_GRAPHQL_BASE,
      { query },
      {
        headers: {
          'API-Key': NEW_RELIC_GRAPHQL_KEY,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );

    if (response.data.errors) {
      logger.error('[NewRelicConnector] GraphQL error:', response.data.errors);
      return { success: false, error: response.data.errors[0]?.message };
    }

    return {
      success: true,
      results: response.data.data?.actor?.account?.nrql?.results || [],
      total: response.data.data?.actor?.account?.nrql?.totalResult || 0,
    };
  } catch (err) {
    logger.error('[NewRelicConnector] Metrics query failed:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Get application performance metrics
 * @param {number} appId - New Relic application ID
 * @param {number} hours - Hours to query
 * @returns {Promise<Object>} APM metrics
 */
async function getAPMMetrics(appId, hours = 24) {
  try {
    logger.info(`[NewRelicConnector] Fetching APM metrics for app: ${appId}`);

    const [apdex, errorRate, throughput, responseTime] = await Promise.all([
      queryMetrics(`SELECT apdex(duration) FROM Transaction WHERE appId = '${appId}'`, hours),
      queryMetrics(`SELECT percentage(count(*), WHERE error is true) FROM Transaction WHERE appId = '${appId}'`, hours),
      queryMetrics(`SELECT rate(count(*), 1 minute) FROM Transaction WHERE appId = '${appId}'`, hours),
      queryMetrics(`SELECT average(duration) * 1000 FROM Transaction WHERE appId = '${appId}'`, hours),
    ]);

    return {
      success: true,
      appId,
      apdex: apdex.results,
      errorRate: errorRate.results,
      throughput: throughput.results,
      responseTime: responseTime.results,
    };
  } catch (err) {
    logger.error('[NewRelicConnector] APM metrics fetch failed:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Get infrastructure metrics
 * @param {number} hours - Hours to query
 * @returns {Promise<Object>} Infrastructure metrics
 */
async function getInfrastructureMetrics(hours = 24) {
  try {
    logger.info(`[NewRelicConnector] Fetching infrastructure metrics`);

    const [cpu, memory, disk, network] = await Promise.all([
      queryMetrics('SELECT average(cpuPercent) FROM SystemSample', hours),
      queryMetrics('SELECT average(memoryPercent) FROM SystemSample', hours),
      queryMetrics('SELECT average(diskUsedPercent) FROM StorageSample', hours),
      queryMetrics('SELECT sum(receiveBytesPerSecond) FROM NetworkSample', hours),
    ]);

    return {
      success: true,
      cpu: cpu.results,
      memory: memory.results,
      disk: disk.results,
      network: network.results,
    };
  } catch (err) {
    logger.error('[NewRelicConnector] Infrastructure metrics fetch failed:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Get applications list
 * @returns {Promise<Object>} Applications
 */
async function getApplications() {
  try {
    const response = await axios.get(`${NEW_RELIC_API_BASE}/v2/applications.json`, {
      headers: {
        'X-Api-Key': NEW_RELIC_API_KEY,
      },
      timeout: 10000,
    });

    return {
      success: true,
      applications: response.data.applications || [],
      count: response.data.applications?.length || 0,
    };
  } catch (err) {
    logger.error('[NewRelicConnector] Failed to fetch applications:', err.message);
    return { success: false, error: err.message, count: 0 };
  }
}

/**
 * Get alerts incidents
 * @param {number} hours - Hours to query
 * @returns {Promise<Object>} Incidents
 */
async function getIncidents(hours = 24) {
  try {
    const response = await axios.get(`${NEW_RELIC_API_BASE}/v2/incidents.json`, {
      headers: {
        'X-Api-Key': NEW_RELIC_API_KEY,
      },
      params: {
        only_open: false,
      },
      timeout: 10000,
    });

    // Filter for recent incidents
    const now = Date.now();
    const sinceMilli = now - (hours * 3600 * 1000);
    const recent = response.data.incidents?.filter(inc => {
      const incTime = new Date(inc.created_at).getTime();
      return incTime >= sinceMilli;
    }) || [];

    return {
      success: true,
      incidents: recent,
      count: recent.length,
    };
  } catch (err) {
    logger.error('[NewRelicConnector] Failed to fetch incidents:', err.message);
    return { success: false, error: err.message, count: 0 };
  }
}

/**
 * Get custom events/metrics
 * @param {string} eventType - Event type name
 * @param {number} hours - Hours to query
 * @returns {Promise<Object>} Custom events
 */
async function getCustomEvents(eventType, hours = 24) {
  try {
    const result = await queryMetrics(`SELECT * FROM ${eventType}`, hours);
    return {
      success: result.success,
      eventType,
      events: result.results,
      count: result.total,
    };
  } catch (err) {
    logger.error('[NewRelicConnector] Failed to fetch custom events:', err.message);
    return { success: false, error: err.message, count: 0 };
  }
}

/**
 * Get alerts policies
 * @returns {Promise<Object>} Alert policies
 */
async function getAlertPolicies() {
  try {
    const response = await axios.get(`${NEW_RELIC_API_BASE}/v2/alerts_policies.json`, {
      headers: {
        'X-Api-Key': NEW_RELIC_API_KEY,
      },
      timeout: 10000,
    });

    return {
      success: true,
      policies: response.data.policies || [],
      count: response.data.policies?.length || 0,
    };
  } catch (err) {
    logger.error('[NewRelicConnector] Failed to fetch alert policies:', err.message);
    return { success: false, error: err.message, count: 0 };
  }
}

/**
 * Get deployment events
 * @param {number} appId - Application ID
 * @param {number} hours - Hours to query
 * @returns {Promise<Object>} Deployments
 */
async function getDeployments(appId, hours = 24) {
  try {
    const response = await axios.get(`${NEW_RELIC_API_BASE}/v2/applications/${appId}/deployments.json`, {
      headers: {
        'X-Api-Key': NEW_RELIC_API_KEY,
      },
      timeout: 10000,
    });

    // Filter for recent deployments
    const now = Date.now();
    const sinceMilli = now - (hours * 3600 * 1000);
    const recent = response.data.deployments?.filter(dep => {
      const depTime = new Date(dep.timestamp).getTime();
      return depTime >= sinceMilli;
    }) || [];

    return {
      success: true,
      deployments: recent,
      count: recent.length,
    };
  } catch (err) {
    logger.error('[NewRelicConnector] Failed to fetch deployments:', err.message);
    return { success: false, error: err.message, count: 0 };
  }
}

/**
 * Get connector status
 * @returns {Object} Status object
 */
function getStatus() {
  return {
    connected: isConnected,
    hasApiKey: !!NEW_RELIC_API_KEY,
    hasAccountId: !!NEW_RELIC_ACCOUNT_ID,
    hasGraphQLKey: !!NEW_RELIC_GRAPHQL_KEY,
    apiBase: NEW_RELIC_API_BASE,
    timestamp: new Date().toISOString(),
  };
}

module.exports = {
  validateCredentials,
  queryMetrics,
  getAPMMetrics,
  getInfrastructureMetrics,
  getApplications,
  getIncidents,
  getCustomEvents,
  getAlertPolicies,
  getDeployments,
  getStatus,
};
