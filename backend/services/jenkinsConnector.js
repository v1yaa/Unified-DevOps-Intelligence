'use strict';

/**
 * Jenkins Connector Service
 * Integrates with Jenkins API for build history and pipeline execution data
 * Transforms builds to Release model format with FSM states
 * 
 * Requires: JENKINS_URL and optionally JENKINS_USERNAME, JENKINS_PASSWORD/TOKEN
 */

const axios = require('axios');
const logger = require('../middleware/logger');

const JENKINS_URL = process.env.JENKINS_URL;
const JENKINS_USERNAME = process.env.JENKINS_USERNAME;
const JENKINS_PASSWORD = process.env.JENKINS_PASSWORD || process.env.JENKINS_TOKEN;

let isConnected = false;

/**
 * Validate Jenkins connection
 * @returns {Promise<boolean>} True if connection is valid
 */
async function validateConnection() {
  if (!JENKINS_URL) {
    logger.warn('[JenkinsConnector] Missing JENKINS_URL');
    return false;
  }

  try {
    const auth = JENKINS_USERNAME && JENKINS_PASSWORD 
      ? { username: JENKINS_USERNAME, password: JENKINS_PASSWORD }
      : undefined;

    const response = await axios.get(`${JENKINS_URL}/api/json`, {
      auth,
      timeout: 5000,
    });

    if (response.data) {
      logger.info('[JenkinsConnector] Jenkins connection validated');
      isConnected = true;
      return true;
    }
  } catch (err) {
    logger.error('[JenkinsConnector] Failed to validate connection:', err.message);
  }

  return false;
}

/**
 * Fetch job builds from Jenkins
 * @param {string} jobName - Jenkins job name
 * @param {number} limit - Maximum builds to fetch
 * @returns {Promise<Array>} Array of build objects
 */
async function fetchJobBuilds(jobName, limit = 50) {
  try {
    const auth = JENKINS_USERNAME && JENKINS_PASSWORD 
      ? { username: JENKINS_USERNAME, password: JENKINS_PASSWORD }
      : undefined;

    const url = `${JENKINS_URL}/job/${jobName}/api/json?tree=builds[number,result,timestamp,duration,description,fullDisplayName,url,changeSet[items[*]],artifacts[*]]&limit=${limit}`;
    
    const response = await axios.get(url, {
      auth,
      timeout: 10000,
    });

    return response.data.builds || [];
  } catch (err) {
    logger.error(`[JenkinsConnector] Failed to fetch builds for ${jobName}:`, err.message);
    return [];
  }
}

/**
 * Transform Jenkins build to Release model format
 * @param {Object} build - Jenkins build object
 * @param {string} jobName - Job name
 * @returns {Object} Transformed release
 */
function transformBuild(build, jobName) {
  const { number, result, timestamp, duration, description, url, changeSet, artifacts } = build;

  // Map Jenkins build result to FSM state
  let currentState = 'DEVELOPMENT';
  if (result === 'SUCCESS') {
    currentState = 'PRODUCTION';
  } else if (result === 'UNSTABLE') {
    currentState = 'STAGING';
  } else if (result === 'FAILURE') {
    currentState = 'FAILED';
  } else if (result === 'ABORTED') {
    currentState = 'REJECTED';
  }

  // Create transition history
  const transitionHistory = [
    {
      fromState: '',
      toState: 'DEVELOPMENT',
      triggeredBy: 'jenkins',
      reason: `Build #${number} started`,
      notes: `Job: ${jobName}`,
      timestamp: new Date(timestamp),
    },
  ];

  // Add result transition
  if (result === 'SUCCESS') {
    transitionHistory.push({
      fromState: 'DEVELOPMENT',
      toState: 'STAGING',
      triggeredBy: 'jenkins',
      reason: 'Build compiled successfully',
      notes: `Duration: ${duration}ms`,
      timestamp: new Date(timestamp + duration),
    });

    transitionHistory.push({
      fromState: 'STAGING',
      toState: 'PRODUCTION',
      triggeredBy: 'jenkins',
      reason: 'Build passed all tests and validations',
      notes: `Artifacts: ${artifacts?.length || 0}`,
      timestamp: new Date(timestamp + duration + 1000),
    });
  } else if (result === 'FAILURE') {
    transitionHistory.push({
      fromState: 'DEVELOPMENT',
      toState: 'FAILED',
      triggeredBy: 'jenkins',
      reason: 'Build failed',
      notes: description || 'Build compilation or test failure',
      timestamp: new Date(timestamp + duration),
    });
  } else if (result === 'UNSTABLE') {
    transitionHistory.push({
      fromState: 'DEVELOPMENT',
      toState: 'STAGING',
      triggeredBy: 'jenkins',
      reason: 'Build unstable - some tests failed',
      notes: description || 'Tests passed but with warnings',
      timestamp: new Date(timestamp + duration),
    });
  } else if (result === 'ABORTED') {
    transitionHistory.push({
      fromState: 'DEVELOPMENT',
      toState: 'REJECTED',
      triggeredBy: 'jenkins',
      reason: 'Build was aborted',
      notes: description || 'Manual abort or timeout',
      timestamp: new Date(timestamp + duration),
    });
  }

  return {
    name: `${jobName} Build #${number}`,
    version: `${jobName}-${number}`,
    description: description || `Jenkins build #${number} of ${jobName}`,
    currentState,
    transitionHistory,
    tags: [
      'jenkins-build',
      result?.toLowerCase() || 'unknown',
      `job-${jobName.toLowerCase()}`,
    ],
    metadata: {
      jenkinsJobName: jobName,
      buildNumber: number,
      buildUrl: url,
      result,
      duration,
      artifactCount: artifacts?.length || 0,
      changeCount: changeSet?.items?.length || 0,
      hasChanges: (changeSet?.items?.length || 0) > 0,
    },
    createdBy: 'jenkins-connector',
    lastModifiedBy: 'jenkins-connector',
  };
}

