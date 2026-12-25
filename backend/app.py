# -*- coding: utf-8 -*-
"""
养护分析 · 后端代理
把前端的对话请求转发给学校 HiAgent 平台已发布的智能体。
API 密钥只保存在服务器环境变量里，不下发到前端。

登录：cookie 会话（/login 页面 + POST /api/login），替代原来的浏览器 Basic 弹窗。
"""
import asyncio
import hashlib
import hmac
import json
import os
import secrets
import time
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import quote

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse

API_KEY = os.environ.get("HIAGENT_API_KEY", "")
BASE_URL = os.environ.get("HIAGENT_BASE_URL", "https://agent.tongji.edu.cn/api/proxy/api/v1/")
APP_ID = os.environ.get("HIAGENT_APP_ID", "")

app = FastAPI(title="养护分析 API", docs_url=None, redoc_url=None)

if __package__:
    from .bridge_api import router, context, query as db_query
else:
    from bridge_api import router, context, query as db_query
app.include_router(router)

from fastapi.staticfiles import StaticFiles
from starlette.concurrency import run_in_threadpool
from fastapi.middleware.gzip import GZipMiddleware
app.add_middleware(GZipMiddleware, minimum_size=1200)

password = os.getenv("BRIDGE_PASSWORD", "")
if not password:
    raise RuntimeError("Set BRIDGE_PASSWORD before launch")

# ---------------- 登录（cookie 会话） ----------------
COOKIE_NAME = "s5_session"
SESSION_TTL = 7 * 24 * 3600  # 7 天
_SECRET = hashlib.sha256(("s5-session-v1:" + password).encode()).digest()
LOGIN_HTML = (Path(__file__).resolve().parent / "login.html").read_text(encoding="utf-8")


def make_token() -> str:
    exp = str(int(time.time()) + SESSION_TTL)
    sig = hmac.new(_SECRET, exp.encode(), hashlib.sha256).hexdigest()
    return exp + "." + sig


def token_ok(tok: str) -> bool:
    if not tok or "." not in tok:
        return False
    exp, sig = tok.split(".", 1)
    if not exp.isdigit() or int(exp) < time.time():
        return False
    want = hmac.new(_SECRET, exp.encode(), hashlib.sha256).hexdigest()
    return hmac.compare_digest(sig, want)


def safe_next(nxt: str) -> str:
    """只允许站内相对路径，避免开放重定向。"""
    if not nxt or not nxt.startswith("/") or nxt.startswith("//") or nxt.startswith("/login") or nxt.startswith("/api/") or nxt.startswith("/logout"):
        return "/"
    return nxt


@app.get("/login", response_class=HTMLResponse)
def login_page(request: Request, next: str = "/"):
    if token_ok(request.cookies.get(COOKIE_NAME, "")):
        return RedirectResponse(safe_next(next), status_code=302)
    return HTMLResponse(LOGIN_HTML)


@app.post("/api/login")
async def login(request: Request):
    try:
        body = await request.json()
    except Exception:
        return JSONResponse({"error": "invalid json"}, status_code=400)
    if not isinstance(body, dict):
        return JSONResponse({"error": "invalid json"}, status_code=400)
    username = str(body.get("username") or "").strip().lower()
    pw = str(body.get("password") or "")
    ok = username == "engineer" and secrets.compare_digest(pw.encode(), password.encode())
    if not ok:
        await asyncio.sleep(0.6)  # 放慢暴力尝试
        return JSONResponse({"error": "用户名或密码错误"}, status_code=401)
    resp = JSONResponse({"ok": True})
    https = request.headers.get("x-forwarded-proto", "") == "https" or request.url.scheme == "https"
    resp.set_cookie(
        COOKIE_NAME, make_token(), max_age=SESSION_TTL,
        httponly=True, secure=https, samesite="lax", path="/",
    )
    return resp


@app.get("/logout")
def logout():
    resp = RedirectResponse("/login", status_code=302)
    resp.delete_cookie(COOKIE_NAME, path="/")
    return resp


