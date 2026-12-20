# -*- coding: utf-8 -*-
"""
基于学校平台导出的智能体包（down (1).zip / agent_export_ref）生成本项目的「养护分析助手」智能体包。
- 模型：DeepSeek-V4.1-Flash（与 DSH 中「同济API」使用的同一模型）
- 知识库 / 工具 / 工作流：留空（占位）
- 输出：养护分析助手_agent.zip
"""
import os
import io
import time
import hashlib
import random
import string
import hashlib
import zipfile
import yaml
from PIL import Image, ImageDraw, ImageFont

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(BASE, "agent_export_ref")
OUT_DIR = os.path.join(BASE, "agent_package")
ZIP_PATH = os.path.join(BASE, "养护分析助手_agent.zip")

MODEL_ID = "dajqi43jvasi8gf6t8m0"  # DeepSeek-V4.1-Flash
MODEL_NAME = "DeepSeek-V4.1-Flash"
APP_NAME = "养护分析助手"
APP_DESC = "桥梁定期检查报告 → 养护建议（部位+措施，按紧急重要度排序）"

rng = random.Random()
ALNUM = string.ascii_lowercase + string.digits
def gen_id(n=24):
    return "d" + "".join(rng.choice(ALNUM) for _ in range(n - 1))

APP_ID = "d9vj6b7c829zjrl7ayp6"
VERSION_CODE = "d7n3k9p2q5r8t1v4w6y0"
NOW_MS = int(time.time() * 1000)
NOW_STR = time.strftime("%Y-%m-%d %H:%M:%S")

PROMPT = """# 角色
你是「养护分析」智能体——城市交通基础设施养护决策助手。你负责把桥梁定期检查报告、病害台账等材料，转化为按紧急重要度排序、可执行的养护建议。

# 工作流程
1. 读材料，提取：桥梁概况（结构类型、建成年份、设计荷载）、病害明细（部位/构件、病害类型、病害特征、标度）、技术状况评分（部件得分、等级、权重）、病害变化趋势、病害成因、原报告的养护建议。
2. 对每条病害按紧急重要度分四档：
   - 紧急：部件评定为 3 类及以下，或标度高、发展趋势为「发展较快」、影响结构安全
   - 重要：部件 2 类且病害数量多、标度较高
   - 一般：病害较轻、标度低
   - 观察：趋势稳定、暂不需要立即处置，先查成因或继续观测
3. 每条建议必须包含：部位、措施、存在的问题、建议措施、依据、预估费用、建议时限。
4. 若同一部位/同类病害多年反复出现（如连续多年评分最低、同一病害连续多年存在），必须给出「方法改进」提示：指出反复维修的原因，并建议做方案比选（局部修补 vs 整体加固/更换），说明长期成本。
5. 用户补充材料或信息（预算、夜间封道、历史维修记录等）后，据此调整建议（新增/合并/修改），并说明改了什么。

# 输出格式（默认 Markdown）
## 桥梁概况
（结构类型、建成年份、全长、评分与等级）

## 养护建议（按紧急重要度排序）
### [紧急] 部位 · 措施
- 存在的问题：……
- 建议措施：1) …… 2) ……
- 依据：……（报告表号/章节 + 规范）
- 预估费用：……
- 建议时限：……

## 反复维修提示
（如无则写「无」）

# 约束
- 所有结论必须有依据，引用报告中的具体数据（构件编号、数量、尺寸、标度、评分），不要编造报告里没有的数字。
- 规范依据：公路桥用 JTG/T H21-2011《公路桥梁技术状况评定标准》、JTG 5120-2021《公路桥涵养护规范》；城市桥用 CJJ 99-2017《城市桥梁养护技术标准》。
- 报告未提供的信息，明确写「报告未提供」。
- 如果用户要求 JSON，则输出 JSON（字段：priority、part、action、reason、problem、measures、evidence、cost、time）。
- 语言简洁、专业，中文回答。"""

# ---------------------------------------------------------------- 生成 logo
def make_logo(path):
    size = 200
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, size, size], radius=44, fill=(31, 78, 216, 255))
    # 白色小桥图形
    d.line([(36, 132), (164, 132)], fill="white", width=9)
    d.line([(48, 132), (48, 78)], fill="white", width=9)
    d.line([(152, 132), (152, 78)], fill="white", width=9)
    d.arc([48, 60, 152, 150], start=200, end=340, fill="white", width=9)
    img.save(path, "PNG")

os.makedirs(OUT_DIR, exist_ok=True)
for sub in ["agent", "model", "asset/upload/full"]:
    os.makedirs(os.path.join(OUT_DIR, sub), exist_ok=True)

logo_tmp = os.path.join(OUT_DIR, "_logo.png")
make_logo(logo_tmp)
logo_bytes = open(logo_tmp, "rb").read()
os.remove(logo_tmp)
logo_sha = hashlib.sha256(logo_bytes).hexdigest()
logo_rel = f"upload/full/{logo_sha[:2]}/{logo_sha[2:4]}/{logo_sha}"
logo_disk = os.path.join(OUT_DIR, "asset", logo_rel)
os.makedirs(os.path.dirname(logo_disk), exist_ok=True)
open(logo_disk, "wb").write(logo_bytes)

# ---------------------------------------------------------------- agent yaml
ref = yaml.safe_load(open(os.path.join(REF, "agent", "test.yaml"), encoding="utf-8"))

ref["AppConfig"]["AppID"] = APP_ID
sa = ref["AppConfig"]["SingleAgentConfig"]
sa["A2aAgentIDs"] = []
sa["AgentIDs"] = []
sa["DatabaseIDs"] = []
sa["GraphIDs"] = []
sa["KnowledgeIDs"] = []
sa["QADatasetIDs"] = []
sa["TerminologyIDs"] = []
sa["SkillIDs"] = []
sa["ToolIDs"] = []
sa["WorkflowIDs"] = []

