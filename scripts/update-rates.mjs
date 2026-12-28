#!/usr/bin/env node
/**
 * Automated daily ECB exchange rate updater for FeeMarginHub.
 * Fetches official European Central Bank rates via Frankfurter API (free, no key).
 *
 * Usage:
 *   node scripts/update-rates.mjs
 *   node scripts/update-rates.mjs --dry-run
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RATES_PATH = path.resolve(__dirname, '..', 'data', 'rates.json');
const CHANGELOG_PATH = path.resolve(__dirname, '..', 'data', 'changelog.json');
const SOURCE_URL = 'https://api.frankfurter.dev/v1/latest?base=USD';
const DRY_RUN = process.argv.includes('--dry-run');

async function main() {
  const current = JSON.parse(fs.readFileSync(RATES_PATH, 'utf8'));

  console.log(`Fetching live ECB rates from ${SOURCE_URL}`);
  const res = await fetch(SOURCE_URL, {
    headers: { 'User-Agent': 'FeeMarginHub-FX-Sync/1.0' },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`Frankfurter API HTTP ${res.status}`);

  const remote = await res.json();
  if (!remote?.rates || !remote?.date) {
    throw new Error('Invalid response from FX API');
  }

  if (remote.date === current.date) {
    console.log(`FX rates already up to date for ECB date ${remote.date}.`);
    return;
  }

  const nextRates = { USD: 1.0 };
  for (const key of Object.keys(current.rates)) {
    if (key === 'USD') continue;
    if (typeof remote.rates[key] === 'number') {
      nextRates[key] = remote.rates[key];
    } else {
      nextRates[key] = current.rates[key];
    }
  }

  const summary = `Updated ${Object.keys(nextRates).length} seller payout currencies (USD/EUR ${nextRates.EUR?.toFixed(4)}, USD/GBP ${nextRates.GBP?.toFixed(4)}, USD/CAD ${nextRates.CAD?.toFixed(4)}, USD/AUD ${nextRates.AUD?.toFixed(4)}) for ECB date ${remote.date}.`;
  console.log(summary);

  if (DRY_RUN) {
    console.log('Dry run enabled — files not written.');
    return;
  }

  const updatedDoc = {
    base: 'USD',
    date: remote.date,
    lastSynced: new Date().toISOString(),
    source: 'European Central Bank via Frankfurter API',
    rates: nextRates,
  };
  fs.writeFileSync(RATES_PATH, JSON.stringify(updatedDoc, null, 2) + '\n', 'utf8');

  const logDoc = JSON.parse(fs.readFileSync(CHANGELOG_PATH, 'utf8'));
  logDoc.entries = logDoc.entries || [];
  logDoc.entries.unshift({
    date: new Date().toISOString().slice(0, 10),
    type: 'fx',
    title: `ECB Exchange Rates Synced (${remote.date})`,
    summary,
  });
  logDoc.entries = logDoc.entries.slice(0, 40);
  fs.writeFileSync(CHANGELOG_PATH, JSON.stringify(logDoc, null, 2) + '\n', 'utf8');

  console.log('Successfully updated data/rates.json and data/changelog.json');
}

main().catch((err) => {
  console.error('FX sync failed:', err.message);
  process.exitCode = 1;
});
