'use strict';

const mongoose = require('mongoose');
const { PIPELINE_STAGES, STAGE_STATUS } = require('../utils/constants');

const stageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      enum: PIPELINE_STAGES,
    },
    status: {
      type: String,
      enum: Object.values(STAGE_STATUS),
      default: STAGE_STATUS.PENDING,
    },
    startedAt: { type: Date },
    completedAt: { type: Date },
    duration: { type: Number, default: 0 }, // seconds
    logs: [{ type: String }],
    exitCode: { type: Number },
    artifacts: [{ type: String }], // artifact paths or URLs
    error: { type: String },
  },
  { _id: true }
);

// Virtual: computed duration
stageSchema.virtual('durationMs').get(function () {
  if (this.startedAt && this.completedAt) {
    return this.completedAt - this.startedAt;
  }
  return null;
});

const pipelineExecutionSchema = new mongoose.Schema(
  {
    executionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    releaseId: {
      type: String,
      required: true,
    },
    releaseRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Release',
    },
    branch: { type: String, default: 'main' },
    commitSha: { type: String, trim: true },
    commitMessage: { type: String, trim: true },
    triggeredBy: { type: String, default: 'system' },
    triggerType: {
      type: String,
      enum: ['manual', 'push', 'schedule', 'api'],
      default: 'manual',
    },
    status: {
      type: String,
      enum: Object.values(STAGE_STATUS),
      default: STAGE_STATUS.PENDING,
      index: true,
    },
    stages: [stageSchema],
    startedAt: { type: Date },
    completedAt: { type: Date },
    totalDuration: { type: Number, default: 0 }, // seconds
    dockerImageTag: { type: String },
    scanResults: {
      vulnerabilities: { type: Number, default: 0 },
      critical: { type: Number, default: 0 },
      high: { type: Number, default: 0 },
      medium: { type: Number, default: 0 },
      low: { type: Number, default: 0 },
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

pipelineExecutionSchema.virtual('currentStage').get(function () {
  return this.stages.find((s) => s.status === STAGE_STATUS.RUNNING) || null;
});

pipelineExecutionSchema.virtual('failedStages').get(function () {
  return this.stages.filter((s) => s.status === STAGE_STATUS.FAILED);
});

pipelineExecutionSchema.index({ status: 1, createdAt: -1 });
pipelineExecutionSchema.index({ releaseId: 1 });

const PipelineExecution = mongoose.model('PipelineExecution', pipelineExecutionSchema);
module.exports = PipelineExecution;
