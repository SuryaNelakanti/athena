"""Smoke-test the production UI build and hosted API using an isolated database."""

import asyncio
import json
import os
import re
import secrets
import tempfile
import time
from pathlib import Path

from starlette.testclient import TestClient


def check_workspace(client: TestClient, password: str) -> None:
    assert client.get("/healthz").raise_for_status().json() == {"ok": True}
    for url in ("/", "/api/organizations", "/api/docs", "/datasets/example"):
        assert client.get(url).status_code == 401, url

    client.auth = ("athena", password)
    document = client.get("/datasets/example").raise_for_status().text
    assert 'id="root"' in document
    entry = re.search(r'<script\b[^>]*\bsrc="(/assets/[^\"]+\.js)"', document)
    assert entry, "Build the frontend with VITE_API_BASE_URL=/api first"
    assert '"/api"' in client.get(entry.group(1)).raise_for_status().text
    assert client.get("/api/organizations").raise_for_status().json()[0]["id"] == "org_default"
    assert client.get("/api/no-such-route").status_code == 404
    assert client.get("/api/organizations", headers={"Sec-Fetch-Site": "cross-site"}).status_code == 403


def check_experiment(client: TestClient) -> None:
    project = "proj_default"
    model = {"provider": "mock", "model_id": "mock-model-v1"}
    prompt = "Summarize the refund approval request.  \nInclude context.  "
    expected = f"Mock response to: {prompt}"
    completion = client.post(
        "/api/v1/chat/completions",
        headers={"X-Athena-Project-ID": project},
        json={
            "provider": model["provider"],
            "model": model["model_id"],
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0,
            "stream": True,
        },
    ).raise_for_status()
    trace_id = completion.headers["X-Athena-Trace-ID"]
    log_id = completion.headers["X-Athena-Log-ID"]
    events = [line.removeprefix("data: ") for line in completion.text.splitlines() if line.startswith("data: ")]
    assert events[-1] == "[DONE]"
    content = "".join(json.loads(event)["choices"][0]["delta"]["content"] for event in events[:-1])
    assert content == expected
    logs = client.get(f"/api/logs/{project}").raise_for_status().json()
    assert any(log["id"] == log_id and log["trace_id"] == trace_id for log in logs)
    trace = client.get(f"/api/traces/{trace_id}").raise_for_status().json()
    assert trace["status"] == "success"

    dataset = client.post(
        "/api/datasets/", json={"project_id": project, "name": "Refund examples", "kind": "eval"}
    ).raise_for_status().json()
    row = client.post(
        "/api/datasets/promote",
        params={"trace_id": trace_id, "dataset_id": dataset["id"]},
        json={"corrected_expected": {"answer": expected}, "example_type": "gold"},
    ).raise_for_status().json()
    rows_path = f"/api/datasets/{dataset['id']}/rows"
    rows = client.get(rows_path).raise_for_status().json()
    assert rows == [row]
    assert row["expected"] == {"answer": expected}
    assert row["source_trace_id"] == trace_id

    registry = client.get("/api/models").raise_for_status().json()
    registered = next(entry for entry in registry if all(entry[key] == value for key, value in model.items()))
    experiment = client.post(
        "/api/experiments/",
        json={
            "name": "Refund approval evaluation",
            "dataset_id": dataset["id"],
            "project_id": project,
            "summary": {"avg_score": 0},
        },
    ).raise_for_status().json()
    versions_path = f"/api/experiments/{experiment['id']}/versions"
    version = client.post(
        versions_path,
        json={
            "model_registry_id": registered["id"],
            "temperature": 0,
            "system_prompt": "Be concise.",
            "notes": "Hosted smoke test",
            "scorers": [{"type": "exact_match", "weight": 1, "threshold": 0.8, "is_primary": True}],
        },
    ).raise_for_status().json()
    assert version["dataset_version_pinned"] == row["dataset_version"]

    client.post(rows_path, json={"input": {"prompt": "Added after the version was pinned"}}).raise_for_status()
    run = client.post(f"{versions_path}/{version['id']}/runs").raise_for_status().json()
    run_path = f"/api/experiments/runs/{run['id']}"
    deadline = time.monotonic() + 15
    while run["status"] in ("queued", "running") and time.monotonic() < deadline:
        run = client.get(run_path).raise_for_status().json()
        if run["status"] in ("queued", "running"):
            time.sleep(0.1)

    assert run["status"] == "completed", run["summary"]
    assert run["summary"]["rows_total"] == run["summary"]["rows_done"] == 1
    assert run["summary"]["avg_score"] == 1
    results = client.get(f"{run_path}/results").raise_for_status().json()
    assert len(results) == 1
    assert results[0]["dataset_row_id"] == row["id"]
    assert results[0]["output"]["output_text"] == expected
    assert results[0]["scores"]["exact_match"] == 1


def main() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        password = secrets.token_hex(16)
        os.environ.update(
            ATHENA_PASSWORD=password,
            ATHENA_PROVIDER_KEY_SECRET=secrets.token_hex(32),
            DATABASE_URL="sqlite+aiosqlite:///" + (Path(tmp) / "host.db").as_posix(),
        )
        from hosted import app
        from app.database import engine

        try:
            with TestClient(app) as client:
                check_workspace(client, password)
                check_experiment(client)
        finally:
            asyncio.run(engine.dispose())
    print("Hosted workspace and experiment checks passed")


if __name__ == "__main__":
    main()
