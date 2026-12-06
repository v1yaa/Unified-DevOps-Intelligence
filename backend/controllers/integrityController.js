'use strict';

const { v4: uuidv4 } = require('uuid');
const IntegrityVerification = require('../models/IntegrityVerification');
const { sendSuccess, sendError, sha256, verifyIntegrity: checkHash, parsePagination, buildPaginationMeta } = require('../utils/helpers');
const { HTTP_STATUS } = require('../utils/constants');

/**
 * POST /api/integrity
 * Create a new integrity verification record.
 */
const createVerification = async (req, res, next) => {
  try {
    const { artifactName, content, data, releaseId, artifactPath, algorithm } = req.body;
    const rawContent = content !== undefined ? content : data;

    if (!artifactName || rawContent === undefined) {
      return sendError(res, 'artifactName and content (or data) are required', HTTP_STATUS.BAD_REQUEST);
    }

    const originalHash = sha256(rawContent);

    const record = new IntegrityVerification({
      verificationId: uuidv4(),
      releaseId: releaseId || 'demo-release',
      artifactName,
      artifactPath: artifactPath || `/artifacts/${artifactName}`,
      artifactSize: Buffer.byteLength(String(rawContent), 'utf8'),
      algorithm: algorithm || 'sha256',
      originalHash: originalHash.toLowerCase(),
      computedHash: originalHash.toLowerCase(),
      isValid: true,
      verifiedAt: new Date(),
      verifiedBy: req.user?.id || 'api',
      metadata: {
        rawPreview: String(rawContent).substring(0, 100),
      },
    });

    await record.save();
    return sendSuccess(res, record, 'Artifact hash registered and verified', HTTP_STATUS.CREATED);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/integrity/verify & POST /api/integrity/:id/verify
 * Re-compute SHA-256 and verify against original.
 */
const verifyArtifact = async (req, res, next) => {
  try {
    const id = req.params.id;
    let record = null;

    if (id) {
      record = await IntegrityVerification.findOne({ verificationId: id });
      if (!record) return sendError(res, 'Verification record not found', HTTP_STATUS.NOT_FOUND);

      const content = req.body.content !== undefined ? req.body.content : req.body.data;
      if (content === undefined) {
        return sendError(res, 'content or data is required to verify', HTTP_STATUS.BAD_REQUEST);
      }

      const computedHash = sha256(content);
      const isValid = computedHash.toLowerCase() === record.originalHash.toLowerCase();

      record.computedHash = computedHash.toLowerCase();
      record.isValid = isValid;
      record.verifiedAt = new Date();
      record.failureReason = isValid ? undefined : 'Hash mismatch — artifact content differs from original SHA-256';
      await record.save();

      return sendSuccess(
        res,
        record,
        isValid ? 'Integrity check PASSED' : 'Integrity check FAILED (hash mismatch)'
      );
    }

    // Direct verification from payload: { releaseId, artifactName, originalHash, data }
    const { releaseId, artifactName, artifactPath, artifactSize, originalHash, data, content, algorithm } = req.body;
    const rawData = data !== undefined ? data : content;

    if (!releaseId || !artifactName || !originalHash) {
      return sendError(res, 'releaseId, artifactName, and originalHash are required', HTTP_STATUS.BAD_REQUEST);
    }

    const { isValid, computedHash } = checkHash(rawData || artifactName, originalHash);

    const newRecord = new IntegrityVerification({
      verificationId: uuidv4(),
      releaseId,
      artifactName,
      artifactPath,
      artifactSize,
      algorithm: algorithm || 'sha256',
      originalHash: originalHash.toLowerCase(),
      computedHash: computedHash.toLowerCase(),
      isValid,
      verifiedAt: new Date(),
      verifiedBy: req.user?.id || 'api',
      failureReason: isValid ? undefined : 'Hash mismatch — artifact may have been tampered',
    });

    await newRecord.save();
    return sendSuccess(res, newRecord, isValid ? 'Integrity verified' : 'Integrity check FAILED');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/integrity
 * List all verifications.
 */
const listVerifications = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.releaseId) filter.releaseId = req.query.releaseId;
    if (req.query.isValid !== undefined) filter.isValid = req.query.isValid === 'true';

    const [records, total] = await Promise.all([
      IntegrityVerification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      IntegrityVerification.countDocuments(filter),
    ]);

    return sendSuccess(res, records, 'Verifications retrieved', HTTP_STATUS.OK, buildPaginationMeta(total, page, limit));
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/integrity/:id
 */
const getVerificationById = async (req, res, next) => {
  try {
    const record = await IntegrityVerification.findOne({ verificationId: req.params.id }).lean();
    if (!record) return sendError(res, 'Verification not found', HTTP_STATUS.NOT_FOUND);
    return sendSuccess(res, record, 'Verification retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/integrity/release/:releaseId
 */
const getVerificationsByRelease = async (req, res, next) => {
  try {
    const records = await IntegrityVerification.find({ releaseId: req.params.releaseId }).sort({ createdAt: -1 }).lean();
    return sendSuccess(res, records, 'Verifications for release retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/integrity/hash
 */
const computeHash = async (req, res, next) => {
  try {
    const { data, content } = req.body;
    const raw = data !== undefined ? data : content;
    if (raw === undefined) return sendError(res, 'data or content is required', HTTP_STATUS.BAD_REQUEST);

    const hash = sha256(raw);
    return sendSuccess(res, { hash, algorithm: 'sha256' }, 'Hash computed');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/integrity/demonstrate-tamper & POST /api/integrity/:id/tamper
 * Demonstrate tampering detection with side-by-side comparison.
 */
const demonstrateTampering = async (req, res, next) => {
  try {
    let originalData = req.body.data || req.body.content;

    if (!originalData && req.params.id) {
      const existing = await IntegrityVerification.findOne({ verificationId: req.params.id });
      if (existing) {
        originalData = existing.metadata?.get?.('rawPreview') || existing.artifactName || 'build-artifact-v1.0.0.tar.gz';
      }
    }

    if (!originalData) {
      originalData = 'const RELEASE_CONFIG = { version: "1.0.0", mode: "production", secure: true };';
    }

    const originalHash = sha256(originalData);
    const tamperedData = originalData + ' // [TAMPERED INJECTION: unauthorized code change]';
    const tamperedHash = sha256(tamperedData);

    return sendSuccess(
      res,
      {
        original: {
          data: originalData.length > 80 ? originalData.substring(0, 80) + '...' : originalData,
          hash: originalHash,
        },
        tampered: {
          data: tamperedData.length > 80 ? tamperedData.substring(0, 80) + '...' : tamperedData,
          hash: tamperedHash,
        },
        match: false,
        detected: true,
        diff: {
          algorithm: 'sha256',
          originalLength: originalData.length,
          tamperedLength: tamperedData.length,
          mismatchDetectedAt: 0,
        },
        message: 'Tampering detected! SHA-256 hashes do not match.',
      },
      'Tamper demonstration completed successfully'
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createVerification,
  verifyArtifact,
  verifyIntegrity: verifyArtifact,
  listVerifications,
  getVerifications: listVerifications,
  getVerificationById,
  getVerificationsByRelease,
  computeHash,
  demonstrateTampering,
};
