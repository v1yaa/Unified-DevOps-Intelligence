'use strict';

/**
 * Datadog Connector Service
 * Integrates with Datadog API for metrics, logs, and infrastructure monitoring
 * 
 * Requires: DATADOG_API_KEY and DATADOG_APP_KEY environment variables
 * Datadog site can be: datadoghq.com (US) or datadoghq.eu (EU)
 */

const axios = require('axios');
const logger = require('../middleware/logger');

const DATADOG_API_KEY = process.env.DATADOG_API_KEY;
const DATADOG_APP_KEY = process.env.DATADOG_APP_KEY;
const DATADOG_SITE = process.env.DATADOG_SITE || 'datadoghq.com';
const DATADOG_API_BASE = `https://api.${DATADOG_SITE}`;

let syncJob = null;
let isConnected = false;

/**
 * Validate Datadog API credentials
 * @returns {Promise<boolean>} True if credentials are valid
 */
async function validateCredentials() {
  if (!DATADOG_API_KEY || !DATADOG_APP_KEY) {
    logger.warn('[DatadogConnector] Missing Datadog credentials - set DATADOG_API_KEY and DATADOG_APP_KEY');
    return false;
  }

  try {
    const response = await axios.get(`${DATADOG_API_BASE}/api/v1/validate`, {
      headers: {
        'DD-API-KEY': DATADOG_API_KEY,
      },
      timeout: 5000,
    });

    if (response.data.valid) {
      logger.info('[DatadogConnector] Datadog credentials validated');
      isConnected = true;
      return true;
    }
  } catch (err) {
    logger.error('[DatadogConnector] Failed to validate Datadog credentials:', err.message);
  }

  return false;
}

/**
 * Query metrics from Datadog
 * @param {string} query - Datadog metric query
 * @param {number} fromTime - Start timestamp (seconds)
 * @param {number} toTime - End timestamp (seconds)
 * @returns {Promise<Array>} Array of metric data points
 */
async function queryMetrics(query, fromTime, toTime) {
  try {
    const response = await axios.get(`${DATADOG_API_BASE}/api/v1/query`, {
      params: {
        query,
        from: fromTime,
        to: toTime,
      },
      headers: {
        'DD-API-KEY': DATADOG_API_KEY,
        'DD-APPLICATION-KEY': DATADOG_APP_KEY,
      },
      timeout: 10000,
    });

    if (response.data.status === 'ok' && response.data.series) {
      return response.data.series;
    }
    return [];
  } catch (err) {
    logger.error('[DatadogConnector] Metric query failed:', err.message);
    return [];
  }
}

/**
 * Get infrastructure metrics (CPU, memory, disk, network)
 * @param {number} hours - Number of hours to fetch
 * @returns {Promise<Object>} Aggregated metrics
 */
