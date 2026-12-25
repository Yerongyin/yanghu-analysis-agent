import React, { useState, useRef, useEffect } from "react";
import {
  X,
  UploadCloud,
  Camera,
  FileText,
  Box,
  Plus,
  Trash2,
  Check,
  History,
} from "lucide-react";
import Model, { spans, types, shape } from "./Model";
import "./intake.css";

const localDate = () => {
  const t = new Date();
  return new Date(+t - t.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
const blank = () => ({
  name: "",
  stake: "",
  kind: "桥梁",
  date: localDate(),
  road: "S5 沪嘉高速",
  type: "",
  length_m: "",
  width_m: "",
  spans: "",
  spans_m: "",
});
const row = () => ({
  direction: "",
  component: "",
  code: "",
  location: "",
  defect: "",
  scale: "",
  feature: "",
});
const docfields = {
  page: "页 / 表",
  direction: "方向",
  component: "构件",
  code: "编号",
  location: "位置",
  defect: "病害",
  feature: "特征",
  scale: "标度",
};
const to64 = (file) =>
  new Promise((ok, bad) => {
    const fr = new FileReader();
    fr.onload = () => ok({ name: file.name, data: fr.result.split(",")[1] });
    fr.onerror = () => bad(Error("读取失败"));
    fr.readAsDataURL(file);
  });
async function post(path, body) {
  const res = await fetch("/api/intake/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => null);
    throw Error(
      res.status === 413
        ? "超出上传限制，请减小文件"
        : msg?.detail || "请求失败，请检查文件与服务配置",
    );
  }
  return res.json();
}
function Editor({ label, items, fields, update, highlight, selected }) {
  const [start, set] = useState(0);
  const pos = Math.min(
    start,
    Math.max(0, Math.floor((items.length - 1) / 12) * 12),
  );
  return (
    <details open={label === "病害明细"} className="recordEdit">
      <summary>
        {label} · {items.length}
      </summary>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              {Object.values(fields).map((t) => (
                <th key={t}>{t}</th>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {items.slice(pos, pos + 12).map((r, j) => (
              <tr
                key={j}
                style={{
                  background:
                    highlight && pos + j === selected ? "var(--pale)" : "",
                }}
                onClick={() => highlight?.(pos + j)}
              >
                {Object.keys(fields).map((k) => (
                  <td key={k}>
                    <input
                      aria-label={fields[k]}
                      style={{
                        width:
                          k === "advice"
                            ? 460
                            : k === "feature"
                              ? 190
                              : ["page", "scale"].includes(k)
                                ? 45
                                : 85,
                      }}
                      value={r[k] ?? ""}
                      onChange={(e) =>
                        update(
                          items.map((x, i) =>
                            i === pos + j ? { ...x, [k]: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </td>
                ))}
                <td>
                  <button
                    type="button"
                    title="移除候选"
                    onClick={() =>
                      update(items.filter((_, i) => i !== pos + j))
                    }
                  >
                    <Trash2 />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="actions">
        <button
          onClick={() => {
            update([...items, { page: 1 }]);
            set(Math.floor(items.length / 12) * 12);
            highlight?.(items.length);
          }}
        >
          <Plus />
          补录
        </button>
        {items.length > 12 && (
          <>
            <button disabled={!pos} onClick={() => set(pos - 12)}>
              上一组
            </button>
            {pos + 1} – {Math.min(items.length, pos + 12)}
            <button
              disabled={pos + 12 >= items.length}
              onClick={() => set(pos + 12)}
            >
              下一组
            </button>
          </>
        )}
      </div>
    </details>
  );
}
export default function Intake({
  bridges,
  sources,
  initial,
  close,
  saved,
  inspect,
}) {
  const [mode, M] = useState("site"),
    [meta, B] = useState(blank),
    [bid, I] = useState(initial),
    [pics, F] = useState([]),
    [docs, Q] = useState([]),
    [note, N] = useState(""),
    [site, R] = useState(row),
    [draft, D] = useState(null),
    [err, E] = useState(""),
    [busy, W] = useState(""),
    [sel, S] = useState(0),
    [view, V] = useState("轴测"),
    [done, A] = useState([]);
  const picker = useRef(),
    doc = mode === "doc",
    old = bridges.find((x) => x.id === bid);
  const model = old || meta;
  const guess = {
    component: note.match(
      /伸缩缝|斜拉索|主缆|吊杆|索塔|拱肋|桥台|桥墩|护栏|支座|梁体|桥面铺装|空心板梁|铰缝|梁底/,
    )?.[0],
    defect: note.match(
      /修补后仍开裂|竖向裂缝|横向裂缝|裂缝|开裂|锈胀露筋|破损露筋|破损|堵塞|渗水|析白|脱落|剥落|锈蚀/,
    )?.[0],
    code: note.match(/\d+(?:-\d+)*[#＃]/)?.[0],
    direction: note.match(/上行|下行/)?.[0],
  };
  if (/无明显|未见|未发现|没有|无裂缝/.test(note)) delete guess.defect;
  const entry = { ...site, feature: note };
  for (const k in guess) if (guess[k] && !entry[k]) entry[k] = guess[k];
  const active = doc ? draft?.rows[sel] : entry;
  const [urls, setURLs] = useState([]);
  useEffect(() => {
    const links = pics.map((f) => URL.createObjectURL(f));
    setURLs(links);
    return () => links.forEach((x) => URL.revokeObjectURL(x));
  }, [pics]);
  async function parse(queue) {
    D(null);
    S(0);
    Q(queue);
    E("");
    if (!queue.length) return;
    W("正在读取 " + queue[0].name);
    try {
      const d = await post("preview", { file: await to64(queue[0]) });
      const target =
        bridges.find((x) => x.name === d.meta.name) ||
        (!d.meta.name && bridges.find((x) => x.id === initial));
      B({
        ...blank(),
        ...d.meta,
        kind: d.meta.type?.includes("涵洞") ? "涵洞" : "桥梁",
      });
      I(target?.id || 0);
      D(d);
    } catch (e) {
      E(e.message);
    } finally {
      W("");
    }
  }
  function add(files) {
    const a = [...files];
    E("");
    if (!a.length) return;
    if (doc) {
      if (
        a.some(
          (x) =>
            !/[.](pdf|xlsx|docx|csv)$/i.test(x.name) || x.size > 25 * 1024 ** 2,
        )
      )
        return E("每份报告限 25 MB，支持 PDF、DOCX、XLSX、CSV");
      parse(a);
    } else {
      const all = [...pics, ...a];
      if (
        all.some((x) => !/^image\/(png|jpeg|webp)$/.test(x.type)) ||
        all.length > 6 ||
        all.reduce((v, x) => v + x.size, 0) > 25 * 1024 ** 2
      )
        return E("最多 6 张 JPEG、PNG、WebP，合计不超过 25 MB");
      F(all);
    }
  }
  async function submit() {
    E("");
    W("正在保存…");
    try {
      if (
        doc &&
        old &&
        draft.meta.name &&
        old.name !== draft.meta.name &&
        !confirm("提取桥名与所选档案不同，仍要追加到 " + old.name + " 吗？")
      )
        return;
      if (!old && !meta.name.trim()) throw Error("请填写桥名或关联已有桥梁");
      if (!doc && !note.trim()) throw Error("请填写现场描述");
      const files = await Promise.all(
        (doc ? docs.slice(0, 1) : pics).map(to64),
      );
      const res = await post("save", {
        mode,
        meta: { ...meta, name: old?.name || meta.name },
        bridge_id: bid,
        files,
        note: doc ? "" : note,
        rows: doc ? draft.rows : [entry],
        scores: doc ? draft.scores : [],
        advice: doc ? draft.advice : [],
      });
      const more = doc && docs.length > 1;
      await saved(res, more);
      if (more) {
        A((prev) => [...prev, docs[0].name]);
        await parse(docs.slice(1));
      }
    } catch (e) {
      E(e.message);
    } finally {
      W("");
    }
  }
  function field(k, label, hint, type = "text") {
    return (
      <label key={k}>
        {label}
        <input
          type={type}
          placeholder={hint}
          value={meta[k] || ""}
          onChange={(e) => {
            const v = e.target.value;
            B({
              ...meta,
              [k]: v,
              ...(k === "spans_m" && v
                ? { spans: String(v.split("+").length) }
                : {}),
            });
          }}
        />
      </label>
    );
  }
  return (
    <div className="intakeCover">
      <section className="intake panel" role="dialog" aria-label="新增资料">
        <h3>
          <UploadCloud />
          资料入库
          <button disabled={!!busy} onClick={close}>
            <X />
          </button>
        </h3>
        <div className="actions tabs">
          {[
            ["site", Camera, "现场图文"],
            ["doc", FileText, "上传报告"],
            ["history", History, "入库历史"],
          ].map(([key, Icon, text]) => (
            <button
              disabled={!!busy}
              className={key === mode ? "soft" : ""}
              key={key}
              onClick={() => {
                M(key);
                E("");
                if (key === "site" && draft) {
                  B(blank());
                  I(initial);
                }
                if (key === "doc" && draft) {
                  B({ ...blank(), ...draft.meta });
                  I(bridges.find((x) => x.name === draft.meta.name)?.id || 0);
                }
              }}
            >
              <Icon />
              {text}
            </button>
          ))}
        </div>
        {mode === "history" ? (
          <div className="scroll history">
            {sources.length === 0 && (
              <p>还没有新增资料。原始 44 份报告在桥梁档案中查看。</p>
            )}
            {sources.map((s) => (
              <article key={s.id}>
                <b>{bridges.find((b) => b.id === s.bridge_id)?.name}</b>　
                {s.recorded}　{s.filename}
                <p>{s.note}</p>
                <div className="actions">
                  <button className="soft" onClick={() => inspect(s)}>
                    查看档案
                  </button>
                  {s.kind !== "site" && (
                    <a href={"/api/intake/source/" + s.id} target="_blank">
                      打开原件
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <>
            <div className="intakeGrid">
              <div className="scroll fields">
                <input
                  ref={picker}
                  hidden
                  type="file"
                  multiple
                  key={mode}
                  accept={
                    doc
                      ? ".pdf,.docx,.xlsx,.csv"
                      : "image/jpeg,image/png,image/webp"
                  }
                  onChange={(e) => {
                    add(e.target.files);
                    e.target.value = "";
                  }}
                />
                <button
                  className="dropzone"
                  disabled={!!busy}
                  onClick={() => picker.current.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (!busy) add(e.dataTransfer.files);
                  }}
                >
                  <UploadCloud />
                  {doc ? "选择或拖入报告 · 可多选" : "添加现场照片 · 可拖放"}
                  <small>
                    {doc
                      ? "PDF / DOCX / XLSX / CSV · 每份 25 MB，逐份校对"
                      : "最多 6 张，共 25 MB · 也可只填文字"}
                  </small>
                </button>
                {doc && docs.length > 0 && (
                  <div className="actions">
                    <b>{docs[0].name}</b>
                    <small>剩余 {docs.length} 份</small>
                    <button
                      disabled={!!busy}
                      onClick={() => parse(docs.slice(1))}
                    >
                      跳过
                    </button>
                  </div>
                )}
                {!doc && (
                  <div className="gallery">
                    {urls.map((url, i) => (
                      <button
                        key={url}
                        title="点击移除"
                        onClick={() => F(pics.filter((_, j) => j !== i))}
                      >
                        <img src={url} />
                        <X />
                      </button>
                    ))}
                  </div>
                )}
                {doc && draft && (
                  <div className="draftinfo">
                    病害 {draft.rows.length} 条 · 评定 {draft.scores.length} 条
                    · 建议 {draft.advice.length} 条　请向下校对
                  </div>
                )}
                <h4>01　归属桥梁</h4>
                <div className="formcols">
                  <label>
                    档案
                    <select value={bid} onChange={(e) => I(+e.target.value)}>
                      <option value={0}>＋ 新建桥梁</option>
                      {bridges.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name} · {x.stake}
                        </option>
                      ))}
                    </select>
                  </label>
                  {field("date", "检查日期", "", "date")}
                  {!old && (
                    <>
                      {field("name", "桥名 *", "输入桥梁名称")}
                      {field("stake", "中心桩号", "例如 K15+230")}
                      <label>
                        类别
                        <select
                          value={meta.kind}
                          onChange={(e) => B({ ...meta, kind: e.target.value })}
                        >
                          <option>桥梁</option>
                          <option>涵洞</option>
                        </select>
                      </label>
                      {field("road", "路线", "未核实请留空")}
                      {field("type", "结构形式", "例如 3跨简支梁桥")}
                      {field("spans", "跨数", "1–80", "number")}
                      {field("spans_m", "跨径组合（m）", "13+20+13")}
                      {field("length_m", "桥长（m）", "选填", "number")}
                      {field("width_m", "桥宽（m）", "选填", "number")}
                    </>
                  )}
                </div>
                {!doc ? (
                  <>
                    <h4>02　现场观察</h4>
                    <textarea
                      placeholder="例如：下行 0# 桥台台帽出现竖向裂缝，长度约 3 m。请按实际情况填写。"
                      value={note}
                      onChange={(e) => N(e.target.value)}
                      maxLength={5000}
                    />
                    <div className="formcols">
                      {[
                        "direction",
                        "component",
                        "code",
                        "defect",
                        "location",
                        "scale",
                      ].map((k) => (
                        <label key={k}>
                          {docfields[k]}
                          <input
                            placeholder={
                              guess[k] || (k === "direction" ? "全幅" : "待核")
                            }
                            value={site[k]}
                            onChange={(e) =>
                              R({ ...site, [k]: e.target.value })
                            }
                          />
                        </label>
                      ))}
                    </div>
                    <small>
                      从描述匹配构件和病害词，可手动修改。照片作为佐证，不自动量测。
                    </small>
                  </>
                ) : (
                  draft && (
                    <>
                      <h4>02　校对提取结果</h4>
                      {!draft.rows.length && (
                        <p>
                          未提取到病害。扫描件或非标准模板请补录，也可仅保存档案。
                        </p>
                      )}
                      <details>
                        <summary>文本摘录 · {draft.pages} 页或工作表</summary>
                        <p>{draft.excerpt || "未发现文字层"}</p>
                      </details>
                      <Editor
                        label="病害明细"
                        fields={docfields}
                        items={draft.rows}
                        update={(rows) => D({ ...draft, rows })}
                        highlight={S}
                        selected={sel}
                      />
                      <Editor
                        label="历年评定"
                        fields={{
                          page: "页",
                          direction: "方向",
                          period: "年.月",
                          score: "评分",
                          grade: "等级",
                        }}
                        items={draft.scores}
                        update={(scores) => D({ ...draft, scores })}
                      />
                      <Editor
                        label="报告建议"
                        fields={{ page: "页", advice: "原文" }}
                        items={draft.advice}
                        update={(advice) => D({ ...draft, advice })}
                      />
                    </>
                  )
                )}
              </div>
              <aside className="livePreview">
                <h4>
                  <Box />
                  　实时构件预览
                </h4>
                <div className="liveModel">
                  <Model
                    mini
                    b={{
                      ...model,
                      spans: Math.min(
                        80,
                        Math.max(1, parseInt(model.spans) || spans(model)),
                      ),
                      width_m: Number(model.width_m) || null,
                      length_m: Number(model.length_m) || null,
                    }}
                    row={active?.component ? active : null}
                    view={view}
                  />
                </div>
                {!old && (
                  <div className="typeTabs">
                    {types.map((t) => (
                      <button
                        key={t}
                        className={t === shape(model) ? "primary" : ""}
                        onClick={() =>
                          B({
                            ...meta,
                            kind: t === "箱涵" ? "涵洞" : "桥梁",
                            type: t,
                          })
                        }
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
                <div className="actions">
                  {["轴测", "桥底", "透视", "立面"].map((v) => (
                    <button
                      className={v === view ? "soft" : ""}
                      key={v}
                      onClick={() => V(v)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                <h3>{model.name || "新桥待命名"}</h3>
                <p>
                  {model.stake || "桩号待核"} · {model.spans || spans(model)}{" "}
                  跨示意
                </p>
                <p>
                  {active?.component || "构件待定位"}　{active?.code}　
                  {active?.defect}
                </p>
                <small>
                  切换模板会修改新桥的结构形式。缺少结构参数时使用示意值。只有已知
                  S5 桩号才在沿线定位。保存后打开桥梁孪生，记录标为新增待核。
                </small>
              </aside>
            </div>
            <footer>
              <span role="status">
                {busy ||
                  err ||
                  (done.length
                    ? "本次已保存 " + done.length + " 份"
                    : old
                      ? "追加资料，保留原档案"
                      : "新建档案 · 确认后入库")}
              </span>
              <button
                className="primary"
                disabled={!!busy || (doc && !draft)}
                onClick={submit}
              >
                <Check />
                {doc && docs.length > 1 ? "保存并继续" : "保存并查看模型"}
              </button>
            </footer>
          </>
        )}
      </section>
    </div>
  );
}
