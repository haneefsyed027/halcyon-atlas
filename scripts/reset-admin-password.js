'use strict';
/**
 * Generates a new admin password, stores its hash and prints it once.
 * Usage: npm run reset-admin
 */
const path = require('node:path');
const fs = require('node:fs');

const ENV_FILE = path.join(__dirname, '..', '.env');
if (fs.existsSync(ENV_FILE) && typeof process.loadEnvFile === 'function') process.loadEnvFile(ENV_FILE);

const { ensureAdminPassword, ADMIN_USER } = require('../src/security');

if (process.env.ADMIN_PASSWORD) {
  console.log('\n  ADMIN_PASSWORD is set in your environment, so that password is used instead.');
  console.log('  Remove it to use a generated password.\n');
  process.exit(0);
}

const password = ensureAdminPassword({ forceReset: true });
console.log('\n  New admin credentials (save them now; they won’t be shown again):');
console.log(`    Username: ${ADMIN_USER}`);
console.log(`    Password: ${password}\n`);