async function getInfrastructureMetrics(hours = 24) {
  try {
    const toTime = Math.floor(Date.now() / 1000);
    const fromTime = toTime - (hours * 3600);

    logger.info(`[DatadogConnector] Fetching infrastructure metrics for last ${hours}h`);

    // Query multiple metrics in parallel
    const [cpuSeries, memorySeries, diskSeries, networkSeries] = await Promise.all([
      queryMetrics('avg:system.cpu.user{*}', fromTime, toTime),
      queryMetrics('avg:system.mem.pct_usable{*}', fromTime, toTime),
      queryMetrics('avg:system.disk.in_use{*}', fromTime, toTime),
      queryMetrics('avg:system.net.bytes_rcvd{*}', fromTime, toTime),
    ]);

    // Transform to our metrics format
    const metrics = [];
    
    if (cpuSeries && cpuSeries.length > 0) {
      cpuSeries[0].pointlist.forEach(([timestamp, value]) => {
        const ts = new Date(timestamp).toISOString();
        if (!metrics.find(m => m.timestamp === ts)) {
          metrics.push({ timestamp: ts, cpu_usage: value });
        }
      });
    }

    return {
      success: true,
      metricsCount: metrics.length,
      series: {
        cpu: cpuSeries,
        memory: memorySeries,
        disk: diskSeries,
        network: networkSeries,
      },
    };
  } catch (err) {
    logger.error('[DatadogConnector] Infrastructure metrics fetch failed:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Get application performance metrics
 * @param {string} serviceName - Service name to query
 * @param {number} hours - Number of hours to fetch
 * @returns {Promise<Object>} APM metrics
 */
async function getAPMMetrics(serviceName, hours = 24) {
  try {
    const toTime = Math.floor(Date.now() / 1000);
    const fromTime = toTime - (hours * 3600);

    logger.info(`[DatadogConnector] Fetching APM metrics for service: ${serviceName}`);

    // Query APM metrics
    const [errorRate, latency, throughput] = await Promise.all([
      queryMetrics(`avg:trace.web.request.errors{service:${serviceName}}`, fromTime, toTime),
      queryMetrics(`avg:trace.web.request{service:${serviceName}}`, fromTime, toTime),
      queryMetrics(`avg:trace.web.request.hits{service:${serviceName}}`, fromTime, toTime),
    ]);

    return {
      success: true,
      service: serviceName,
      errorRate: errorRate,
      latency: latency,
      throughput: throughput,
    };
  } catch (err) {
    logger.error('[DatadogConnector] APM metrics fetch failed:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Get log insights
 * @param {string} query - Log query string
 * @param {number} hours - Number of hours to search
 * @returns {Promise<Object>} Log query results
 */
async function queryLogs(query, hours = 24) {
  try {
    const toTime = Math.floor(Date.now() / 1000);
    const fromTime = toTime - (hours * 3600);

    const response = await axios.get(`${DATADOG_API_BASE}/api/v2/logs/events`, {
      params: {
        filter: {
          query,
          from: fromTime * 1000,
          to: toTime * 1000,
        },
        page: {
          limit: 100,
        },
      },
      headers: {
        'DD-API-KEY': DATADOG_API_KEY,
        'DD-APPLICATION-KEY': DATADOG_APP_KEY,
      },
      timeout: 10000,
    });

    return {
      success: true,
      logsCount: response.data.data?.length || 0,
      logs: response.data.data || [],
    };
  } catch (err) {
    logger.error('[DatadogConnector] Log query failed:', err.message);
    return { success: false, error: err.message, logsCount: 0 };
  }
}

/**
 * Get host/infrastructure information
 * @returns {Promise<Object>} Host list and details
 */
async function getHosts() {
  try {
    const response = await axios.get(`${DATADOG_API_BASE}/api/v1/hosts`, {
      headers: {
        'DD-API-KEY': DATADOG_API_KEY,
        'DD-APPLICATION-KEY': DATADOG_APP_KEY,
      },
      timeout: 10000,
    });

    return {
      success: true,
      hostCount: response.data.total_matching || 0,
      hosts: response.data.host_list || [],
    };
  } catch (err) {
    logger.error('[DatadogConnector] Host query failed:', err.message);
    return { success: false, error: err.message, hostCount: 0 };
  }
}

/**
 * Get monitors (alerts) status
 * @returns {Promise<Object>} Monitors list
 */
async function getMonitors() {
  try {
    const response = await axios.get(`${DATADOG_API_BASE}/api/v1/monitor`, {
      headers: {
        'DD-API-KEY': DATADOG_API_KEY,
        'DD-APPLICATION-KEY': DATADOG_APP_KEY,
      },
      timeout: 10000,
    });

    // Group monitors by status
    const monitors = response.data || [];
    const byStatus = {
      OK: monitors.filter(m => m.overall_state === 'OK').length,
      ALERT: monitors.filter(m => m.overall_state === 'Alert').length,
      WARN: monitors.filter(m => m.overall_state === 'Warn').length,
      NO_DATA: monitors.filter(m => m.overall_state === 'No Data').length,
    };

    return {
      success: true,
      totalMonitors: monitors.length,
      byStatus,
      monitors,
    };
  } catch (err) {
    logger.error('[DatadogConnector] Monitors query failed:', err.message);
    return { success: false, error: err.message, totalMonitors: 0 };
  }
}

/**
 * Get connector status
 * @returns {Object} Status object
 */
function getStatus() {
  return {
    connected: isConnected,
    apiKey: !!DATADOG_API_KEY,
    appKey: !!DATADOG_APP_KEY,
    site: DATADOG_SITE,
    apiBase: DATADOG_API_BASE,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Start periodic sync job (optional - for continuous monitoring)
 * @param {number} intervalMinutes - Sync interval in minutes
 */
function startSyncJob(intervalMinutes = 30) {
  if (syncJob) {
    logger.warn('[DatadogConnector] Sync job already running');
    return;
  }

  if (!isConnected) {
    logger.error('[DatadogConnector] Cannot start sync - not connected to Datadog');
    return;
  }

  logger.info(`[DatadogConnector] Starting sync job (every ${intervalMinutes} minutes)`);

  syncJob = setInterval(async () => {
    logger.info('[DatadogConnector] Running periodic sync...');
    // Could implement metrics sync to MongoDB here
  }, intervalMinutes * 60 * 1000);

  syncJob.unref();
}

/**
 * Stop sync job
 */
function stopSyncJob() {
  if (syncJob) {
    clearInterval(syncJob);
    syncJob = null;
    logger.info('[DatadogConnector] Sync job stopped');
  }
}

module.exports = {
  validateCredentials,
  queryMetrics,
  getInfrastructureMetrics,
  getAPMMetrics,
  queryLogs,
  getHosts,
  getMonitors,
  getStatus,
  startSyncJob,
  stopSyncJob,
};
