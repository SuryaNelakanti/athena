# Athena
Athena is an AI proxy + observability + evaluation platform with a closed-loop workflow (Logs -> Dataset -> Experiment) and an MCP server that lets IDE agents query and act on your AI telemetry and eval artifacts.



## Render Free demo

[Deploy Athena on Render](https://render.com/deploy?repo=https://github.com/SuryaNelakanti/athena/tree/athena-render-free)

Use the Free web service in the Blueprint. Once healthy, open the service URL and sign in as **athena** with the generated **ATHENA_PASSWORD** from Render → Environment. Keep both generated secrets private. The hosted build serves the dashboard and API together. Health checks use /healthz. API clients use /api as their base path with HTTP Basic credentials or the X-Athena-Access password header when Authorization is already in use.

This is a single trusted operator demo. Anyone with the password has full workspace access. Use the mock provider and synthetic inputs only. Render Free clears local SQLite data on spin-down, restarts and redeploys. Automatic deploys are off. Never rely on a pending job surviving shutdown.

Choose Run mock request on an empty dashboard, then Open trace → Correct. Create a dataset inline, choose View Dataset, then New Experiment. You can also start from Playgrounds and open a trace from Logs. Create a version, run it and inspect the result. Later dataset edits require a new version.

For persistent local operation, set distinct random ATHENA_PASSWORD (20+ characters) and ATHENA_PROVIDER_KEY_SECRET (32+ characters) in a root .env file and run docker compose up --build -d. Open http://127.0.0.1:8000. Back up the named volume and key together. Keep the service on loopback unless behind HTTPS.


## SDKs
Minimal Python and TypeScript SDKs live under `sdk/`. See `sdk/README.md` for setup, retry/backoff, and streaming usage.

## SDK Quickstart (Local)
1. Start the Athena backend (`npm run dev` from the repo root or `uvicorn` from `backend/`).
2. Python: `pip install -e sdk/python`
3. TypeScript: `npm install ./sdk/typescript`
4. Run the language-specific examples in `sdk/python/README.md` or `sdk/typescript/README.md`.

## MCP Server (Local)
See `docs/mcp.md` for OAuth PKCE setup and MCP tool usage.
See `docs/mcp-ide-setup.md` for Cursor/VS Code/Claude Code setup.

## Configuration

To use real AI providers, you need to configure your API keys.

1. Navigate to the `backend` directory.
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Add your API keys to `.env`:
   - **OpenAI**: [Get API Key](https://platform.openai.com/api-keys) -> `OPENAI_API_KEY`
   - **Anthropic**: [Get API Key](https://console.anthropic.com/settings/keys) -> `ANTHROPIC_API_KEY`
   - **Gemini**: [Get API Key](https://aistudio.google.com/app/apikey) -> `GEMINI_API_KEY`

> **Note**: You can use the `Mock Model` in Labs without any API keys for testing - It echoes the user message for reproducible tests

## Run Athena locally

**Prerequisites:**  Node.js, Python 

### Option 1: Run Full Stack (Recommended)
Run both frontend and backend concurrently from the root directory:
```bash
npm install
npm run dev
```

### Option 2: Run Backend Only
```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```
Server runs on `http://localhost:8000`.

### Option 3: Run Frontend Only
```bash
cd frontend
npm install
npm run dev
```
App runs on `http://localhost:3000`.
## Local Port Overrides

Athena backend reads `DATABASE_URL` and provider API keys from the environment. Athena frontend reads `VITE_API_BASE_URL`, `VITE_PORT`, and `VITE_HOST`.

Convenience scripts:
- `npm run dev:backend`
- `npm run dev:frontend`
