'use strict';

const { v4: uuidv4 } = require('uuid');
const OptimizationRecommendation = require('../models/OptimizationRecommendation');
const { sendSuccess, sendError, runWSM, parsePagination, buildPaginationMeta } = require('../utils/helpers');
const { WSM_CRITERIA_WEIGHTS, WSM_DEPLOYMENT_WEIGHTS, HTTP_STATUS } = require('../utils/constants');

// In-memory criteria weights for experimentation
let currentCriteriaWeights = { ...WSM_CRITERIA_WEIGHTS };
let currentDeploymentWeights = { ...WSM_DEPLOYMENT_WEIGHTS };

/**
 * Min-Max normalization helper.
 * If lowerIsBetter is true: 1 - ((val - min) / (max - min))
 */
function normalizeMinMax(value, min, max, lowerIsBetter = false) {
  if (max === min) {
    return 1.0;
  }
  const norm = (value - min) / (max - min);
  const bounded = Math.max(0, Math.min(1, norm));
  return lowerIsBetter ? 1.0 - bounded : bounded;
}

/**
 * POST /api/decisions/calculate & POST /api/decisions/evaluate
 * Implement Weighted Sum Model (WSM) evaluation.
 */
const calculateDecision = async (req, res, next) => {
  try {
    const { title, description, context, options, weights, requestedBy, releaseId, notes, tags } = req.body;

    if (!options || !Array.isArray(options) || options.length < 2) {
      return sendError(res, 'At least 2 options are required for WSM calculation', HTTP_STATUS.BAD_REQUEST);
    }

    // Check if options use deployment criteria (cpuUtilization, memoryUtilization, etc.)
    const sampleOption = options[0];
    const isDeploymentMetrics =
      sampleOption.cpuUtilization !== undefined ||
      sampleOption.metrics?.cpuUtilization !== undefined ||
      sampleOption.responseTime !== undefined ||
      sampleOption.metrics?.responseTime !== undefined;

    if (isDeploymentMetrics) {
      const activeWeights = { ...currentDeploymentWeights, ...(weights || {}) };
      const lowerIsBetterKeys = ['cpuUtilization', 'memoryUtilization', 'responseTime', 'errorRate'];

      // Extract raw metric values for each criterion across all options
      const criteriaKeys = Object.keys(activeWeights);
      const bounds = {};

      for (const key of criteriaKeys) {
        const values = options.map((opt) => {
          const val = opt.metrics?.[key] !== undefined ? opt.metrics[key] : opt[key];
          return typeof val === 'number' && !isNaN(val) ? val : 0;
        });
        bounds[key] = {
          min: Math.min(...values),
          max: Math.max(...values),
        };
      }

      // Compute normalized scores and weighted sum for each option
      const scoredOptions = options.map((opt) => {
        const breakdown = {};
        let totalScore = 0;

        for (const key of criteriaKeys) {
          const rawVal = opt.metrics?.[key] !== undefined ? opt.metrics[key] : (opt[key] || 0);
          const weight = activeWeights[key] || 0;
          const isLower = lowerIsBetterKeys.includes(key);
          const normalized = normalizeMinMax(rawVal, bounds[key].min, bounds[key].max, isLower);
          const weighted = normalized * weight;

          breakdown[key] = {
            raw: rawVal,
            normalized: parseFloat(normalized.toFixed(4)),
            weight,
            weightedScore: parseFloat(weighted.toFixed(4)),
            lowerIsBetter: isLower,
          };
          totalScore += weighted;
        }

        return {
          name: opt.name || opt.id || 'Option',
          description: opt.description || '',
          metrics: opt.metrics || { ...opt },
          breakdown,
          totalScore: parseFloat(totalScore.toFixed(4)),
          score: parseFloat((totalScore * 100).toFixed(2)), // 0-100 scale for UI
        };
      });

      scoredOptions.sort((a, b) => b.totalScore - a.totalScore);
      scoredOptions.forEach((opt, idx) => {
        opt.rank = idx + 1;
      });

      const winner = scoredOptions[0];
      const explanation = `${winner.name} ranked #1 with a total WSM score of ${winner.score}/100. It demonstrated optimal balance across resource utilization, latency, and reliability.`;

      // Save recommendation to MongoDB
      const recommendation = new OptimizationRecommendation({
        recommendationId: uuidv4(),
        title: title || `Deployment Decision: ${winner.name}`,
        description: description || explanation,
        context: context || 'deployment-selection',
        options: scoredOptions.map((opt) => ({
          name: opt.name,
          description: opt.description,
          wsmScores: Object.entries(opt.breakdown).map(([criterion, data]) => ({
            criterion,
            rawScore: data.raw,
            normalizedScore: data.normalized,
            weight: data.weight,
            weightedScore: data.weightedScore,
          })),
          totalWeightedScore: opt.totalScore,
          rank: opt.rank,
        })),
        recommendedOption: winner.name,
        weights: activeWeights,
        confidence: 0.95,
        requestedBy: requestedBy || 'api',
        releaseId,
        notes,
        tags,
      });

      await recommendation.save();

      return sendSuccess(
        res,
        {
          recommendationId: recommendation.recommendationId,
          recommendedOption: winner.name,
          winner,
          options: scoredOptions,
          weights: activeWeights,
          explanation,
        },
        'WSM evaluation calculated successfully',
        HTTP_STATUS.CREATED
      );
    }

    // Default 5-criteria mode (performance, cost, reliability, security, scalability)
    const effectiveWeights = { ...currentCriteriaWeights, ...(weights || {}) };
    const { ranked, winner } = runWSM(options, effectiveWeights);

    const detailedOptions = ranked.map((opt, idx) => {
      const wsmScores = Object.entries(effectiveWeights).map(([criterion, weight]) => {
        const rawScore = opt.scores ? (opt.scores[criterion] || 0) : (opt[criterion] || 0);
        return {
          criterion,
          rawScore,
          normalizedScore: rawScore,
          weight,
          weightedScore: parseFloat((rawScore * weight).toFixed(4)),
        };
      });
      return {
        name: opt.name,
        description: opt.description,
        wsmScores,
        totalWeightedScore: opt.weightedSum,
        score: parseFloat((opt.weightedSum * 10).toFixed(2)),
        rank: idx + 1,
      };
    });

    const recommendation = new OptimizationRecommendation({
      recommendationId: uuidv4(),
      title: title || `WSM Evaluation: ${winner.name}`,
      description: description || `Recommended ${winner.name}`,
      context: context || 'infrastructure',
      options: detailedOptions,
      recommendedOption: winner.name,
      weights: effectiveWeights,
      confidence: 1.0,
      requestedBy: requestedBy || 'api',
      releaseId,
      notes,
      tags,
    });

    await recommendation.save();

    return sendSuccess(
      res,
      {
        recommendationId: recommendation.recommendationId,
        recommendedOption: winner.name,
        winner,
        options: detailedOptions,
        weights: effectiveWeights,
        explanation: `${winner.name} is recommended with highest combined score of ${winner.weightedSum}`,
      },
      `WSM evaluation complete. Recommended: ${winner.name}`,
      HTTP_STATUS.CREATED
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/decisions
 */
const listDecisions = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.context) filter.context = req.query.context;
    if (req.query.isApplied !== undefined) filter.isApplied = req.query.isApplied === 'true';

    const [decisions, total] = await Promise.all([
      OptimizationRecommendation.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      OptimizationRecommendation.countDocuments(filter),
    ]);

    return sendSuccess(res, decisions, 'Decisions retrieved', HTTP_STATUS.OK, buildPaginationMeta(total, page, limit));
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/decisions/:id
 */
const getDecisionById = async (req, res, next) => {
  try {
    const decision = await OptimizationRecommendation.findOne({ recommendationId: req.params.id }).lean();
    if (!decision) return sendError(res, 'Decision not found', HTTP_STATUS.NOT_FOUND);
    return sendSuccess(res, decision, 'Decision retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/decisions/:id/apply
 */
const applyDecision = async (req, res, next) => {
  try {
    const decision = await OptimizationRecommendation.findOneAndUpdate(
      { recommendationId: req.params.id },
      { $set: { isApplied: true, appliedAt: new Date() } },
      { new: true }
    );
    if (!decision) return sendError(res, 'Decision not found', HTTP_STATUS.NOT_FOUND);
    return sendSuccess(res, decision, 'Decision applied');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/decisions/weights
 */
const getWeights = async (req, res, next) => {
  try {
    return sendSuccess(
      res,
      {
        criteriaWeights: currentCriteriaWeights,
        deploymentWeights: currentDeploymentWeights,
      },
      'Current WSM weights'
    );
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/decisions/weights
 */
const updateWeights = async (req, res, next) => {
  try {
    const { weights, type } = req.body;
    if (!weights || typeof weights !== 'object') {
      return sendError(res, 'weights object is required', HTTP_STATUS.BAD_REQUEST);
    }
    const total = Object.values(weights).reduce((s, v) => s + v, 0);
    if (Math.abs(total - 1.0) > 0.01) {
      return sendError(res, `Weights must sum to 1.0 (got ${total.toFixed(4)})`, HTTP_STATUS.BAD_REQUEST);
    }

    if (type === 'deployment') {
      currentDeploymentWeights = { ...weights };
    } else {
      currentCriteriaWeights = { ...weights };
    }

    return sendSuccess(res, weights, 'Weights updated');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  calculateDecision,
  evaluate: calculateDecision,
  listDecisions,
  getDecisions: listDecisions,
  getDecisionById,
  applyDecision,
  getWeights,
  updateWeights,
};
