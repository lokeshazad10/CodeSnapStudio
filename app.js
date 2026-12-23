const $ = (id) => document.getElementById(id);
const THEMES = {
  "VS Code Dark+": {
    bg: "#1e1e1e",
    bar: "#2d2d2d",
    fg: "#d4d4d4",
    dim: "#858585",
    com: "#6a9955",
    str: "#ce9178",
    num: "#b5cea8",
    kw: "#569cd6",
    ctl: "#c586c0",
    fn: "#dcdcaa",
    type: "#4ec9b0",
    vr: "#9cdcfe",
    pun: "#d4d4d4",
    st: "#007acc",
  },
  "VS Code Light+": {
    bg: "#ffffff",
    bar: "#ececec",
    fg: "#1f1f1f",
    dim: "#8a8a8a",
    com: "#008000",
    str: "#a31515",
    num: "#098658",
    kw: "#0000ff",
    ctl: "#af00db",
    fn: "#795e26",
    type: "#267f99",
    vr: "#001080",
    pun: "#1f1f1f",
    st: "#007acc",
  },
  "One Dark": {
    bg: "#282c34",
    bar: "#21252b",
    fg: "#abb2bf",
    dim: "#636d83",
    com: "#7f848e",
    str: "#98c379",
    num: "#d19a66",
    kw: "#c678dd",
    ctl: "#c678dd",
    fn: "#61afef",
    type: "#e5c07b",
    vr: "#e06c75",
    pun: "#abb2bf",
    st: "#3e4451",
  },
  Dracula: {
    bg: "#282a36",
    bar: "#21222c",
    fg: "#f8f8f2",
    dim: "#6272a4",
    com: "#6272a4",
    str: "#f1fa8c",
    num: "#bd93f9",
    kw: "#ff79c6",
    ctl: "#ff79c6",
    fn: "#50fa7b",
    type: "#8be9fd",
    vr: "#f8f8f2",
    pun: "#f8f8f2",
    st: "#44475a",
  },
};
const BACKS = {
  Ocean: ["#2193b0", "#6dd5ed"],
  Sunset: ["#ff5f6d", "#ffc371"],
  Violet: ["#4e54c8", "#8f94fb"],
  Emerald: ["#0f9b72", "#a8e063"],
  Midnight: ["#0f2027", "#2c5364"],
  "Solid grey": ["#abb8c3", "#abb8c3"],
  Transparent: null,
};
for (const k in THEMES) $("theme").add(new Option(k));
for (const k in BACKS) $("back").add(new Option(k));

const SAMPLE = `import { useState } from "react";

// Simple counter component
export default function Counter() {
  const [count, setCount] = useState(0);

  return (
    <button onClick={() => setCount(count + 1)}>
      Clicked {count} times
    </button>
  );
}`;
let state = {
  code: SAMPLE,
  file: "Counter.jsx",
  lang: "js",
  theme: "VS Code Dark+",
  back: "Ocean",
  font: "JetBrains Mono",
  size: 15,
  pad: 48,
  width: 560,
  nums: true,
  status: false,
  scale: "4",
};
const KEY = "codesnap-v1";
try {
  Object.assign(state, JSON.parse(localStorage.getItem(KEY) || "{}"));
} catch (e) {}

const words = (s) => new Set(s.split(" "));
const CTL = words(
  "if else for while do switch case break continue return try catch finally throw await yield import export from default elif except raise with pass then fi done esac in of as",
);
const KW = words(
  "const let var function class extends new this super typeof instanceof delete void null undefined true false async static get set interface type enum implements public private protected readonly def lambda None True False self and or not is global int float double char long short bool boolean struct unsigned sizeof include define using namespace final abstract package echo local",
);

