import os, secrets, tempfile
from pathlib import Path
from starlette.testclient import TestClient

with tempfile.TemporaryDirectory() as tmp:
    password = secrets.token_hex(16)
    os.environ.update(ATHENA_PASSWORD=password, ATHENA_PROVIDER_KEY_SECRET=secrets.token_hex(32),
                      DATABASE_URL="sqlite+aiosqlite:///" + (Path(tmp) / "host.db").as_posix())
    from hosted import app
    with TestClient(app) as client:
        assert client.get("/healthz").status_code == 200
        for url in ("/", "/api/organizations", "/api/docs", "/datasets/example"):
            assert client.get(url).status_code == 401
        client.auth = ("athena", password)
        assert "root" in client.get("/datasets/example").raise_for_status().text
        assert client.get("/api/organizations").raise_for_status().json()[0]["id"] == "org_default"
        assert client.get("/api/no-such-route").status_code == 404
        assert client.get("/api/organizations", headers={"Sec-Fetch-Site":"cross-site"}).status_code == 403
        print("Hosted checks passed")
    import asyncio
    from app.database import engine
    asyncio.run(engine.dispose())
