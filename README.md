# 桥养智析 | S5 沪嘉高速桥涵养护工作台

交付给 agent.xijuworks.xyz 的部署说明。基于 2023 年定检资料和原仓库 e4fa984 的 FastAPI 代理，新建 React、Three.js 单页界面。ui/dist 已编译，服务端只需要 Python。适用于域名根路径，页面与 /api/ 由同一个服务处理。无需公网地图服务或地图密钥。

**交接前请确认资料授权**。完整版含原始定检报告、现场照片、水印、坐标、单位与人员信息。仅在获准的团队内私下传递。不要提交 data、.env、部署压缩包、测试截图到公开仓库。不要用 Nginx 静态暴露项目根目录。不要把任何模型密钥放进前端。只在 HTTPS 或本机使用。团队共用口令登录（站内登录页 + HttpOnly Cookie 会话，7 天有效，可随时 `/logout` 退出），所有登录用户均能阅读全部原件，缺少个人权限、审计与多租户隔离；正式开放前请接入单位身份网关及访问限流。

## 登录页与转场动效

- **登录**：未登录访问页面 → 302 到 `/login?next=...`；未登录访问 `/api/*` → 401 JSON（不再带 `WWW-Authenticate`，浏览器不会弹系统登录框）。`POST /api/login {username, password}` 校验通过后写入 `s5_session` Cookie（HMAC-SHA256 签名，7 天，HttpOnly / SameSite=Lax / HTTPS 下 Secure）；顶栏右侧「退出」→ `/logout` 清 Cookie 回登录页。用户名 `engineer`，密码来自 `.env` 的 `BRIDGE_PASSWORD`。
- **登录页** `backend/login.html`：深色科技风 —— 星空 + 城市地图（18 个桥梁光点 / 桥名标签）+ 斜拉桥 + 水波 + HUD 状态文字；含密码显示切换、错误抖动、加载态。
- **转场动效** `window.S5FX`（内联于 `login.html` 与 `ui/dist/index.html`）：全屏 14px 小方块 → 扩散切线从中心扫过 → 方块被切开悬浮（0.5s）→ 按 0.2s 快速掉落消失，露出页面。三处使用：登录页入场、登录成功（把登录页拍成快照当镜面碎裂）、首页入场。
- 截图：[登录页](docs/screenshots/login.jpg)、[碎裂瞬间](docs/screenshots/login-shatter.jpg)；实现细节与调参见 [docs/登录与转场动效.md](docs/登录与转场动效.md)。

## 新版 · 现场图文、文档解析和新桥可视化

从原版升级时请同时替换 backend、ui/dist、启动配置和依赖，重新执行 pip install -r backend/requirements.txt。Nginx 旧配置的 64k 会阻止上传，按 nginx.location.conf 改为 40m，检查上层代理的请求体和超时设置。先在测试环境试传。原始 data 文件夹继续保留。

1. 点击顶部「新增资料」，或在「分析助手」侧栏选择为当前桥追加资料。新建可直接切换简支梁桥、连续箱梁、斜拉桥、悬索桥、拱桥、箱涵。切换模板会填写新桥结构形式。选已有档案时只追加观察和文档，不重写基础参数。
2. 现场图文支持 0–6 张 JPEG、PNG、WebP，总计最多 25 MB，每张不超过 2500 万像素。每组图片对应一条观察，文字必填，可直接只填文字。系统从描述匹配构件、编号和病害词，未提供时标记待定位。图像为佐证，不做图像测量。主图显示在台账中，更多图在模型右侧资料条目展开。现场图缩放并转存 JPEG，保留原图请另行归档。
3. 上传报告支持多选 PDF、DOCX、XLSX、CSV，逐份预览校对。每份不超过 25 MB，一份只对应一座桥。PDF 最多 200 页。表格建议列名为 桥名、路线、中心桩号、检测日期、结构形式、跨数、桥长、桥宽、方向、构件名称、构件编号、病害位置、病害类型、病害特征、标度。日期建议 YYYY-MM-DD，长度宽度为米。CSV 用 UTF-8 或 GB18030。报告保留原件，可从入库历史查看。
4. 优先提取标准病害表，无表时以关键词找最多 100 条正文候选。历史评分和建议按已有报告章节匹配。结果可能遗漏、重复、混入建议或错配方向。必须逐项核对，可改、删或新增候选行。DOCX 无稳定页码，XLSX 编号为工作表序号。扫描件没有 OCR，需要手填；新版不会自动提取报告内嵌照片。可另以图文模式补充。校对后再提交，暂不提供已保存资料的删除或改写界面。
5. 新档案可填跨数、总长、宽度、跨径组合（如 12+16+16+12，单位米）。填写时预览随参数更新，缺省使用示意值。新桥若路线包含 S5 或沪嘉且有 K15+230 格式的桩号则按顺序进入示意线路，否则在名录和矩阵中显示。单桥、观察、评定、建议和来源随保存一并写入，当前页立即刷新并打开模型，其他活跃网页约 8 秒检查一次新增版本。多选时最后一份保存后进入模型。历史资料入口在新增资料 → 入库历史。