/**
 * Import builds from Jenkins job
 * @param {string} jobName - Jenkins job name
 * @param {number} limit - Maximum builds to import
 * @returns {Promise<Object>} Import result
 */
async function importBuilds(jobName, limit = 50) {
  try {
    logger.info(`[JenkinsConnector] Importing builds from job: ${jobName}`);

    const builds = await fetchJobBuilds(jobName, limit);

    if (!builds || builds.length === 0) {
      return { success: false, error: 'No builds found', imported: 0 };
    }

    // Transform builds to releases
    const transformedReleases = builds
      .slice(0, limit)
      .map(build => transformBuild(build, jobName));

    logger.info(`[JenkinsConnector] Transformed ${transformedReleases.length} builds`);

    return {
      success: true,
      releases: transformedReleases,
      imported: transformedReleases.length,
      jobName,
    };
  } catch (err) {
    logger.error('[JenkinsConnector] Import failed:', err.message);
    return { success: false, error: err.message, imported: 0 };
  }
}

/**
 * Get Jenkins jobs list
 * @param {number} limit - Maximum jobs to fetch
 * @returns {Promise<Object>} Jobs list
 */
async function getJobs(limit = 50) {
  try {
    const auth = JENKINS_USERNAME && JENKINS_PASSWORD 
      ? { username: JENKINS_USERNAME, password: JENKINS_PASSWORD }
      : undefined;

    const response = await axios.get(`${JENKINS_URL}/api/json?tree=jobs[name,url,lastBuild[number,result,timestamp]]&limit=${limit}`, {
      auth,
      timeout: 10000,
    });

    return {
      success: true,
      jobs: response.data.jobs || [],
      count: response.data.jobs?.length || 0,
    };
  } catch (err) {
    logger.error('[JenkinsConnector] Failed to fetch jobs:', err.message);
    return { success: false, error: err.message, count: 0 };
  }
}

/**
 * Get Jenkins queue status
 * @returns {Promise<Object>} Queue info
 */
async function getQueue() {
  try {
    const auth = JENKINS_USERNAME && JENKINS_PASSWORD 
      ? { username: JENKINS_USERNAME, password: JENKINS_PASSWORD }
      : undefined;

    const response = await axios.get(`${JENKINS_URL}/queue/api/json`, {
      auth,
      timeout: 10000,
    });

    return {
      success: true,
      queueItems: response.data.items || [],
      count: response.data.items?.length || 0,
    };
  } catch (err) {
    logger.error('[JenkinsConnector] Failed to fetch queue:', err.message);
    return { success: false, error: err.message, count: 0 };
  }
}

/**
 * Get build details
 * @param {string} jobName - Job name
 * @param {number} buildNumber - Build number
 * @returns {Promise<Object>} Build details
 */
async function getBuildDetails(jobName, buildNumber) {
  try {
    const auth = JENKINS_USERNAME && JENKINS_PASSWORD 
      ? { username: JENKINS_USERNAME, password: JENKINS_PASSWORD }
      : undefined;

    const response = await axios.get(
      `${JENKINS_URL}/job/${jobName}/${buildNumber}/api/json`,
      { auth, timeout: 10000 }
    );

    return {
      success: true,
      build: response.data,
    };
  } catch (err) {
    logger.error(`[JenkinsConnector] Failed to fetch build details:`, err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Get build log
 * @param {string} jobName - Job name
 * @param {number} buildNumber - Build number
 * @returns {Promise<string>} Build log
 */
async function getBuildLog(jobName, buildNumber) {
  try {
    const auth = JENKINS_USERNAME && JENKINS_PASSWORD 
      ? { username: JENKINS_USERNAME, password: JENKINS_PASSWORD }
      : undefined;

    const response = await axios.get(
      `${JENKINS_URL}/job/${jobName}/${buildNumber}/consoleText`,
      { auth, timeout: 10000 }
    );

    return {
      success: true,
      log: response.data,
    };
  } catch (err) {
    logger.error(`[JenkinsConnector] Failed to fetch build log:`, err.message);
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
    jenkinsUrl: JENKINS_URL,
    hasAuth: !!JENKINS_USERNAME,
    timestamp: new Date().toISOString(),
  };
}

module.exports = {
  validateConnection,
  fetchJobBuilds,
  importBuilds,
  getJobs,
  getQueue,
  getBuildDetails,
  getBuildLog,
  getStatus,
  transformBuild,
};
