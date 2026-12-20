# -*- coding: utf-8 -*-
"""
养护分析 · 后端代理
把前端的对话请求转发给学校 HiAgent 平台已发布的智能体。
API 密钥只保存在服务器环境变量里，不下发到前端。
"""
import os
import json
import urllib.request
import urllib.error

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

API_KEY = os.environ.get("HIAGENT_API_KEY", "")
BASE_URL = os.environ.get("HIAGENT_BASE_URL", "https://agent.tongji.edu.cn/api/proxy/api/v1/")
APP_ID = os.environ.get("HIAGENT_APP_ID", "")

# 第一次对话时带上的报告上下文（桃浦河桥 2023 定期检查报告，已脱敏）
_HERE = os.path.dirname(os.path.abspath(__file__))
_CONTEXT_PATH = os.path.join(_HERE, "report_context.md")
REPORT_CONTEXT = ""
if os.path.exists(_CONTEXT_PATH):
    with open(_CONTEXT_PATH, encoding="utf-8") as _f:
        REPORT_CONTEXT = _f.read().strip()

app = FastAPI(title="养护分析 API", docs_url=None, redoc_url=None)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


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
    return {"ok": True, "app_id": APP_ID, "key_configured": bool(API_KEY)}


@app.post("/api/chat")
async def chat(req: Request):
    try:
        body = await req.json()
    except Exception:
        return JSONResponse({"error": "invalid json"}, status_code=400)

    message = (body.get("message") or "").strip()
    user_id = body.get("user_id") or "web-user"
    conv_id = body.get("conversation_id")
    if not message:
        return JSONResponse({"error": "message is required"}, status_code=400)

    try:
        is_new = not conv_id
        if not conv_id:
            created = call_agent(
                "create_conversation",
                {"UserID": user_id, "Inputs": {"var": "variable"}},
            )
            conv_id = (created.get("Conversation") or {}).get("AppConversationID")
            if not conv_id:
                return JSONResponse(
                    {"error": "create_conversation failed", "detail": created},
                    status_code=502,
                )

        query = message
        if is_new and REPORT_CONTEXT:
            query = (
                "以下是本次分析的桥梁定期检查报告（结构化整理，已脱敏）。"
                "请先阅读这份材料，再回答用户的问题。\n\n"
                + REPORT_CONTEXT
                + "\n\n---\n\n用户的问题：" + message
            )

        result = call_agent(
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
            "conversation_id": conv_id,
            "answer": answer,
            "meta": {
                "task_id": result.get("task_id"),
                "latency": result.get("latency"),
                "input_tokens": result.get("input_tokens"),
                "output_tokens": result.get("output_tokens"),
            },
        }
    except urllib.error.HTTPError as e:
        detail = ""
        try:
            detail = e.read().decode("utf-8", "ignore")[:500]
        except Exception:
            pass
        return JSONResponse(
            {"error": f"upstream http {e.code}", "detail": detail},
            status_code=502,
        )
    except Exception as e:  # noqa: BLE001
        return JSONResponse({"error": "upstream error", "detail": str(e)[:500]}, status_code=502)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8010)
