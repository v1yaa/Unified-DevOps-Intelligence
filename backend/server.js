'use strict';

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const client = require('prom-client');

// Import routes
const releasesRouter = require('./routes/releases');
const pipelineRouter = require('./routes/pipeline');
const deploymentsRouter = require('./routes/deployments');
const integrityRouter = require('./routes/integrity');
const decisionsRouter = require('./routes/decisions');
const metricsRouter = require('./routes/metrics');
const analyticsRouter = require('./routes/analytics');
const connectorsRouter = require('./routes/connectors');

// Import middleware & services
const errorHandler = require('./middleware/errorHandler');
const { requestLogger } = require('./middleware/logger');
const { startMetricsService } = require('./services/metricsService');
const prometheusConnector = require('./services/prometheusConnector');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/devops-intelligence';

// ─── Prometheus Setup ────────────────────────────────────────────────────────
const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.001, 0.005, 0.015, 0.05, 0.1, 0.2, 0.5, 1, 2, 5],
  registers: [register],
});

const httpRequestTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

const activeConnections = new client.Gauge({
  name: 'active_connections',
  help: 'Number of active connections',
  registers: [register],
});

// ─── Core Middleware ─────────────────────────────────────────────────────────
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
    credentials: true,
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Attach a request ID to every request
app.use((req, res, next) => {
  req.id = req.headers['x-request-id'] || uuidv4();
  res.setHeader('X-Request-ID', req.id);
  next();
});

// Morgan HTTP logging
app.use(morgan('combined'));

// Custom request logger
app.use(requestLogger);

// ─── Prometheus Instrumentation ───────────────────────────────────────────────
app.use((req, res, next) => {
  const start = Date.now();
  activeConnections.inc();

  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    const route = req.route ? req.route.path : req.path;
    const labels = {
      method: req.method,
      route,
      status_code: res.statusCode,
    };
    httpRequestDuration.observe(labels, duration);
    httpRequestTotal.inc(labels);
    activeConnections.dec();
  });

  next();
});

// ─── MongoDB Connection ───────────────────────────────────────────────────────
const connectMongo = async () => {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log(`✅ MongoDB connected: ${MONGODB_URI}`);
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    // Retry after 5s
    setTimeout(connectMongo, 5000);
  }
};

mongoose.connection.on('disconnected', () => {
  console.warn('⚠️  MongoDB disconnected. Reconnecting...');
  setTimeout(connectMongo, 5000);
});

// ─── Health & Metrics Endpoints ───────────────────────────────────────────────
app.get('/health', (req, res) => {
  const mongoState = mongoose.connection.readyState;
  const mongoStatus = mongoState === 1 ? 'connected' : 'disconnected';
  res.json({
    status: mongoState === 1 ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    mongo: mongoStatus,
    version: '1.0.0',
  });
});

app.get('/metrics', async (req, res) => {
  try {
    res.setHeader('Content-Type', register.contentType);
    res.end(await register.metrics());
  } catch (err) {
    res.status(500).end(err.message);
  }
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/releases', releasesRouter);
app.use('/api/pipeline', pipelineRouter);
app.use('/api/deployments', deploymentsRouter);
app.use('/api/integrity', integrityRouter);
app.use('/api/decisions', decisionsRouter);
app.use('/api/metrics', metricsRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/connectors', connectorsRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
    timestamp: new Date().toISOString(),
  });
});

// Global error handler
app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────────────────────────
const startServer = async () => {
  await connectMongo();
  startMetricsService(30000);
  
  // Start Prometheus connector if enabled
  if (process.env.PROMETHEUS_ENABLED !== 'false') {
    prometheusConnector.startSyncJob();
  }
  
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Metrics available at http://localhost:${PORT}/metrics`);
    console.log(`🏥 Health check at http://localhost:${PORT}/health`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    if (process.env.PROMETHEUS_ENABLED !== 'false') {
      console.log(`🔗 Prometheus connector active (sync every 15 minutes)`);
    }
  });
};

startServer();

module.exports = app;
