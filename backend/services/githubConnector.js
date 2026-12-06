'use strict';

/**
 * GitHub Connector Service
 * Imports releases from GitHub and syncs to MongoDB Release collection
 * 
 * Requires: GITHUB_TOKEN environment variable
 * Usage: Fetch releases from any GitHub repository
 */

const axios = require('axios');
const logger = require('../middleware/logger');

const GITHUB_API_BASE = 'https://api.github.com';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

/**
 * Query GitHub API for releases
 * @param {string} owner - Repository owner/org
 * @param {string} repo - Repository name
 * @param {number} page - Pagination page
 * @param {number} perPage - Results per page
 * @returns {Promise<Array>} Array of release objects
 */
async function fetchGitHubReleases(owner, repo, page = 1, perPage = 30) {
  try {
    const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}/releases`;
    
    const headers = {
      Accept: 'application/vnd.github.v3+json',
    };

    if (GITHUB_TOKEN) {
      headers.Authorization = `token ${GITHUB_TOKEN}`;
    }

    const response = await axios.get(url, {
      params: { page, per_page: perPage },
      headers,
      timeout: 10000,
    });

    return response.data || [];
  } catch (err) {
    logger.error(`GitHub API error fetching releases from ${owner}/${repo}:`, err.message);
    return [];
  }
}

/**
 * Transform GitHub release to Release model format
 * @param {Object} githubRelease - GitHub release object
 * @returns {Object} Transformed release
 */
function transformGitHubRelease(githubRelease) {
  const { id, tag_name, name, body, published_at, created_at, draft, prerelease, author } = githubRelease;

  // Determine state based on release metadata
  let currentState = 'PRODUCTION';
  if (draft) {
    currentState = 'DEVELOPMENT';
  } else if (prerelease) {
    currentState = 'STAGING';
  }

  // Parse semantic versioning from tag
  let version = tag_name || `v1.0.0-${id}`;
  if (version.startsWith('v')) {
    version = version.substring(1);
  }

  // Create transition history
  const transitionHistory = [
    {
      fromState: '',
      toState: 'DEVELOPMENT',
      triggeredBy: 'github',
      reason: 'Release created on GitHub',
      notes: `Created by ${author?.login || 'unknown'}`,
      timestamp: new Date(created_at),
    },
  ];

  if (currentState === 'STAGING') {
    transitionHistory.push({
      fromState: 'DEVELOPMENT',
      toState: 'STAGING',
      triggeredBy: 'github',
      reason: 'Marked as pre-release',
      notes: 'Pre-release version',
      timestamp: new Date(published_at || created_at),
    });
  } else if (currentState === 'PRODUCTION' && published_at) {
    transitionHistory.push({
      fromState: 'DEVELOPMENT',
      toState: 'QA',
      triggeredBy: 'github',
      reason: 'Development complete',
      notes: 'Ready for testing',
      timestamp: new Date(created_at),
    });

    transitionHistory.push({
      fromState: 'QA',
      toState: 'STAGING',
      triggeredBy: 'github',
      reason: 'QA approved',
      notes: 'Ready for staging',
      timestamp: new Date(published_at),
    });

    transitionHistory.push({
      fromState: 'STAGING',
      toState: 'PRODUCTION',
      triggeredBy: 'github',
      reason: 'Published as stable release',
      notes: 'Available to all users',
      timestamp: new Date(published_at),
    });
  }

  return {
    name: name || tag_name,
    version,
    description: body || `Release ${version}`,
    currentState,
    transitionHistory,
    tags: [
      'github-imported',
      draft ? 'draft' : 'published',
      prerelease ? 'prerelease' : 'stable',
    ],
    metadata: {
      gitHubId: id,
      gitHubUrl: githubRelease.html_url,
      author: author?.login || 'unknown',
      assetCount: githubRelease.assets?.length || 0,
      downloadUrl: githubRelease.tarball_url,
    },
    createdBy: 'github-connector',
    lastModifiedBy: 'github-connector',
  };
}

/**
 * Import releases from GitHub repository
 * @param {string} owner - Repository owner/org
 * @param {string} repo - Repository name
 * @param {number} limit - Maximum releases to import
 * @returns {Promise<Object>} Import result
 */
async function importGitHubReleases(owner, repo, limit = 50) {
  try {
    logger.info(`[GitHubConnector] Importing releases from ${owner}/${repo} (limit: ${limit})`);

    // Fetch all releases (with pagination)
    const allReleases = [];
    let page = 1;
    let hasMore = true;

    while (hasMore && allReleases.length < limit) {
      const perPage = Math.min(30, limit - allReleases.length);
      const releases = await fetchGitHubReleases(owner, repo, page, perPage);

      if (!releases || releases.length === 0) {
        hasMore = false;
      } else {
        allReleases.push(...releases);
        page += 1;
      }
    }

    logger.info(`[GitHubConnector] Fetched ${allReleases.length} releases from GitHub`);

    if (allReleases.length === 0) {
      return { success: false, error: 'No releases found on GitHub', imported: 0 };
    }

    // Transform releases
    const transformedReleases = allReleases
      .slice(0, limit)
      .map(release => transformGitHubRelease(release));

    logger.info(`[GitHubConnector] Transformed ${transformedReleases.length} releases`);

    return {
      success: true,
      releases: transformedReleases,
      imported: transformedReleases.length,
      repository: `${owner}/${repo}`,
    };
  } catch (err) {
    logger.error(`[GitHubConnector] Import failed:`, err.message);
    return { success: false, error: err.message, imported: 0 };
  }
}

/**
 * Get GitHub repository info
 * @param {string} owner - Repository owner/org
 * @param {string} repo - Repository name
 * @returns {Promise<Object>} Repository info
 */
async function getRepositoryInfo(owner, repo) {
  try {
    const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}`;
    
    const headers = {
      Accept: 'application/vnd.github.v3+json',
    };

    if (GITHUB_TOKEN) {
      headers.Authorization = `token ${GITHUB_TOKEN}`;
    }

    const response = await axios.get(url, {
      headers,
      timeout: 10000,
    });

    return {
      success: true,
      name: response.data.name,
      fullName: response.data.full_name,
      description: response.data.description,
      url: response.data.html_url,
      stars: response.data.stargazers_count,
      releaseCount: response.data.releases_url ? 'unknown' : 0,
    };
  } catch (err) {
    logger.error(`GitHub API error fetching repo info for ${owner}/${repo}:`, err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Validate GitHub credentials
 * @returns {Promise<boolean>} True if token is valid
 */
async function validateGitHubToken() {
  if (!GITHUB_TOKEN) {
    logger.warn('[GitHubConnector] No GITHUB_TOKEN provided - using public API (limited rate)');
    return true;
  }

  try {
    const response = await axios.get(`${GITHUB_API_BASE}/user`, {
      headers: {
        Authorization: `token ${GITHUB_TOKEN}`,
      },
      timeout: 5000,
    });

    logger.info(`[GitHubConnector] GitHub token valid for user: ${response.data.login}`);
    return true;
  } catch (err) {
    logger.error('[GitHubConnector] Invalid GitHub token:', err.message);
    return false;
  }
}

module.exports = {
  fetchGitHubReleases,
  importGitHubReleases,
  transformGitHubRelease,
  getRepositoryInfo,
  validateGitHubToken,
};
