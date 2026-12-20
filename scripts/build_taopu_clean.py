# -*- coding: utf-8 -*-
"""
桃浦河桥 2023 年度定期检查报告 -> 结构化数据 + 脱敏
数据逐项转录自 resources/1.桃浦河桥桥梁定期检查报告（上行2类，下行2类）.pdf
脱敏规则：单位名 -> 角色名；删除人名/电话/邮箱/地址/报告编号/桥梁编码；桥名保留（公共设施）
"""
import json
import csv
import os

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(BASE, "data")
os.makedirs(DATA, exist_ok=True)

# ---------------------------------------------------------------- 桥梁档案
bridge = {
    "name": "桃浦河桥",
    "route": "S5 沪嘉高速",
    "route_name": "沪嘉快速路",
    "route_grade": "省道、高速公路",
    "stake": "11K+797",
    "district": "上海市普陀区",
    "bridge_code": "BR-2023-001",          # 原桥梁编码已匿名化
    "function_type": "公路桥",
    "bridge_type": "3跨简支空心板梁桥",
    "structure_system": "空心板梁",
    "direction": "东西走向，与河道正交",
    "carriages": "分南北两幅（上行/下行），对称设计",
    "built_year": 1988,
    "age_years": 35,
    "design_load": "汽车-超20级",
    "total_length_m": 46.6,
    "span_arrangement": "13.0+20.0+13.0",
    "max_span_m": 20.0,
    "deck_width_m": 26.0,
    "carriageway_width_m": 12.0,
    "spans": 3,
    "beams_per_span": 12,
    "superstructure": "预应力混凝土空心板梁",
    "abutment": "直臂式桥台（0#、3#）",
    "pier": "桩柱式桥墩（1#、2#）",
    "foundation": "柱桩（沉入桩基础）",
    "bearing": "板式橡胶支座",
    "expansion_joint": "型钢伸缩缝（0#、3#台）",
    "pavement": "沥青混凝土",
    "railing": "钢筋混凝土防撞护栏（中护栏/边护栏 等级 SB）",
    "deck_continuity": "墩顶桥面连续构造",
    "design_flood_frequency": "1/100",
    "historical_flood_level_m": 3.5,
    "seismic_coefficient": 0.05,
    "slope": 0.2,
    "clearance_m": 12,
    "navigation_clearance_m": 13,
    "lighting": "有",
    "sidewalk": "未设置",
    "slope_protection": "未设置",
    "regulation_structures": "有",
}

# ---------------------------------------------------------------- 历年检测
history = [
    # 上行
    {"date": "2020-05", "direction": "上行", "overall_score": 89.9, "overall_grade": "2类", "superstructure_grade": "2类", "substructure_grade": "2类"},
    {"date": "2021-05", "direction": "上行", "overall_score": 89.7, "overall_grade": "2类", "superstructure_grade": "2类", "substructure_grade": "2类"},
    {"date": "2022-05", "direction": "上行", "overall_score": 88.0, "overall_grade": "2类", "superstructure_grade": "2类", "substructure_grade": "2类"},
    {"date": "2023-03", "direction": "上行", "overall_score": 88.9, "overall_grade": "2类", "superstructure_grade": "2类", "substructure_grade": "2类"},
    # 下行
    {"date": "2020-05", "direction": "下行", "overall_score": 92.3, "overall_grade": "2类", "superstructure_grade": "1类", "substructure_grade": "2类"},
    {"date": "2021-05", "direction": "下行", "overall_score": 87.4, "overall_grade": "2类", "superstructure_grade": "2类", "substructure_grade": "2类"},
    {"date": "2022-05", "direction": "下行", "overall_score": 90.7, "overall_grade": "2类", "superstructure_grade": "2类", "substructure_grade": "2类"},
    {"date": "2023-03", "direction": "下行", "overall_score": 91.5, "overall_grade": "2类", "superstructure_grade": "2类", "substructure_grade": "2类"},
]

