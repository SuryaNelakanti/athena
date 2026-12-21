"""Single-operator deployment. Bind only behind TLS or on loopback."""
import base64
import os
import secrets
from pathlib import Path

from starlette.applications import Starlette
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import FileResponse, JSONResponse, Response
from starlette.routing import Mount, Route
from starlette.staticfiles import StaticFiles

os.environ["ATHENA_HOSTED"] = "1"
password = os.environ.get("ATHENA_PASSWORD", "")
key = os.environ.get("ATHENA_PROVIDER_KEY_SECRET", "")
if len(password) < 20 or len(key) < 32 or key == password:
    raise RuntimeError("Set distinct ATHENA_PASSWORD (20+ chars) and ATHENA_PROVIDER_KEY_SECRET (32+ chars)")

from app.main import app as api, lifespan

dist = Path(__file__).resolve().parents[1] / "frontend" / "dist"
expected = b"Basic " + base64.b64encode(f"athena:{password}".encode())


async def index(request):
    return FileResponse(dist / "index.html", headers={"Cache-Control": "no-store"})


async def health(request):
    return JSONResponse({"ok": True})


app = Starlette(lifespan=lifespan, routes=[
    Route("/healthz", health),
    Mount("/api", app=api),
    Mount("/assets", app=StaticFiles(directory=dist / "assets")),
    Route("/{path:path}", index),
])



async def private_workspace(request, call_next):
    if request.url.path == "/healthz":
        return await call_next(request)
    if request.headers.get("sec-fetch-site") == "cross-site":
        return Response(status_code=403)
    auth = request.headers.get("authorization", "").encode("latin1")
    token = request.headers.get("x-athena-access", "").encode("latin1")
    if secrets.compare_digest(auth, expected):
        # Never forward the dashboard password to providers or API handlers.
        request.scope["headers"] = [(k, v) for k, v in request.scope["headers"]
                                    if k not in (b"authorization", b"x-athena-access")]
    elif secrets.compare_digest(token, password.encode()):
        request.scope["headers"] = [(k, v) for k, v in request.scope["headers"] if k != b"x-athena-access"]
    else:
        return Response(status_code=401, headers={"WWW-Authenticate": 'Basic realm="Athena"'})
    response = await call_next(request)
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response

app.add_middleware(BaseHTTPMiddleware, dispatch=private_workspace)