### 必须持久化 state

- 原始 data/yanghu.db 保持只读。首次启动自动将底库复制到 state/workspace.db 并扩展新表，之后使用该工作库。新资料、文档和照片存于工作库中，原始 PDF 和照片仍从 data 读取。底库替换不会自动合并，禁止以旧快照覆盖工作库。备份时停服后同时保存 state 和 data，升级时把原 state 挂回同一路径。监控磁盘容量。
- Python 服务需要可写的 state 目录。Linux systemd 首次启动前可执行 sudo install -d -m 700 -o s5 -g s5 /opt/s5/S5-Bridge/state 。需要自定义目录可指定 BRIDGE_STATE 绝对路径。Docker Compose 方式首次启动前执行 sudo install -d -m 700 -o 10001 -g 10001 ./state 。挂载本地磁盘，文件系统需支持 SQLite 锁及同目录硬链接。服务端不要并行启动多个导入进程。
- 已登录者都能追加资料并查看他人上传的原件，适合授权小组。不要开放匿名访问。上传的文档按不可信材料处理，仅在受控环境打开。跨桥重名或同名不同线路请显式区分档案名称。重复文件按内容拦截；批次每份独立提交。聊天可能传出新增文字及报告摘要，启用前确认授权。

## 1. 解压与检查

在 S5-Bridge 目录运行命令。完整版包含 data/yanghu.db、data/reports/（44 份 PDF）、data/photos/（1396 张）。纯代码包需另行挂载这三个文件或目录，结构不变。旧一期数据可直接作为 data 目录；也可为本机设置 YANGHU_DB 为数据库绝对路径，reports 和 photos 必须在数据库同级。

    python verify.py

脚本核对数据库、44 份 PDF 的 SHA-256、照片存在性及堵塞记录统计。基准只适用于本次快照。Linux 下可用 python3。用 UTF-8 兼容工具解压；如中文文件名乱码请先重新解压。

## 2. 本地运行与演示

建议 Python 3.11 或 3.12。在解压目录创建独立虚拟环境。Windows PowerShell 依次执行

    python -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
    .\.venv\Scripts\python.exe run.py

Linux / macOS 依次执行

    python3 -m venv .venv
    .venv/bin/python -m pip install -r backend/requirements.txt
    .venv/bin/python run.py

第一次启动按提示输入临时强密码，输入不回显。浏览器打开 http://127.0.0.1:18110/ ，会先看到带碎裂转场的登录页，用户名 engineer，密码为自己刚设的值。Ctrl+C 停止。建议 Chrome 或 Edge 桌面版并启用 WebGL2，宽屏浏览最佳。复制 .env.example 为 .env 可固定配置，密码建议用随机 32 字节十六进制字符串，不加引号。S5_PORT 可调整本机端口。无需 HiAgent 密钥即可查看全部资产、执行本地指令和生成清单。

## 3. 服务器部署

先保留旧站点和 Nginx 配置备份。在独立目录使用新端口预演，不直接覆盖当前业务。若已有其他服务使用 /api/，务必将整站及 /api/ 一起迁移到本服务或改用独立子域名。

推荐使用上面的 Linux Python 方式。以下假设目录 /opt/s5/S5-Bridge，服务账号 s5 已有目录读取权限，普通用户不可读 .env。生成密码后通过安全渠道交给使用者，勿粘贴到群聊或仓库。

    cp .env.example .env
    chmod 600 .env
    openssl rand -hex 32

将生成值写入 .env 的 BRIDGE_PASSWORD。参考 systemd 单元，保存为 /etc/systemd/system/s5.service，按实际账号和路径修改。

    [Unit]
    Description=S5 Bridge
    After=network.target

    [Service]
    User=s5
    WorkingDirectory=/opt/s5/S5-Bridge
    ExecStart=/opt/s5/S5-Bridge/.venv/bin/python run.py
    Restart=on-failure
    NoNewPrivileges=true

    [Install]
    WantedBy=multi-user.target

    sudo systemctl daemon-reload
    sudo systemctl enable --now s5
    curl -i http://127.0.0.1:18110/api/health            # 未登录 → 401 {"error":"需要登录"}
    curl -i http://127.0.0.1:18110/login                 # 登录页 → 200 HTML
    curl -i -c /tmp/s5.cookie -H 'Content-Type: application/json' \
         -d '{"username":"engineer","password":"<BRIDGE_PASSWORD>"}' \
         http://127.0.0.1:18110/api/login                # → 200 {"ok":true} + Set-Cookie: s5_session=...
    curl -s -b /tmp/s5.cookie http://127.0.0.1:18110/api/health   # → 200 {"ok":true,...}
    curl -i -b /tmp/s5.cookie http://127.0.0.1:18110/logout      # → 302 /login，清除 Cookie