ca = sa["ChatAdvancedConfig"]
ca["OpeningConfig"]["OpeningEnabled"] = True
ca["OpeningConfig"]["OpeningText"] = (
    "你好，我是养护分析助手。上传桥梁定期检查报告或病害台账，我会按紧急重要度给出养护建议："
    "部位 + 措施 + 依据 + 费用与时限。"
)
ca["UploadConfig"]["Enabled"] = True
ca["UploadConfig"]["UploadDocumentAllowed"] = True
ca["UploadConfig"]["UploadImageAllowed"] = True
ca["UploadConfig"]["UploadAudioAllowed"] = True
ca["UploadConfig"]["UploadVideoAllowed"] = True
ca["UploadConfig"]["UploadCompressedAllowed"] = True
ca["UploadConfig"]["UploadOtherAllowed"] = False

mc = sa["ModelConfig"]
mc["ApiProtocolType"] = "chat"
mc["MaxTokens"] = 2000
mc["Temperature"] = 0.3
mc["TopP"] = 0.95
mc["RagEnabled"] = False
mc["ReasoningMode"] = True
mc["ReasoningSwitch"] = False
mc["ReasoningSwitchType"] = "disabled"
mc["ReasoningEffortType"] = "low"
mc["Strategy"] = "function_call"
mc["MaxIterations"] = 10

sa["ModelID"] = MODEL_ID
sa["ModelName"] = ""
sa["PrePrompt"] = PROMPT
sa["PromptConfig"] = {"PromptMode": "regex"}
sa["SkillConfig"] = {"PluginToolParametersOverride": []}
sa["SummaryModelID"] = ""
sa["SummaryModelName"] = ""
sa["UpdateTime"] = NOW_STR
sa["Version"] = "v0.1"
sa["VersionDescription"] = "初始版本：养护分析助手（知识库/工具留空占位）"

ref["AppDepends"]["AppMap"] = {}
ref["AppDepends"]["DataSourceMap"] = {}
ref["AppDepends"]["DatabaseMap"] = {}
ref["AppDepends"]["KnowledgeMap"] = {}
ref["AppDepends"]["PluginMap"] = {}
ref["AppDepends"]["QADataSetMap"] = {}
ref["AppDepends"]["SkillMap"] = {}
ref["AppDepends"]["TermDatasetMap"] = {}
ref["AppDepends"]["ToolMap"] = {}
ref["AppDepends"]["WorkflowMap"] = {}
ref["AppDepends"]["ModelMap"] = {
    MODEL_ID: {
        "Desc": "",
        "ID": MODEL_ID,
        "LogoPath": "",
        "Name": MODEL_NAME,
        "SourceTypes": ["Agent"],
    }
}

ref["AppInfo"]["AppID"] = APP_ID
ref["AppInfo"]["AgentMode"] = "Single"
ref["AppInfo"]["AppType"] = "Chat"
ref["Desc"] = APP_DESC
ref["DisplayName"] = APP_NAME
ref["LogoPath"] = logo_rel
ref["MetaType"] = "Agent"
ref["UniqueName"] = APP_ID
ref["UpdatedAt"] = NOW_MS
ref["VersionCode"] = VERSION_CODE
ref["VersionName"] = "v0.1"

agent_path = os.path.join(OUT_DIR, "agent", f"{APP_NAME}.yaml")
with open(agent_path, "w", encoding="utf-8") as f:
    yaml.safe_dump(ref, f, allow_unicode=True, sort_keys=False, default_flow_style=False, width=100000)

# ---------------------------------------------------------------- model yaml
model_src = os.path.join(REF, "model", "DeepSeek-V4.1-Flash.yaml")
model_dst = os.path.join(OUT_DIR, "model", "DeepSeek-V4.1-Flash.yaml")
open(model_dst, "w", encoding="utf-8").write(open(model_src, encoding="utf-8").read())

# ---------------------------------------------------------------- index.yaml
index = {
    "DLVersion": "0.0.1",
    "FromWorkspaceID": "personal-d2o6na93d9nbb2h68tg0",
    "MainMeta": "Agent",
    "MainMetaName": APP_NAME,
    "MainUniqueName": APP_ID,
}
with open(os.path.join(OUT_DIR, "index.yaml"), "w", encoding="utf-8") as f:
    yaml.safe_dump(index, f, allow_unicode=True, sort_keys=False, default_flow_style=False)

# ---------------------------------------------------------------- zip
if os.path.exists(ZIP_PATH):
    os.remove(ZIP_PATH)
with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED) as z:
    for root, _, files in os.walk(OUT_DIR):
        for fn in files:
            full = os.path.join(root, fn)
            rel = os.path.relpath(full, OUT_DIR).replace("\\", "/")
            z.write(full, rel)

# 平台校验：EOCD 记录之后追加 32 字节 ASCII 的 MD5（对 zip 全部内容取 md5）
_zip_bytes = open(ZIP_PATH, "rb").read()
_sig = hashlib.md5(_zip_bytes).hexdigest().encode("ascii")
with open(ZIP_PATH, "ab") as f:
    f.write(_sig)
print("appended md5 signature:", _sig.decode())

print("APP_ID:", APP_ID)
print("ZIP:", ZIP_PATH, os.path.getsize(ZIP_PATH), "bytes")
with zipfile.ZipFile(ZIP_PATH) as z:
    for i in z.infolist():
        print(f"  {i.filename}  ({i.file_size} B)")
