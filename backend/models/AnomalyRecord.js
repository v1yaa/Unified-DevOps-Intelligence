'use strict';

const mongoose = require('mongoose');
const { ANOMALY_SEVERITY, ENVIRONMENTS } = require('../utils/constants');

const anomalyRecordSchema = new mongoose.Schema(
  {
    anomalyId: {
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
    metric: {
      type: String,
      required: true,
      enum: ['cpu_usage', 'memory_usage', 'response_time', 'error_rate', 'availability', 'request_count', 'custom'],
      index: true,
    },
    value: {
      type: Number,
      required: true,
    },
    expectedValue: { type: Number },  // mean at time of detection
    deviation: { type: Number },       // value - expectedValue
    zScore: {
      type: Number,
      required: true,
    },
    severity: {
      type: String,
      enum: Object.values(ANOMALY_SEVERITY),
      required: true,
      index: true,
    },
    detectionMethod: {
      type: String,
      enum: ['z-score', 'iqr', 'isolation-forest', 'manual'],
      default: 'z-score',
    },
    detectedAt: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    resolvedAt: { type: Date },
    isResolved: { type: Boolean, default: false, index: true },
    resolution: { type: String },
    metricSnapshot: {
      type: Map,
      of: Number,
      default: {},
    },
    relatedAnomalyIds: [{ type: String }],
    alertSent: { type: Boolean, default: false },
    notes: { type: String, maxlength: 1024 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

anomalyRecordSchema.virtual('durationMinutes').get(function () {
  if (this.resolvedAt && this.detectedAt) {
    return Math.round((this.resolvedAt - this.detectedAt) / 60000);
  }
  return null;
});

anomalyRecordSchema.index({ severity: 1, isResolved: 1, detectedAt: -1 });
anomalyRecordSchema.index({ metric: 1, detectedAt: -1 });

const AnomalyRecord = mongoose.model('AnomalyRecord', anomalyRecordSchema);
module.exports = AnomalyRecord;
