#!/usr/bin/env node
/**
 * Generate 90 days of realistic performance metrics
 * Includes patterns: business hour peaks, weekend dips, incident spikes, memory growth
 */

const fs = require('fs');
const path = require('path');

// Configuration
const DAYS = 90;
const HOURS_PER_DAY = 24;
const TOTAL_HOURS = DAYS * HOURS_PER_DAY; // 2,160 records

// Output file
const OUTPUT_FILE = path.join(__dirname, '../analytics/data/realistic-metrics.json');
const CSV_FILE = path.join(__dirname, '../analytics/data/realistic-metrics.csv');

console.log(`📊 Generating ${TOTAL_HOURS} hours (${DAYS} days) of realistic metrics...\n`);

function generateMetrics() {
  const metrics = [];
  const now = new Date();
  const startDate = new Date(now.getTime() - DAYS * 24 * 60 * 60 * 1000);

  for (let i = 0; i < TOTAL_HOURS; i++) {
    const timestamp = new Date(startDate.getTime() + i * 60 * 60 * 1000);
    const hour = timestamp.getHours();
    const dayOfWeek = timestamp.getDay(); // 0=Sunday, 6=Saturday
    const dayOfYear = Math.floor(i / 24);

    // ========== BUSINESS HOUR PATTERN ==========
    // Higher load during 9-18 on weekdays (Mon-Fri)
    let baseTraffic = 1000;
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      // Weekday
      if (hour >= 9 && hour <= 18) {
        // Business hours
        if (hour >= 12 && hour <= 14) {
          baseTraffic = 1800; // Lunch peak
        } else {
          baseTraffic = 1500; // Regular business hour
        }
      } else {
        baseTraffic = 600; // Off-hours
      }
    } else {
      // Weekend - lower traffic
      baseTraffic = 400;
    }

    const requestCount = Math.max(50, Math.floor(baseTraffic + (Math.random() - 0.5) * 400));

    // ========== CPU USAGE PATTERN ==========
    // Increases through the day, peaks at lunch, drops in evening
    let cpuBase = 25;
    if (hour >= 6 && hour <= 20) {
      cpuBase = 30 + ((hour - 6) / 14) * 30; // Gradual increase 6am-8pm
    }
    if (hour >= 12 && hour <= 14) {
      cpuBase += 15; // Lunch peak
    }

    let cpuUsage = Math.max(5, Math.min(99, cpuBase + (Math.random() - 0.5) * 15));

    // ========== MEMORY USAGE PATTERN ==========
    // Gradual growth over 90 days (simulating memory leak/accumulation)
    const memoryGrowthFactor = (dayOfYear / DAYS) * 20; // 0 to 20% growth
    let memoryBase = 50 + memoryGrowthFactor;

    // Add hourly variation
    const memoryVariation = (Math.sin((hour / 24) * Math.PI * 2) * 5);
    let memoryUsage = Math.max(30, Math.min(98, memoryBase + memoryVariation + (Math.random() - 0.5) * 8));

    // ========== RESPONSE TIME PATTERN ==========
    // Increases with request load
    const loadFactor = requestCount / baseTraffic;
    const baseResponseTime = 150 + (loadFactor - 1) * 200;
    let responseTime = Math.max(50, baseResponseTime + (Math.random() - 0.5) * 100);

    // ========== ERROR RATE PATTERN ==========
    // Usually low, occasional spikes (incidents)
    let errorRate = 0.5 + Math.random() * 1.0; // 0.5-1.5% base

    // 5% chance of incident spike
    if (Math.random() < 0.05) {
      errorRate = Math.random() * 15; // 0-15% error spike
    }

    // Higher errors during peak hours due to load
    if (hour >= 12 && hour <= 14) {
      errorRate *= 1.3;
    }

    errorRate = Math.max(0, Math.min(50, errorRate));

    // ========== AVAILABILITY PATTERN ==========
    // Inverse of error rate, affected by incidents
    let availability = Math.max(85, 100 - errorRate - (Math.random() * 2));

    // ========== ANOMALY INJECTION ==========
    // Every 10 days, inject a realistic incident pattern (8-hour window)
    const hourInCycle = i % (10 * 24);
    if (hourInCycle >= (5 * 24) && hourInCycle < (5 * 24 + 8)) {
      // Incident window
      const anomalyIntensity = Math.sin(((hourInCycle - (5 * 24)) / 8) * Math.PI);
      cpuUsage = Math.min(99, cpuUsage + anomalyIntensity * 40);
      memoryUsage = Math.min(99, memoryUsage + anomalyIntensity * 30);
      responseTime = responseTime * (1 + anomalyIntensity * 2);
      errorRate = Math.min(50, errorRate + anomalyIntensity * 20);
      availability = Math.max(85, availability - anomalyIntensity * 15);
    }

    metrics.push({
      timestamp: timestamp.toISOString(),
      cpu_usage: parseFloat(cpuUsage.toFixed(2)),
      memory_usage: parseFloat(memoryUsage.toFixed(2)),
      response_time: parseFloat(responseTime.toFixed(2)),
      request_count: requestCount,
      error_rate: parseFloat(errorRate.toFixed(2)),
      availability: parseFloat(availability.toFixed(2)),
      source: 'synthetic-generator',
      environment: 'production'
    });
  }

  return metrics;
}

