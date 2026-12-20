# 养护分析 · 后端（HiAgent 代理）

把前端对话转发到学校 HiAgent 平台已发布的智能体「养护分析助手」。

## 文件

- `app.py` — FastAPI 应用
- `report_context.md` — 首次对话注入的报告上下文（桃浦河桥 2023 报告，脱敏）
- `.env.example` — 环境变量模板（复制为 `.env` 后填值）
- `yanghu-api.service` — systemd 单元

## 环境变量

```
HIAGENT_API_KEY=your_hiagent_api_key_here
HIAGENT_BASE_URL=https://agent.tongji.edu.cn/api/proxy/api/v1/
HIAGENT_APP_ID=your_app_id_here
```

## 接口

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/health` | `{ok, app_id, key_configured}` |
| POST | `/api/chat` | body：`{message, user_id, conversation_id?}` → `{conversation_id, answer, meta}` |

## 运行

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
pip install fastapi uvicorn
cp .env.example .env
uvicorn app:app --host 127.0.0.1 --port 8010
```

## 请求流程

```
POST /api/chat {message, user_id, conversation_id?}
   ├─ 无 conversation_id → create_conversation → AppConversationID
   ├─ 第一条消息：把 report_context.md 拼进 Query
   └─ chat_query_v2 (ResponseMode=blocking) → answer
```

- 请求头：`Apikey: <HIAGENT_API_KEY>`（不是 `Authorization: Bearer`）
- 字段：`UserID` / `AppConversationID` / `Query` / `ResponseMode` / `Inputs`

## 部署（参考）

```bash
# /opt/yanghu-api/app.py, report_context.md, .env (chmod 600)
cp yanghu-api.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now yanghu-api
```

nginx 加 `location /api/ { proxy_pass http://127.0.0.1:8010/api/; proxy_read_timeout 300s; }`。

## 运维

```bash
systemctl status yanghu-api
systemctl restart yanghu-api
journalctl -u yanghu-api -n 50 --no-pager
curl http://127.0.0.1:8010/api/health
```
