/**
 * Simple migration runner.
 * Executes every .sql file in this folder, in filename order, against the
 * database configured in .env. Safe to re-run (statements use IF NOT EXISTS
 * / ON CONFLICT where relevant).
 *
 * Usage: npm run migrate
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../config/db');

async function run() {
  const dir = __dirname;
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  console.log(`Found ${files.length} migration file(s).`);

  for (const file of files) {
    const filePath = path.join(dir, file);
    const sql = fs.readFileSync(filePath, 'utf8');
    console.log(`Running ${file}...`);
    try {
      await pool.query(sql);
      console.log(`  ✔ ${file} applied`);
    } catch (err) {
      console.error(`  ✘ ${file} failed:`, err.message);
      process.exit(1);
    }
  }

  console.log('All migrations applied successfully.');
  await pool.end();
}

run();
