FROM node:22-bookworm-slim AS ui
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN VITE_API_BASE_URL=/api npm run build

FROM python:3.11-slim
WORKDIR /srv/backend
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt && useradd --create-home --uid 10001 athena && mkdir /data && chown athena /data
COPY backend/app/ app/
COPY backend/hosted.py ./
COPY --from=ui /ui/dist /srv/frontend/dist
ENV DATABASE_URL=sqlite+aiosqlite:////data/athena.db PYTHONDONTWRITEBYTECODE=1
USER athena
EXPOSE 8000
CMD ["sh", "-c", "exec python -m uvicorn hosted:app --host 0.0.0.0 --port ${PORT:-8000} --no-access-log"]