# ---------------------------------------------------------------- 部件评分
# structure: 上部结构/下部结构/桥面系；part: 部件名；score；grade；weight(部件权重)
scores = {
    "上行": {
        "overall_score": 88.9,
        "overall_grade": "2类",
        "structures": [
            {"structure": "上部结构", "score": 88.6, "grade": "2类", "weight": 0.4, "parts": [
                {"part": "上部承重构件", "score": 85.38, "grade": "2类", "weight": 0.70},
                {"part": "上部一般构件", "score": 93.72, "grade": "2类", "weight": 0.18},
                {"part": "支座", "score": 100.00, "grade": "1类", "weight": 0.12},
            ]},
            {"structure": "下部结构", "score": 87.0, "grade": "2类", "weight": 0.4, "parts": [
                {"part": "翼墙、耳墙", "score": 100.00, "grade": "1类", "weight": 0.02},
                {"part": "锥坡、护坡", "score": 100.00, "grade": "1类", "weight": 0.01},
                {"part": "桥墩", "score": 85.00, "grade": "2类", "weight": 0.31},
                {"part": "桥台", "score": 72.50, "grade": "3类", "weight": 0.31},
                {"part": "墩台基础", "score": 100.00, "grade": "1类", "weight": 0.29},
                {"part": "河床", "score": 100.00, "grade": "1类", "weight": 0.07},
            ]},
            {"structure": "桥面系", "score": 93.1, "grade": "2类", "weight": 0.2, "parts": [
                {"part": "沥青铺装", "score": 100.00, "grade": "1类", "weight": 0.44},
                {"part": "伸缩缝装置", "score": 85.00, "grade": "2类", "weight": 0.28},
                {"part": "栏杆、护栏", "score": 75.00, "grade": "3类", "weight": 0.11},
                {"part": "防排水系统", "score": 100.00, "grade": "1类", "weight": 0.11},
                {"part": "照明、标志", "score": 100.00, "grade": "1类", "weight": 0.06},
            ]},
        ],
    },
    "下行": {
        "overall_score": 91.5,
        "overall_grade": "2类",
        "structures": [
            {"structure": "上部结构", "score": 89.6, "grade": "2类", "weight": 0.4, "parts": [
                {"part": "上部承重构件", "score": 87.46, "grade": "2类", "weight": 0.70},
                {"part": "上部一般构件", "score": 91.21, "grade": "2类", "weight": 0.18},
                {"part": "支座", "score": 100.00, "grade": "1类", "weight": 0.12},
            ]},
            {"structure": "下部结构", "score": 91.3, "grade": "2类", "weight": 0.4, "parts": [
                {"part": "翼墙、耳墙", "score": 85.00, "grade": "2类", "weight": 0.02},
                {"part": "锥坡、护坡", "score": 100.00, "grade": "1类", "weight": 0.01},
                {"part": "桥墩", "score": 100.00, "grade": "1类", "weight": 0.31},
                {"part": "桥台", "score": 72.50, "grade": "3类", "weight": 0.31},
                {"part": "墩台基础", "score": 100.00, "grade": "1类", "weight": 0.29},
                {"part": "河床", "score": 100.00, "grade": "1类", "weight": 0.07},
            ]},
            {"structure": "桥面系", "score": 95.8, "grade": "1类", "weight": 0.2, "parts": [
                {"part": "沥青铺装", "score": 100.00, "grade": "1类", "weight": 0.44},
                {"part": "伸缩缝装置", "score": 85.00, "grade": "2类", "weight": 0.28},
                {"part": "栏杆、护栏", "score": 100.00, "grade": "1类", "weight": 0.11},
                {"part": "防排水系统", "score": 100.00, "grade": "1类", "weight": 0.11},
                {"part": "照明、标志", "score": 100.00, "grade": "1类", "weight": 0.06},
            ]},
        ],
    },
}

# ---------------------------------------------------------------- 病害明细
# fields: direction, category(部位), component_type(构件名称), component_code(构件编号),
#         location(病害位置), defect_type(病害类型), feature(病害特征), scale(标度), photo(照片编号), note
defects = []

def add(direction, category, component_type, component_code, location, defect_type, feature, scale, photo, note=""):
    defects.append({
        "id": f"D-{direction[0]}-{len([d for d in defects if d['direction'] == direction]) + 1:03d}",
        "direction": direction,
        "category": category,
        "component_type": component_type,
        "component_code": component_code,
        "location": location,
        "defect_type": defect_type,
        "feature": feature,
        "scale": scale,
        "photo_ref": photo,
        "note": note,
    })

