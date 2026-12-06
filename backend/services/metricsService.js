'use strict';

const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const PerformanceMetric = require('../models/PerformanceMetric');

let intervalId = null;

/**
 * Generate a pseudo random number with approximate normal distribution
 */
function randomGaussian(mean, stdDev) {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return mean + z * stdDev;
}

/**
 * Generate a single realistic metric data point
 */
function generateSampleMetric(source = 'system-monitor', environment = 'production') {
  const isSpike = Math.random() < 0.05;

  let cpuUsage = isSpike
    ? 85 + Math.random() * 12
    : Math.max(10, Math.min(95, randomGaussian(45, 12)));

  let memoryUsage = isSpike
    ? 88 + Math.random() * 10
    : Math.max(20, Math.min(95, randomGaussian(55, 8)));

  let responseTimeVal = isSpike
    ? 1500 + Math.random() * 2500
    : Math.max(50, Math.min(800, randomGaussian(190, 60)));

  let errorRate = isSpike
    ? 5 + Math.random() * 10
    : Math.max(0, Math.random() * 1.5);

  let availability = isSpike
    ? 94 + Math.random() * 4
    : 99.4 + Math.random() * 0.59;

  return {
    metricId: uuidv4(),
    source,
    environment,
    timestamp: new Date(),
    cpu: {
      usage: parseFloat(cpuUsage.toFixed(2)),
      cores: 8,
      loadAvg1m: parseFloat((cpuUsage / 20).toFixed(2)),
      loadAvg5m: parseFloat((cpuUsage / 25).toFixed(2)),
      loadAvg15m: parseFloat((cpuUsage / 30).toFixed(2)),
    },
    memory: {
      usage: parseFloat(memoryUsage.toFixed(2)),
      usedMB: Math.round(memoryUsage * 163.84),
      totalMB: 16384,
      freeMB: Math.round((100 - memoryUsage) * 163.84),
      heapUsedMB: Math.round(memoryUsage * 40.96),
      heapTotalMB: 4096,
    },
    responseTime: {
      avg: parseFloat(responseTimeVal.toFixed(2)),
      p50: parseFloat((responseTimeVal * 0.9).toFixed(2)),
      p95: parseFloat((responseTimeVal * 1.4).toFixed(2)),
      p99: parseFloat((responseTimeVal * 1.8).toFixed(2)),
      max: parseFloat((responseTimeVal * 2.2).toFixed(2)),
    },
    errorRate: parseFloat(errorRate.toFixed(2)),
    availability: parseFloat(availability.toFixed(3)),
    requestCount: Math.floor(150 + Math.random() * 750),
    requestsPerSecond: parseFloat((25 + Math.random() * 100).toFixed(1)),
    disk: {
      usagePercent: 62.4,
      readBytesPerSec: 1048576,
      writeBytesPerSec: 2097152,
    },
    network: {
      bytesInPerSec: 5242880,
      bytesOutPerSec: 8388608,
    },
  };
}

/**
 * Start background metric generation service
 * @param {number} intervalMs - defaults to 30000ms (30 seconds)
 */
function startMetricsService(intervalMs = 30000) {
  if (intervalId) return;

  intervalId = setInterval(async () => {
    try {
      if (mongoose.connection.readyState !== 1) {
        return; // Skip if Mongo not connected
      }

      const sample = generateSampleMetric('background-collector', 'production');
      await PerformanceMetric.create(sample);
    } catch (err) {
      console.warn('Background metrics collection tick failed:', err.message);
    }
  }, intervalMs);

  console.log(`⏱️ Metrics background service active (every ${intervalMs / 1000}s)`);
}

function stopMetricsService() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

module.exports = {
  startMetricsService,
  stopMetricsService,
  generateSampleMetric,
  randomGaussian,
};
