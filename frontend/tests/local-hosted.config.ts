import { defineConfig } from '@playwright/test';

const port = Number(process.env.ATHENA_SMOKE_PORT || '8139');
process.env.ATHENA_SMOKE_URL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: '.',
  testMatch: 'hosted.workflow.spec.ts',
  webServer: {
    command: `.venv\\Scripts\\python.exe -m uvicorn hosted:app --host 127.0.0.1 --port ${port} --no-access-log`,
    cwd: '../../backend',
    url: `${process.env.ATHENA_SMOKE_URL}/healthz`,
    timeout: 60_000,
  },
});
