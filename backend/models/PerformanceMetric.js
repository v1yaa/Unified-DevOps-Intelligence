'use strict';

const mongoose = require('mongoose');
const { ENVIRONMENTS } = require('../utils/constants');

const performanceMetricSchema = new mongoose.Schema(
  {
    metricId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    source: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    environment: {
      type: String,
      enum: Object.values(ENVIRONMENTS),
      default: 'production',
      index: true,
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
    },
    // CPU metrics
    cpu: {
      usage: { type: Number, min: 0, max: 100 },      // percentage
      cores: { type: Number },
      loadAvg1m: { type: Number },
      loadAvg5m: { type: Number },
      loadAvg15m: { type: Number },
    },
    // Memory metrics
    memory: {
      usage: { type: Number, min: 0, max: 100 },      // percentage
      usedMB: { type: Number },
      totalMB: { type: Number },
      freeMB: { type: Number },
      heapUsedMB: { type: Number },
      heapTotalMB: { type: Number },
    },
    // HTTP performance
    responseTime: {
      p50: { type: Number },   // ms
      p95: { type: Number },
      p99: { type: Number },
      avg: { type: Number },
      max: { type: Number },
    },
    // Error metrics
    errorRate: {
      type: Number,
      min: 0,
      max: 100,
    },
    // Availability / uptime
    availability: {
      type: Number,
      min: 0,
      max: 100,
    },
    // Throughput
    requestCount: { type: Number, default: 0 },
    requestsPerSecond: { type: Number },
    // Disk
    disk: {
      usagePercent: { type: Number, min: 0, max: 100 },
      readBytesPerSec: { type: Number },
      writeBytesPerSec: { type: Number },
    },
    // Network
    network: {
      bytesInPerSec: { type: Number },
      bytesOutPerSec: { type: Number },
    },
    tags: { type: Map, of: String, default: {} },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual aliases for flat field access
performanceMetricSchema.virtual('cpuUsage').get(function () {
  return this.cpu?.usage !== undefined ? this.cpu.usage : undefined;
});

performanceMetricSchema.virtual('memoryUsage').get(function () {
  return this.memory?.usage !== undefined ? this.memory.usage : undefined;
});

performanceMetricSchema.virtual('responseTimeAvg').get(function () {
  return this.responseTime?.avg !== undefined ? this.responseTime.avg : undefined;
});

// TTL index — keep metrics for 90 days
performanceMetricSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7776000 });
performanceMetricSchema.index({ source: 1, environment: 1, timestamp: -1 });

const PerformanceMetric = mongoose.model('PerformanceMetric', performanceMetricSchema);
module.exports = PerformanceMetric;
