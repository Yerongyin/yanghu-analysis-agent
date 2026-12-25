import React, { useEffect, useRef } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
export const types = [
  "简支梁桥",
  "连续箱梁",
  "斜拉桥",
  "悬索桥",
  "拱桥",
  "箱涵",
];
export function shape(b) {
  const t = b.type || "";
  if (b.kind === "涵洞" || /涵洞|箱涵/.test(t)) return "箱涵";
  if (/斜拉/.test(t)) return "斜拉桥";
  if (/悬索|吊桥/.test(t)) return "悬索桥";
  if (/拱/.test(t)) return "拱桥";
  if (/连续|箱梁/.test(t)) return "连续箱梁";
  return "简支梁桥";
}
export function spans(b) {
  if (+b.spans > 0) return Math.min(80, +b.spans);
  if (shape(b) === "箱涵") return 1;
  return (
    Math.min(80, Number(b.type?.match(/(\d+)跨/)?.[1])) ||
    { 5: 30, 39: 3, 45: 15 }[b.id] ||
    (/单跨/.test(b.type) || shape(b) === "拱桥" ? 1 : 3)
  );
}
export function group(r) {
  const c = r?.component || "";
  if (c === "待定位") return "待定位";
  if (/斜拉索|拉索|吊索|吊杆|主缆|缆索/.test(c)) return "索系";
  if (/索塔|桥塔/.test(c)) return "索塔";
  if (/拱/.test(c)) return "拱肋";
  if (/底板/.test(c)) return "底板";
  return /伸缩缝/.test(c)
    ? "伸缩缝"
    : /支座/.test(c)
      ? "支座"
      : /墩/.test(c)
        ? "桥墩"
        : /桥台|耳墙|墙身|锥坡/.test(c)
          ? "桥台"
          : /梁|板|铰缝|上部|湿接/.test(c)
            ? "梁体"
            : /栏杆|护栏/.test(c)
              ? "护栏"
              : "桥面";
}
export default function Model({ b, row, view = "轴测", mini = false, pick }) {
  const ref = useRef(),
    handler = useRef();
  handler.current = pick;
  useEffect(() => {
    const host = ref.current;
    let render;
    try {
      render = new T.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      host.innerText = "浏览器未启用 WebGL，请开启硬件加速或查看下方立面图";
      return;
    }
    render.shadowMap.enabled = !mini;
    render.shadowMap.type = T.PCFSoftShadowMap;
    const canvas = render.domElement;
    host.append(canvas);
    render.setPixelRatio(Math.min(2, window.devicePixelRatio));
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(31, 1, 0.1, 1000),
      controls = new OrbitControls(cam, canvas);
    controls.enablePan = false;
    controls.minDistance = 8;
    controls.maxDistance = 200;
    controls.enabled = !mini;
    const form = shape(b),
      culvert = form === "箱涵",
      arch = form === "拱桥",
      boxGirder = form === "连续箱梁";
    const stayed = form === "斜拉桥",
      suspension = form === "悬索桥",
      tall = stayed || suspension;
    const lengths = b.spans_m?.split("+").map(Number) || [];
    const n = spans(b),
      L = 30,
      w = Math.min(
        15,
        Math.max(
          4,
          (30 * (b.width_m || (tall || arch ? 12 : 22))) /
            (b.length_m || (tall || arch ? 75 : 50)),
        ),
      ),
      h = culvert ? 5.3 : 4.3,
      xs =
        lengths.length === n && lengths.every((v) => v > 0 && isFinite(v))
          ? Array.from(
              { length: n + 1 },
              (_, i) =>
                (30 * lengths.slice(0, i).reduce((a, b) => a + b, 0)) /
                  lengths.reduce((a, b) => a + b, 0) -
                15,
            )
          : b.id === 1
            ? [-15, -6.52, 6.52, 15]
            : Array.from({ length: n + 1 }, (_, i) => (L * i) / n - 15),
      explode = view === "拆解" ? 1 : 0,
      ghost = view === "透视",
      sel = group(row),
      idx = parseInt(row?.code),
      geo = new T.BoxGeometry(),
      materials = new Map(),
      objects = [];
    function box(name, x, y, z, a, d, c, color, k = -1, opacity = 1) {
      const key =
        name === sel && row && (k < 0 || isNaN(idx) || idx > n || idx === k)
          ? "#ff8a26"
          : color;
      const mk = key + opacity;
      if (!materials.has(mk))
        materials.set(
          mk,
          new T.MeshStandardMaterial({
            color: key,
            transparent: opacity < 1,
            opacity,
            depthWrite: opacity === 1,
            roughness: 0.85,
          }),
        );
      const m = new T.Mesh(geo, materials.get(mk));
      m.position.set(x, y, z);
      m.scale.set(a, d, c);
      m.userData = { name, k };
      m.castShadow = !!name;
      m.receiveShadow = true;
      scene.add(m);
      if (name) objects.push(m);
      return m;
    }
    const gray = "#b6c0cb",
      white = "#e9edf2";
    // Element endpoints are expressed in the normalized span coordinate system.
    const up = new T.Vector3(0, 1, 0);
    function member(name, a, b, thick, color, k = -1) {
      const start = new T.Vector3(...a),
        end = new T.Vector3(...b);
      const mid = start.clone().lerp(end, 0.5),
        axis = end.sub(start);
      if (axis.length() < 0.001) return;
      const m = box(
        name,
        mid.x,
        mid.y,
        mid.z,
        thick,
        axis.length() + thick * 0.15,
        thick,
        color,
        k,
      );
      m.quaternion.setFromUnitVectors(up, axis.normalize());
    }
    if (culvert) {
      box("底板", 0, -0.14, 0, L + 0.5, 0.65, w, gray);
      box("梁体", 0, h + 0.55 + explode * 1.8, 0, L, 0.86, w, white);
      xs.forEach((x, i) =>
        box("桥台", x, h / 2, 0, 0.74, h + 0.35, w, white, i),
      );
    } else
      xs.forEach((x, i) => {
        let edge = !i || i === n;
        if (edge) box("桥台", x, h / 2 - 0.5, 0, 0.65, h + 0.75, w, gray, i);
        else {
          box("桥墩", x, h - 0.49, 0, 0.72, 0.7, w * 0.95, gray, i);
          for (let z of [-w * 0.31, w * 0.31]) {
            box("桥墩", x, h / 2 - 0.48, z, 0.59, h, 0.68, "#c6ced6", i);
            box("桥墩", x, -0.14, z, 1, 0.46, 1.3, gray, i);
          }
        }
        for (let j = 0; j < 6; j++)
          box(
            "支座",
            x,
            h + 0.01 + explode * 0.45,
            w * ((j + 0.5) / 6 - 0.5),
            0.4,
            0.35,
            w / 10,
            "#314458",
            i,
          );
        if (edge || (n > 6 && i % 4 === 0) || (sel === "伸缩缝" && idx === i))
          box(
            "伸缩缝",
            x,
            h + 1.28 + explode * 4,
            0,
            0.19,
            0.1,
            w,
            "#273a50",
            i,
          );
        if (i < n && boxGirder) {
          const mid = (x + xs[i + 1]) / 2,
            d = xs[i + 1] - x;
          box("梁体", mid, h + 0.83 + explode * 1.8, 0, d, 0.25, w, white);
          for (const z of [-0.235, 0.235]) {
            box(
              "梁体",
              mid,
              h + 0.27 + explode * 1.8,
              z * w,
              d,
              0.94,
              w * 0.32,
              "#ccd9e4",
            );
            box(
              "梁体",
              mid,
              h - 0.18 + explode * 1.8,
              z * w,
              d,
              0.16,
              w * 0.35,
              gray,
            );
          }
        }
        if (i < n && !boxGirder)
          for (let j = 0; j < 8; j++)
            box(
              "梁体",
              (x + xs[i + 1]) / 2,
              h + 0.55 + explode * 1.8,
              w * ((j + 0.5) / 8 - 0.5),
              xs[i + 1] - x - 0.065,
              0.75,
              w / 8 - 0.045,
              white,
            );
      });
    const deck = h + 1.1 + explode * 4;
    box("桥面", 0, deck, 0, L, 0.32, w, "#475369", -1, ghost ? 0.15 : 1);
    if (tall) {
      const towers =
        n === 1
          ? [xs[0], xs[1]]
          : n === 2
            ? [xs[1]]
            : [
                xs[Math.max(1, Math.round(n * 0.25))],
                xs[Math.min(n - 1, Math.round(n * 0.75))],
              ];
      const height = deck + 9.5;
      const cable = sel === "索系" ? "#ff8a26" : "#35628a";
      const stops = [-15, ...towers, 15];
      for (const [j, x] of towers.entries()) {
        const zMax = w / 2 + 0.33;
        for (let side of [-1, 1]) {
          const z = side * zMax;
          box("索塔", x, height / 2, z, 0.64, height + 0.5, 0.55, "#e7eef7");
          box("索塔", x, h / 2 - 0.1, z, 1, h + 0.5, 0.9, gray);
          if (stayed) {
            for (const sign of [-1, 1]) {
              const limit = stops[j + 1 + sign],
                edge = Math.abs(limit) === 15 ? 1 : 0.5;
              for (let i = 1; i <= 8; i++) {
                const anchor = x + ((limit - x) * edge * i) / 8;
                if (anchor !== x)
                  member(
                    "索系",
                    [x, height - 3.4 + i * 0.39, z],
                    [anchor, deck + 0.27, side * w * 0.49],
                    0.063,
                    cable,
                  );
              }
            }
          }
        }
        for (let y of [h - 0.4, height - 1.18])
          box("索塔", x, y, 0, 0.57, 0.54, 2 * zMax, white);
      }
      if (suspension)
        for (let side of [-1, 1]) {
          const z = side * (w / 2 + 0.33);
          for (let i = 1; i < stops.length; i++) {
            const x0 = stops[i - 1],
              x1 = stops[i];
            if (x1 === x0) continue;
            const pos = (t) => [
              x0 + (x1 - x0) * t,
              i === 1
                ? deck + 0.3 + (height - deck - 0.3) * t ** 1.65
                : i === stops.length - 1
                  ? deck + 0.3 + (height - deck - 0.3) * (1 - t) ** 1.65
                  : height - 6.8 * 4 * t * (1 - t),
              z,
            ];
            for (let k = 0; k < 32; k++) {
              const a = pos(k / 32);
              member("索系", a, pos((k + 1) / 32), 0.14, "#22567d");
              if (k && k % 2 === 0)
                member(
                  "索系",
                  a,
                  [a[0], deck + 0.2, side * w * 0.49],
                  0.052,
                  cable,
                );
            }
          }
        }
    }
    if (arch)
      for (let i = 0; i < n; i++) {
        const size = xs[i + 1] - xs[i],
          rise = Math.min(7.8, size * 0.35);
        const pos = (t, side) => [
          xs[i] + size * t,
          deck + 0.19 + rise * 4 * t * (1 - t),
          side * w * 0.47,
        ];
        for (let j = 0; j < 32; j++) {
          const t = j / 32;
          for (let side of [-1, 1]) {
            const a = pos(t, side);
            member("拱肋", a, pos((j + 1) / 32, side), 0.36, "#ac5041");
            if (j % 2 === 0 && j)
              member("索系", a, [a[0], deck + 0.2, a[2]], 0.063, "#344d65");
          }
          if (j % 4 === 0 && j >= 8 && j <= 24)
            member("拱肋", pos(t, 1), pos(t, -1), 0.17, "#ac5041");
        }
      }
    if (!ghost) {
      for (let z of [-w * 0.49, w * 0.49, 0]) {
        box("护栏", 0, deck + 0.31, z, L, 0.4, 0.16, white);
        box("护栏", 0, deck + 0.74, z, L, 0.08, 0.09, gray);
        for (let x = -15; x <= 15; x += 1.25)
          box("护栏", x, deck + 0.58, z, 0.065, 0.31, 0.07, gray);
      }
      for (let z of [-1, 1]) {
        box("", 0, deck + 0.173, z * w * 0.45, L, 0.018, 0.06, "#fffefa");
        for (let x = -14; x < 15; x += 1.6)
          box("", x, deck + 0.18, z * w * 0.24, 0.85, 0.02, 0.065, "#f4f4e8");
      }
    }
    const sun = new T.DirectionalLight("#fff6dc", 2.25);
    sun.position.set(-18, 28, 14);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, {
      left: -38,
      right: 38,
      top: 38,
      bottom: -38,
      far: 120,
    });
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = 0.035;
    scene.add(sun, new T.HemisphereLight(0xeaf4ff, 0xa6bbd9, 1.8));
    if (!mini && view !== "桥底" && view !== "立面") {
      box("", 0, -0.59, 0, 1000, 0.25, 1000, "#72b4c1");
      let seed = 44;
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const foliage = new T.DodecahedronGeometry(1, 0);
      const trees = new T.InstancedMesh(
        foliage,
        new T.MeshStandardMaterial({ roughness: 1 }),
        160,
      );
      const o = new T.Object3D();
      for (let j = 0; j < 160; j++) {
        const side = j % 2 ? 1 : -1;
        o.position.set(
          side * (16.6 + random() * 16),
          0.85,
          (random() > 0.5 ? 1 : -1) * (w * 0.6 + random() * 40),
        );
        o.scale.setScalar(0.42 + random() * 0.85);
        o.scale.y *= 1.32;
        o.rotation.y = random() * 5;
        o.updateMatrix();
        trees.setMatrixAt(j, o.matrix);
        trees.setColorAt(
          j,
          new T.Color().setHSL(
            0.21 + random() * 0.1,
            0.25,
            0.31 + random() * 0.22,
          ),
        );
      }
      trees.castShadow = true;
      trees.receiveShadow = true;
      scene.add(trees);
      for (let i = 0; i < 90; i++)
        box(
          "",
          random() * 29 - 14.5,
          -0.45,
          random() * 70 - 35,
          0.025,
          0.01,
          0.25 + random() * 1.5,
          "#a1d4d8",
        );
      for (let side of [-1, 1]) {
        box(
          "",
          side * 40,
          h / 2 + 0.32,
          0,
          49.97,
          h + 1.57,
          w + 1.3,
          "#b9c6bc",
        );
        box("", side * 40, h + 1.15, 0, 49.97, 0.22, w, "#475369");
        for (let z of [-1, 1]) {
          box(
            "",
            side * 40,
            h + 1.275,
            z * w * 0.45,
            49.97,
            0.02,
            0.06,
            "#fffefa",
          );
          for (let x = 15.8; x < 55; x += 1.6)
            box(
              "",
              side * x,
              h + 1.28,
              z * w * 0.24,
              0.85,
              0.02,
              0.065,
              "#f4f4e8",
            );
        }
        for (let z of [-0.49, 0, 0.49])
          box("", side * 40, h + 1.41, z * w, 49.97, 0.33, 0.16, white);
        for (let j = 0; j < 22; j++) {
          const ht = 1 + random() * 7;
          box(
            "",
            side * (31 + random() * 25),
            ht / 2,
            (random() > 0.5 ? 1 : -1) * (w * 0.8 + random() * 32),
            3 + random() * 4,
            ht,
            2 + random() * 4,
            "#e3e9e9",
          );
        }
      }

      for (let i of [-1, 1]) {
        box("", i * 65.6, -0.34, 0, 100, 0.38, 500, "#afc4ac");
        box("", i * 15.48, -0.13, 0, 0.58, 0.7, 500, gray);
      }
    }
    const dir = new T.Vector3(
      ...({ 桥底: [18, -15, 26], 立面: [0, 0, 34], 俯视: [0, 34, 0.01] }[
        view
      ] || [23, 17, 32]),
    ).normalize();
    const center = new T.Vector3(
      0,
      h * 0.64 + explode * 2 + (tall ? 4.5 : arch ? 3 : 0),
      0,
    );
    controls.target.copy(center);
    function draw() {
      render.render(scene, cam);
    }
    function fit() {
      const W = host.clientWidth,
        H = host.clientHeight;
      if (!H) return;
      render.setSize(W, H);
      cam.aspect = W / H;
      cam.updateProjectionMatrix();
      cam.position
        .copy(center)
        .addScaledVector(
          dir,
          Math.max(tall || arch ? 49 : mini ? 46 : 42, 75 / cam.aspect) *
            (explode ? 1.12 : 1),
        );
      controls.update();
      draw();
    }
    const observer = new ResizeObserver(fit);
    observer.observe(host);
    controls.addEventListener("change", draw);
    fit();
    const ray = new T.Raycaster();
    let x, y;
    canvas.onpointerdown = (e) => {
      x = e.clientX;
      y = e.clientY;
    };
    canvas.onclick = (e) => {
      if (Math.hypot(x - e.clientX, y - e.clientY) > 5) return;
      const rect = canvas.getBoundingClientRect();
      ray.setFromCamera(
        {
          x: (e.offsetX / rect.width) * 2 - 1,
          y: 1 - (e.offsetY / rect.height) * 2,
        },
        cam,
      );
      const hit = ray.intersectObjects(objects, false)[0];
      if (hit) handler.current?.(hit.object.userData);
    };
    return () => {
      observer.disconnect();
      controls.dispose();
      sun.shadow.dispose();
      scene.traverse((m) => {
        if (m.isInstancedMesh) {
          m.material.dispose();
          m.geometry.dispose();
          m.dispose();
        }
      });
      geo.dispose();
      materials.forEach((m) => m.dispose());
      render.dispose();
      canvas.remove();
    };
  }, [
    b.id,
    b.type,
    b.kind,
    b.spans,
    b.spans_m,
    b.width_m,
    b.length_m,
    view,
    row?.id,
    row?.component,
    row?.code,
  ]);
  return <div className="model" ref={ref} />;
}