# ---- 上行 · 桥面系
add("上行", "桥面系", "伸缩缝", "0#", "台顶处", "泥沙堵塞", "/", 2, "图1")
add("上行", "桥面系", "伸缩缝", "0#", "锚固区", "破损露筋", "10处，面积0.1㎡", 2, "图2")
add("上行", "桥面系", "伸缩缝", "3#", "台顶处", "泥沙堵塞", "/", 2, "图3")
add("上行", "桥面系", "伸缩缝", "3#", "锚固区", "开裂", "1处，长0.4m", 2, "图4")
add("上行", "桥面系", "栏杆、护栏", "/", "0#台处南侧护栏", "破损", "1处，面积0.01㎡", 2, "图1")
add("上行", "桥面系", "栏杆、护栏", "/", "3#台处南侧护栏", "破损", "1处，面积0.01㎡", 2, "图2")
# ---- 上行 · 上部结构
add("上行", "上部结构", "空心板梁", "3-3#", "梁底跨中", "掉角", "1处，面积0.01㎡", 2, "图1")
add("上行", "上部结构", "空心板梁", "3-4#", "梁底跨中", "掉角", "1处，面积0.01㎡", 2, "/")
add("上行", "上部结构", "空心板梁", "3-2#", "梁底距3#台2.5m", "掉角", "1处，面积0.01㎡", 2, "/")
add("上行", "上部结构", "空心板梁", "3-1#", "梁底", "析白", "/", 2, "图2")
add("上行", "上部结构", "空心板梁", "3-1#", "翼板", "开裂", "1处，长0.2m", 2, "图3")
add("上行", "上部结构", "空心板梁", "/", "3#孔梁底", "烟熏痕迹", "/", 2, "图4")
add("上行", "上部结构", "铰缝", "1-1#", "/", "渗水", "局部", 2, "图1")
add("上行", "上部结构", "铰缝", "3-11#", "/", "渗水", "通长", 2, "图2")
# ---- 上行 · 下部结构
add("上行", "下部结构", "桥墩", "2#", "盖梁", "渗水痕迹", "局部", 2, "图1")
add("上行", "下部结构", "桥台", "0#", "台帽", "渗水痕迹", "/", 2, "图1")
add("上行", "下部结构", "桥台", "0#", "台帽北侧", "锈胀露筋", "1处，面积0.01㎡", 2, "图2")
add("上行", "下部结构", "桥台", "3#", "台帽", "渗水痕迹", "/", 2, "图3")
add("上行", "下部结构", "桥台", "3#", "台帽北侧", "锈胀露筋", "3处，面积0.03㎡", 2, "图4")

# ---- 下行 · 桥面系
add("下行", "桥面系", "伸缩缝", "3#", "台顶", "橡胶条破损", "/", None, "—", "原文文字描述，未列病害表，标度未给出")
# ---- 下行 · 上部结构
add("下行", "上部结构", "空心板梁", "/", "3#孔梁底", "烟熏痕迹", "/", 2, "图1", "检测结论另述：11片梁底板烟熏痕迹")
add("下行", "上部结构", "铰缝", "3-1#、3-2#", "/", "渗水", "通长", 2, "图1")
add("下行", "上部结构", "铰缝", "3-9#、3-10#", "在3#台处", "渗水", "局部", 2, "图2")
# ---- 下行 · 下部结构
add("下行", "下部结构", "翼墙", "0#", "南侧", "外倾", "7cm", 2, "图1")
add("下行", "下部结构", "耳墙", "3#", "南侧", "网裂", "1处，面积2.0㎡", 2, "图2")
add("下行", "下部结构", "桥台", "0#", "台帽在2#梁下", "竖向裂缝", "1条，长3.0m，宽0.10mm", 2, "图1")
add("下行", "下部结构", "桥台", "0#", "台帽在4#梁下", "竖向裂缝", "2条，长4.0m，宽0.10mm", 2, "图2")
add("下行", "下部结构", "桥台", "0#", "台帽在7#梁下", "竖向裂缝", "1条，长2.5m，宽0.10mm", 2, "图3")
add("下行", "下部结构", "桥台", "0#", "台帽在12#梁下", "锈胀露筋", "1处，面积0.01㎡", 2, "/")
add("下行", "下部结构", "桥台", "0#", "台身在4#梁下", "锈胀露筋", "2处，总面积0.02㎡", 2, "图4")
add("下行", "下部结构", "桥台", "3#", "台帽", "渗水痕迹", "/", 2, "图5")
add("下行", "下部结构", "桥台", "3#", "台身在3#～6#梁下", "横向裂缝", "1条，长3.0m，宽0.10mm", 2, "图6")

