import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

from app import database
from app.main import app
from app.services import experiment_run_executor, job_worker


@pytest.mark.asyncio
async def test_experiment_runs_against_pinned_promoted_row(tmp_path, monkeypatch):
    engine = create_async_engine(f"sqlite+aiosqlite:///{tmp_path / 'workflow.db'}")
    sessions = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    monkeypatch.setattr(database, "engine", engine)
    monkeypatch.setattr(database, "async_sessionmaker", sessions)
    monkeypatch.setattr(experiment_run_executor, "async_sessionmaker", sessions)
    monkeypatch.setattr(job_worker, "async_sessionmaker", sessions)

    try:
        await database.init_db()
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            completion = await client.post(
                "/v1/chat/completions",
                json={
                    "provider": "mock",
                    "model": "mock-model-v1",
                    "messages": [{"role": "user", "content": "replay me"}],
                },
            )
            completion.raise_for_status()
            trace_id = completion.headers["X-Athena-Trace-ID"]

            logs = (await client.get("/logs/proj_default", params={"trace_id": trace_id})).raise_for_status().json()
            assert len(logs) == 1

            dataset = (await client.post(
                "/datasets/", json={"name": "Replay examples", "project_id": "proj_default"}
            )).raise_for_status().json()
            promoted = (await client.post(
                "/datasets/promote", params={"trace_id": trace_id, "dataset_id": dataset["id"]}
            )).raise_for_status().json()

            experiment = (await client.post(
                "/experiments/",
                json={"name": "Replay", "project_id": "proj_default", "dataset_id": dataset["id"]},
            )).raise_for_status().json()
            models = (await client.get("/models")).raise_for_status().json()
            model = next(model for model in models if model["provider"] == "mock" and model["model_id"] == "mock-model-v1")
            versions_path = f"/experiments/{experiment['id']}/versions"
            version = (await client.post(
                versions_path, json={"model_registry_id": model["id"]}
            )).raise_for_status().json()

            # Add another eligible row after creating the experiment version.
            (await client.post(
                f"/datasets/{dataset['id']}/rows", json={"input": {"prompt": "added later"}}
            )).raise_for_status()
            run = (await client.post(f"{versions_path}/{version['id']}/runs")).raise_for_status().json()
            run_path = f"/experiments/runs/{run['id']}"
            completed = (await client.get(run_path)).raise_for_status().json()
            assert completed["status"] == "completed", completed["summary"]
            assert completed["summary"]["rows_done"] == 1
            results = (await client.get(f"{run_path}/results")).raise_for_status().json()
            assert len(results) == 1
            assert results[0]["dataset_row_id"] == promoted["id"]
            assert results[0]["output"]["output_text"] == "Mock response to: replay me"
            assert results[0]["scores"]["exact_match"] == 1.0
    finally:
        await engine.dispose()
