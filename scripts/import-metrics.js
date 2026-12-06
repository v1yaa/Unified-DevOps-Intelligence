#!/usr/bin/env node
/**
 * Import metrics from JSON file to backend via bulk-ingest API
 * Usage: node scripts/import-metrics.js [file] [--backend-url]
 */

const fs = require('fs');
const path = require('path');
const axios = require('axios');

const args = process.argv.slice(2);
const metricsFile = args[0] || path.join(__dirname, '../analytics/data/realistic-metrics.json');
const backendUrl = args.find(arg => arg.startsWith('--backend-url='))?.split('=')[1] || 'http://localhost:5001';

async function importMetrics() {
  try {
    console.log(`📥 Importing metrics from: ${metricsFile}`);
    console.log(`🎯 Backend URL: ${backendUrl}\n`);

    // Check if file exists
    if (!fs.existsSync(metricsFile)) {
      console.error(`❌ File not found: ${metricsFile}`);
      process.exit(1);
    }

    // Read metrics file
    const fileContent = fs.readFileSync(metricsFile, 'utf8');
    const metrics = JSON.parse(fileContent);

    if (!Array.isArray(metrics)) {
      console.error('❌ File must contain an array of metrics');
      process.exit(1);
    }

    console.log(`📊 Loaded ${metrics.length} metrics from file\n`);

    // Chunk the metrics for bulk import (1000 at a time)
    const chunkSize = 1000;
    let totalImported = 0;

    for (let i = 0; i < metrics.length; i += chunkSize) {
      const chunk = metrics.slice(i, i + chunkSize);
      const chunkNumber = Math.floor(i / chunkSize) + 1;
      const totalChunks = Math.ceil(metrics.length / chunkSize);

      try {
        console.log(`⏳ Uploading chunk ${chunkNumber}/${totalChunks} (${chunk.length} records)...`);

        const response = await axios.post(`${backendUrl}/api/metrics/bulk-ingest`, chunk, {
          timeout: 30000,
          headers: {
            'Content-Type': 'application/json',
          },
        });

        totalImported += response.data.data.inserted;
        console.log(`   ✅ ${response.data.data.inserted} records imported\n`);
      } catch (err) {
        console.error(`   ❌ Error importing chunk ${chunkNumber}:`, err.message);
        if (err.response?.data) {
          console.error(`   Response:`, err.response.data);
        }
        process.exit(1);
      }
    }

    console.log('════════════════════════════════════════════════════════════════');
    console.log(`✨ IMPORT COMPLETE!`);
    console.log('════════════════════════════════════════════════════════════════\n');
    console.log(`📈 Total imported: ${totalImported} metrics`);
    console.log(`💾 Backend URL: ${backendUrl}`);
    console.log(`🔗 View metrics at: ${backendUrl}/api/metrics`);
    console.log(`📊 Dashboard at: http://localhost:3000\n`);
  } catch (err) {
    console.error('❌ Import failed:', err.message);
    process.exit(1);
  }
}

importMetrics();