@app.middleware("http")
async def protect(req: Request, call_next):
    path = req.url.path
    if path not in ("/login", "/api/login", "/logout"):
        if not token_ok(req.cookies.get(COOKIE_NAME, "")):
            if path.startswith("/api/"):
                return JSONResponse({"error": "需要登录"}, status_code=401)
            return RedirectResponse("/login?next=" + quote(path, safe=""), status_code=302)
        if path.startswith("/api/intake/") and req.method == "POST":
            length = req.headers.get("content-length", "")
            if not length.isdigit() or int(length) > 40 * 1024 ** 2:
                return JSONResponse({"detail": "请求超过 40 MB 或缺少长度"}, 413)
        if req.method == "POST" and (
            req.headers.get("sec-fetch-site") == "cross-site"
            or not req.headers.get("content-type", "").startswith("application/json")
        ):
            return JSONResponse({"error": "unsupported request"}, 403)
    res = await call_next(req)
    res.headers["Cache-Control"] = "private, no-store"
    res.headers["X-Content-Type-Options"] = "nosniff"
    res.headers["X-Frame-Options"] = "SAMEORIGIN"
    return res


def call_agent(path: str, payload: dict, timeout: int = 180) -> dict:
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        BASE_URL + path,
        data=data,
        method="POST",
        headers={"Apikey": API_KEY, "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


@app.get("/api/health")
def health():
    return {"ok": True, "app_id": APP_ID, "key_configured": bool(API_KEY and APP_ID)}


@app.post("/api/chat")
async def chat(req: Request):
    try:
        body = await req.json()
    except Exception:
        return JSONResponse({"error": "invalid json"}, status_code=400)

    if not API_KEY or not APP_ID: return JSONResponse({"error":"未配置 HiAgent"},503)
    if not isinstance(body,dict) or type(body.get("bridge_id"))!=int or not isinstance(body.get("message"),str): return JSONResponse({"error":"参数错误"},422)
    message = (body.get("message") or "").strip()
    user_id = "s5-web"
    conv_id = body.get("conversation_id")
    if not message or len(message)>3000:
        return JSONResponse({"error": "message is required"}, status_code=400)

    material=None
    if "bridge_id" in body:
        bid=body["bridge_id"]
        if type(bid) is not int or not isinstance(body.get("keyword",""),str):
            return JSONResponse({"error":"bridge_id 需为整数，keyword 需为字符串"},status_code=422)
        # Only reuse conversations previously issued for this bridge.
        if conv_id:
            prefix=f"bridge-{bid}:"
            conv_id=conv_id[len(prefix):] if isinstance(conv_id,str) and conv_id.startswith(prefix) else None
        material=context(bid,body.get("keyword",""))
        if type(body.get("record_id")) is int:
            current=db_query("select id,page,direction,component,code,location,defect,feature,scale,review from defects where bridge_id=? and id=?",(bid,body["record_id"]))
            material+=" 当前选中记录 "+json.dumps(current,ensure_ascii=False)
    elif isinstance(conv_id,str) and conv_id.startswith("bridge-"):
        return JSONResponse({"error":"续聊须提供 bridge_id"},status_code=422)
    try:

        if not conv_id:
            created = await run_in_threadpool(call_agent,
                "create_conversation",
                {"UserID": user_id, "Inputs": {"var": "variable"}},
            )
            conv_id = (created.get("Conversation") or {}).get("AppConversationID")
            if not conv_id:
                return JSONResponse(
                    {"error": "create_conversation failed", "detail": "检查上游配置"},
                    status_code=502,
                )

        query = message
        if material:
            query=material+"\n用户问题："+message
        result = await run_in_threadpool(call_agent,
            "chat_query_v2",
            {
                "Query": query,
                "AppConversationID": conv_id,
                "ResponseMode": "blocking",
                "UserID": user_id,
            },
            timeout=240,
        )
        answer = result.get("answer", "")
        return {
            "conversation_id": f"bridge-{bid}:{conv_id}" if material else conv_id,
            "answer": answer,
            "meta": {
                "task_id": result.get("task_id"),
                "latency": result.get("latency"),
                "input_tokens": result.get("input_tokens"),
                "output_tokens": result.get("output_tokens"),
            },
        }
    except Exception:
        return JSONResponse({"error":"HiAgent 调用失败，请检查配置和网络"},502)

app.mount("/", StaticFiles(directory=Path(__file__).resolve().parents[1]/"ui"/"dist",html=True),name="web")
