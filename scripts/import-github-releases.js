#!/usr/bin/env node
/**
 * Import releases from GitHub repository to MongoDB
 * Usage: node scripts/import-github-releases.js <owner> <repo> [--limit N] [--backend-url]
 * 
 * Example:
 *   node scripts/import-github-releases.js kubernetes kubernetes 
 *   node scripts/import-github-releases.js nodejs node --limit 10
 */

const axios = require('axios');

const args = process.argv.slice(2);
const owner = args[0];
const repo = args[1];
const limitArg = args.find(arg => arg.startsWith('--limit='))?.split('=')[1];
const backendUrl = args.find(arg => arg.startsWith('--backend-url='))?.split('=')[1] || 'http://localhost:5001';

const limit = limitArg ? parseInt(limitArg, 10) : 50;

async function importGitHubReleases() {
  try {
    if (!owner || !repo) {
      console.error('❌ Usage: node import-github-releases.js <owner> <repo> [--limit N]');
      console.error('\nExamples:');
      console.error('  node import-github-releases.js kubernetes kubernetes');
      console.error('  node import-github-releases.js nodejs node --limit 10');
      process.exit(1);
    }

    console.log(`📥 Importing GitHub releases...\n`);
    console.log(`📦 Repository: ${owner}/${repo}`);
    console.log(`🎯 Backend URL: ${backendUrl}`);
    console.log(`📊 Limit: ${limit} releases\n`);

    // Call backend API to import releases
    const response = await axios.post(`${backendUrl}/api/connectors/github/import-releases`, {
      owner,
      repo,
      limit,
    }, {
      timeout: 30000,
    });

    console.log('════════════════════════════════════════════════════════════════');
    console.log('✨ GITHUB RELEASES IMPORTED!');
    console.log('════════════════════════════════════════════════════════════════\n');
    
    const data = response.data.data;
    console.log(`✅ Successfully imported ${data.imported} releases from ${data.repository}\n`);
    
    console.log('Next steps:');
    console.log(`  1. View releases at: ${backendUrl}/api/releases`);
    console.log('  2. Dashboard at: http://localhost:3000\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Import failed:', err.message);
    if (err.response?.data) {
      console.error('Response:', err.response.data);
    }
    process.exit(1);
  }
}

importGitHubReleases();
