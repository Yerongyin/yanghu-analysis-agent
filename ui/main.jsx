import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Map,
  Box,
  Layers,
  ClipboardList,
  History,
  Search,
  ChevronRight,
  ArrowUpRight,
  FileText,
  X,
  Plus,
  Minus,
  Check,
  Download,
  Sun,
  Moon,
  Send,
  Route,
  ChartNoAxesColumn,
  ScanLine,
  RotateCcw,
  ChevronDown,
  LocateFixed,
  SquareArrowOutUpRight,
  ListFilter,
  Workflow,
  BookOpen,
  PanelRightOpen,
  MapPin,
} from "lucide-react";
import Intake from "./Intake";
import { UploadCloud } from "lucide-react";
import Model, { group, spans } from "./Model";
import "./style.css";
const pages = ["全线总览", "桥梁孪生", "病害图谱", "养护计划", "维修复盘"];
const icons = [Map, Box, Layers, ClipboardList, History];
const pdf = (id, p = 1) => "/api/report/" + id + "#page=" + p;
const photo = (r) => "/api/photos/" + r.photo_ids;
const categories = ["桥面系", "上部结构", "下部结构"];
const cls = (r) =>
  r.component === "待定位"
    ? -1
    : ["护栏", "桥面", "伸缩缝"].includes(group(r))
      ? 0
      : ["支座", "梁体", "拱肋", "索系", "索塔"].includes(group(r))
        ? 1
        : 2;
const views = ["轴测", "透视", "桥底", "立面", "俯视", "拆解"];
const filters = [
  "全部",
  "伸缩缝堵塞",
  "裂缝",
  "露筋",
  "渗水",
  "待复核",
  "修补后仍开裂",
];
const match = (r, f) =>
  !f ||
  f === "全部" ||
  (f === "伸缩缝堵塞"
    ? r.component?.includes("伸缩缝") && r.defect?.includes("堵塞")
    : f === "待复核"
      ? !!r.review
      : f === "裂缝"
        ? /开裂|裂缝/.test(r.defect)
        : [
            r.name,
            r.component,
            r.code,
            r.feature,
            r.defect,
            r.location,
            r.direction,
          ]
            .join(" ")
            .includes(f));
