'use strict';

const mongoose = require('mongoose');
const { ENVIRONMENTS } = require('../utils/constants');

const healthCheckSchema = new mongoose.Schema(
  {
    endpoint: { type: String, required: true },
    statusCode: { type: Number },
    responseTime: { type: Number }, // ms
    isHealthy: { type: Boolean, default: false },
    checkedAt: { type: Date, default: Date.now },
    message: { type: String },
  },
  { _id: false }
);

const deploymentHistorySchema = new mongoose.Schema(
  {
    deploymentId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    releaseId: {
      type: String,
      required: true,
      index: true,
    },
    releaseRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Release',
    },
    pipelineExecutionId: {
      type: String,
      index: true,
    },
    environment: {
      type: String,
      enum: Object.values(ENVIRONMENTS),
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'IN_PROGRESS', 'SUCCESS', 'FAILED', 'ROLLED_BACK'],
      default: 'PENDING',
      index: true,
    },
    imageTag: {
      type: String,
      required: true,
      trim: true,
    },
    imageDigest: { type: String },
    namespace: { type: String, default: 'default' },
    replicas: { type: Number, default: 1, min: 1 },
    deployedBy: { type: String, default: 'system' },
    deployedAt: { type: Date },
    completedAt: { type: Date },
    duration: { type: Number, default: 0 }, // seconds
    healthCheck: healthCheckSchema,
    rollbackReason: { type: String },
    previousImageTag: { type: String },
    configSnapshot: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
    notes: { type: String, maxlength: 2048 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

deploymentHistorySchema.virtual('isSuccessful').get(function () {
  return this.status === 'SUCCESS';
});

deploymentHistorySchema.index({ environment: 1, status: 1, createdAt: -1 });
deploymentHistorySchema.index({ releaseId: 1, environment: 1 });

const DeploymentHistory = mongoose.model('DeploymentHistory', deploymentHistorySchema);
module.exports = DeploymentHistory;
