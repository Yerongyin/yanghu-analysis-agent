# -*- coding: utf-8 -*-
import json, os

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(BASE, "data")
doc = json.load(open(os.path.join(DATA, "taopu_bridge_2023_clean.json"), encoding="utf-8"))
b = doc["bridge"]

L = []
L.append("# 桃浦河桥 · 桥梁定期检查数据（脱敏版）\n")
L.append("> 数据来源：2023 年度桥梁定期检查报告（已脱敏：单位名称、人名、联系方式、报告编号均已去除）  ")
L.append(f"> 检测日期：{doc['meta']['inspection_date']}　依据：{'、'.join(doc['conclusion']['standard'])}\n")

L.append("## 1 桥梁档案\n")
L.append("| 字段 | 值 |")
L.append("|---|---|")
rows = [
    ("桥梁名称", b["name"]), ("路线", f"{b['route']}（{b['route_name']}，{b['route_grade']}）"),
    ("桩号", b["stake"]), ("行政区", b["district"]), ("桥梁类型", b["bridge_type"]),
    ("结构体系", b["structure_system"]), ("跨径组合", f"{b['span_arrangement']} m（{b['spans']} 跨）"),
    ("桥长 / 桥宽", f"{b['total_length_m']} m / {b['deck_width_m']} m"), ("车道宽度", f"{b['carriageway_width_m']} m"),
    ("建成年份", f"{b['built_year']} 年（桥龄约 {b['age_years']} 年）"), ("设计荷载", b["design_load"]),
    ("上部结构", b["superstructure"]), ("下部结构", f"{b['abutment']}；{b['pier']}；{b['foundation']}"),
    ("支座", b["bearing"]), ("伸缩缝", b["expansion_joint"]), ("桥面铺装", b["pavement"]),
    ("护栏", b["railing"]), ("人行道", b["sidewalk"]), ("照明", b["lighting"]),
    ("分幅", b["carriages"]),
]
for k, v in rows:
    L.append(f"| {k} | {v} |")
L.append("")

L.append("## 2 历年检测（2020–2023）\n")
L.append("| 方向 | 日期 | 总体评分 | 总体等级 | 上部结构 | 下部结构 |")
L.append("|---|---|---|---|---|---|")
for h in doc["inspection_history"]:
    L.append(f"| {h['direction']} | {h['date']} | {h['overall_score']} | {h['overall_grade']} | {h['superstructure_grade']} | {h['substructure_grade']} |")
L.append("")

L.append("## 3 部件评分（2023）\n")
for d in ["上行", "下行"]:
    s = doc["scores"][d]
    L.append(f"### {d} · 总体 {s['overall_score']} 分（{s['overall_grade']}）\n")
    L.append("| 结构 | 结构得分/等级/权重 | 部件 | 得分 | 等级 | 部件权重 |")
    L.append("|---|---|---|---|---|---|")
    for st in s["structures"]:
        first = True
        for p in st["parts"]:
            if first:
                L.append(f"| {st['structure']} | {st['score']} / {st['grade']} / {st['weight']} | {p['part']} | {p['score']} | {p['grade']} | {p['weight']} |")
                first = False
            else:
                L.append(f"|  |  | {p['part']} | {p['score']} | {p['grade']} | {p['weight']} |")
    L.append("")

L.append(f"## 4 病害明细（共 {len(doc['defects'])} 条）\n")
L.append("| 编号 | 方向 | 部位 | 构件 | 构件编号 | 位置 | 病害类型 | 病害特征 | 标度 | 照片 |")
L.append("|---|---|---|---|---|---|---|---|---|---|")
for d in doc["defects"]:
    L.append(f"| {d['id']} | {d['direction']} | {d['category']} | {d['component_type']} | {d['component_code']} | {d['location']} | {d['defect_type']} | {d['feature']} | {d['scale'] if d['scale'] else '—'} | {d['photo_ref']} |")
L.append("")

L.append("## 5 主要病害变化趋势\n")
L.append("| 病害 | 上次检查 | 本次检查 | 趋势 |")
L.append("|---|---|---|---|")
for t in doc["trends"]:
    L.append(f"| {t['defect']} | {t['previous']} | {t['current']} | {t['trend']} |")
L.append("")

L.append("## 6 病害成因（报告原文）\n")
for c in doc["causes"]:
    L.append(f"- **{c['defect']}**：{c['cause']}")
L.append("")

L.append("## 7 养护建议（报告原文 6 条）\n")
for i, r in enumerate(doc["recommendations"], 1):
    L.append(f"{i}. {r}")
L.append("")

L.append("## 8 脱敏说明\n")
L.append("- 已删除：检测人/审核人/批准人签字、桥梁工程师/填卡人、单位地址/电话/传真/邮箱、检测/委托/设计/施工/监理/管养单位名称、报告编号、桥梁编码、项目名称中的标段号")
L.append("- 保留：桥梁名称、路线名称、桩号、行政区、全部技术数据")
L.append("- 如需全匿名，可将桥梁名称替换为「桥梁A」")
L.append("")

md = "\n".join(L)
out = os.path.join(DATA, "taopu_bridge_2023_clean.md")
open(out, "w", encoding="utf-8").write(md)
print("MD:", out, len(md), "chars")