function rules(lang) {
  const str = ["str", /"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?/y];
  const num = [
    "num",
    /\b(?:0x[\da-f]+|\d+(?:\.\d+)?)(?:px|rem|em|vh|vw|ms|s\b|%)?/iy,
  ];
  const block = ["com", /\/\*[\s\S]*?(?:\*\/|$)/y];
  if (lang === "txt") return [];
  if (lang === "html")
    return [
      ["com", /<!--[\s\S]*?(?:-->|$)/y],
      ["kw", /<\/?[\w!-]+|\/?>/y],
      str,
      ["vr", /[\w:-]+(?==)/y],
      ["fg", /[^<"'=\s\/>]+/y],
    ];
  if (lang === "css")
    return [
      block,
      str,
      ["num", /#[\da-f]{3,8}\b/iy],
      num,
      ["vr", /--[\w-]+|[\w-]+(?=\s*:[^{]*?(?:;|\}|$))/my],
      ["ctl", /@[\w-]+/y],
      ["fn", /[\w-]+(?=\()/y],
      ["type", /[.#]?[A-Za-z_][\w-]*/y],
    ];
  const r = [];
  if (lang === "py")
    r.push(
      ["com", /#.*/y],
      ["str", /[rfb]?(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$))/y],
    );
  else if (lang === "sh")
    r.push(["com", /(?<![\w$\{])#.*/y], ["vr", /\$\{?\w+\}?/y]);
  else if (lang !== "json") r.push(block, ["com", /\/\/.*/y]);
  if (lang === "js") r.push(["str", /`(?:\\[\s\S]|[^`\\])*`?/y]);
  if (lang === "json") r.push(["vr", /"(?:\\.|[^"\\\n])*"(?=\s*:)/y]);
  r.push(str, num);
  if (lang === "js") r.push(["kw", /<\/?(?=[A-Za-z>])[\w.]*|\/>/y]);
  r.push(["word", /[A-Za-z_$][\w$]*/y]);
  return r;
}
function tokenize(code, lang) {
  const rs = rules(lang),
    out = [];
  let i = 0;
  const push = (t, c) => {
    const l = out[out.length - 1];
    l && l[1] === c ? (l[0] += t) : out.push([t, c]);
  };
  while (i < code.length) {
    let hit = false;
    for (const [kind, re] of rs) {
      re.lastIndex = i;
      const m = re.exec(code);
      if (!m || !m[0]) continue;
      const t = m[0];
      let c = kind;
      if (kind === "word") {
        const next = code.slice(i + t.length, i + t.length + 2);
        c = CTL.has(t)
          ? "ctl"
          : KW.has(t)
            ? "kw"
            : /^\s?\(/.test(next)
              ? "fn"
              : /^[A-Z]/.test(t)
                ? "type"
                : "vr";
      }
      push(t, c);
      i += t.length;
      hit = true;
      break;
    }
    if (!hit) {
      const ch = code[i++];
      push(ch, /\s/.test(ch) ? "fg" : "pun");
    }
  }
  const lines = [[]];
  for (const [t, c] of out)
    t.split("\n").forEach((p, n) => {
      if (n) lines.push([]);
      if (p) lines[lines.length - 1].push([p, c]);
    });
  return lines;
}

function draw(cv, scale) {
  const s = state,
    T = THEMES[s.theme] || THEMES["VS Code Dark+"],
    size = +s.size,
    pad = +s.pad;
  const lh = Math.round(size * 1.65),
    font = `${size}px '${s.font}', monospace`;
  const ctx = cv.getContext("2d");
  ctx.font = font;
  const lines = tokenize(
    s.code.replace(/\r/g, "").replace(/\t/g, "  "),
    s.lang,
  );
  const gutter = s.nums ? ctx.measureText(String(lines.length)).width + 22 : 0;
  let longest = 0;
  for (const l of lines)
    longest = Math.max(
      longest,
      l.reduce((w, [t]) => w + ctx.measureText(t).width, 0),
    );
  const barH = 42,
    stH = s.status ? 26 : 0;
  const winW = Math.ceil(Math.max(+s.width, longest + gutter + 48));
  const winH = barH + lines.length * lh + 32 + stH;
  const W = winW + pad * 2,
    H = winH + pad * 2;
  const safe = Math.min(scale, 16000 / W, 16000 / H, Math.sqrt(60e6 / (W * H)));
  cv.width = Math.round(W * safe);
  cv.height = Math.round(H * safe);
  ctx.setTransform(safe, 0, 0, safe, 0, 0);
  const b = BACKS[s.back];
  if (b) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, b[0]);
    g.addColorStop(1, b[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  const box = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.45)";
  ctx.shadowBlur = Math.min(pad, 40) * safe;
  ctx.shadowOffsetY = Math.min(pad, 40) * 0.4 * safe;
  box(pad, pad, winW, winH, 12);
  ctx.fillStyle = T.bg;
  ctx.fill();
  ctx.restore();
  ctx.save();
  box(pad, pad, winW, winH, 12);
  ctx.clip();
  ctx.fillStyle = T.bar;
  ctx.fillRect(pad, pad, winW, barH);
  ["#ff5f56", "#ffbd2e", "#27c93f"].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(pad + 20 + i * 20, pad + barH / 2, 6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.textBaseline = "middle";
  ctx.font = `13px system-ui, sans-serif`;
  if (s.file) {
    const tw = Math.min(ctx.measureText(s.file).width + 32, winW - 90);
    ctx.fillStyle = T.bg;
    ctx.fillRect(pad + 80, pad + 6, tw, barH - 6);
    ctx.fillStyle = T.st;
    ctx.fillRect(pad + 80, pad + 6, tw, 2);
    ctx.fillStyle = T.fg;
    ctx.fillText(s.file, pad + 96, pad + 25, tw - 28);
  }
  ctx.font = font;
  lines.forEach((l, n) => {
    const y = pad + barH + 16 + n * lh + lh / 2;
    let x = pad + 20;
    if (s.nums) {
      ctx.fillStyle = T.dim;
      ctx.textAlign = "right";
      ctx.fillText(n + 1, x + gutter - 22, y);
      ctx.textAlign = "left";
      x += gutter;
    }
    for (const [t, c] of l) {
      ctx.fillStyle = T[c] || T.fg;
      ctx.fillText(t, x, y);
      x += ctx.measureText(t).width;
    }
  });
  if (s.status) {
    const y = pad + winH - stH;
    ctx.fillStyle = T.st;
    ctx.fillRect(pad, y, winW, stH);
    ctx.fillStyle = "#fff";
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillText($("lang").selectedOptions[0].text, pad + 14, y + stH / 2);
    ctx.textAlign = "right";
    ctx.fillText(`Ln ${lines.length}  ·  UTF-8`, pad + winW - 14, y + stH / 2);
    ctx.textAlign = "left";
  }
  ctx.restore();
  return { w: cv.width, h: cv.height, cssW: W, scale: safe };
}

let queued = false;
function render() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    const r = draw($("cv"), 2);
    $("cv").style.width = r.cssW + "px";
    const k = +state.scale;
    const full = r;
    $("info").textContent =
      `Download size lagbhag ${Math.round(r.cssW * k)} × ${Math.round((full.h / full.scale) * k)} px (bahut lamba code ho to size apne aap limit hota hai).`;
  });
}

const ids = [
  "code",
  "file",
  "lang",
  "theme",
  "back",
  "font",
  "size",
  "pad",
  "width",
  "nums",
  "status",
  "scale",
];
function fill() {
  for (const id of ids) {
    const e = $(id);
    e[e.type === "checkbox" ? "checked" : "value"] = state[id];
  }
}
for (const id of ids)
  $(id).addEventListener("input", (e) => {
    const el = e.target;
    state[id] = el.type === "checkbox" ? el.checked : el.value;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (err) {}
    $("result").textContent = "";
    if (id === "font") loadFont();
    else render();
  });
$("code").addEventListener("keydown", (e) => {
  if (e.key === "Tab" && !e.shiftKey) {
    e.preventDefault();
    const t = e.target;
    t.setRangeText("  ", t.selectionStart, t.selectionEnd, "end");
    t.dispatchEvent(new Event("input"));
  }
  if (e.key === "Escape") $("file").focus();
});
function loadFont() {
  const f = state.font,
    done = () => render();
  return Promise.all(
    [400, 500].map((w) => document.fonts.load(`${w} 16px '${f}'`)),
  ).then(done, done);
}

const downloads = window.claude?.use
  ? window.claude.use("downloads").catch(() => null)
  : Promise.resolve(null);

function showImage(blob, msg) {
  const img = new Image();
  img.alt = "Tumhara code snippet";
  const rd = new FileReader();
  rd.onload = () => {
    img.src = rd.result;
    const p = document.createElement("p");
    p.textContent = msg;
    $("result").replaceChildren(p, img);
  };
  rd.readAsDataURL(blob);
}
$("download").addEventListener("click", async () => {
  const btn = $("download");
  btn.disabled = true;
  try {
    await document.fonts.load(`16px '${state.font}'`).catch(() => {});
    const out = document.createElement("canvas");
    draw(out, +state.scale);
    const blob = await new Promise((r) => out.toBlob(r, "image/png"));
    if (!blob) {
      $("info").textContent =
        "Image ban nahi payi. Chhota quality option chuno.";
      return;
    }
    const name =
      (state.file
        .replace(/\.[^.]*$/, "")
        .replace(/[^\p{L}\p{N} _-]/gu, "")
        .trim() || "snippet") + ".png";
    const api = await downloads;
    if (api) {
      try {
        await api.save({ filename: name, data: blob });
        $("info").textContent =
          `${name} save ho gayi (${out.width} × ${out.height} px).`;
      } catch (err) {
        showImage(
          blob,
          "Download nahi hua. Is image ko right-click (phone par long-press) karke save kar sakte ho.",
        );
      }
    } else if (!window.claude) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } else
      showImage(
        blob,
        "Is view me direct download nahi hota. Image ko right-click (phone par long-press) karke save karo.",
      );
  } finally {
    btn.disabled = false;
  }
});

function start(saved) {
  if (saved && saved.code !== undefined) Object.assign(state, saved);
  fill();
  render();
  loadFont();
  document.fonts.ready.then(render);
}
window.claude?.hot?.snapshot(() => state);
window.claude?.hot?.ready
  ? window.claude.hot.ready(start)
  : start(window.claude?.hot?.data ?? {});
