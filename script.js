gsap.registerPlugin(ScrollTrigger);

const PROMPT = "What makes a good design?";

const TOKENS = [
  { text: "What",   id: 2061, type: "function" },
  { text: "makes",  id: 3616, type: "content"  },
  { text: "a",      id: 257,  type: "function" },
  { text: "good",   id: 922,  type: "content"  },
  { text: "design", id: 1486, type: "content"  },
  { text: "?",      id: 30,   type: "punct"    }
];

const TOKEN_COLORS = {
  function: { bg: "rgba(167,139,250,0.12)", border: "rgba(167,139,250,0.4)", text: "#a78bfa" },
  content:  { bg: "rgba(52,211,153,0.12)",  border: "rgba(52,211,153,0.4)",  text: "#34d399" },
  punct:    { bg: "rgba(251,146,60,0.12)",  border: "rgba(251,146,60,0.4)",  text: "#fb923c" }
};

const ATTN = [
  [0.88, 0.25, 0.10, 0.18, 0.42, 0.08],
  [0.38, 0.82, 0.22, 0.55, 0.68, 0.10],
  [0.12, 0.18, 0.72, 0.28, 0.24, 0.08],
  [0.20, 0.52, 0.30, 0.90, 0.74, 0.18],
  [0.32, 0.62, 0.20, 0.72, 0.96, 0.28],
  [0.10, 0.10, 0.08, 0.18, 0.32, 0.64]
];

const LAYER_DATA = [
  { depth: [1,16],   label: "Token boundaries",         text: "The model is learning where one unit ends and another begins. Syntax is beginning to emerge from raw signal." },
  { depth: [17,32],  label: "Part-of-speech patterns",  text: "Nouns, verbs, and function words are being distinguished. The grammatical skeleton of the sentence takes shape." },
  { depth: [33,48],  label: "Semantic relationships",   text: "Words that share meaning begin to cluster. \"design\" and \"good\" start to influence each other across the sequence." },
  { depth: [49,64],  label: "Contextual meaning",       text: "The model resolves ambiguity — \"good\" here modifies \"design\", not a moral judgment. Context wins over dictionary definitions." },
  { depth: [65,80],  label: "Discourse structure",      text: "The sentence is recognized as a question. The model begins to bias toward response-type outputs over statement-type." },
  { depth: [81,96],  label: "Intent and reasoning",     text: "Abstract intent is now fully encoded. The model knows this is an open-ended conceptual question expecting a considered, non-trivial answer." }
];

const PROBS = [
  { word: "Clarity",     pct: 34, color: "#a78bfa" },
  { word: "Function",    pct: 22, color: "#7c6fcd" },
  { word: "Simplicity",  pct: 18, color: "#34d399" },
  { word: "Intention",   pct: 14, color: "#2ba87a" },
  { word: "Balance",     pct: 12, color: "#fb923c" }
];

const OUTPUT_TEXT = "Good design solves a problem without announcing itself. It balances clarity and purpose — every element earns its place, and nothing exists for decoration alone. The best designs feel inevitable in hindsight.";