function saveToJSON(metrics) {
  try {
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(metrics, null, 2));
    console.log(`✅ Saved to JSON: ${OUTPUT_FILE}`);
    console.log(`   File size: ${(fs.statSync(OUTPUT_FILE).size / 1024 / 1024).toFixed(2)} MB\n`);
  } catch (err) {
    console.error(`❌ Error saving JSON:`, err);
  }
}

function saveToCSV(metrics) {
  try {
    const csv = [
      ['timestamp', 'cpu_usage', 'memory_usage', 'response_time', 'request_count', 'error_rate', 'availability', 'source', 'environment'].join(','),
      ...metrics.map(m =>
        [
          m.timestamp,
          m.cpu_usage,
          m.memory_usage,
          m.response_time,
          m.request_count,
          m.error_rate,
          m.availability,
          m.source,
          m.environment
        ].join(',')
      )
    ].join('\n');

    fs.writeFileSync(CSV_FILE, csv);
    console.log(`✅ Saved to CSV: ${CSV_FILE}`);
    console.log(`   File size: ${(fs.statSync(CSV_FILE).size / 1024).toFixed(2)} KB\n`);
  } catch (err) {
    console.error(`❌ Error saving CSV:`, err);
  }
}

function displaySummary(metrics) {
  console.log('📈 METRICS SUMMARY:\n');

  const stats = {};
  ['cpu_usage', 'memory_usage', 'response_time', 'error_rate', 'availability'].forEach(field => {
    const values = metrics.map(m => m[field]);
    stats[field] = {
      min: Math.min(...values).toFixed(2),
      max: Math.max(...values).toFixed(2),
      avg: (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2),
      median: values.sort((a, b) => a - b)[Math.floor(values.length / 2)].toFixed(2)
    };
  });

  console.log('CPU Usage (%)');
  console.log(`  Min: ${stats.cpu_usage.min}%, Max: ${stats.cpu_usage.max}%, Avg: ${stats.cpu_usage.avg}%, Median: ${stats.cpu_usage.median}%\n`);

  console.log('Memory Usage (%)');
  console.log(`  Min: ${stats.memory_usage.min}%, Max: ${stats.memory_usage.max}%, Avg: ${stats.memory_usage.avg}%, Median: ${stats.memory_usage.median}%\n`);

  console.log('Response Time (ms)');
  console.log(`  Min: ${stats.response_time.min}ms, Max: ${stats.response_time.max}ms, Avg: ${stats.response_time.avg}ms\n`);

  console.log('Error Rate (%)');
  console.log(`  Min: ${stats.error_rate.min}%, Max: ${stats.error_rate.max}%, Avg: ${stats.error_rate.avg}%, Median: ${stats.error_rate.median}%\n`);

  console.log('Availability (%)');
  console.log(`  Min: ${stats.availability.min}%, Max: ${stats.availability.max}%, Avg: ${stats.availability.avg}%, Median: ${stats.availability.median}%\n`);

  console.log('Request Count');
  const requestCounts = metrics.map(m => m.request_count);
  console.log(`  Min: ${Math.min(...requestCounts)}, Max: ${Math.max(...requestCounts)}, Avg: ${(requestCounts.reduce((a, b) => a + b, 0) / requestCounts.length).toFixed(0)}\n`);
}

function displaySampleRecords(metrics) {
  console.log('📋 SAMPLE RECORDS (First 5):\n');
  metrics.slice(0, 5).forEach((m, i) => {
    console.log(`Record ${i + 1}:`);
    console.log(`  Timestamp: ${m.timestamp}`);
    console.log(`  CPU: ${m.cpu_usage}% | Memory: ${m.memory_usage}% | Response: ${m.response_time}ms`);
    console.log(`  Requests: ${m.request_count} | Error Rate: ${m.error_rate}% | Availability: ${m.availability}%\n`);
  });
}

// Main execution
const metrics = generateMetrics();
console.log(`✅ Generated ${metrics.length} records\n`);

displaySummary(metrics);
displaySampleRecords(metrics);

saveToJSON(metrics);
saveToCSV(metrics);

console.log('════════════════════════════════════════════════════════════════');
console.log('✨ REALISTIC METRICS GENERATED SUCCESSFULLY!');
console.log('════════════════════════════════════════════════════════════════\n');
console.log('Next steps:');
console.log('  1. Import JSON to MongoDB:');
console.log(`     mongoimport --db devops-intelligence --collection performancemetrics --file ${OUTPUT_FILE} --jsonArray\n`);
console.log('  2. Or use the REST API:');
console.log('     curl -X POST http://localhost:5001/api/metrics/bulk-ingest --data-binary @' + OUTPUT_FILE + '\n');
console.log('  3. Dashboard will show realistic data patterns\n');
