// One command: database, API, website reader and web. Ctrl+C stops all but the database.
import { execSync, spawn } from 'node:child_process';

execSync('node scripts/mongo.ts', { stdio: 'inherit' });
execSync('npm run build -w apps/api', { stdio: 'inherit' });
for (const command of ['npm run start -w apps/api', 'npm run start -w apps/reader', 'npm run dev -w apps/web']) {
  spawn(command, { stdio: 'inherit', shell: true }).on('exit', (code) => process.exit(code ?? 0));
}
