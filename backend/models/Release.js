'use strict';

const mongoose = require('mongoose');
const { FSM_STATES } = require('../utils/constants');

const transitionHistorySchema = new mongoose.Schema({
  fromState: { type: String, default: '' },
  toState: { type: String, required: true },
  state: { type: String }, // alias for toState
  triggeredBy: { type: String, default: 'system' },
  reason: { type: String, default: '' },
  notes: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now },
});

// Ensure state and notes mirror toState and reason
transitionHistorySchema.pre('save', function (next) {
  if (!this.state && this.toState) this.state = this.toState;
  if (!this.toState && this.state) this.toState = this.state;
  if (!this.notes && this.reason) this.notes = this.reason;
  if (!this.reason && this.notes) this.reason = this.notes;
  next();
});

const releaseSchema = new mongoose.Schema(
  {
    releaseId: {
      type: String,
      required: true,
      unique: true,
    },
    name: {
      type: String,
      required: [true, 'Release name is required'],
      trim: true,
      maxlength: [128, 'Release name must be at most 128 characters'],
    },
    version: {
      type: String,
      required: [true, 'Version is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1024, 'Description must be at most 1024 characters'],
    },
    currentState: {
      type: String,
      enum: Object.values(FSM_STATES),
      default: FSM_STATES.DEVELOPMENT,
      required: true,
      index: true,
    },
    transitionHistory: [transitionHistorySchema],
    pipelineExecutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PipelineExecution',
    },
    deploymentHistoryIds: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DeploymentHistory',
    }],
    integrityVerificationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'IntegrityVerification',
    },
    tags: [{ type: String, trim: true }],
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
    createdBy: { type: String, default: 'system' },
    lastModifiedBy: { type: String, default: 'system' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual: stateHistory alias for transitionHistory
releaseSchema.virtual('stateHistory').get(function () {
  return this.transitionHistory;
});

// Virtual: is this release in a terminal state?
releaseSchema.virtual('isTerminal').get(function () {
  return this.currentState === FSM_STATES.REJECTED;
});

// Virtual: is this release live in production?
releaseSchema.virtual('isProduction').get(function () {
  return this.currentState === FSM_STATES.PRODUCTION;
});

// Method: add transition record
releaseSchema.methods.addTransition = function (fromState, toState, triggeredBy, reason) {
  this.transitionHistory.push({
    fromState,
    toState,
    state: toState,
    triggeredBy,
    reason,
    notes: reason,
    timestamp: new Date(),
  });
  this.currentState = toState;
};

// Index for common queries
releaseSchema.index({ currentState: 1, createdAt: -1 });
releaseSchema.index({ version: 1 });

const Release = mongoose.model('Release', releaseSchema);
module.exports = Release;