/* ── HERO ANIMATIONS ─────────────────────────── */
const tl = gsap.timeline({ delay: 0.3 });
tl.to(".hero-eyebrow", { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" })
  .from(".hero-title .line", {
    y: "100%",
    opacity: 0,
    duration: 1,
    stagger: 0.12,
    ease: "power4.out"
  }, "-=0.4")
  .to(".hero-sub", { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, "-=0.4")
  .to(".scroll-cue", { opacity: 1, duration: 0.6 }, "-=0.2");


/* ── STAGE FADE-IN ───────────────────────────── */
gsap.utils.toArray(".stage").forEach(stage => {
  gsap.from(stage.querySelector(".stage-left"), {
    scrollTrigger: { trigger: stage, start: "top 70%", toggleActions: "play none none none" },
    opacity: 0, x: -40, duration: 1, ease: "power3.out"
  });
  gsap.from(stage.querySelector(".stage-right"), {
    scrollTrigger: { trigger: stage, start: "top 70%", toggleActions: "play none none none" },
    opacity: 0, x: 40, duration: 1, ease: "power3.out"
  });
});


/* ── STAGE 01: INPUT TYPEWRITER ──────────────── */
ScrollTrigger.create({
  trigger: "#stage-input",
  start: "top 60%",
  once: true,
  onEnter: () => {
    const el = document.getElementById("prompt-text");
    const cursor = document.getElementById("input-cursor");
    const charEl = document.getElementById("char-count");
    const byteEl = document.getElementById("byte-count");
    let i = 0;
    const iv = setInterval(() => {
      if (i >= PROMPT.length) { clearInterval(iv); return; }
      el.textContent = PROMPT.slice(0, i + 1);
      charEl.textContent = i + 1;
      byteEl.textContent = i + 1;
      i++;
    }, 60);
  }
});


/* ── STAGE 02: TOKENIZE ─────────────────────── */
ScrollTrigger.create({
  trigger: "#stage-tokenize",
  start: "top 60%",
  once: true,
  onEnter: () => {
    const display = document.getElementById("token-display");
    display.innerHTML = "";
    TOKENS.forEach((t, i) => {
      const c = TOKEN_COLORS[t.type];
      const chip = document.createElement("div");
      chip.className = "token-chip";
      chip.innerHTML = `
        <div class="token-chip-text" style="background:${c.bg};border-color:${c.border};color:${c.text}">${t.text}</div>
        <span class="token-chip-id">${t.id}</span>
      `;
      display.appendChild(chip);
      gsap.to(chip, {
        opacity: 1, y: 0, duration: 0.5,
        delay: i * 0.12,
        ease: "power3.out"
      });
    });
  }
});


/* ── STAGE 03: EMBEDDING CANVAS ─────────────── */
ScrollTrigger.create({
  trigger: "#stage-embed",
  start: "top 60%",
  once: true,
  onEnter: () => drawEmbedding()
});

function drawEmbedding() {
  const canvas = document.getElementById("embed-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#111111";
  ctx.fillRect(0, 0, W, H);

  const points = [
    { x: 0.55, y: 0.38, label: "What",   color: "#a78bfa", r: 6 },
    { x: 0.62, y: 0.45, label: "makes",  color: "#34d399", r: 6 },
    { x: 0.50, y: 0.42, label: "a",      color: "#a78bfa", r: 5 },
    { x: 0.68, y: 0.40, label: "good",   color: "#34d399", r: 6 },
    { x: 0.72, y: 0.50, label: "design", color: "#34d399", r: 8 },
    { x: 0.80, y: 0.35, label: "?",      color: "#fb923c", r: 5 },
    { x: 0.25, y: 0.72, label: "art",    color: "#888", r: 4 },
    { x: 0.30, y: 0.65, label: "form",   color: "#888", r: 4 },
    { x: 0.20, y: 0.60, label: "style",  color: "#888", r: 4 },
    { x: 0.15, y: 0.30, label: "why",    color: "#666", r: 4 },
    { x: 0.10, y: 0.40, label: "how",    color: "#666", r: 4 },
    { x: 0.85, y: 0.70, label: "craft",  color: "#888", r: 4 },
    { x: 0.78, y: 0.78, label: "beauty", color: "#888", r: 4 },
    { x: 0.90, y: 0.80, label: "intent", color: "#888", r: 4 },
  ];

  const grid = 40;
  ctx.strokeStyle = "rgba(255,255,255,0.03)";
  ctx.lineWidth = 0.5;
  for (let x = 0; x < W; x += grid) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += grid) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  let drawn = 0;
  const total = points.length;

  function drawNext() {
    if (drawn >= total) return;
    const p = points[drawn];
    const px = p.x * W, py = p.y * H;
    const isMain = drawn < 6;

    if (isMain) {
      ctx.beginPath();
      ctx.arc(px, py, p.r + 6, 0, Math.PI * 2);
      ctx.strokeStyle = p.color.replace(")", ", 0.2)").replace("rgb", "rgba").replace("#", "rgba(").split("rgba(").pop();
      ctx.strokeStyle = p.color + "33";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fillStyle = isMain ? p.color : p.color;
    ctx.globalAlpha = isMain ? 1 : 0.35;
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = isMain ? p.color : "#555";
    ctx.font = isMain ? "500 12px 'JetBrains Mono'" : "400 10px 'JetBrains Mono'";
    ctx.fillText(p.label, px + p.r + 6, py + 4);

    drawn++;
    setTimeout(drawNext, isMain ? 120 : 60);
  }
  drawNext();
}


/* ── STAGE 04: ATTENTION MATRIX ─────────────── */
ScrollTrigger.create({
  trigger: "#stage-attention",
  start: "top 60%",
  once: true,
  onEnter: () => buildAttn()
});

function buildAttn() {
  const tokRow = document.getElementById("attn-tokens");
  const matrix = document.getElementById("attn-matrix");
  const axis = document.getElementById("attn-axis");

  const cols = TOKENS.length;
  matrix.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

  tokRow.innerHTML = "";
  matrix.innerHTML = "";
  axis.innerHTML = `<span>attending from →</span><span>← attending to</span>`;

  TOKENS.forEach((t, ti) => {
    const btn = document.createElement("div");
    btn.className = "attn-tok";
    btn.textContent = t.text;
    btn.addEventListener("mouseenter", () => highlightRow(ti));
    btn.addEventListener("mouseleave", resetMatrix);
    tokRow.appendChild(btn);
  });

  TOKENS.forEach((_, ri) => {
    TOKENS.forEach((_, ci) => {
      const cell = document.createElement("div");
      cell.className = "attn-cell";
      cell.dataset.r = ri;
      cell.dataset.c = ci;
      matrix.appendChild(cell);
    });
  });
}

function highlightRow(ti) {
  document.querySelectorAll(".attn-tok").forEach((b, i) => b.classList.toggle("active", i === ti));
  document.querySelectorAll(".attn-cell").forEach(cell => {
    const r = +cell.dataset.r, c = +cell.dataset.c;
    if (r === ti) {
      const w = ATTN[ti][c];
      cell.style.background = `rgba(167,139,250,${w.toFixed(2)})`;
      cell.textContent = Math.round(w * 100) + "%";
      cell.classList.add("lit");
    } else {
      cell.style.background = "var(--bg3)";
      cell.textContent = "";
      cell.classList.remove("lit");
    }
  });
}

function resetMatrix() {
  document.querySelectorAll(".attn-tok").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".attn-cell").forEach(cell => {
    cell.style.background = "var(--bg3)";
    cell.textContent = "";
    cell.classList.remove("lit");
  });
}


/* ── STAGE 05: LAYERS SCRUBBER ──────────────── */
const depthSlider = document.getElementById("depth-slider");
depthSlider.addEventListener("input", e => updateLayer(+e.target.value));

function updateLayer(val) {
  const group = LAYER_DATA.find(l => val >= l.depth[0] && val <= l.depth[1]) || LAYER_DATA[0];
  document.getElementById("insight-depth").textContent = `layer ${val} / 96`;
  document.getElementById("insight-label").textContent = group.label;
  document.getElementById("insight-text").textContent = group.text;

  const pct = val / 96;
  const barsEl = document.getElementById("layer-bars");
  const barDefs = [
    { name: "attention heads", val: Math.min(100, Math.round(pct * 110)) },
    { name: "feed-forward",    val: Math.min(100, Math.round(pct * 95 + 5)) },
    { name: "residual signal", val: Math.min(100, Math.round(pct * 100)) },
    { name: "layer norm",      val: Math.min(100, Math.round(pct * 88 + 10)) }
  ];

  barsEl.innerHTML = "";
  barDefs.forEach(b => {
    const row = document.createElement("div");
    row.className = "layer-bar-row";
    row.innerHTML = `
      <span class="layer-bar-name">${b.name}</span>
      <div class="layer-bar-track"><div class="layer-bar-fill" style="width:${b.val}%"></div></div>
    `;
    barsEl.appendChild(row);
  });
}

ScrollTrigger.create({
  trigger: "#stage-layers",
  start: "top 60%",
  once: true,
  onEnter: () => updateLayer(1)
});


/* ── STAGE 06: OUTPUT ───────────────────────── */
let outputTimeout = null;

function buildProbs() {
  const el = document.getElementById("output-probs");
  el.innerHTML = `<p style="font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:var(--text-tertiary);font-family:var(--mono);margin-bottom:10px;">next token distribution</p>`;
  PROBS.forEach((p, i) => {
    const row = document.createElement("div");
    row.className = "prob-row";
    row.innerHTML = `
      <span class="prob-word">${p.word}</span>
      <div class="prob-track"><div class="prob-fill" style="width:0%;background:${p.color}" data-target="${p.pct}"></div></div>
      <span class="prob-pct">${p.pct}%</span>
    `;
    el.appendChild(row);
    setTimeout(() => {
      row.querySelector(".prob-fill").style.width = p.pct + "%";
    }, i * 100 + 300);
  });
}

function startOutput() {
  if (outputTimeout) clearTimeout(outputTimeout);
  const el = document.getElementById("output-text");
  el.innerHTML = '<span class="cursor-blink">|</span>';
  let i = 0;
  function tick() {
    if (i > OUTPUT_TEXT.length) return;
    el.innerHTML = OUTPUT_TEXT.slice(0, i) + '<span class="cursor-blink">|</span>';
    i++;
    outputTimeout = setTimeout(tick, 22);
  }
  tick();
}

ScrollTrigger.create({
  trigger: "#stage-output",
  start: "top 60%",
  once: true,
  onEnter: () => { buildProbs(); startOutput(); }
});

document.getElementById("replay-btn").addEventListener("click", startOutput);


/* ── OUTRO FADE ─────────────────────────────── */
gsap.from(".outro-inner", {
  scrollTrigger: { trigger: ".outro", start: "top 70%" },
  opacity: 0, y: 40, duration: 1.2, ease: "power3.out"
});