未登录访问 `/` 预期 302 到 `/login?next=%2F`；`/api/health` 预期 401。登录成功凭 Cookie 访问全部接口。排错可用 journalctl -u s5。也可改用 Docker Compose，二选一。Docker 方式在 .env 填好密码后执行 docker compose up -d --build，确认容器 UID 10001 可读 data 并且挂载为只读。Docker 内部端口 8010，宿主机仍为 127.0.0.1:18110。镜像仅包含代码和 ui/dist，数据不进镜像。

将 nginx.location.conf 中 location / 内容合并到已有的 agent.xijuworks.xyz HTTPS server，保留现有证书配置，避免重复 location。去掉旧的冲突 /api/ 反代规则。确保 Cookie 与 X-Forwarded-Proto 透传（登录 Cookie 的 Secure 属性依赖它），无 CDN 公共缓存。Nginx 若也运行在容器内，请改为同一私有网络内的服务地址。执行 nginx -t，成功后再 reload。验收登录、报告、照片、三维和 CSV 后再停旧服务。出现问题时恢复原反代配置并 reload。

## 4. 智能体

顶部搜索框或 Ctrl+K 支持本地规则查询。试试“检查全线伸缩缝堵塞”“定位桃浦河桥桥底裂缝”“查找修补后仍开裂”。全线概览中点击匹配数进入图谱，记录点击桥名进入模型，照片可放大，页码链接打开原 PDF。模型支持滚轮、拖动与六种视角。点击构件可筛选该类记录。计划页能批量加入、标记状态及导出 CSV。计划仅在当前浏览器 localStorage 保存，换电脑、清理浏览器或更换域名不会同步，不用于多人并发派工。

在获准向学校平台传输数据后，按原项目约定填写 .env 的 HIAGENT_API_KEY、HIAGENT_APP_ID 和 HIAGENT_BASE_URL（保留结尾 /），重启服务。服务器须可达学校接口。分析助手侧栏才用于自由提问；未配置时提供本地指令和原文建议。配置状态仅表示环境变量存在。后端调用 create_conversation 和 chat_query_v2，每次发送问题、当前选中记录、桥梁基本摘要、全桥病害分类统计、历年评定、报告建议和最多 35 条样本。不会自动上传 PDF 与照片。换桥重置会话。整批统计以数据库和图谱为准。不要在问题中输入敏感资料。

## 5. 数据边界

- 44 座桥涵，原编号 7 缺失，26 号 Excel 与 PDF 同名不重复导入。1,675 条为 1,605 行表格记录及 70 条正文观察，含维修痕迹，128 条优先复核。橙点表示存在待核记录。热图基于构件分类按数量着色，不是风险等级。24 座 73 条来自构件含伸缩缝且病害含堵塞。
- 地图为生成的城市背景与按桩号次序布置的示意点，非导航底图、非精确等比例里程。两座缺桩号单独列出。模型归一化绘制，桃浦河桥跨比按 13+20+13，其他桥按跨数近似等分，缺失参数采用示意值。新桥优先使用填入的跨径比例。已有涵洞按箱涵简化，连续箱梁建模为连续梁体，其他资料不足时使用梁桥模板。索塔、缆索和拱肋均为几何示意。橙色定位到构件类别或编号，非真实病害坐标。未接入实时传感器。底部矩阵桥号为文件编号。
- 历年评定 253 条，40 份报告有该表。跨年综合评分不能证明维修成效。复盘页检出“修补后仍开裂”两条原文线索，缺工单、验收、复测时不做有效性判决。建议来自原报告，不能替代当下复检和专业审批。候选照片与数量均须核对原 PDF。
- 支持新资料追加。暂无真实排班、预算预测或工单回写功能。原项目旧前端、模拟登录和模拟上传未并入本交付。

## 6. 维护

- backend/app.py 负责鉴权（cookie 会话 / 登录页 / 登出）、代理与静态托管。backend/login.html 是登录页（含 S5FX 碎裂转场引擎）。backend/bridge_api.py 只读查询 SQLite。数据接口包括 GET /api/dataset、/api/bridges、/api/bridges/1、/api/bridges/1/defects、/api/photos/1、/api/report/1 和 POST /api/chat；鉴权接口 GET /login、POST /api/login、GET /logout。
- 如需改界面，使用 Node 22.12+，进入 ui 执行 npm ci 及 npm run build，再重启后端或重建容器。开发服务器默认需同源 API，请优先通过 run.py 查看构建结果。ui/main.jsx 管理数据和交互，Model.jsx 管理三维，style.css 管理布局和主题。
- 转场动效与登录页调参：`docs/登录与转场动效.md`（`S5FX.shatter` 的 wave / hover / fall 参数、方块大小、快照原理）。
- 默认 Python 方式已完成本地浏览器及接口检查。HiAgent 仅模拟上游接口，未用真实密钥联调。Compose 配置已检查，Docker 和域名反代需在目标环境验证。

可选回归测试：在虚拟环境执行 python -m pip install httpx 后执行 python test_api.py。测试强制模拟模型响应，不读真实密钥。
