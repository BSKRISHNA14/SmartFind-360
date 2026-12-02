import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const backendPath = path.join(__dirname, 'backend');
const frontendPath = path.join(__dirname, 'frontend');

console.log('\n🚀 Starting SmartFind 360 Full-Stack Development Servers...\n');

// 1. Start Backend Server using nodemon for hot-reloading
const backendProcess = spawn('node', ['node_modules/nodemon/bin/nodemon.js', 'server.js'], {
  cwd: backendPath,
  stdio: 'inherit'
});

// 2. Start Frontend Dev Server using Vite
const frontendProcess = spawn('node', ['node_modules/vite/bin/vite.js'], {
  cwd: frontendPath,
  stdio: 'inherit'
});

// Handle graceful shutdown
const killProcesses = () => {
  console.log('\n🛑 Stopping servers...');
  backendProcess.kill();
  frontendProcess.kill();
  process.exit();
};

process.on('SIGINT', killProcesses);
process.on('SIGTERM', killProcesses);
process.on('exit', killProcesses);
