// Makes sure the MongoDB named in .env is running. Uses a locally installed mongod.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { connect } from 'node:net';
import { resolve } from 'node:path';

const url = readFileSync('.env', 'utf8').match(/^MONGODB_URL=(.+)$/m)?.[1] ?? 'mongodb://127.0.0.1:27018/aiagent';
const { hostname, port } = new URL(url);

const listening = () => new Promise<boolean>((done) => {
  const socket = connect(Number(port || 27017), hostname);
  socket.once('connect', () => (socket.destroy(), done(true)));
  socket.once('error', () => done(false));
});

/** The first mongod that actually starts on this machine (MongoDB 8.3 does not on Windows 10). */
function findMongod(): string {
  const candidates = [process.env.MONGOD_PATH];
  const search = (root: string, tail: (version: string) => string) => {
    if (!existsSync(root)) return;
    for (const v of readdirSync(root).sort((a, b) => parseFloat(b) - parseFloat(a))) candidates.push(`${root}/${v}/${tail(v)}`);
  };
  if (process.platform === 'win32') {
    search(`${process.env.LOCALAPPDATA}/MongoDB-portable`, (v) => `mongodb-win32-x86_64-windows-${v}/bin/mongod.exe`);
    search('C:/Program Files/MongoDB/Server', () => 'bin/mongod.exe');
  }
  candidates.push('mongod');
  const works = candidates.find((c) => c && spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  if (!works) throw new Error('No working mongod found. Install MongoDB Community Server, or set MONGOD_PATH.');
  return works;
}

if (await listening()) {
  console.log(`MongoDB is running on ${hostname}:${port}`);
} else {
  const data = resolve('.mongo/data');
  mkdirSync(data, { recursive: true });
  spawn(findMongod(), ['--dbpath', data, '--port', port, '--bind_ip', '127.0.0.1', '--logpath', resolve('.mongo/mongod.log'), '--logappend'],
    { detached: true, stdio: 'ignore' }).unref();
  for (let i = 0; !(await listening()); i++) {
    if (i > 150) throw new Error('MongoDB did not start. See .mongo/mongod.log');
    await new Promise((r) => setTimeout(r, 200));
  }
  console.log(`MongoDB started on ${hostname}:${port}, data in .mongo/data`);
}
