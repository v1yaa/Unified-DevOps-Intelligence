'use strict';

const mongoose = require('mongoose');

const integrityVerificationSchema = new mongoose.Schema(
  {
    verificationId: {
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
    artifactName: {
      type: String,
      required: true,
      trim: true,
    },
    artifactPath: {
      type: String,
      trim: true,
    },
    artifactSize: {
      type: Number, // bytes
    },
    algorithm: {
      type: String,
      enum: ['sha256', 'sha512', 'md5'],
      default: 'sha256',
    },
    originalHash: {
      type: String,
      required: [true, 'Original hash is required'],
      trim: true,
      lowercase: true,
    },
    computedHash: {
      type: String,
      trim: true,
      lowercase: true,
    },
    isValid: {
      type: Boolean,
      default: null,
      index: true,
    },
    verifiedAt: {
      type: Date,
    },
    verifiedBy: {
      type: String,
      default: 'system',
    },
    failureReason: {
      type: String,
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

// Virtual: status string
integrityVerificationSchema.virtual('status').get(function () {
  if (this.isValid === null) return 'PENDING';
  return this.isValid ? 'VALID' : 'INVALID';
});

integrityVerificationSchema.index({ releaseId: 1, artifactName: 1 });
integrityVerificationSchema.index({ isValid: 1, createdAt: -1 });

const IntegrityVerification = mongoose.model('IntegrityVerification', integrityVerificationSchema);
module.exports = IntegrityVerification;