# ---------------------------------------------------------------- 变化趋势
trends = [
    {"defect": "铰缝渗水", "previous": "4处，通长，对应桥面无纵向裂缝", "current": "4处，通长，对应桥面无纵向裂缝", "trend": "趋向稳定"},
    {"defect": "桥台竖向裂缝", "previous": "共5条竖向裂缝，最大缝宽0.10mm", "current": "台帽共出现4条竖向裂缝，最大缝宽0.1mm", "trend": "趋向稳定"},
    {"defect": "立柱竖向裂缝", "previous": "共3条竖向裂缝，最大缝宽0.10mm", "current": "已维修", "trend": "已维修"},
    {"defect": "翼墙外倾", "previous": "0#台南侧翼墙外倾7cm", "current": "0#台南侧翼墙外倾7cm", "trend": "趋向稳定"},
]

# ---------------------------------------------------------------- 病害成因
causes = [
    {"defect": "上部一般构件铰缝渗水", "cause": "桥面防水层局部失效，造成雨水下渗（渗水处铰缝对应位置桥面未出现纵向开裂）"},
    {"defect": "台帽、台身、立柱的裂缝", "cause": "混凝土不均匀收缩所致"},
    {"defect": "翼墙外倾", "cause": "台后填土不均匀沉降，产生过大侧向土压力，造成翼墙外倾、裂缝"},
]

# ---------------------------------------------------------------- 养护建议（报告原文 6 条）
recommendations = [
    "对混凝土破损、露筋处，先凿除表面疏松混凝土，对钢筋除锈并清洗干净后，用修补砂浆修补。",
    "翼墙外倾：加强观测，外倾较大或发展严重时及时加固；耳墙网裂：采用环氧类材料进行表面封闭处理。",
    "桥台渗水处做好防水措施，保证桥面排水畅通。",
    "桥台存在的裂缝进行封闭处理。",
    "梁底析白区域进行钻孔泄水处理。",
    "定期清理伸缩缝内的杂物。",
]

# ---------------------------------------------------------------- 其他
conclusion = {
    "up_grade": "2类",
    "down_grade": "2类",
    "overall_grade": "2类",
    "overall_text": "上行桥技术状况评定等级为2类，下行桥技术状况评定等级为2类，全桥技术状况综合评定等级为2类。",
    "standard": ["JTG/T H21-2011 公路桥梁技术状况评定标准", "JTG 5120-2021 公路桥涵养护规范"],
    "focus_items": [],
    "maintenance_history": "无专项维修工程和改建、加固工程",
}

# ---------------------------------------------------------------- 输出 JSON
doc = {
    "meta": {
        "dataset_id": "BRIDGE-INSP-2023-001",
        "report_type": "桥梁定期检查报告",
        "inspection_date": "2023-02-28",
        "card_fill_date": "2023-03-11",
        "desensitized": True,
        "desensitization": {
            "removed": ["检测人/审核人/批准人签字", "桥梁工程师/填卡人", "单位地址/电话/传真/邮箱",
                        "检测单位名称", "委托单位名称", "设计单位名称", "施工单位名称", "监理单位名称",
                        "管养单位名称", "报告编号", "桥梁编码", "项目名称中的标段号"],
            "kept": ["桥梁名称", "路线名称", "桩号", "行政区", "全部技术数据"],
            "note": "单位名称统一替换为角色名；如需全匿名，可将桥梁名称替换为'桥梁A'",
        },
    },
    "bridge": bridge,
    "inspection_history": history,
    "scores": scores,
    "defects": defects,
    "trends": trends,
    "causes": causes,
    "recommendations": recommendations,
    "conclusion": conclusion,
}

json_path = os.path.join(DATA, "taopu_bridge_2023_clean.json")
with open(json_path, "w", encoding="utf-8") as f:
    json.dump(doc, f, ensure_ascii=False, indent=2)

# ---------------------------------------------------------------- 输出 CSV
csv_path = os.path.join(DATA, "taopu_bridge_2023_defects.csv")
fields = ["id", "direction", "category", "component_type", "component_code", "location",
          "defect_type", "feature", "scale", "photo_ref", "note"]
with open(csv_path, "w", encoding="utf-8-sig", newline="") as f:
    w = csv.DictWriter(f, fieldnames=fields)
    w.writeheader()
    for d in defects:
        w.writerow(d)

print(f"JSON: {json_path}  ({os.path.getsize(json_path)} bytes)")
print(f"CSV : {csv_path}  ({os.path.getsize(csv_path)} bytes)")
print(f"defects: {len(defects)}  (上行 {sum(1 for d in defects if d['direction']=='上行')}, 下行 {sum(1 for d in defects if d['direction']=='下行')})")
print(f"history: {len(history)}  trends: {len(trends)}  recommendations: {len(recommendations)}")
