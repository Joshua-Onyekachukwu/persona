import { defineConfig } from '@trigger.dev/sdk';

export default defineConfig({
  project: 'proj_afxqwjiiaamzzmsdevbx',
  dirs: ['./src/trigger'],
  maxDuration: 300,
  retries: {
    enabledInDev: false,
    default: {
      maxAttempts: 2,
      minTimeoutInMs: 1000,
      maxTimeoutInMs: 10000,
      factor: 2,
    },
  },
});
