'use strict';

const mongoose = require('mongoose');
const { WSM_CRITERIA_WEIGHTS } = require('../utils/constants');

const wsmScoreSchema = new mongoose.Schema(
  {
    criterion: {
      type: String,
      required: true,
      enum: Object.keys(WSM_CRITERIA_WEIGHTS),
    },
    rawScore: { type: Number, required: true },
    normalizedScore: { type: Number, required: true },
    weight: { type: Number, required: true },
    weightedScore: { type: Number, required: true },
  },
  { _id: false }
);

const optionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String },
    wsmScores: [wsmScoreSchema],
    totalWeightedScore: { type: Number },
    rank: { type: Number },
  },
  { _id: false }
);

const optimizationRecommendationSchema = new mongoose.Schema(
  {
    recommendationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 256,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
    context: {
      type: String,
      enum: ['infrastructure', 'deployment', 'pipeline', 'resource', 'cost', 'general'],
      default: 'infrastructure',
      index: true,
    },
    options: [optionSchema],
    recommendedOption: {
      type: String, // name of the winning option
      required: true,
    },
    weights: {
      type: Map,
      of: Number,
      default: {},
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 1.0,
    },
    requestedBy: { type: String, default: 'system' },
    releaseId: { type: String, index: true },
    appliedAt: { type: Date },
    isApplied: { type: Boolean, default: false },
    notes: { type: String, maxlength: 1024 },
    tags: [{ type: String, trim: true }],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

optimizationRecommendationSchema.index({ context: 1, createdAt: -1 });
optimizationRecommendationSchema.index({ isApplied: 1 });

const OptimizationRecommendation = mongoose.model('OptimizationRecommendation', optimizationRecommendationSchema);
module.exports = OptimizationRecommendation;
