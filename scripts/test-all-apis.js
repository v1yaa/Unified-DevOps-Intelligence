#!/usr/bin/env node

/**
 * Comprehensive API Test Suite
 * Tests all backend endpoints to verify data flow and API health
 */

const http = require('http');

const BASE_URL = 'http://localhost:5001/api';
const ANALYTICS_URL = 'http://localhost:8000';

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(msg, color = 'reset') {
  console.log(`${colors[color]}${msg}${colors.reset}`);
}

function makeRequest(url, method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname + urlObj.search,
      method,
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 5000,
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function testEndpoint(name, url, method = 'GET', data = null, expectedStatus = 200) {
  try {
    const response = await makeRequest(url, method, data);
    const success = response.status === expectedStatus || response.status < 400;
    const icon = success ? '✓' : '✗';
    const statusColor = success ? 'green' : 'red';

    log(`  ${icon} ${name}`, statusColor);
    log(`    Status: ${response.status}`, statusColor);

    if (Array.isArray(response.data?.data)) {
      log(`    Records: ${response.data.data.length}`, 'cyan');
    } else if (typeof response.data?.data === 'object') {
      log(`    Data: ${JSON.stringify(response.data.data).substring(0, 60)}...`, 'cyan');
    }

    return success;
  } catch (err) {
    log(`  ✗ ${name}`, 'red');
    log(`    Error: ${err.message}`, 'red');
    return false;
  }
}

async function runTests() {
  log('\n========================================', 'blue');
  log('  Unified DevOps Intelligence API Tests', 'blue');
  log('========================================\n', 'blue');

  let passed = 0;
  let failed = 0;

  // Health Check
  log('1. HEALTH & METRICS', 'cyan');
  if (await testEndpoint('GET /health', `${BASE_URL.replace('/api', '')}/health`)) passed++;
  else failed++;
  if (await testEndpoint('GET /metrics', `${BASE_URL.replace('/api', '')}/metrics`)) passed++;
  else failed++;

  // Releases
  log('\n2. RELEASE MANAGEMENT', 'cyan');
  if (await testEndpoint('GET /releases', `${BASE_URL}/releases`)) passed++;
  else failed++;
  if (await testEndpoint('POST /releases', `${BASE_URL}/releases`, 'POST', {
    name: 'Test Release',
    version: 'v9.9.9-test',
    description: 'API Test Release',
    tags: ['test'],
  }, 201)) passed++;
  else failed++;

  // Pipeline
  log('\n3. PIPELINE ORCHESTRATION', 'cyan');
  if (await testEndpoint('GET /pipeline', `${BASE_URL}/pipeline`)) passed++;
  else failed++;
  if (await testEndpoint('GET /pipeline/stats', `${BASE_URL}/pipeline/stats`)) passed++;
  else failed++;

  // Deployments
  log('\n4. DEPLOYMENT MANAGEMENT', 'cyan');
  if (await testEndpoint('GET /deployments', `${BASE_URL}/deployments`)) passed++;
  else failed++;
  if (await testEndpoint('GET /deployments/health', `${BASE_URL}/deployments/health`)) passed++;
  else failed++;

  // Integrity
  log('\n5. INTEGRITY VERIFICATION', 'cyan');
  if (await testEndpoint('GET /integrity', `${BASE_URL}/integrity`)) passed++;
  else failed++;

  // Decisions (WSM)
  log('\n6. DECISION INTELLIGENCE', 'cyan');
  if (await testEndpoint('GET /decisions', `${BASE_URL}/decisions`)) passed++;
  else failed++;

  // Metrics
  log('\n7. PERFORMANCE METRICS', 'cyan');
  if (await testEndpoint('GET /metrics', `${BASE_URL}/metrics`)) passed++;
  else failed++;

  // Analytics
  log('\n8. ANALYTICS ENGINE (Python)', 'cyan');
  if (await testEndpoint('GET Analytics /health', `${ANALYTICS_URL}/health`)) passed++;
  else failed++;
  if (await testEndpoint('POST Analytics /analytics/process', `${ANALYTICS_URL}/api/analytics/process`, 'POST', {})) passed++;
  else failed++;
  if (await testEndpoint('GET Analytics /analytics/anomalies', `${ANALYTICS_URL}/api/analytics/anomalies`)) passed++;
  else failed++;

  // Summary
  log('\n========================================', 'blue');
  log(`  Results: ${passed} passed, ${failed} failed`, failed === 0 ? 'green' : 'red');
  log('========================================\n', 'blue');

  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((err) => {
  log(`Fatal error: ${err.message}`, 'red');
  process.exit(1);
});
