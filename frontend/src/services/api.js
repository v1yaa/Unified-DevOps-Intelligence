import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5001/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.message || error.message || 'API request failed';
    return Promise.reject(new Error(message));
  }
);

// Releases
export const getReleases = () => api.get('/releases');
export const createRelease = (data) => api.post('/releases', data);
export const getReleaseById = (id) => api.get(`/releases/${id}`);
export const transitionRelease = (id, data) => api.post(`/releases/${id}/transition`, data);
export const rollbackRelease = (id, data = {}) => api.post(`/releases/${id}/rollback`, data);
export const getReleaseHistory = (id) => api.get(`/releases/${id}/history`);

// Pipeline
export const getPipelineExecutions = () => api.get('/pipeline');
export const runPipeline = (data) => api.post('/pipeline/run', data);
export const getPipelineStats = () => api.get('/pipeline/stats');
export const simulatePipeline = (data = {}) => api.post('/pipeline/simulate', data);
export const getPipelineById = (id) => api.get(`/pipeline/${id}`);

// Deployments
export const getDeployments = () => api.get('/deployments');
export const deployApplication = (data) => api.post('/deployments/deploy', data);
export const getContainerStatus = () => api.get('/deployments/container-status');
export const getHealthCheck = () => api.get('/deployments/health');

// Integrity
export const getVerifications = () => api.get('/integrity');
export const createVerification = (data) => api.post('/integrity', data);
export const verifyIntegrity = (id, data) => api.post(`/integrity/${id}/verify`, data);
export const demonstrateTampering = (data) => api.post('/integrity/demonstrate-tamper', data);

// Decisions (WSM)
export const getDecisions = () => api.get('/decisions');
export const calculateDecision = (data) => api.post('/decisions/calculate', data);
export const evaluateDecision = (data) => api.post('/decisions/evaluate', data);

// Metrics
export const getMetrics = () => api.get('/metrics');
export const getMetricsHistory = (hours = 24) => api.get(`/metrics/history?hours=${hours}`);
export const getSystemHealth = () => api.get('/metrics/health');
export const seedMetrics = () => api.post('/metrics/seed');

// Analytics
export const processAnalytics = () => api.post('/analytics/process');
export const getAnomalies = () => api.get('/analytics/anomalies');
export const getRecommendations = () => api.get('/analytics/recommendations');
export const getAnalyticsSummary = () => api.get('/analytics/summary');

export default api;
