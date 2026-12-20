# 养护分析 · 前端

React 19 + Vite + TypeScript。桥梁定期检查报告的养护决策工作台。

## 页面流程

```
登录 → 工作台（新建分析 / 历史分析）
        └─ 新建分析 → 上传材料 → 解析中 → 分析工作区
                                              ├─ 左：养护建议（按紧急重要度排序）
                                              │    └─ 点击 → 建议详情
                                              └─ 右：对话区（调用 /api/chat）
```

- **登录**：演示账号 `engineer / 123456`、`reviewer / 123456`（登录态存 localStorage）
- **工作台**：新建分析入口 + 历史分析列表
- **上传材料**：点击或拖拽上传多份文件；可点「使用示例」直接加载桃浦河桥报告
- **分析工作区**：左宽右窄。左侧建议按「紧急 / 重要 / 一般 / 观察」排序，每条 = 部位 + 措施；
  点进去看「存在的问题 / 建议措施 / 依据 / 费用与时限」
- **选中文字**：在左侧选中任意文字，上方弹出「复制 / 问AI」；点「问AI」把文字引用到对话框
- **对话**：`POST /api/chat`，真实接入学校 HiAgent 智能体；回答做 Markdown 渲染
  - `/api` 不可用时（离线 / 单文件演示版）退回本地规则回复
  - 对话触发的建议增补仍由 `src/data/agent.ts` 的规则处理

## 开发

```bash
pnpm install
pnpm dev
```

打开终端里打印的地址（默认 http://localhost:5173/）。
`vite.config.ts` 里 `/api` 代理到 `https://your-domain.example.com`，本地联调改成 `http://127.0.0.1:8010`。

## 构建

```bash
pnpm build          # 普通构建，产物在 dist/，需要服务器托管
pnpm build:single   # 单文件构建，产物 dist/单页版.html，可双击打开
```

## 目录

```
src/
├── App.tsx              页面路由（login / home / new / workspace，状态驱动）
├── styles.css           全部样式
├── data/
│   ├── mock.ts          账号、历史分析、5 条初始养护建议、初始对话
│   └── agent.ts         前端规则：对话触发的建议增补
└── components/
    ├── Brand.tsx        品牌标识
    ├── Login.tsx        登录页
    ├── Home.tsx         工作台
    ├── NewAnalysis.tsx  上传材料 + 解析进度
    ├── Workspace.tsx    分析工作区（状态与交互，调用 /api/chat）
    ├── SuggestionList.tsx    建议目录
    ├── SuggestionDetail.tsx  建议详情
    ├── ChatPanel.tsx    对话区
    ├── Markdown.tsx     轻量 Markdown 渲染
    ├── SelectionMenu.tsx 划词菜单（复制 / 问AI）
    └── icons.tsx        内联 SVG 图标
```

## 当前状态

- 登录、上传、建议、详情、划词、对话、动态更新：**可用**
- 数据：**模拟数据**（桃浦河桥 2023 定期检查报告，已脱敏，见 `../data/`）
- 对话：**真实**接入学校 HiAgent 智能体（经后端 `/api/chat`）
- 新建分析的上传 / 解析：演示流程，未真正解析文件
- 对话区上传文件：未接入平台

## 部署

`deploy.ps1`（阿里云 ECS 一键部署脚本）与 `deploy/*.conf`（nginx 配置模板）中的
域名 / 实例 ID 已替换为占位符，请自行填写。
