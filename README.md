# 养护分析智能体

> 同济大学《异构数据融合》课程项目 · 城市运营智能体
> 桥梁定期检查报告 → 养护建议（部位 + 措施 + 依据 + 费用 + 时限）

上传一份桥梁定期检查报告，自动整理病害、评定优先级，生成带依据的养护建议；
右侧对话区接入了学校 HiAgent 平台的「养护分析助手」智能体，可以就报告继续追问。

![分析工作区](frontend/screenshots/04-分析工作区.png)

## 功能

- **登录** → **工作台**：新建分析 / 历史分析（演示账号 `engineer / 123456`、`reviewer / 123456`）
- **新建分析**：上传报告（PDF / Word / Excel / CSV）→ 解析进度 → 分析工作区
- **分析工作区**（左宽右窄）
  - 左：养护建议，按「紧急 / 重要 / 一般 / 观察」排序；每条 = 部位 + 措施
  - 点建议 → 详情：存在的问题 / 建议措施 / 依据 / 预估费用 / 建议时限
  - 选中左侧文字 → 浮出「复制 / 问AI」；问AI 把文字引用到对话框
  - 右：对话区，真实调用学校 HiAgent 智能体（DeepSeek-V4.1-Flash）
  - 对话回答支持 Markdown 渲染
- **上下文注入**：新会话第一条消息自动带上桃浦河桥 2023 年定期检查报告（脱敏）的结构化数据

| 登录 | 建议详情 | 问AI 引用 |
|---|---|---|
| ![登录](frontend/screenshots/01-登录.png) | ![详情](frontend/screenshots/05-建议详情.png) | ![引用](frontend/screenshots/06-划词菜单.png) |

## 系统架构

```
┌──────────────── 浏览器 ────────────────┐
│  React 19 + Vite + TypeScript           │
│  frontend/                              │
└──────────────────┬──────────────────────┘
                   │ POST /api/chat
                   ▼
         nginx（同源 /api/ 反代）
                   │ proxy_pass 127.0.0.1:8010
                   ▼
       FastAPI 后端（backend/app.py）
                   │  header: Apikey: $HIAGENT_API_KEY
                   ▼
   同济 HiAgent 平台  /api/proxy/api/v1
     ├─ create_conversation   （无 conversation_id 时）
     ├─ chat_query_v2         （ResponseMode: blocking）
     └─ 首次消息拼入 report_context.md
                   ▼
       智能体「养护分析助手」· DeepSeek-V4.1-Flash
```

## 目录

```
.
├── README.md
├── docs/                        说明文档
│   ├── 系统说明.md              接口 / 数据流 / 上下文注入
│   ├── 智能体说明.md            智能体配置与导入
│   └── 数据说明.md              桃浦河桥报告的数据结构
├── frontend/                    React 19 + Vite 前端
│   ├── src/                     页面与组件
│   ├── screenshots/             界面截图
│   ├── deploy/                  nginx 配置模板（占位符）
│   └── deploy.ps1               一键部署脚本（占位符）
├── backend/                     FastAPI 代理
│   ├── app.py
│   ├── report_context.md        首次对话注入的报告上下文
│   ├── .env.example             环境变量模板
│   └── yanghu-api.service       systemd 单元
├── agent/                       学校平台智能体包
│   ├── 养护分析助手_agent.zip   可导入学校的智能体包
│   └── package/                 包内 yaml 展开（可读）
├── data/                        脱敏后的桃浦河桥数据
└── scripts/                     数据整理 / 智能体打包脚本
```

## 快速开始

### 1. 前端

```bash
cd frontend
pnpm install
pnpm dev
```

默认 `/api` 代理到 `https://your-domain.example.com`（见 `vite.config.ts`）。
本地联调可把代理 target 改成 `http://127.0.0.1:8010`。

### 2. 后端

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
pip install fastapi uvicorn
cp .env.example .env        # 填入 HIAGENT_API_KEY / HIAGENT_APP_ID
uvicorn app:app --host 127.0.0.1 --port 8010
```

### 3. 智能体

用 `agent/养护分析助手_agent.zip` 在学校 HiAgent 平台导入（见 [docs/智能体说明.md](docs/智能体说明.md)）。
平台 API 地址、模型、字段格式见 [docs/系统说明.md](docs/系统说明.md)。

## 需要自己填的占位符

| 占位符 | 含义 |
|---|---|
| `your_hiagent_api_key_here` | 学校 HiAgent 平台「API 密钥」 |
| `your_app_id_here` | 已发布智能体的 APPID |
| `your-domain.example.com` | 部署域名 |
| `your-server-ip` | 服务器公网 IP |
| `your-ecs-instance-id` | 阿里云 ECS 实例 ID |

## 当前状态

| 模块 | 状态 |
|---|---|
| 前端交互（登录 / 上传 / 建议 / 详情 / 划词 / 对话） | ✅ 可用 |
| 对话 | ✅ 真实接入学校 HiAgent 智能体 |
| 左侧 5 条养护建议 | ⚠️ 静态 mock（据桃浦河桥报告整理）；对话触发的增补是前端规则 |
| 新建分析的上传 / 解析 | ⚠️ 演示流程，未真正解析文件 |
| 对话区上传文件 | ❌ 未接入平台（仅文件名进消息） |
| 知识库 / 工具 | ❌ 留空占位 |

## 数据

`data/` 为桃浦河桥 2023 年定期检查报告的结构化整理（已脱敏：单位名、人名、联系方式已去除）：

- `taopu_bridge_2023_clean.json` — 桥梁档案、历年检测、部件评分、32 条病害、趋势、成因、建议
- `taopu_bridge_2023_defects.csv` — 病害明细（32 行）
- `taopu_bridge_2023_clean.md` — 可读版

原始 PDF 报告未包含在本仓库中。详见 [docs/数据说明.md](docs/数据说明.md)。

## 说明

- 所有密钥、服务器地址、实例 ID 均为占位符，请自行填写；`.env` 不入库
- 课程项目，仅供学习使用