function Logo() {
  return (
    <svg
      width="44"
      height="32"
      viewBox="0 0 44 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
    >
      <path d="M2 26Q22 -12 42 26M2 26H42M10 15V26M18 9V26M26 9V26M34 15V26" />
    </svg>
  );
}
function Trend({ b }) {
  const years = [...new Set(b.scores.map((s) => s.year))];
  if (!years.length) return <p>报告未列历年评定</p>;
  return (
    <div className="trend">
      {[...new Set(b.scores.map((s) => s.direction))].map((d, i) => {
        const s = b.scores
          .filter((v) => v.direction === d)
          .filter((v, i, a) => a.findLastIndex((y) => y.year === v.year) === i);
        const pts = s
          .filter((t) => t.score != null)
          .map((t) => [
            6 + (years.indexOf(t.year) * 126) / Math.max(years.length - 1, 1),
            41 -
              ((t.score -
                Math.min(80, ...b.scores.map((a) => a.score ?? 100))) *
                36) /
                (100 - Math.min(80, ...b.scores.map((a) => a.score ?? 100))),
          ]);
        return (
          <div key={d} style={{ color: i ? "#df8416" : "var(--blue)" }}>
            {d} <b>{s.at(-1).score ?? s.at(-1).grade}</b>
            <svg viewBox="0 0 140 46">
              <polyline
                points={pts.join(" ")}
                stroke="currentColor"
                fill="none"
                strokeWidth="2"
              />
              {pts.map(([x, y], k) => (
                <circle cx={x} cy={y} key={k} r="3" fill="currentColor">
                  <title>
                    {s[k].period} · {s[k].score}
                  </title>
                </circle>
              ))}
            </svg>
          </div>
        );
      })}
      <small>{years.join("　")}</small>
    </div>
  );
}
function App({ data: initial }) {
  const [data, setData] = useState(initial),
    [intake, showIntake] = useState(null);
  const src = (r) => data.sources.find((s) => s.id === r?.source_id);
  const sourceUrl = (r) =>
    r.source_id
      ? "/api/intake/source/" + r.source_id + "#page=" + (r.page || 1)
      : pdf(r.bridge_id, r.page);
  async function refresh() {
    const next = await loadData();
    setData(next);
    return next;
  }
  useEffect(() => {
    if (intake !== null) return;
    let alive = true;
    const t = setInterval(async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/intake/version");
        if (
          res.ok &&
          (await res.json()).version !== (data.sources[0]?.id || 0) &&
          alive
        ) {
          const next = await loadData();
          if (alive) setData(next);
        }
      } catch {}
    }, 8000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [intake, data]);
  function locate(next, sid) {
    const s = next.sources.find((s) => s.id === sid);
    const target = next.bridges.find((x) => x.id === s.bridge_id);
    choose(
      target,
      target.rows.find((r) => r.source_id === sid),
    );
    filter("全部");
    C(false);
    P(1);
    showIntake(null);
    Z(1);
  }

  const { bridges: B, rows: R } = data;
  const [page, P] = useState(0),
    [id, I] = useState(1),
    [rid, D] = useState(2),
    [view, V] = useState("轴测"),
    [f, F] = useState("全部"),
    [scope, S] = useState(0),
    [q, Q] = useState(""),
    [dark, Dark] = useState(false),
    [zoom, Z] = useState(1),
    [show, H] = useState(false),
    [chat, C] = useState(false),
    [log, L] = useState([]),
    [wait, W] = useState(false),
    [tip, T] = useState(""),
    [plan, A] = useState(() =>
      JSON.parse(localStorage.getItem("s5-plan-v1") || "{}"),
    ),
    [pic, U] = useState(null),
    [kind, K] = useState("全部"),
    [focus, G] = useState(false),
    [limit, N] = useState(60);
  const input = useRef(),
    conversation = useRef(null),
    seq = useRef(0);
  const b = B.find((x) => x.id === id),
    row = b.rows.find((r) => r.id === rid),
    filtered = R.filter((r) => match(r, f)),
    list = filtered.filter((r) => !scope || r.bridge_id === scope),
    tasks = R.filter((r) => plan[r.id]);
  const count = (x, records) =>
    records.filter((r) => r.bridge_id === x.id).length;
  const ranking = B.map((x) => [
    x,
    count(x, f === "全部" ? R.filter((r) => match(r, "伸缩缝堵塞")) : filtered),
  ])
    .filter((a) => a[1])
    .sort((a, b) => b[1] - a[1]);
  const twinRows = b.rows.filter((r) => kind === "全部" || kind === group(r));
  function notify(msg) {
    T(msg);
    clearTimeout(window.s5timer);
    window.s5timer = setTimeout(() => T(""), 3800);
  }
  function choose(x, r) {
    if (id !== x.id) {
      conversation.current = null;
      L([]);
      seq.current++;
      W(false);
    }
    I(x.id);
    D(r?.id ?? x.rows[0]?.id);
    K("全部");
    V("轴测");
    H(false);
  }
  function open(r) {
    choose(
      B.find((x) => x.id === r.bridge_id),
      r,
    );
    P(1);
  }
  function save(next) {
    localStorage.setItem("s5-plan-v1", JSON.stringify(next));
    A(next);
  }
  function toggle(r) {
    let next = { ...plan };
    if (next[r.id]) delete next[r.id];
    else next[r.id] = "待复核";
    save(next);
    notify(next[r.id] ? "已加入本机养护计划" : "已移出养护计划");
  }
  function filter(v, scope = 0) {
    F(v);
    S(scope);
    N(60);
  }
  function exportCSV() {
    const lines = [
      [
        "桥名",
        "记录ID",
        "方向",
        "构件",
        "编号",
        "病害",
        "特征",
        "页码",
        "状态",
        "来源",
      ],
      ...tasks.map((r) => [
        r.name,
        r.id,
        r.direction,
        r.component,
        r.code,
        r.defect,
        r.feature,
        r.page,
        plan[r.id],
        src(r)?.filename || B.find((x) => x.id === r.bridge_id).file,
      ]),
    ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          "\ufeff",
          lines
            .map((r) =>
              r
                .map(
                  (v) =>
                    '"' +
                    String(v ?? "")
                      .replace(/^[=+@-]/, "'$&")
                      .replaceAll('"', '""') +
                    '"',
                )
                .join(","),
            )
            .join("\r\n"),
        ],
        { type: "text/csv" },
      ),
    );
    a.download = "S5养护复核清单.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  useEffect(() => {
    const fn = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        input.current?.focus();
      }
      if (e.key === "Escape") {
        U(null);
        C(false);
        H(false);
        G(false);
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);
  async function ask(text) {
    if (!text || wait) return;
    const token = ++seq.current;
    L((old) => [...old, ["我", text]]);
    W(true);
    try {
      const reply = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bridge_id: id,
          message: text,
          conversation_id: conversation.current,
          record_id: row?.id,
        }),
      });
      const res = await reply.json();
      if (token !== seq.current) return;
      if (!reply.ok) throw Error(res.error || "请求失败");
      conversation.current = res.conversation_id;
      L((old) => [...old, ["分析助手", res.answer || "暂无回复"]]);
    } catch (e) {
      if (token === seq.current) L((old) => [...old, ["系统", e.message]]);
    } finally {
      if (token === seq.current) W(false);
    }
  }
  function run(t) {
    t = t.trim();
    if (!t) return;
    Q("");
    G(false);
    H(false);
    const x = [...B]
      .sort((a, b) => b.name.length - a.name.length)
      .find(
        (x) =>
          t.includes(x.name) ||
          (x.stake &&
            x.stake !== "/" &&
            t.toUpperCase().includes(x.stake.toUpperCase())) ||
          (x.mile && t.toUpperCase().includes("K" + x.stake.replace("K", ""))),
      );
    const v = views.find((v) => t.includes(v));
    if (/修补后|复发|复盘|维修效果/.test(t)) {
      P(4);
      return;
    }
    const term = /堵塞|清理伸缩缝/.test(t)
      ? "伸缩缝堵塞"
      : /裂缝|开裂/.test(t)
        ? "裂缝"
        : /待核|复核/.test(t)
          ? "待复核"
          : [
              "露筋",
              "渗水",
              "支座",
              "桥台",
              "桥墩",
              "伸缩缝",
              "护栏",
              "桥面铺装",
              "析白",
              "梁底",
            ].find((z) => t.includes(z));
    if (
      data.online &&
      x &&
      !v &&
      !term &&
      t !== x.name &&
      !t.includes(x.stake) &&
      t.length > x.name.length + 2
    ) {
      choose(x);
      C(true);
      notify("已定位 " + x.name + "，请在助手中发送问题");
      return;
    }
    if (v || (x && !term) || (term && /当前|这座|定位/.test(t))) {
      const target = x || b,
        r =
          target.rows.find(
            (r) => match(r, term) && (!t.includes("桥底") || cls(r) !== 0),
          ) || target.rows.find((r) => match(r, term));
      if (!r && term) {
        notify("当前桥没有匹配记录");
        return;
      }
      choose(target, term ? r : target === b ? row : undefined);
      V(v || "轴测");
      P(1);
      return;
    }
    if (term || R.some((r) => match(r, t))) {
      const key = term || t;
      filter(key, x?.id || 0);
      P(x || page !== 0 ? 2 : 0);
      const rs = R.filter((r) => match(r, key) && (!x || x.id === r.bridge_id));
      if (rs.length && !rs.some((r) => r.bridge_id === id))
        choose(
          B.find((x) => x.id === rs[0].bridge_id),
          rs[0],
        );
      notify(
        new Set(rs.map((r) => r.bridge_id)).size +
          " 座桥涵 · " +
          rs.length +
          " 条匹配记录",
      );
      return;
    }
    C(true);
    if (data.online) ask(t);
    else notify("本地指令未匹配，可选择示例或配置 HiAgent");
  }
  const hints = [
    "检查全线伸缩缝堵塞",
    "定位桃浦河桥桥底裂缝",
    "查找修补后仍开裂",
    "查看待复核记录",
  ];
  const command = (
    <div className="command">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(q);
        }}
      >
        <Search size={19} />
        <input
          ref={input}
          value={q}
          onChange={(e) => Q(e.target.value)}
          onFocus={() => G(true)}
          onBlur={() => setTimeout(() => G(false), 180)}
          placeholder="查桥名、桩号，或输入养护指令"
        />
        <button>{q ? "↵" : "Ctrl K"}</button>
      </form>
      {focus && (
        <div className="drop">
          {[
            ...B.filter(
              (x) => q && (x.name.includes(q) || x.stake.includes(q)),
            ).map((x) => x.name),
            ...hints,
          ]
            .slice(0, 7)
            .map((h) => (
              <button
                key={h}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => run(h)}
              >
                {h}
                <ArrowUpRight size={15} />
              </button>
            ))}
        </div>
      )}
    </div>
  );
  const action = (r) => (
    <button
      className={plan[r.id] ? "soft" : "primary"}
      onClick={() => toggle(r)}
    >
      {plan[r.id] ? <Check /> : <Plus />}
      {plan[r.id] ? "已加入 · 移出" : "加入养护计划"}
    </button>
  );
  const image = (r, large = false) =>
    r.photo_ids ? (
      <img
        className={large ? "bigpic" : "thumb"}
        loading="lazy"
        src={photo(r)}
        alt={r.caption || "现场照片"}
        onClick={(e) => {
          e.stopPropagation();
          U(r);
        }}
      />
    ) : (
      <span className="noimg">
        <FileText />
      </span>
    );
  const evidence = (r) =>
    src(r)?.kind === "site" ? (
      <span>现场 · {src(r).recorded || "日期待核"}</span>
    ) : (
      <a href={sourceUrl(r)} target="_blank" rel="noreferrer">
        {src(r) && src(r).kind !== "pdf" ? "下载原件" : "报告 P" + r.page}{" "}
        <SquareArrowOutUpRight size={13} />
      </a>
    );
  const tile = (r) => (
    <div
      className={"tile " + (rid === r.id ? "sel" : "")}
      key={r.id}
      onClick={() => {
        if (page === 1) D(r.id);
        else open(r);
      }}
    >
      {image(r)}
      <div>
        <b>{page === 1 ? r.component + " " + (r.code || "") : r.name}</b>
        <small>
          {r.direction} · {r.defect} · {r.page ? "P" + r.page : "现场"}
        </small>
      </div>
      <ChevronRight size={15} />
    </div>
  );
  const nav = (i) => {
    P(i);
    H(false);
    G(false);
    if (i === 0) filter("全部");
  };
  const switcher = (
    <select
      value={id}
      onChange={(e) => {
        choose(B.find((x) => x.id === +e.target.value));
        if (page === 2) filter(f, +e.target.value);
        else if (page > 2) P(1);
      }}
    >
      {B.map((x) => (
        <option key={x.id} value={x.id}>
          {x.name} · {x.stake}
        </option>
      ))}
    </select>
  );
  const sorted = B.filter((x) => x.mile).sort((x, y) => y.mile - x.mile);
  const pts = sorted.map((x, i) => {
    const t = i / (sorted.length - 1);
    return [
      27 + 44 * t + 3 * Math.sin(t * 12),
      14 + 75 * t + 3 * Math.sin(t * 14),
    ];
  });
  const line = pts.map((p) => p.join(",")).join(" ");
  const matrix = [...sorted, ...B.filter((x) => !x.mile)];
  const queue = [...new Set(R.filter((r) => r.review).map((r) => r.bridge_id))]
    .map(
      (i) =>
        R.find((r) => r.bridge_id === i && r.review && r.photo_ids) ||
        R.find((r) => r.bridge_id === i && r.review),
    )
    .sort((x, y) => Number(!!y.photo_ids) - Number(!!x.photo_ids));
  return (
    <div className={dark ? "app dark" : "app"}>
      <header>
        <button className="brand" onClick={() => nav(0)}>
          <Logo />
          桥养智析
        </button>
        <nav>
          {pages.map((name, i) => {
            let Icon = icons[i];
            return (
              <button
                key={i}
                className={page === i ? "active" : ""}
                onClick={() => nav(i)}
              >
                <Icon />
                {name}
                {i === 3 && tasks.length > 0 && <em>{tasks.length}</em>}
              </button>
            );
          })}
        </nav>
        <div className="tools">
          <button className="primary" onClick={() => showIntake(0)}>
            <UploadCloud />
            新增资料
          </button>
          <button title="切换主题" onClick={() => Dark(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
          <button onClick={() => C(true)} className="soft">
            <Workflow />
            分析助手
          </button>
        </div>
      </header>
      {page !== 0 && (
        <div className="sub">
          {switcher}
          <span>
            {b.road || "路线待核"}　/　{pages[page]}
          </span>
          {command}
        </div>
      )}
      {page === 0 && (
        <main className="overview">
          <section className="map">
            <div
              className="terrain"
              style={{
                transform: "scale(" + zoom + ")",
                transformOrigin:
                  (pts[sorted.indexOf(b)] || [50, 50]).join("% ") + "%",
              }}
            >
              <div className="base" />
              <svg
                width="100%"
                height="100%"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {["white", "var(--blue)"].map((c, i) => (
                  <polyline
                    key={c}
                    points={line}
                    fill="none"
                    stroke={c}
                    strokeWidth={i ? 8 : 13}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </svg>
              {["嘉定区", "南翔镇", "普陀区", "S5  沪嘉高速"].map((t, i) => (
                <span key={t} className={"region r" + i}>
                  {t}
                </span>
              ))}
              {sorted.map((x, i) => (
                <button
                  key={x.id}
                  title={x.name + " · " + x.stake}
                  className={
                    "dot " +
                    (count(x, filtered) ? "" : "muted ") +
                    (x === b
                      ? "chosen"
                      : x.rows.some((r) => r.review)
                        ? "amber"
                        : "")
                  }
                  style={{ left: pts[i][0] + "%", top: pts[i][1] + "%" }}
                  onClick={() => choose(x)}
                  onDoubleClick={() => {
                    choose(x);
                    P(1);
                  }}
                >
                  {([1, 5, 11, 15, 26, 29, 39].includes(x.id) || x === b) && (
                    <strong className={i % 2 ? "before" : ""}>
                      <MapPin size={13} />
                      {x.name}
                    </strong>
                  )}
                </button>
              ))}
            </div>
            {command}
            <aside className="left panel">
              <h3>
                <Layers />
                全线概览 <small>S5 沪嘉高速</small>
              </h3>
              <div className="stats">
                {[
                  [B.length, "桥涵"],
                  [R.length.toLocaleString(), "病害及观察"],
                  [R.filter((r) => r.review).length, "待复核"],
                ].map(([n, s], i) => (
                  <button
                    key={s}
                    onClick={() => {
                      if (!i) H(true);
                      else {
                        filter(i === 2 ? "待复核" : "全部");
                        P(2);
                      }
                    }}
                  >
                    {[<Route />, <Layers />, <ScanLine />][i]}
                    <b>{n}</b>
                    {s}
                  </button>
                ))}
              </div>
              <div className="rank">
                <h4>
                  {f === "全部" ? "伸缩缝堵塞" : f} · {ranking.length} 座{" "}
                  <button
                    onClick={() => {
                      filter(f === "全部" ? "伸缩缝堵塞" : f);
                      P(2);
                    }}
                  >
                    查看全部 ›
                  </button>
                </h4>
                {ranking.slice(0, 5).map(([x, n]) => (
                  <button
                    key={x.id}
                    onClick={() => {
                      filter(f === "全部" ? "伸缩缝堵塞" : f, x.id);
                      choose(x);
                      P(2);
                    }}
                  >
                    {x.name}
                    <i>
                      <u style={{ width: (100 * n) / ranking[0][1] + "%" }} />
                    </i>
                    {n}
                  </button>
                ))}
              </div>
              <h4>
                待复核队列{" "}
                <button
                  onClick={() => {
                    filter("待复核");
                    P(2);
                  }}
                >
                  全部 {R.filter((r) => r.review).length} 条 ›
                </button>
              </h4>
              <div className="scroll">{queue.map(tile)}</div>
            </aside>
            <div className="right">
              <div className="zoom">
                <button onClick={() => Z(Math.min(2.4, zoom + 0.25))}>
                  <Plus />
                </button>
                <button onClick={() => Z(Math.max(1, zoom - 0.25))}>
                  <Minus />
                </button>
                <button onClick={() => Z(1)}>
                  <LocateFixed />
                </button>
              </div>
              <article className="panel preview">
                <div className="mini" onClick={() => P(1)}>
                  <Model b={b} mini />
                  <label>构件示意</label>
                </div>
                <h3>
                  {b.name}
                  <small>{b.mile ? b.stake : "桩号待核"}</small>
                </h3>
                <p>
                  {b.type || b.kind} · {b.rows.length} 条记录
                </p>
                <Trend b={b} />
                <button className="primary" onClick={() => P(1)}>
                  <Box />
                  进入桥梁孪生 <ChevronRight />
                </button>
              </article>
            </div>
            <div className="mapnote">
              线路示意 · 橙点含待核记录　
              <button onClick={() => H(true)}>
                {B.length - sorted.length} 座未定位 ›
              </button>
            </div>
            {f !== "全部" && (
              <div className="result">
                <button onClick={() => P(2)}>
                  {f} · {ranking.length} 座 / {filtered.length} 条　查看结果 →
                </button>
                <button onClick={() => filter("全部")}>
                  <X />
                </button>
              </div>
            )}
          </section>
          <section className="matrix panel">
            <h3>
              <ChartNoAxesColumn />
              沿线病害分布{" "}
              <small>按桩号排列 · 色深表示记录量，非风险等级</small>
              <button onClick={() => H(!show)}>
                <ListFilter />
                桥涵名录
              </button>
            </h3>
            <div className="rail">
              {[
                "桥号",
                ...categories,
                ...(R.some((r) => r.component === "待定位") ? ["待定位"] : []),
              ].map((s, k) => (
                <div
                  className="track"
                  key={s}
                  style={{
                    gridTemplateColumns:
                      "68px repeat(" + matrix.length + ",minmax(17px,1fr))",
                    minWidth: matrix.length * 20 + 70 + "px",
                  }}
                >
                  <span>{s}</span>
                  {matrix.map((x) => {
                    const a = x.rows.filter(
                      (r) => match(r, f) && cls(r) === (k === 4 ? -1 : k - 1),
                    );
                    return (
                      <button
                        key={x.id}
                        className={x === b ? "now" : ""}
                        title={
                          x.name + (k ? " · " + s + " " + a.length + " 条" : "")
                        }
                        style={
                          k
                            ? {
                                background:
                                  "color-mix(in srgb,var(--blue) " +
                                  (a.length
                                    ? Math.min(
                                        96,
                                        15 + Math.log2(a.length) * 12,
                                      )
                                    : 3) +
                                  "%,var(--bg))",
                              }
                            : {}
                        }
                        onClick={() => {
                          choose(x, a[0]);
                          Z(1);
                        }}
                      >
                        {k ? "" : x.id}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </section>
          {show && (
            <div className="directory panel">
              <h3>
                桥涵名录{" "}
                <button onClick={() => H(false)}>
                  <X />
                </button>
              </h3>
              {[...matrix].reverse().map((x) => (
                <button key={x.id} onClick={() => choose(x)}>
                  {x.name}
                  <small>{x.mile ? x.stake : "桩号待核"}</small>
                </button>
              ))}
            </div>
          )}
        </main>
      )}
      {page === 1 && (
        <main className="twin">
          <aside className="panel">
            <h3>
              <Box />
              构件检视
            </h3>
            <select
              value={kind}
              onChange={(e) => {
                K(e.target.value);
                D(
                  b.rows.find(
                    (r) =>
                      e.target.value === "全部" || group(r) === e.target.value,
                  )?.id,
                );
              }}
            >
              {["全部", ...new Set(b.rows.map(group))].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
            <h4>病害及观察 · {twinRows.length}</h4>
            <div className="scroll">{twinRows.map(tile)}</div>
          </aside>
          <section className="scene">
            <div className="viewbar">
              {views.map((v) => (
                <button
                  key={v}
                  className={v === view ? "primary" : ""}
                  onClick={() => V(v)}
                >
                  {v}
                </button>
              ))}
            </div>
            <Model
              b={b}
              view={view}
              row={row}
              pick={({ name, k }) => {
                const found = b.rows.filter((r) => group(r) === name);
                if (!found.length) {
                  notify(name + " 暂无对应记录");
                  return;
                }
                K(name);
                D((found.find((r) => parseInt(r.code) === k) || found[0]).id);
              }}
            />
            <div className="caption">
              <b>
                {b.name}　{b.stake}
              </b>
              <p>
                {b.type}　{b.length_m ? b.length_m + " m" : ""}　{spans(b)}{" "}
                跨示意
              </p>
              <small>
                拖动旋转 · 滚轮缩放 · 点击构件筛查
                <br />
                参数化示意，橙色为关联构件，非实测病害范围
              </small>
            </div>
            <div className="elevation">
              <b>立面索引</b>
              <div>
                {Array.from({ length: spans(b) + 1 }, (_, i) => (
                  <button
                    key={i}
                    className={parseInt(row?.code) === i ? "hot" : ""}
                    onClick={() => {
                      const r = b.rows.find((r) => r.code === i + "#");
                      if (r) {
                        D(r.id);
                        K("全部");
                        V("立面");
                      } else notify("没有直接标为 " + i + "# 的记录");
                    }}
                  >
                    {i}#
                  </button>
                ))}
              </div>
            </div>
          </section>
          <aside className="panel scroll detail">
            <h3>
              {b.name}{" "}
              {id <= 45 && (
                <a href={pdf(id, b.intro_page)} target="_blank">
                  档案 ↗
                </a>
              )}
            </h3>
            <Trend b={b} />
            <button className="soft" onClick={() => showIntake(id)}>
              ＋ 追加现场记录或报告
            </button>
            {data.sources
              .filter((s) => s.bridge_id === id)
              .map((s) => (
                <details key={s.id}>
                  <summary>
                    {s.recorded} · {s.filename}
                  </summary>
                  <p>{s.note}</p>
                  {s.kind !== "site" ? (
                    <a href={"/api/intake/source/" + s.id} target="_blank">
                      查看上传原件
                    </a>
                  ) : (
                    <div className="uploads">
                      {s.pics?.split(",").map((pid) => (
                        <a
                          key={pid}
                          href={"/api/photos/" + pid}
                          target="_blank"
                        >
                          <img src={"/api/photos/" + pid} alt="现场图" />
                        </a>
                      ))}
                    </div>
                  )}
                </details>
              ))}
            <details>
              <summary>桥梁概况及历年评定</summary>
              <p>{b.overview}</p>
              {b.scores.map((s, i) => (
                <p key={i}>
                  {s.direction} {s.period}　{s.score} {s.grade}　{evidence(s)}
                </p>
              ))}
            </details>
            {row && (
              <>
                <h3>
                  {row.direction} · {row.component} {row.code}
                </h3>
                {row.photo_ids ? (
                  image(row, true)
                ) : (
                  <p>无唯一匹配照片，请核对原文</p>
                )}
                <small>
                  {row.caption &&
                    (row.source_id
                      ? row.caption
                      : "候选图 · P" + row.photo_page + " " + row.caption)}
                </small>
                <h2>{row.defect}</h2>
                <p>
                  {row.location}　{row.feature}
                </p>
                <p>
                  标度 {row.scale || "未列"}　{evidence(row)}　
                  <em>{row.review}</em>
                </p>
                <div className="actions">
                  {action(row)}
                  <button className="soft" onClick={() => C(true)}>
                    追问
                  </button>
                </div>
              </>
            )}
            <h4>本桥原报告建议</h4>
            {!b.advice.length && (
              <p>暂无报告建议。请补充资料并由工程师复核。</p>
            )}
            {b.advice.map((a) => (
              <p key={a.item}>
                {a.advice}　{evidence(a)}
              </p>
            ))}
          </aside>
        </main>
      )}
      {(page === 2 || page === 3) && (
        <main className="plain panel">
          <h2>
            {page === 2 ? "病害与观察记录" : "养护计划 · 本机草稿"}　
            <small>{page === 2 ? list.length : tasks.length} 条</small>
          </h2>
          {page === 2 ? (
            <div className="filters">
              <select
                value={scope}
                onChange={(e) => filter(f, +e.target.value)}
              >
                <option value={0}>全部 {B.length} 座</option>
                {B.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
              {filters.map((s) => (
                <button
                  key={s}
                  className={s === f ? "primary" : ""}
                  onClick={() => filter(s, scope)}
                >
                  {s}
                </button>
              ))}
              <input
                placeholder="搜索构件、病害或位置"
                value={filters.includes(f) ? "" : f}
                onChange={(e) => filter(e.target.value || "全部", scope)}
              />
              <button
                className="soft"
                disabled={!list.length}
                onClick={() => {
                  if (
                    confirm("将筛选的 " + list.length + " 条加入本机复核计划？")
                  ) {
                    save({
                      ...Object.fromEntries(list.map((r) => [r.id, "待复核"])),
                      ...plan,
                    });
                    P(3);
                  }
                }}
              >
                批量加入
              </button>
            </div>
          ) : (
            <div className="filters">
              <p>任务状态由工程师确认，仅保存在当前浏览器。请及时导出。</p>
              <button
                className="primary"
                onClick={exportCSV}
                disabled={!tasks.length}
              >
                <Download />
                导出 CSV
              </button>
              <button className="soft" onClick={() => P(2)}>
                添加记录
              </button>
            </div>
          )}
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "现场图",
                    "桥涵 / 方向",
                    "构件",
                    "病害或观察",
                    "位置与特征",
                    "来源",
                    page === 2 ? "复核提示" : "任务状态",
                    "操作",
                  ].map((s) => (
                    <th key={s}>{s}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(page === 2 ? list.slice(0, limit) : tasks).map((r) => (
                  <tr key={r.id}>
                    <td>{image(r)}</td>
                    <td>
                      <button onClick={() => open(r)}>{r.name} ↗</button>
                      <small>
                        {r.direction} · #{r.id}
                      </small>
                    </td>
                    <td>
                      {r.component} {r.code}
                    </td>
                    <td>{r.defect}</td>
                    <td>
                      {r.location}　{r.feature}
                    </td>
                    <td>{evidence(r)}</td>
                    <td>
                      {page === 2 ? (
                        <em>{r.review || "—"}</em>
                      ) : (
                        <select
                          value={plan[r.id]}
                          onChange={(e) =>
                            save({ ...plan, [r.id]: e.target.value })
                          }
                        >
                          {["待复核", "拟养护", "待复检", "已归档"].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td>
                      <button onClick={() => toggle(r)}>
                        {plan[r.id] ? "移出" : "加入"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {page === 2 && limit < list.length && (
              <button className="soft" onClick={() => N(limit + 80)}>
                显示更多
              </button>
            )}
            {!(page === 2 ? list : tasks).length && (
              <p>暂无记录，请从病害图谱选择或调整筛选条件。</p>
            )}
          </div>
        </main>
      )}
      {page === 4 && (
        <main className="plain panel scroll">
          <h2>
            维修复盘　<small>全线报告中明确提到“修补后仍开裂”的线索</small>
          </h2>
          {R.filter((r) => match(r, "修补后仍开裂")).map((r) => (
            <article key={r.id} className="review">
              <div>
                {r.photo_ids ? (
                  image(r, true)
                ) : (
                  <a
                    className="placeholder"
                    href={src(r)?.kind === "site" ? undefined : sourceUrl(r)}
                    target="_blank"
                  >
                    <BookOpen size={40} />
                    {src(r)?.kind === "site"
                      ? "现场记录"
                      : "打开报告第 " + r.page + " 页"}
                  </a>
                )}
              </div>
              <div>
                <h2>
                  {r.name}　<em>效果待核实</em>
                </h2>
                <h4>
                  {r.direction} · {r.component}　{evidence(r)}
                </h4>
                <p>{r.feature}</p>
                <p>
                  需补充同一部位的工单、维修日期、验收及复检记录，才能评价持续效果。
                </p>
                {B.find((x) => x.id === r.bridge_id)
                  .advice.filter((a) => /铺装|横向裂缝/.test(a.advice))
                  .map((a) => (
                    <p key={a.item}>
                      原报告建议　{a.advice} {evidence(a)}
                    </p>
                  ))}
                <div className="actions">
                  <button className="soft" onClick={() => open(r)}>
                    定位构件
                  </button>
                  {action(r)}
                </div>
              </div>
            </article>
          ))}
        </main>
      )}
      {intake !== null && (
        <Intake
          initial={intake}
          bridges={B}
          sources={data.sources}
          close={() => showIntake(null)}
          inspect={(s) => locate(data, s.id)}
          saved={async (res, more) => {
            const next = await refresh();
            if (!more) {
              conversation.current = null;
              L([]);
              seq.current++;
              W(false);
              locate(next, res.source_id);
              notify("资料已入库 · 已更新可视化");
            }
          }}
        />
      )}
      {chat && (
        <div className="drawer panel">
          <button className="soft" onClick={() => showIntake(id)}>
            <UploadCloud />
            为当前桥追加资料
          </button>
          <h3>
            <Workflow />
            养护分析助手
            <button onClick={() => C(false)}>
              <X />
            </button>
          </h3>
          {switcher}
          <div className="scroll">
            <h4>
              {data.online ? "HiAgent 已配置" : "本地分析 · 未配置 HiAgent"}
            </h4>
            <p>
              {b.name}有 {b.rows.length} 条观察，其中 {b.flagged} 条待复核。
              {b.maintenance}
            </p>
            {row && (
              <p>
                当前记录 #{row.id}　{row.component} · {row.defect}　
                {evidence(row)}
              </p>
            )}
            <h4>本桥原报告建议</h4>
            {!b.advice.length && (
              <p>暂无报告建议。请补充资料并由工程师复核。</p>
            )}
            {b.advice.map((a) => (
              <p key={a.item}>
                {a.advice} {evidence(a)}
              </p>
            ))}
            {hints.map((h) => (
              <button
                className="soft"
                key={h}
                onClick={() => {
                  C(false);
                  run(h);
                }}
              >
                {h} ↗
              </button>
            ))}
            {log.map(([who, t], i) => (
              <div key={i}>
                <b>{who}</b>
                <p style={{ whiteSpace: "pre-wrap" }}>{t}</p>
              </div>
            ))}
            {wait && <p>正在分析…</p>}
          </div>
          <small>
            {data.online
              ? "发送时会将当前记录及本桥资料摘要提交至学校平台。"
              : "仅支持本地筛查与视角指令。"}
          </small>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              let t = e.target.elements.msg.value.trim();
              if (data.online) ask(t);
              else {
                C(false);
                run(t);
              }
              e.target.reset();
            }}
          >
            <input
              name="msg"
              placeholder={data.online ? "追问当前桥梁" : "输入本地指令"}
              required
            />
            <button disabled={wait}>
              <Send />
            </button>
          </form>
        </div>
      )}
      {pic && (
        <div className="overlay" onClick={() => U(null)}>
          <article className="panel" onClick={(e) => e.stopPropagation()}>
            <h3>
              {pic.name} · 候选图 P{pic.photo_page}
              <button onClick={() => U(null)}>
                <X />
              </button>
            </h3>
            {image(pic, true)}
            <p>
              {pic.caption}　{evidence(pic)}
            </p>
          </article>
        </div>
      )}
      {tip && <div className="toast">{tip}</div>}
    </div>
  );
}
async function loadData() {
  const data = await (await fetch("/api/dataset")).json();
  for (const b of data.bridges) {
    b.mile =
      b.id > 45 && !/S5|沪嘉/i.test(b.road)
        ? 0
        : +(b.stake || "").replace(/[K+]/g, "");
    for (const k of ["rows", "scores", "advice"])
      b[k] = data[k].filter((r) => r.bridge_id === b.id);
    b.flagged = b.rows.filter((r) => r.review).length;
  }
  return data;
}
async function boot() {
  const data = await loadData();
  createRoot(document.querySelector("#root")).render(<App data={data} />);
}
boot().catch(
  () =>
    (document.querySelector("#root").textContent =
      "数据加载失败，请检查登录及 YANGHU_DB 路径并刷新。"),
);
