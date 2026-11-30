/**
 * scripts/makeAdmin.js
 *
 * Gives an existing account the admin role (or takes it away).
 * The account must already be registered through the normal sign-up page.
 *
 *   npm run make-admin -- <username>            make <username> an admin
 *   npm run make-admin -- <username> --remove   turn them back into a normal user
 *
 * Uses the same .env database settings as the server. The user must log
 * out and back in (or refresh) to see the Admin page link.
 */
import '../config/env.js'; // must be first: loads .env before database.js reads it
import pool from '../config/database.js';

const [username, flag] = process.argv.slice(2);

if (!username || (flag && flag !== '--remove')) {
  console.error('Usage: npm run make-admin -- <username> [--remove]');
  process.exit(1);
}

const role = flag === '--remove' ? 'user' : 'admin';

try {
  const [result] = await pool.execute('UPDATE users SET role = ? WHERE username = ?', [role, username]);
  if (result.affectedRows === 0) {
    console.error(`No account named "${username}". Register it on the sign-up page first.`);
    process.exitCode = 1;
  } else {
    console.log(`"${username}" is now ${role === 'admin' ? 'an admin' : 'a regular user'}.`);
  }
} catch (error) {
  console.error('Failed to update role:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
