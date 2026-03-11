import { defineConfig, devices } from '@playwright/test';
import net from 'net';

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address() as net.AddressInfo;
      srv.close(() => resolve(addr.port));
    });
    srv.on('error', reject);
  });
}

// Allocate ports once in the main process and cache in process.env so that
// worker processes (which re-evaluate this file) reuse the same ports.
if (!process.env.TEST_VITE_PORT || !process.env.TEST_SIGNALING_PORT) {
  const [vitePort, signalingPort] = await Promise.all([getFreePort(), getFreePort()]);
  process.env.TEST_VITE_PORT = String(vitePort);
  process.env.TEST_SIGNALING_PORT = String(signalingPort);
}

const vitePort = parseInt(process.env.TEST_VITE_PORT!);
const signalingPort = parseInt(process.env.TEST_SIGNALING_PORT!);

export default defineConfig({
  testDir: './src/test',
  testMatch: '**/*.test.ts',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 10,
  reporter: process.env.CI ? 'html' : 'list',
  use: {
    baseURL: `http://localhost:${vitePort}`,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 5'] },
    },
  ],
  webServer: [
    {
      command: `node src/signaling-server.js`,
      url: `http://localhost:${signalingPort}`,
      reuseExistingServer: false,
      timeout: 10000,
      env: { PORT: String(signalingPort), HOST: '127.0.0.1' },
    },
    {
      command: `bun run dev --port ${vitePort} --strictPort`,
      url: `http://localhost:${vitePort}`,
      reuseExistingServer: false,
      timeout: 30000,
      env: { VITE_SIGNALING_URL: `ws://localhost:${signalingPort}` },
    },
  ],
});
