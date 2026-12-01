// Runs the Vite dev server (hot reload) and opens it in Electron. Closing the window stops both.
import { spawn } from 'node:child_process';
import electronPath from 'electron';
import { createServer } from 'vite';

const server = await createServer();
await server.listen();
const url = server.resolvedUrls?.local[0];
if (!url) {
  console.error('Vite dev server did not report a local URL.');
  process.exit(1);
}

const child = spawn(electronPath, ['.'], {
  stdio: 'inherit',
  env: { ...process.env, HEXFALL_DEV_URL: url },
});

child.on('exit', async (code) => {
  await server.close();
  process.exit(code ?? 0);
});
