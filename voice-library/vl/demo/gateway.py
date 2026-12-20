"""The public demo's front door: one private sandbox (a copy of the sample library) per visitor.

A visitor is told apart by a random cookie. `GET /` creates a sandbox when there is no valid cookie; every other
request is handed to that sandbox's own copy of the normal app (vl.api.main.create_app). Nothing is logged: no audio,
no file names, no transcripts.
"""
from __future__ import annotations

import threading
import time
from pathlib import Path

from starlette.applications import Starlette
from starlette.middleware.trustedhost import TrustedHostMiddleware
from starlette.responses import JSONResponse
from starlette.routing import Mount
from starlette.staticfiles import StaticFiles

from vl.api.main import WEB_DIR, create_app
from vl.demo.limits import DemoConfig, Pending, UploadPolicy
from vl.demo.sandbox import ID_RE, SandboxStore, make_factory
from vl.jobs import Deps, ImportManager

COOKIE = "ka_demo"
EXPIRED = "Your demo session has ended (it is deleted after an hour of inactivity). Reload the page to start a new one."


class DemoGateway:
    """ASGI app. `models` has .transcriber/.embedder/.tagger (already wrapped by SharedModels); `enricher` is the capped
    Claude enricher; `parser` and `reranker` may be None (Claude not configured)."""

    def __init__(self, cfg: DemoConfig, root: Path, seed_dir: Path, models, enricher, meter=None,
                 parser=None, reranker=None, claude_reason: str | None = None, clock=time.time) -> None:
        self.cfg, self.models, self.enricher, self.meter = cfg, models, enricher, meter
        self.parser, self.reranker, self.claude_reason = parser, reranker, claude_reason
        self.pending = Pending(cfg.queue_cap)
        self.store = SandboxStore(root, seed_dir, self._build, cfg.ttl_min, cfg.max_live)
        self._visits: dict[str, list[float]] = {}   # ip -> times of recent sandbox creations (for the rate limit)
        self._lock = threading.Lock()
        self._clock = clock
        self._deps = Deps(models.transcriber, enricher, models.embedder, models.tagger, meter=meter)
        self._web = StaticFiles(directory=WEB_DIR)
        self.asgi = TrustedHostMiddleware(self._app, allowed_hosts=cfg.allowed_hosts)
        self._sweeper = threading.Thread(target=self._sweep_loop, daemon=True, name="demo-sweeper")
        self._sweeper.start()

    # ---- per-visitor app ----
    def _build(self, box) -> None:
        factory = make_factory(box.dir)
        box.policy = UploadPolicy(self.cfg, self.pending)
        box.manager = ImportManager(factory, box.audio_dir, self._deps, on_file_done=lambda f: self.pending.release(1))
        box.app = create_app(
            factory, embedder=self.models.embedder, parser=self.parser, reranker=self.reranker, audio_root=box.audio_dir,
            claude_unavailable_reason=self.claude_reason, import_manager=box.manager, cache_dir=box.dir / "cache",
            upload_dir=box.dir / "uploads", sync_manager=None, max_minutes=self.cfg.max_seconds / 60, display_name="",
            allowed_hosts=["*"], demo=self.cfg.public(), upload_policy=box.policy)

    def _sweep_loop(self) -> None:
        while True:
            time.sleep(60)
            try:
                self.store.sweep()
            except Exception:  # noqa: BLE001 - the sweeper must never die
                pass

    def _may_create(self, ip: str) -> bool:
        now = self._clock()
        with self._lock:
            recent = [t for t in self._visits.get(ip, []) if now - t < 3600]
            if len(recent) >= self.cfg.new_visitors_per_hour:
                self._visits[ip] = recent
                return False
            recent.append(now)
            self._visits[ip] = recent
            if len(self._visits) > 5000:   # keep the table small
                self._visits = {k: v for k, v in self._visits.items() if v and now - v[-1] < 3600}
            return True

    # ---- ASGI ----
    async def __call__(self, scope, receive, send):
        await self.asgi(scope, receive, send)

    async def _app(self, scope, receive, send):
        if scope["type"] != "http":
            return await JSONResponse({"detail": "Not found"}, status_code=404)(scope, receive, send)
        path, method = scope["path"], scope["method"]
        if path.startswith("/static/") and method in ("GET", "HEAD"):
            scope = {**scope, "path": path[len("/static"):], "root_path": ""}
            return await self._web(scope, receive, send)
        if path == "/healthz":
            return await JSONResponse({"ok": True, "visitors": self.store.count()})(scope, receive, send)
        headers = {k.decode().lower(): v.decode() for k, v in scope["headers"]}
        sid = _cookie(headers.get("cookie", ""), COOKIE)
        box = self.store.get(sid)
        set_cookie = None
        if box is None:
            if path != "/" or method != "GET":
                return await JSONResponse({"detail": EXPIRED}, status_code=401)(scope, receive, send)
            ip = (headers.get("x-forwarded-for", "").split(",")[0].strip()) or (scope.get("client") or ("?",))[0]
            if not self._may_create(ip):
                return await JSONResponse({"detail": "Too many new demo sessions from your network just now. Please try again later."},
                                          status_code=429)(scope, receive, send)
            box = self.store.create()
            set_cookie = f"{COOKIE}={box.id}; Path=/; HttpOnly; SameSite=Lax; Max-Age={int(self.cfg.ttl_min * 60)}"
            if scope.get("scheme") == "https" or headers.get("x-forwarded-proto") == "https":
                set_cookie += "; Secure"
        if path == "/api/demo/reset" and method == "POST":
            box = self.store.reset(box.id)
            return await JSONResponse({"ok": True})(scope, receive, send)
        if path == "/api/demo/delete" and method == "POST":
            self.store.delete(box.id)
            expire = f"{COOKIE}=; Path=/; HttpOnly; Max-Age=0"
            resp = JSONResponse({"ok": True})
            resp.headers.append("set-cookie", expire)
            return await resp(scope, receive, send)
        if path == "/api/import" and method == "POST":
            # refuse oversized uploads before reading them (a body without a length is refused too)
            length = headers.get("content-length")
            limit = self.cfg.max_files * self.cfg.max_bytes + 1024 ** 2
            if length is None or not length.isdigit():
                return await JSONResponse({"detail": "Upload too large or unreadable."}, status_code=411)(scope, receive, send)
            if int(length) > limit:
                return await JSONResponse({"detail": f"That upload is too big for the demo (up to {self.cfg.max_files} files, "
                                                     f"{self.cfg.max_bytes // 1024 ** 2} MB each)."}, status_code=413)(scope, receive, send)
        if set_cookie:
            inner_send = send

            async def send(message):  # noqa: F811 - adds the cookie to the first response
                if message["type"] == "http.response.start":
                    message = {**message, "headers": [*message.get("headers", []), (b"set-cookie", set_cookie.encode())]}
                await inner_send(message)
        await box.app(scope, receive, send)


def _cookie(header: str, name: str) -> str | None:
    for part in header.split(";"):
        k, _, v = part.strip().partition("=")
        if k == name and ID_RE.match(v):
            return v
    return None
