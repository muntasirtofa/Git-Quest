// ============================================================
// GIT QUEST — CORE ENGINE (v2)
// ============================================================

const TIME_LIMIT_SECONDS = 60 * 60; // 1 hour

// Bump this whenever the level data or save-state shape changes in a way
// that would make an old save invalid. This also means testing a NEW zip
// in the same browser never inherits a timer/progress from an OLDER zip —
// they use different localStorage keys entirely.
const SAVE_VERSION = "gq3";
const LS_TIMER_KEY = `gitquest_${SAVE_VERSION}_start`;
const LS_STATE_KEY = `gitquest_${SAVE_VERSION}_state`;

// ---------- pixel sprites ----------
const PLAYER_SPRITE = [
  "..HHHHHH..",
  ".HHHHHHHH.",
  ".HSSSSSSH.",
  ".HSSSSSSH.",
  "..SSSSSS..",
  "..BBBBBB..",
  ".OBBBBBBO.",
  ".OBB..BBO.",
  ".OBB..BBO.",
  "..OO..OO..",
];
const PLAYER_PALETTE = { H: "#ffb84d", S: "#f2c49b", B: "#2dd4bf", O: "#14111f" };

function drawSprite(ctx, matrix, palette, px, py, size) {
  const dim = matrix.length;
  const px_size = size / dim;
  for (let r = 0; r < dim; r++) {
    for (let c = 0; c < dim; c++) {
      const ch = matrix[r][c];
      if (ch === ".") continue;
      ctx.fillStyle = palette[ch] || "#fff";
      ctx.fillRect(
        Math.round(px + c * px_size),
        Math.round(py + r * px_size),
        Math.ceil(px_size),
        Math.ceil(px_size)
      );
    }
  }
}

// ============================================================
// GLOBAL STATE
// ============================================================
const state = {
  studentId: null,
  sessionStartTime: null,
  levelCompletionLog: [], // [{levelIndex, id, name, clearedAt, elapsedSec}]
  levelIdx: 0,
  branch: "main",
  positions: {},          // per-branch {x,y} (logical, grid units)
  visitedBranches: {},
  createdBranches: {},
  inventory: [],
  stagedMoves: [],
  stagedBuild: false,
  commits: [],
  commandLog: [],
  score: 0,
  stashed: null,
  hazardCleared: false,
  reachedGate: false,
  pushedDone: false,
  fetchSucceeded: false,
  cratePositions: {},     // level-3 style: id -> {x,y}
  cargoPositions: {},     // level-7 style: id -> {x,y}
  deadline: null,
  serverBacked: false,
  ended: false,
  levelCleared: false,
  wokeUp: false,

  // ---- animation-only state (never affects game logic) ----
  visual: { branch: null, x: 0, y: 0 },
  crateVisual: {},
  cargoVisual: {},
  particles: [],
  shakeTime: 0,
  clock: 0,
};

let commitCounter = 0;

function currentLevel() { return LEVELS[state.levelIdx]; }

function activeGrid() {
  const lvl = currentLevel();
  if (state.branch === "main") return lvl.grid;
  if (lvl.branches && lvl.branches[state.branch]) return lvl.branches[state.branch].grid;
  return lvl.grid;
}

function activeItemsSource() {
  const lvl = currentLevel();
  if (state.branch === "main") return lvl.items || [];
  if (lvl.branches && lvl.branches[state.branch]) return lvl.branches[state.branch].items || [];
  return [];
}

// ============================================================
// TERMINAL OUTPUT
// ============================================================
const outEl = () => document.getElementById("terminal-output");

function printLine(text, cls = "term-info") {
  const div = document.createElement("div");
  div.className = "term-line " + cls;
  div.textContent = text;
  outEl().appendChild(div);
  outEl().scrollTop = outEl().scrollHeight;
}
function printLines(lines, cls) { lines.forEach((l) => printLine(l, cls)); }

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toast._h);
  toast._h = setTimeout(() => t.classList.add("hidden"), 2600);
}

// ============================================================
// BOOT SEQUENCE
// ============================================================
document.getElementById("boot-input").addEventListener("keydown", (e) => {
  pulseKeystroke(e.target);
  if (e.key !== "Enter") return;
  const val = e.target.value.trim().replace(/\s+/g, " ");
  if (val === "git init") {
    beginGame();
  } else if (val.length) {
    e.target.value = "";
    e.target.placeholder = "try: git init";
    e.target.classList.add("shake");
    setTimeout(() => e.target.classList.remove("shake"), 300);
  }
});

// A small tactile flash on every keystroke — retro terminal feel, purely cosmetic.
function pulseKeystroke(inputEl) {
  const target = inputEl.id === "terminal-input"
    ? document.getElementById("terminal-inputline")
    : inputEl;
  if (!target) return;
  target.classList.remove("key-flash");
  void target.offsetWidth; // force reflow so the animation restarts on rapid typing
  target.classList.add("key-flash");
}

function findResumableSession() {
  let savedStart = null;
  try { savedStart = localStorage.getItem(LS_TIMER_KEY); } catch (e) {}
  const savedState = loadSavedState();
  if (!savedStart || !savedState) return null;
  const parsedStart = parseInt(savedStart, 10);
  if (!isValidTimestamp(parsedStart)) return null; // corrupted/garbled timer value — treat as no session
  const deadline = parsedStart + TIME_LIMIT_SECONDS * 1000;
  if (deadline <= Date.now()) return null; // already expired — treat as no session
  return { deadline };
}

function clearSavedSession() {
  try {
    localStorage.removeItem(LS_TIMER_KEY);
    localStorage.removeItem(LS_STATE_KEY);
  } catch (e) {}
}

(function initBootScreen() {
  const resumable = findResumableSession();
  if (!resumable) return;
  const remain = Math.max(0, Math.floor((resumable.deadline - Date.now()) / 1000));
  const mm = String(Math.floor(remain / 60)).padStart(2, "0");
  const ss = String(remain % 60).padStart(2, "0");
  document.getElementById("boot-line").textContent = `Welcome back — you have ${mm}:${ss} left. Type git init to continue where you left off.`;
  const link = document.getElementById("boot-resume-link");
  link.classList.remove("hidden");
  link.addEventListener("click", () => {
    clearSavedSession();
    fetch("server.php?action=reset").catch(() => {}).finally(() => window.location.reload());
  });
})();

function beginGame() {
  document.getElementById("boot-screen").classList.add("hidden");
  document.getElementById("game-root").classList.remove("hidden");
  const resumable = findResumableSession();
  initTimer();
  if (resumable) {
    const saved = loadSavedState();
    restoreGameState(saved);
  } else {
    loadLevel(0);
  }
  startAnimationLoop();
  document.getElementById("terminal-input").focus();
}

// ============================================================
// TIMER
// ============================================================
// A saved start-timestamp must be a real, finite, plausible time — not NaN
// (which would make every "expired?" comparison silently false and let a
// session run forever), not negative, and not further in the future than
// "right now" (which would also indicate corrupted data).
function isValidTimestamp(n) {
  return Number.isFinite(n) && n > 0 && n <= Date.now() + 5000;
}

function initTimer() {
  const now = Date.now();
  let start = now;
  try {
    const saved = localStorage.getItem(LS_TIMER_KEY);
    const parsed = saved ? parseInt(saved, 10) : NaN;
    if (isValidTimestamp(parsed)) {
      start = parsed;
    } else {
      localStorage.setItem(LS_TIMER_KEY, String(now));
    }
  } catch (e) {}
  state.deadline = start + TIME_LIMIT_SECONDS * 1000;
  state.sessionStartTime = start;

  fetch("server.php?action=init")
    .then((r) => r.json())
    .then((data) => {
      if (data && isValidTimestamp(data.start * 1000)) {
        state.deadline = data.start * 1000 + TIME_LIMIT_SECONDS * 1000;
        state.sessionStartTime = data.start * 1000;
        state.serverBacked = true;
      }
    })
    .catch(() => {});

  setInterval(tickTimer, 1000);
  tickTimer();
}

function tickTimer() {
  if (state.ended) return;
  const remainingMs = state.deadline - Date.now();
  const remaining = Math.max(0, Math.floor(remainingMs / 1000));
  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const timerEl = document.getElementById("hud-timer");
  timerEl.textContent = `${mm}:${ss}`;
  timerEl.parentElement.classList.toggle("low", remaining <= 300);
  if (remaining <= 0) endGame("timeout");
}

// ============================================================
// LEVEL LOADING
// ============================================================
function loadLevel(idx) {
  state.levelIdx = idx;
  state.branch = "main";
  state.positions = {};
  state.visitedBranches = {};
  state.createdBranches = {};
  state.stagedMoves = [];
  state.stagedBuild = false;
  state.stashed = null;
  state.hazardCleared = false;
  state.reachedGate = false;
  state.pushedDone = false;
  state.fetchSucceeded = false;
  state.levelCleared = false;
  state.wokeUp = false;
  state.cratePositions = {};
  state.cargoPositions = {};
  state.visual.branch = null; // forces an instant snap next frame
  state.crateVisual = {};
  state.cargoVisual = {};
  state.particles = [];

  const lvl = currentLevel();
  state.positions["main"] = { ...lvl.start };
  if (lvl.branches) {
    Object.keys(lvl.branches).forEach((b) => {
      state.positions[b] = { ...lvl.branches[b].start };
    });
  }
  if (lvl.crates) {
    lvl.crates.forEach((c) => { state.cratePositions[c.id] = { x: c.x, y: c.y }; });
  }
  if (lvl.cargo) {
    lvl.cargo.forEach((c) => { state.cargoPositions[c.id] = { x: c.x, y: c.y }; });
  }

  document.getElementById("hud-level-name").textContent = lvl.name;
  document.getElementById("hud-objective").textContent = lvl.objective;

  printLine("─".repeat(46), "term-prompt");
  printLine(lvl.name, "term-gold");
  printLines(lvl.intro, "term-flavor");
  printLine("Objective: " + lvl.objective, "term-info");
  printLine("─".repeat(46), "term-prompt");

  render();
  renderInventory();
  renderRepoGraph();
  saveGameState();
}

// ============================================================
// SAVE / RESTORE (survives reloads, tab closes, sleep/wake — not just the timer)
// ============================================================
function saveGameState() {
  try {
    const snapshot = {
      totalLevels: LEVELS.length, // used to invalidate saves from a different build
      studentId: state.studentId,
      levelCompletionLog: state.levelCompletionLog,
      levelIdx: state.levelIdx,
      branch: state.branch,
      positions: state.positions,
      visitedBranches: state.visitedBranches,
      createdBranches: state.createdBranches,
      inventory: state.inventory,
      stagedMoves: state.stagedMoves,
      stagedBuild: state.stagedBuild,
      commits: state.commits,
      commandLog: state.commandLog,
      score: state.score,
      stashed: state.stashed,
      hazardCleared: state.hazardCleared,
      reachedGate: state.reachedGate,
      pushedDone: state.pushedDone,
      fetchSucceeded: state.fetchSucceeded,
      cratePositions: state.cratePositions,
      cargoPositions: state.cargoPositions,
      levelCleared: state.levelCleared,
      wokeUp: state.wokeUp,
      commitCounter: commitCounter,
    };
    localStorage.setItem(LS_STATE_KEY, JSON.stringify(snapshot));
  } catch (e) { /* storage full/unavailable — the game still works, just won't resume */ }
}

function loadSavedState() {
  try {
    const raw = localStorage.getItem(LS_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!isValidSavedState(parsed)) return null; // corrupted, wrong shape, or out-of-range — treat as no save
    return parsed;
  } catch (e) { return null; }
}

// Defensive validation: a save from a different build, a browser glitch, a
// manually-edited localStorage value, or plain corruption should never crash
// the restore path — it should just be treated as "no resumable session."
function isValidSavedState(p) {
  if (!p || typeof p !== "object") return false;
  if (p.totalLevels !== LEVELS.length) return false;
  if (!Number.isInteger(p.levelIdx) || p.levelIdx < 0 || p.levelIdx >= LEVELS.length) return false;
  if (typeof p.branch !== "string") return false;
  if (!p.positions || typeof p.positions !== "object") return false;
  if (!Array.isArray(p.inventory)) return false;
  if (!Array.isArray(p.commits)) return false;
  if (!Array.isArray(p.commandLog)) return false;
  if (typeof p.score !== "number" || Number.isNaN(p.score)) return false;
  const lvl = LEVELS[p.levelIdx];
  if (!p.positions[p.branch] || typeof p.positions[p.branch].x !== "number" || typeof p.positions[p.branch].y !== "number") return false;
  return true;
}

function restoreGameState(saved) {
  state.levelIdx = saved.levelIdx;
  state.studentId = saved.studentId || null;
  state.levelCompletionLog = saved.levelCompletionLog || [];
  state.branch = saved.branch;
  state.positions = saved.positions;
  state.visitedBranches = saved.visitedBranches;
  state.createdBranches = saved.createdBranches;
  state.inventory = saved.inventory;
  state.stagedMoves = saved.stagedMoves || [];
  state.stagedBuild = saved.stagedBuild || false;
  state.commits = saved.commits;
  state.commandLog = saved.commandLog;
  state.score = saved.score;
  state.stashed = saved.stashed;
  state.hazardCleared = saved.hazardCleared;
  state.reachedGate = saved.reachedGate;
  state.pushedDone = saved.pushedDone;
  state.fetchSucceeded = saved.fetchSucceeded || false;
  state.cratePositions = saved.cratePositions;
  state.cargoPositions = saved.cargoPositions;
  state.levelCleared = saved.levelCleared;
  state.wokeUp = saved.wokeUp;
  commitCounter = saved.commitCounter || 0;

  state.visual.branch = null; // snap the camera instantly instead of gliding from (0,0)
  state.crateVisual = {};
  state.cargoVisual = {};
  state.particles = [];

  const lvl = currentLevel();
  document.getElementById("hud-level-name").textContent = lvl.name;
  document.getElementById("hud-objective").textContent = lvl.objective;

  printLine("─".repeat(46), "term-prompt");
  printLine("Welcome back. Resuming your run.", "term-gold");
  printLine(lvl.name, "term-info");
  printLine("Objective: " + lvl.objective, "term-info");
  printLine("─".repeat(46), "term-prompt");

  render();
  renderInventory();
  renderRepoGraph();
  updateHudScore();
}

// ============================================================
// ANIMATION LAYER
// ============================================================
function spawnParticles(gx, gy, color, count, opts = {}) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (opts.speed || 1.4) * (0.4 + Math.random() * 0.8);
    state.particles.push({
      x: gx + 0.5, y: gy + 0.5,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.6,
      life: 0, maxLife: opts.maxLife || 0.7,
      color: color || "#ffd166",
      size: opts.size || 4,
    });
  }
}
function triggerShake(amount = 0.22) { state.shakeTime = Math.max(state.shakeTime, amount); }

function updateAnimation(dt) {
  state.clock += dt;

  if (typeof FetchFrenzy !== "undefined" && FetchFrenzy.isActive()) {
    FetchFrenzy.update(dt);
  }
  if (typeof ShooterGallery !== "undefined" && ShooterGallery.isActive()) {
    ShooterGallery.update(dt);
  }
  if (typeof EscapeRunner !== "undefined" && EscapeRunner.isActive()) {
    EscapeRunner.update(dt);
  }
  if (typeof CloneRace !== "undefined" && CloneRace.isActive()) {
    CloneRace.update(dt);
  }
  if (typeof TagRush !== "undefined" && TagRush.isActive()) {
    TagRush.update(dt);
  }
  if (typeof SnakeGame !== "undefined" && SnakeGame.isActive()) {
    SnakeGame.update(dt);
  }
  if (typeof HillClimb !== "undefined" && HillClimb.isActive()) {
    HillClimb.update(dt);
  }

  // player glide
  const target = state.positions[state.branch];
  if (target) {
    if (state.visual.branch !== state.branch) {
      state.visual.branch = state.branch;
      state.visual.x = target.x;
      state.visual.y = target.y;
    } else {
      const t = 1 - Math.exp(-11 * dt);
      state.visual.x += (target.x - state.visual.x) * t;
      state.visual.y += (target.y - state.visual.y) * t;
    }
  }

  // crate glide
  const lvl = currentLevel();
  if (lvl.crates) {
    lvl.crates.forEach((c) => {
      const cur = state.cratePositions[c.id];
      if (!cur) return;
      if (!state.crateVisual[c.id]) state.crateVisual[c.id] = { x: cur.x, y: cur.y };
      const cv = state.crateVisual[c.id];
      const t = 1 - Math.exp(-13 * dt);
      cv.x += (cur.x - cv.x) * t;
      cv.y += (cur.y - cv.y) * t;
    });
  }
  // cargo glide
  if (lvl.cargo) {
    lvl.cargo.forEach((c) => {
      const cur = state.cargoPositions[c.id];
      if (!cur) return;
      if (!state.cargoVisual[c.id]) state.cargoVisual[c.id] = { x: cur.x, y: cur.y };
      const cv = state.cargoVisual[c.id];
      const t = 1 - Math.exp(-9 * dt);
      cv.x += (cur.x - cv.x) * t;
      cv.y += (cur.y - cv.y) * t;
    });
  }

  // particles
  state.particles.forEach((p) => {
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 1.6 * dt; // gravity
  });
  state.particles = state.particles.filter((p) => p.life < p.maxLife);

  if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
}

let _lastFrame = null;
function animFrame(now) {
  if (_lastFrame === null) _lastFrame = now;
  const dt = Math.min(0.05, (now - _lastFrame) / 1000);
  _lastFrame = now;
  updateAnimation(dt);
  render();
  requestAnimationFrame(animFrame);
}
function startAnimationLoop() { requestAnimationFrame(animFrame); }

// ============================================================
// RENDERING — MAP CANVAS
// ============================================================
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

function render() {
  const lvl = currentLevel();
  const theme = lvl.theme || { floorA: "#14111f", floorB: "#181330", wall: "#241f38", wallEdge: "#3a3255", accent: "#ffb84d", bg: "#0a0812" };
  const grid = activeGrid();
  const rows = grid.length;
  const cols = grid[0].length;
  const cell = Math.min(canvas.width / cols, canvas.height / rows);
  const offX = (canvas.width - cell * cols) / 2;
  const offY = (canvas.height - cell * rows) / 2;

  ctx.save();
  if (state.shakeTime > 0) {
    const s = state.shakeTime * 18;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }

  ctx.clearRect(-20, -20, canvas.width + 40, canvas.height + 40);
  ctx.fillStyle = theme.bg;
  ctx.fillRect(-20, -20, canvas.width + 40, canvas.height + 40);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = grid[r][c];
      const x = offX + c * cell;
      const y = offY + r * cell;
      if (ch === "#") {
        ctx.fillStyle = theme.wall;
        ctx.fillRect(x, y, cell, cell);
        ctx.strokeStyle = theme.wallEdge;
        ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
      } else {
        ctx.fillStyle = ((r + c) % 2 === 0) ? theme.floorA : theme.floorB;
        ctx.fillRect(x, y, cell, cell);
      }
    }
  }

  // hazard tiles
  if (lvl.hazard && state.branch === "main") {
    lvl.hazard.tiles.forEach(([hx, hy]) => {
      const x = offX + hx * cell, y = offY + hy * cell;
      if (state.hazardCleared) {
        ctx.fillStyle = "#8a6a3c";
        ctx.fillRect(x, y, cell, cell);
        ctx.fillStyle = "#5c4526";
        for (let i = 0; i < 3; i++) ctx.fillRect(x + 2, y + i * (cell / 3), cell - 4, 2);
      } else {
        ctx.fillStyle = "#000";
        ctx.globalAlpha = 0.35;
        ctx.fillRect(x, y, cell, cell);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = theme.accent;
        ctx.globalAlpha = 0.45 + 0.25 * Math.sin(state.clock * 3);
        ctx.beginPath();
        ctx.moveTo(x, y + cell * 0.5);
        ctx.quadraticCurveTo(x + cell * 0.25, y + cell * 0.3, x + cell * 0.5, y + cell * 0.5);
        ctx.quadraticCurveTo(x + cell * 0.75, y + cell * 0.7, x + cell, y + cell * 0.5);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    });
  }

  // narrow gate
  if (lvl.narrowGate) {
    const ng = lvl.narrowGate;
    [[ng.x, ng.y], [ng.x2, ng.y2]].forEach(([gx, gy]) => {
      const x = offX + gx * cell, y = offY + gy * cell;
      ctx.fillStyle = theme.wall;
      ctx.fillRect(x, y, cell, cell);
      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(state.clock * 2.4);
      ctx.strokeRect(x + 3, y + 3, cell - 6, cell - 6);
      ctx.globalAlpha = 1;
    });
  }

  // quarry plates
  if (lvl.plates && state.branch === "main") {
    lvl.plates.forEach((p) => {
      const x = offX + p.x * cell, y = offY + p.y * cell;
      const covered = Object.values(state.cratePositions).some((cp) => cp.x === p.x && cp.y === p.y);
      ctx.beginPath();
      ctx.arc(x + cell / 2, y + cell / 2, cell * 0.32, 0, Math.PI * 2);
      ctx.strokeStyle = covered ? "#7cffa0" : theme.accent;
      ctx.lineWidth = 3;
      ctx.globalAlpha = covered ? 0.9 : 0.5 + 0.3 * Math.sin(state.clock * 3);
      ctx.stroke();
      ctx.globalAlpha = 1;
    });
  }

  // cargo destinations
  if (lvl.destinations && state.branch === "main") {
    lvl.destinations.forEach((d) => {
      const x = offX + d.x * cell, y = offY + d.y * cell;
      const item = lvl.cargo.find((c) => state.cargoPositions[c.id] && state.cargoPositions[c.id].x === d.x && state.cargoPositions[c.id].y === d.y);
      ctx.strokeStyle = item ? "#7cffa0" : theme.accent;
      ctx.globalAlpha = item ? 0.9 : 0.5 + 0.25 * Math.sin(state.clock * 3);
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(x + 4, y + 4, cell - 8, cell - 8);
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    });
  }

  // crates (drawn at their smoothed visual position)
  if (lvl.crates && state.branch === "main") {
    lvl.crates.forEach((c) => {
      const vx = state.crateVisual[c.id] || state.cratePositions[c.id];
      const x = offX + vx.x * cell, y = offY + vx.y * cell;
      ctx.fillStyle = "#8a6a3c";
      ctx.fillRect(x + cell * 0.08, y + cell * 0.08, cell * 0.84, cell * 0.84);
      ctx.strokeStyle = "#5c4526";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + cell * 0.08, y + cell * 0.08, cell * 0.84, cell * 0.84);
      ctx.font = `${cell * 0.5}px serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = "#2a1c10";
      ctx.fillText("📦", x + cell / 2, y + cell / 2 + 1);
    });
  }

  // cargo items
  if (lvl.cargo && state.branch === "main") {
    lvl.cargo.forEach((c) => {
      const vx = state.cargoVisual[c.id] || state.cargoPositions[c.id];
      const x = offX + vx.x * cell, y = offY + vx.y * cell;
      ctx.font = `${cell * 0.55}px serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(c.icon, x + cell / 2, y + cell / 2 + 1);
    });
  }

  // items (with a gentle float)
  activeItemsSource().forEach((it) => {
    if (state.inventory.find((i) => i.id === it.id)) return;
    const x = offX + it.x * cell, y = offY + it.y * cell;
    const bob = Math.sin(state.clock * 2.5 + it.x * 1.3 + it.y) * cell * 0.06;
    ctx.font = `${cell * 0.6}px serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(it.icon, x + cell / 2, y + cell / 2 + 1 + bob);
  });

  // gate
  if (lvl.gate && state.branch === "main") {
    const x = offX + lvl.gate.x * cell, y = offY + lvl.gate.y * cell;
    const ready = !lvl.gate.requires || lvl.gate.requires.every((r) => state.inventory.find((i) => i.id === r));
    ctx.save();
    ctx.translate(x + cell / 2, y + cell / 2);
    ctx.rotate(Math.PI / 4);
    if (ready) {
      const pulse = 0.55 + 0.35 * Math.sin(state.clock * 3);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = "#ffd166";
    } else {
      ctx.fillStyle = "#4a4460";
    }
    ctx.fillRect(-cell * 0.32, -cell * 0.32, cell * 0.64, cell * 0.64);
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.font = `${cell * 0.5}px serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(ready ? "⛩" : "🔒", x + cell / 2, y + cell / 2 + 1);
  }

  // npc
  if (lvl.npc && state.branch === "main") {
    const x = offX + lvl.npc.x * cell, y = offY + lvl.npc.y * cell;
    const bob = Math.sin(state.clock * 3) * cell * 0.05;
    ctx.font = `${cell * 0.55}px serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(lvl.npc.icon, x + cell / 2, y + cell / 2 + 1 + bob);
  }

  // particles
  state.particles.forEach((p) => {
    const alpha = 1 - p.life / p.maxLife;
    const x = offX + p.x * cell, y = offY + p.y * cell;
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = p.color;
    ctx.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size);
  });
  ctx.globalAlpha = 1;

  // player (idle bob + glide handled via state.visual)
  const bob = Math.sin(state.clock * 5) * cell * 0.03;
  const px = offX + state.visual.x * cell + cell * 0.08;
  const py = offY + state.visual.y * cell + cell * 0.08 + bob;
  drawSprite(ctx, PLAYER_SPRITE, PLAYER_PALETTE, px, py, cell * 0.84);

  ctx.restore();
}

function renderInventory() {
  const bar = document.getElementById("inventory-bar");
  bar.innerHTML = "";
  if (state.inventory.length === 0) {
    bar.innerHTML = '<span style="color:#665c85;font-size:11px;">inventory empty</span>';
    return;
  }
  state.inventory.forEach((it) => {
    const chip = document.createElement("div");
    chip.className = "inv-chip";
    chip.innerHTML = `<span>${it.icon}</span><span>${it.label}</span>`;
    bar.appendChild(chip);
  });
}

// ============================================================
// REPO GRAPH (SVG)
// ============================================================
function laneFor(branch, laneMap) {
  if (branch === "main") return 70;
  if (!laneMap[branch]) {
    const used = Object.values(laneMap);
    laneMap[branch] = used.includes(25) ? 115 : 25;
  }
  return laneMap[branch];
}

function renderRepoGraph() {
  const svg = document.getElementById("repo-graph");
  svg.innerHTML = "";
  const spacing = 42;
  const laneLast = {};
  const laneMap = {};

  state.commits.forEach((c, i) => {
    const x = 30 + i * spacing;
    const y = laneFor(c.branch, laneMap);

    if (laneLast[c.branch] !== undefined) {
      drawLine(svg, laneLast[c.branch].x, y, x, y, "#3a3255");
    }
    if (c.mergeFrom) {
      c.mergeFrom.forEach((b) => {
        if (laneLast[b]) drawLine(svg, laneLast[b].x, laneFor(b, laneMap), x, y, "#ff3d81");
      });
    }
    if (c.rebaseFrom && laneLast[c.rebaseFrom]) {
      drawLine(svg, laneLast[c.rebaseFrom].x, laneFor(c.rebaseFrom, laneMap), x, y, "#7cc7ff");
    }
    laneLast[c.branch] = { x };

    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", x);
    circle.setAttribute("cy", y);
    circle.setAttribute("r", 6);
    circle.setAttribute("fill", c.mergeFrom ? "#ff3d81" : (c.rebaseFrom ? "#7cc7ff" : "#2dd4bf"));
    circle.setAttribute("stroke", "#0c0a14");
    circle.setAttribute("stroke-width", "2");
    svg.appendChild(circle);
  });

  ["main", ...Object.keys(laneMap)].forEach((name) => {
    const y = name === "main" ? 70 : laneMap[name];
    const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
    t.setAttribute("x", 4);
    t.setAttribute("y", y + 3);
    t.setAttribute("fill", "#665c85");
    t.setAttribute("font-size", "8");
    t.setAttribute("font-family", "JetBrains Mono, monospace");
    t.textContent = name;
    svg.appendChild(t);
  });
}
function drawLine(svg, x1, y1, x2, y2, color) {
  const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
  line.setAttribute("x1", x1); line.setAttribute("y1", y1);
  line.setAttribute("x2", x2); line.setAttribute("y2", y2);
  line.setAttribute("stroke", color);
  line.setAttribute("stroke-width", "2");
  svg.appendChild(line);
}

// ============================================================
// COMMAND PARSER
// ============================================================
const termInput = document.getElementById("terminal-input");
termInput.addEventListener("keydown", (e) => {
  pulseKeystroke(e.target);
  if (e.key !== "Enter") return;
  const raw = termInput.value;
  const cmd = raw.trim();
  if (!cmd) return;
  termInput.value = "";
  printLine("student@git-quest:~$ " + cmd, "term-cmd");
  const result = handleCommand(cmd);
  logCommand(cmd, result);
  saveGameState();
});

termInput.addEventListener("focus", () => {
  const wrap = document.getElementById("terminal-inputline");
  if (wrap) wrap.classList.add("focused");
});
termInput.addEventListener("blur", () => {
  const wrap = document.getElementById("terminal-inputline");
  if (wrap) wrap.classList.remove("focused");
});

function logCommand(cmd, result) {
  state.commandLog.push({ t: Date.now(), cmd, result: result || "" });
}

function handleCommand(cmd) {
  if (cmd === "clear") {
    outEl().innerHTML = "";
    return "cleared";
  }

  const parts = cmd.split(/\s+/);
  if (parts[0] !== "git") {
    printLine(`bash: ${parts[0]}: command not found`, "term-err");
    return "not-git";
  }

  // handle two-word subcommands first: cherry-pick, stash pop (stash handled inside cmdStash)
  let sub = parts[1];
  let rest = parts.slice(2);

  switch (sub) {
    case "status": return cmdStatus();
    case "help": printLines(HELP_TEXT, "term-info"); return "help";
    case "add": return cmdAdd(rest);
    case "commit": return cmdCommit(cmd);
    case "branch": return cmdBranch(rest);
    case "checkout": return cmdCheckout(rest);
    case "merge": return cmdMerge(rest);
    case "mv": return cmdMv(rest);
    case "cherry-pick": return cmdCherryPick(rest);
    case "rebase": return cmdRebase(rest);
    case "pull": return cmdPull();
    case "push": return cmdPush(rest);
    case "diff": return cmdDiff();
    case "blame": return cmdBlame();
    case "fetch": return cmdFetch();
    case "rm": return cmdRm(rest);
    case "clone": return cmdClone();
    case "tag": return cmdTag();
    case "stash": return cmdStash(rest);
    case "log": return cmdLog();
    case "reflog": return cmdReflog();
    case "reset": return cmdReset(rest);
    case "revert": return cmdRevert();
    case "init": printLine("Already initialized. This world remembers you.", "term-info"); return "init";
    case "config": return cmdConfig(rest);
    default:
      printLine(`git: '${sub}' is not a git command. See 'git help'.`, "term-err");
      return "unknown-sub";
  }
}

// ---------- git status ----------
// ---------- git config ----------
function cmdConfig(args) {
  // accepts: git config user.name "Some Value"   (quotes optional)
  if (args[0] !== "user.name" || args.length < 2) {
    printLine("usage: git config user.name \"Your Name or ID\"", "term-err");
    return "config-usage";
  }
  let raw = args.slice(1).join(" ");
  const quoted = raw.match(/^"([^"]*)"$/) || raw.match(/^'([^']*)'$/);
  const value = (quoted ? quoted[1] : raw).trim();
  if (!value) {
    printLine("error: empty name is not allowed", "term-err");
    return "config-empty";
  }
  state.studentId = value;
  printLine(`user.name set to "${value}"`, "term-ok");
  saveGameState();
  return "config-ok";
}

function cmdStatus() {
  const lvl = currentLevel();
  printLine(`user.name: ${state.studentId ? state.studentId : "(not set — git config user.name \"Your ID\")"}`, state.studentId ? "term-gold" : "term-prompt");
  printLine(`On branch ${state.branch}`, "term-info");
  printLine(`Level: ${lvl.name}`, "term-info");
  printLine(`Objective: ${lvl.objective}`, "term-info");
  if (state.stagedBuild) {
    printLine(`Staged build: ${lvl.craft ? lvl.craft.buildName : "?"} (not yet applied)`, "term-ok");
  } else if (state.stagedMoves.length) {
    printLine(`Staged moves (${state.stagedMoves.length}): ${state.stagedMoves.join(", ")}`, "term-ok");
  } else {
    printLine("Nothing staged. Working tree clean.", "term-prompt");
  }
  printLine(`Inventory: ${state.inventory.length ? state.inventory.map(i => i.label).join(", ") : "(empty)"}`, "term-gold");
  return "status";
}

// ---------- git add ----------
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
function cmdAdd(args) {
  if (!args.length) {
    printLine("Nothing specified, nothing added. Try: git add up|down|left|right", "term-err");
    return "add-empty";
  }
  const lvl = currentLevel();
  const staged = [];
  const bad = [];
  const MAX_COUNT = 30;

  let i = 0;
  while (i < args.length) {
    const arg = args[i];
    const dir = arg.toLowerCase();

    if (DIRS[dir]) {
      // check for a following numeric shorthand, e.g. "right 6"
      let count = 1;
      const next = args[i + 1];
      if (next !== undefined && /^\d+$/.test(next)) {
        count = parseInt(next, 10);
        i++; // consume the number too
        if (count < 1) {
          printLine(`fatal: count must be a positive number (got ${next})`, "term-err");
          i++;
          continue;
        }
        if (count > MAX_COUNT) {
          printLine(`fatal: ${count} is a lot of moves at once — capping at ${MAX_COUNT}.`, "term-prompt");
          count = MAX_COUNT;
        }
      }
      for (let n = 0; n < count; n++) {
        state.stagedMoves.push(dir);
        staged.push(dir);
      }
      i++;
      continue;
    }

    if (lvl.craft && arg.toLowerCase() === lvl.craft.buildName.toLowerCase()) {
      state.stagedBuild = true;
      staged.push(lvl.craft.buildName);
      i++;
      continue;
    }

    bad.push(arg);
    i++;
  }

  if (staged.length) {
    const summary = summarizeStagedTokens(staged);
    printLine(`Staged: ${summary} (not yet applied — run git commit)`, "term-ok");
  }
  if (bad.length) {
    printLine(`fatal: pathspec ${bad.map((b) => `'${b}'`).join(", ")} did not match any files known to git`, "term-err");
    printLine("(hint: try up, down, left, right — optionally followed by a count, e.g. right 4" + (lvl.craft ? `, or ${lvl.craft.buildName}` : "") + ")", "term-prompt");
  }

  if (staged.length && !bad.length) return "add-ok";
  if (staged.length && bad.length) return "add-partial";
  return "add-bad";
}

// collapses ["right","right","right","up"] into "right x3, up" for a cleaner status line
function summarizeStagedTokens(tokens) {
  const out = [];
  let i = 0;
  while (i < tokens.length) {
    let j = i;
    while (j < tokens.length && tokens[j] === tokens[i]) j++;
    const runLen = j - i;
    out.push(runLen > 1 ? `${tokens[i]} x${runLen}` : tokens[i]);
    i = j;
  }
  return out.join(", ");
}

// ---------- git commit ----------
function cmdCommit(rawCmd) {
  const msgMatch = rawCmd.match(/-m\s+"([^"]*)"|-m\s+'([^']*)'/);
  const msg = msgMatch ? (msgMatch[1] || msgMatch[2]) : null;
  if (!msg) {
    printLine('error: please supply a commit message, e.g. git commit -m "move forward"', "term-err");
    return "commit-nomsg";
  }

  const lvl = currentLevel();

  // ---- build commit (Forge) ----
  if (state.stagedBuild) {
    const missing = lvl.craft.recipe.filter((r) => !state.inventory.find((i) => i.id === r));
    if (missing.length) {
      state.stagedBuild = false;
      printLine(`error: missing required objects: ${missing.join(", ")}`, "term-err");
      printLine(`(hint: collect them first, then git add ${lvl.craft.buildName} again)`, "term-prompt");
      return "commit-missingmats";
    }
    lvl.craft.recipe.forEach((r) => {
      state.inventory = state.inventory.filter((i) => i.id !== r);
    });
    state.stagedBuild = false;
    if (lvl.hazard && lvl.hazard.clearedBy === "craft") state.hazardCleared = true;
    addCommitRecord(msg, []);
    printLine(`[${state.branch} ${lastHash()}] ${msg}`, "term-ok");
    printLine(`create mode 100644 ${lvl.craft.buildName}`, "term-info");
    printLine(`The ${lvl.craft.resultLabel} takes shape! ${lvl.craft.resultIcon}`, "term-gold");
    const pos = state.positions.main;
    spawnParticles(pos.x, pos.y, "#ff6a3d", 22, { speed: 2.2, maxLife: 0.9 });
    renderInventory(); renderRepoGraph(); updateHudScore();
    checkWinCondition();
    return "commit-build";
  }

  if (!state.stagedMoves.length) {
    if (lvl.winCondition === "commit-once" && !state.wokeUp) {
      if (lvl.requiresIdentity && !state.studentId) {
        printLine('error: no identity set. Try: git config user.name "Your ID"', "term-err");
        return "commit-noidentity";
      }
      state.wokeUp = true;
      addCommitRecord(msg, []);
      printLine(`[${state.branch} ${lastHash()}] ${msg}`, "term-ok");
      printLine("Your journey begins.", "term-flavor");
      renderRepoGraph();
      checkWinCondition();
      return "commit-wake";
    }
    printLine("nothing to commit, working tree clean", "term-prompt");
    return "commit-empty";
  }

  const applied = [];
  const crateDeltas = [];
  const grid = activeGrid();
  const pos = state.positions[state.branch];

  for (const dir of state.stagedMoves) {
    const [dx, dy] = DIRS[dir];
    const nx = pos.x + dx, ny = pos.y + dy;

    if (ny < 0 || ny >= grid.length || nx < 0 || nx >= grid[0].length || grid[ny][nx] === "#") {
      printLine(`Blocked: can't move ${dir} into a wall. Stopping application here.`, "term-err");
      triggerShake();
      break;
    }
    if (lvl.narrowGate) {
      const ng = lvl.narrowGate;
      const isNarrowTile = (nx === ng.x && ny === ng.y) || (nx === ng.x2 && ny === ng.y2);
      if (isNarrowTile && state.inventory.length > 0) {
        printLine(`Blocked: too much weight to pass — git stash first.`, "term-err");
        triggerShake();
        break;
      }
    }
    if (lvl.hazard && !state.hazardCleared) {
      const inHazard = lvl.hazard.tiles.some(([hx, hy]) => hx === nx && hy === ny);
      if (inHazard) {
        const hint = lvl.hazard.clearedBy === "craft" ? "You need to build a bridge first." : "Try git pull.";
        printLine(`Blocked: the path isn't synced yet. ${hint}`, "term-err");
        triggerShake();
        break;
      }
    }

    // crate pushing
    if (lvl.crates && state.branch === "main") {
      const crateHere = lvl.crates.find((c) => {
        const cp = state.cratePositions[c.id];
        return cp.x === nx && cp.y === ny;
      });
      if (crateHere) {
        const bx = nx + dx, by = ny + dy;
        const blockedByWall = by < 0 || by >= grid.length || bx < 0 || bx >= grid[0].length || grid[by][bx] === "#";
        const blockedByCrate = lvl.crates.some((c) => {
          if (c.id === crateHere.id) return false;
          const cp = state.cratePositions[c.id];
          return cp.x === bx && cp.y === by;
        });
        if (blockedByWall || blockedByCrate) {
          printLine(`Blocked: the crate has nowhere to go.`, "term-err");
          triggerShake();
          break;
        }
        const from = { x: nx, y: ny };
        state.cratePositions[crateHere.id] = { x: bx, y: by };
        crateDeltas.push({ id: crateHere.id, from, to: { x: bx, y: by } });
        const onPlate = lvl.plates.some((p) => p.x === bx && p.y === by);
        if (onPlate) {
          printLine(`Crate settles onto the plate with a satisfying click.`, "term-gold");
          spawnParticles(bx, by, "#7cffa0", 14, { speed: 1.6 });
        }
      }
    }

    pos.x = nx; pos.y = ny;
    applied.push(dir);

    activeItemsSource().forEach((it) => {
      if (it.x === nx && it.y === ny && !state.inventory.find((i) => i.id === it.id)) {
        state.inventory.push(it);
        printLine(`You picked up: ${it.icon} ${it.label}`, "term-gold");
        state.score += 50;
        spawnParticles(nx, ny, "#ffd166", 16);
      }
    });
  }

  state.stagedMoves = [];
  addCommitRecord(msg, applied, { crateDeltas });
  printLine(`[${state.branch} ${lastHash()}] ${msg}`, "term-ok");
  printLine(`${applied.length} move(s) applied.`, "term-prompt");
  if (lvl.winCondition === "commit-once" && (!lvl.requiresIdentity || state.studentId)) state.wokeUp = true;
  renderInventory(); renderRepoGraph(); updateHudScore();

  checkWinCondition();
  return "commit-ok";
}

function addCommitRecord(msg, moves, extra) {
  commitCounter++;
  const id = "c" + commitCounter + "_" + Math.random().toString(16).slice(2, 6);
  state.commits.push(Object.assign({
    id, msg, moves, branch: state.branch,
    level: state.levelIdx, ts: Date.now(),
    snapshot: {
      positions: JSON.parse(JSON.stringify(state.positions)),
      inventory: JSON.parse(JSON.stringify(state.inventory)),
      cratePositions: JSON.parse(JSON.stringify(state.cratePositions)),
      cargoPositions: JSON.parse(JSON.stringify(state.cargoPositions)),
    }
  }, extra || {}));
}
function lastHash() { return state.commits.length ? state.commits[state.commits.length - 1].id : "0000000"; }

// ---------- git branch ----------
function cmdBranch(args) {
  const lvl = currentLevel();
  if (!args.length) {
    const names = ["main", ...(lvl.branches ? Object.keys(lvl.branches) : [])];
    printLines(names.map((n) => (n === state.branch ? "* " : "  ") + n), "term-info");
    return "branch-list";
  }
  const name = args[0];
  if (!lvl.branches || !lvl.branches[name]) {
    printLine(`Branch '${name}' created (though this area has no forks matching that name to explore).`, "term-prompt");
    return "branch-noop";
  }
  state.createdBranches[name] = true;
  if (!state.visitedBranches[name]) state.visitedBranches[name] = false;
  printLine(`Branch '${name}' created.`, "term-ok");
  const branchItems = (lvl.branches[name].items || []).filter((it) => !state.inventory.find((i) => i.id === it.id));
  if (branchItems.length) {
    printLine(`Visible from here: ${branchItems.map((it) => `${it.icon} ${it.id} (${it.label})`).join(", ")}`, "term-gold");
  }
  return "branch-ok";
}

// ---------- git checkout ----------
function cmdCheckout(args) {
  if (!args.length) { printLine("usage: git checkout <branch>", "term-err"); return "checkout-usage"; }
  const name = args[0];
  const lvl = currentLevel();

  if (name === "--force") {
    if (!lvl.runnerGame) {
      printLine("Nothing to force through here.", "term-prompt");
      return "checkout-force-none";
    }
    if (state.inventory.find((i) => i.id === "escaperun-solved")) {
      printLine("Already made it through.", "term-prompt");
      return "checkout-force-already";
    }
    printLine("Forcing checkout — discarding everything in your path...", "term-info");
    EscapeRunner.start((success, stats) => {
      if (success) {
        state.inventory.push({ id: "escaperun-solved", icon: "🏃", label: "Escaped" });
        printLine(`You made it through! (${stats.score} obstacles cleared)`, "term-ok");
        addCommitRecord("checkout --force: escaped the collapse", []);
        state.score += 100;
        const pos = state.positions.main;
        spawnParticles(pos.x, pos.y, "#ff4fa3", 18);
        renderInventory(); renderRepoGraph(); updateHudScore();
        checkWinCondition();
      } else {
        printLine("You didn't make it — the corridor caught you. Try git checkout --force again.", "term-err");
      }
      saveGameState();
    }, lvl.runnerGame);
    return "checkout-force-started";
  }

  const nextLvl = LEVELS[state.levelIdx + 1];
  if (nextLvl && name === nextLvl.id) {
    if (!state.levelCleared) {
      printLine(`error: pathspec '${name}' did not match any branch known to git (finish this level first)`, "term-err");
      return "checkout-locked";
    }
    printLine(`Switched to branch '${name}'`, "term-ok");
    loadLevel(state.levelIdx + 1);
    return "checkout-nextlevel";
  }

  if (name === "main") {
    state.branch = "main";
    printLine("Switched to branch 'main'", "term-ok");
    render(); renderInventory();
    return "checkout-main";
  }

  if (lvl.branches && lvl.branches[name]) {
    if (!state.createdBranches[name]) {
      printLine(`error: pathspec '${name}' did not match any branch known to git`, "term-err");
      printLine(`(hint: create it first with git branch ${name})`, "term-prompt");
      return "checkout-not-created";
    }
    state.branch = name;
    state.visitedBranches[name] = true;
    printLine(`Switched to branch '${name}'`, "term-ok");
    render(); renderInventory();
    return "checkout-branch";
  }

  printLine(`error: pathspec '${name}' did not match any branch known to git`, "term-err");
  return "checkout-fail";
}

// ---------- git merge ----------
function cmdMerge(args) {
  const lvl = currentLevel();
  if (!args.length) { printLine("usage: git merge <branch>", "term-err"); return "merge-usage"; }
  const name = args[0];

  // special-cased fetch -> merge flow (git fetch stages data, this applies it)
  if (lvl.fetchGame && (name === "origin/main" || name === "origin")) {
    if (state.inventory.find((i) => i.id === "fetched-data")) {
      printLine("Already up to date.", "term-prompt");
      return "merge-fetch-already";
    }
    if (!state.fetchSucceeded) {
      printLine("fatal: no tracked remote data to merge yet. Try git fetch first.", "term-err");
      return "merge-nofetch";
    }
    state.inventory.push({ id: "fetched-data", icon: "📡", label: "Synced Data" });
    printLine("Updating... Fast-forward.", "term-info");
    addCommitRecord("merge: origin/main", []);
    printLine(`[main ${lastHash()}] Merge remote-tracking branch 'origin/main'`, "term-ok");
    state.score += 100;
    const pos = state.positions.main;
    spawnParticles(pos.x, pos.y, "#4ef2a0", 18);
    renderInventory(); renderRepoGraph(); updateHudScore();
    checkWinCondition();
    saveGameState();
    return "merge-fetch-ok";
  }

  if (!lvl.branches || !lvl.branches[name]) {
    printLine(`merge: ${name} - not something we can merge`, "term-err");
    return "merge-fail";
  }
  if (state.branch !== "main") {
    printLine("Switch to main before merging: git checkout main", "term-err");
    return "merge-notmain";
  }

  const bothVisited = Object.keys(lvl.branches).every((b) => state.visitedBranches[b]);

  if (lvl.mergeConflict) {
    if (state.inventory.find((i) => i.id === "bridge-key")) {
      printLine("Already up to date. This merge is already resolved.", "term-prompt");
      return "merge-already";
    }
    if (!bothVisited) {
      printLine(`Already up to date. (Explore both branches before merging — checkout north and south first.)`, "term-prompt");
      return "merge-nothing";
    }
    printLine(`Auto-merging bridge.tile`, "term-info");
    printLine(`CONFLICT (content): Merge conflict in bridge.tile`, "term-err");
    printLine(`Both branches modified the same crossing. Resolve it below:`, "term-err");
    MiniGame.start((success) => {
      if (success) {
        printLine("All conflicts resolved. Finalizing merge...", "term-ok");
        state.inventory.push({ id: "bridge-key", icon: "🌉", label: "Bridge Key" });
        addCommitRecord(`merge: resolved conflict with ${name}`, [], { mergeFrom: ["north", "south"] });
        printLine(`[main ${lastHash()}] Merge branch '${name}'`, "term-ok");
        state.score += 150;
        const pos = state.positions.main;
        spawnParticles(pos.x, pos.y, "#ff3d81", 20, { speed: 2 });
        renderInventory(); renderRepoGraph(); updateHudScore(); render();
        checkWinCondition();
        saveGameState();
      } else {
        printLine("Ran out of moves — the conflict remains unresolved. Try git merge again.", "term-err");
      }
    }, { moves: 16, target: 5 });
    return "merge-conflict";
  }

  addCommitRecord(`merge: ${name} into main`, [], { mergeFrom: [name] });
  printLine(`[main ${lastHash()}] Merge branch '${name}'`, "term-ok");
  renderRepoGraph();
  return "merge-ok";
}

// ---------- git mv ----------
function cmdMv(args) {
  const lvl = currentLevel();
  if (!lvl.cargo) {
    printLine("fatal: nothing here to move with git mv.", "term-err");
    return "mv-none";
  }
  if (args.length < 2) {
    printLine("usage: git mv <item> <destination>", "term-err");
    return "mv-usage";
  }
  const itemName = args[0].toLowerCase();
  const destName = args[1].toLowerCase();
  const item = lvl.cargo.find((c) => c.id.toLowerCase() === itemName || c.label.toLowerCase() === itemName);
  if (!item) {
    printLine(`fatal: pathspec '${args[0]}' did not match any cargo known to git`, "term-err");
    return "mv-noitem";
  }
  const dest = lvl.destinations.find((d) => d.id.toLowerCase() === destName || d.label.toLowerCase() === destName);
  if (!dest) {
    printLine(`fatal: destination '${args[1]}' does not exist`, "term-err");
    return "mv-nodest";
  }
  const cur = state.cargoPositions[item.id];
  if (cur.x === dest.x && cur.y === dest.y) {
    printLine(`${item.label} is already at ${dest.label}.`, "term-prompt");
    return "mv-noop";
  }
  const from = { x: cur.x, y: cur.y };
  state.cargoPositions[item.id] = { x: dest.x, y: dest.y };
  printLine(`renamed: ${item.label} -> ${dest.label}`, "term-ok");
  spawnParticles(dest.x, dest.y, "#2dd4bf", 16);
  addCommitRecord(`mv: ${item.label} to ${dest.label}`, [], { cargoDelta: { id: item.id, from, to: { x: dest.x, y: dest.y } } });
  renderRepoGraph();
  checkWinCondition();
  return "mv-ok";
}

// ---------- git cherry-pick ----------
function cmdCherryPick(args) {
  const lvl = currentLevel();
  if (!args.length) { printLine("usage: git cherry-pick <item>", "term-err"); return "cherry-usage"; }
  if (!lvl.branches) { printLine("fatal: no branches to cherry-pick from here.", "term-err"); return "cherry-nobranches"; }
  const itemId = args[0].toLowerCase();

  let found = null, foundBranch = null;
  Object.entries(lvl.branches).forEach(([bn, b]) => {
    (b.items || []).forEach((it) => {
      if (it.id.toLowerCase() === itemId) { found = it; foundBranch = bn; }
    });
  });

  if (!found) {
    printLine(`fatal: bad revision '${args[0]}'.`, "term-err");
    return "cherry-notfound";
  }
  if (!state.createdBranches[foundBranch]) {
    printLine(`fatal: bad object '${args[0]}': needs branch '${foundBranch}' first (git branch ${foundBranch})`, "term-err");
    return "cherry-nobranch";
  }
  if (state.inventory.find((i) => i.id === found.id)) {
    printLine(`Already have ${found.label} — nothing to pick.`, "term-prompt");
    return "cherry-already";
  }
  state.inventory.push(found);
  printLine(`[main] cherry-pick: ${found.icon} ${found.label} applied from '${foundBranch}'`, "term-ok");
  state.score += 50;
  const pos = state.positions.main;
  spawnParticles(pos.x, pos.y, "#ff9dc4", 14);
  addCommitRecord(`cherry-pick: ${found.label} from ${foundBranch}`, []);
  renderInventory(); renderRepoGraph(); updateHudScore();
  checkWinCondition();
  return "cherry-ok";
}

// ---------- git rebase ----------
function cmdRebase(args) {
  if (!args.length) { printLine("usage: git rebase <branch>", "term-err"); return "rebase-usage"; }

  if (args[0] === "--squash") {
    const lvl = currentLevel();
    if (!lvl.squashGame) {
      printLine("Nothing to squash here.", "term-err");
      return "rebase-squash-none";
    }
    if (state.inventory.find((i) => i.id === "squash-solved")) {
      printLine("Already squashed into a single clean commit.", "term-prompt");
      return "rebase-squash-already";
    }
    printLine("Rebasing (squash)... interactive rebase started.", "term-info");
    SquashMatch.start((success) => {
      if (success) {
        state.inventory.push({ id: "squash-solved", icon: "🗜", label: "Squashed Commit" });
        printLine("Squash complete — your history is now one clean commit.", "term-ok");
        addCommitRecord("rebase --squash: cleaned up history", []);
        state.score += 100;
        const pos = state.positions.main;
        spawnParticles(pos.x, pos.y, "#ffd166", 18);
        renderInventory(); renderRepoGraph(); updateHudScore();
        checkWinCondition();
      } else {
        printLine("No more moves available — try git rebase --squash again.", "term-err");
      }
      saveGameState();
    }, lvl.squashGame);
    return "rebase-squash-started";
  }

  const target = args[0];
  if (target !== "main") {
    printLine(`fatal: '${target}' is not a valid rebase target here (try: git rebase main)`, "term-err");
    return "rebase-badtarget";
  }
  if (state.branch === "main") {
    printLine("Already on main — nothing to rebase. Checkout a branch first.", "term-err");
    return "rebase-onmain";
  }
  const branchName = state.branch;
  const branchMoves = state.commits
    .filter((c) => c.branch === branchName && c.level === state.levelIdx)
    .flatMap((c) => c.moves || []);

  if (!branchMoves.length) {
    printLine(`Nothing to replay — '${branchName}' has no committed moves yet.`, "term-prompt");
    return "rebase-empty";
  }

  printLine(`First, rewinding head to replay your work on top of it...`, "term-info");
  const grid = LEVELS[state.levelIdx].grid;
  const pos = state.positions.main;
  const applied = [];
  for (const dir of branchMoves) {
    const [dx, dy] = DIRS[dir];
    const nx = pos.x + dx, ny = pos.y + dy;
    if (ny < 0 || ny >= grid.length || nx < 0 || nx >= grid[0].length || grid[ny][nx] === "#") {
      printLine(`Applying: (blocked by a wall on main — stopping replay here)`, "term-err");
      break;
    }
    pos.x = nx; pos.y = ny;
    applied.push(dir);
  }
  printLine(`Applying: ${applied.length} replayed move(s)`, "term-info");
  state.branch = "main";
  addCommitRecord(`rebase: ${branchName} onto main`, applied, { rebaseFrom: branchName });
  printLine(`Successfully rebased and updated refs/heads/main.`, "term-ok");
  state.score += 100;
  spawnParticles(pos.x, pos.y, "#7cc7ff", 20, { speed: 2 });
  render(); renderRepoGraph(); updateHudScore();
  checkWinCondition();
  return "rebase-ok";
}

// ---------- git pull / push ----------
function cmdPull() {
  const lvl = currentLevel();
  if (lvl.hazard && lvl.hazard.clearedBy === "pull") {
    state.hazardCleared = true;
    printLine("Fetching from origin PIXY...", "term-info");
    printLine("Fast-forward. PIXY's planks are now synced — the crossing is safe.", "term-ok");
    return "pull-ok";
  }
  printLine("Already up to date.", "term-prompt");
  return "pull-noop";
}
function cmdPush(args) {
  const lvl = currentLevel();
  if (args && args[0] === "--force") {
    if (!lvl.hillClimbGame) {
      printLine("Nothing here needs a force push.", "term-prompt");
      return "push-force-none";
    }
    if (state.inventory.find((i) => i.id === "hillclimb-solved")) {
      printLine("Already forced through.", "term-prompt");
      return "push-force-already";
    }
    printLine("Force pushing over the terrain ahead...", "term-info");
    HillClimb.start((success, stats) => {
      if (success) {
        state.inventory.push({ id: "hillclimb-solved", icon: "🚙", label: "Terrain Cleared" });
        printLine(`Made it! (${stats.distance.toFixed(1)} units, ${stats.crashes} flip(s), ${stats.fuelLeft.toFixed(0)} fuel left)`, "term-ok");
        addCommitRecord("push --force: cleared the terrain", []);
        state.score += 100;
        const pos = state.positions.main;
        spawnParticles(pos.x, pos.y, "#a8ff4f", 18);
        renderInventory(); renderRepoGraph(); updateHudScore();
        checkWinCondition();
      } else {
        printLine("Ran out of fuel or flipped too many times. Try git push --force again.", "term-err");
      }
      saveGameState();
    }, lvl.hillClimbGame);
    return "push-force-started";
  }

  if (lvl.winCondition === "reach-gate-then-push") {
    if (state.reachedGate) {
      state.pushedDone = true;
      printLine("Enumerating objects... writing objects... done.", "term-info");
      printLine("Push accepted. Level submitted!", "term-ok");
      checkWinCondition();
      return "push-ok";
    }
    printLine("Nothing to push yet — reach the gate first.", "term-err");
    return "push-early";
  }
  printLine("Everything up to date.", "term-prompt");
  return "push-noop";
}

// ---------- git diff ----------
function cmdDiff() {
  const lvl = currentLevel();
  if (!lvl.diffGame) {
    printLine("No differences to show here.", "term-prompt");
    return "diff-noop";
  }
  if (state.inventory.find((i) => i.id === "diff-solved")) {
    printLine("No changes since your last diff — already resolved.", "term-prompt");
    return "diff-already";
  }
  printLine("Comparing working tree against HEAD...", "term-info");
  SpotDiff.start((success) => {
    if (success) {
      state.inventory.push({ id: "diff-solved", icon: "🔍", label: "Diff Resolved" });
      printLine("All differences identified.", "term-ok");
      addCommitRecord("diff: resolved all changes", []);
      state.score += 100;
      const pos = state.positions.main;
      spawnParticles(pos.x, pos.y, "#7ce0ff", 18);
      renderInventory(); renderRepoGraph(); updateHudScore();
      checkWinCondition();
    } else {
      printLine("Out of charges — the differences remain unresolved. Try git diff again.", "term-err");
    }
    saveGameState();
  }, lvl.diffGame);
  return "diff-started";
}

// ---------- git blame ----------
function cmdBlame() {
  const lvl = currentLevel();
  if (!lvl.blameGame) {
    printLine("Nothing to blame here.", "term-prompt");
    return "blame-noop";
  }
  if (state.inventory.find((i) => i.id === "blame-solved")) {
    printLine("Case already closed.", "term-prompt");
    return "blame-already";
  }
  printLine("Annotating history, line by line...", "term-info");
  BlameTrail.start((success) => {
    if (success) {
      state.inventory.push({ id: "blame-solved", icon: "🕵", label: "Case Solved" });
      printLine("Confirmed. Case closed.", "term-ok");
      addCommitRecord("blame: identified the culprit", []);
      state.score += 100;
      const pos = state.positions.main;
      spawnParticles(pos.x, pos.y, "#c9a0ff", 18);
      renderInventory(); renderRepoGraph(); updateHudScore();
      checkWinCondition();
    } else {
      printLine("Out of guesses — the trail has gone cold. Try git blame again.", "term-err");
    }
    saveGameState();
  }, lvl.blameGame);
  return "blame-started";
}

// ---------- git fetch ----------
function cmdFetch() {
  const lvl = currentLevel();
  if (!lvl.fetchGame) {
    printLine("Everything up to date. (Nothing to fetch here.)", "term-prompt");
    return "fetch-noop";
  }
  if (state.inventory.find((i) => i.id === "fetched-data")) {
    printLine("Already up to date.", "term-prompt");
    return "fetch-already";
  }
  printLine("Fetching from origin...", "term-info");
  FetchFrenzy.start((success, stats) => {
    state.fetchSucceeded = success;
    if (success) {
      printLine(`remote: caught ${stats.net} net good packet(s) — enough to merge!`, "term-ok");
      printLine("Type: git merge origin/main to apply it.", "term-gold");
    } else {
      printLine(`remote: only ${stats.net} net good packet(s) — not enough. Try git fetch again.`, "term-err");
    }
    saveGameState();
  }, lvl.fetchGame);
  return "fetch-started";
}

// ---------- git rm ----------
function cmdRm() {
  const lvl = currentLevel();
  if (!lvl.shooterGame) {
    printLine("fatal: pathspec did not match any files known to git", "term-err");
    return "rm-none";
  }
  if (state.inventory.find((i) => i.id === "bughunt-solved")) {
    printLine("Nothing left to remove — already cleared.", "term-prompt");
    return "rm-already";
  }
  printLine("Opening fire on corrupted files...", "term-info");
  ShooterGallery.start((success, stats) => {
    if (success) {
      state.inventory.push({ id: "bughunt-solved", icon: "🎯", label: "Bugs Cleared" });
      printLine(`Cleared! (${stats.score} removed, ${stats.lives} shield(s) left)`, "term-ok");
      addCommitRecord("rm: removed corrupted files", []);
      state.score += 100;
      const pos = state.positions.main;
      spawnParticles(pos.x, pos.y, "#ff4fa3", 18);
      renderInventory(); renderRepoGraph(); updateHudScore();
      checkWinCondition();
    } else {
      printLine("Too many got through. Try git rm again.", "term-err");
    }
    saveGameState();
  }, lvl.shooterGame);
  return "rm-started";
}

// ---------- git clone ----------
function cmdClone() {
  const lvl = currentLevel();
  if (!lvl.raceGame) {
    printLine("fatal: no remote repository specified.", "term-err");
    return "clone-none";
  }
  if (state.inventory.find((i) => i.id === "clonerace-solved")) {
    printLine("Already cloned.", "term-prompt");
    return "clone-already";
  }
  printLine("Cloning into 'remote'...", "term-info");
  CloneRace.start((success, stats) => {
    if (success) {
      state.inventory.push({ id: "clonerace-solved", icon: "🏎️", label: "Repo Cloned" });
      printLine(`Clone complete! (${stats.distance.toFixed(1)} units, ${stats.crashes} crash(es))`, "term-ok");
      addCommitRecord("clone: pulled down the remote", []);
      state.score += 100;
      const pos = state.positions.main;
      spawnParticles(pos.x, pos.y, "#a8ff4f", 18);
      renderInventory(); renderRepoGraph(); updateHudScore();
      checkWinCondition();
    } else {
      printLine("Connection timed out before the clone finished. Try git clone again.", "term-err");
    }
    saveGameState();
  }, lvl.raceGame);
  return "clone-started";
}

// ---------- git tag ----------
function cmdTag() {
  const lvl = currentLevel();
  if (!lvl.tagGame) {
    printLine("(no tags to create here)", "term-prompt");
    return "tag-none";
  }
  if (state.inventory.find((i) => i.id === "tagrush-solved")) {
    printLine("Already tagged every milestone.", "term-prompt");
    return "tag-already";
  }
  printLine("Watch the timeline — tag each checkpoint as it arrives...", "term-info");
  TagRush.start((success, stats) => {
    if (success) {
      state.inventory.push({ id: "tagrush-solved", icon: "🏷️", label: "Milestones Tagged" });
      printLine(`Tagged ${stats.hits}/${stats.total} milestones!`, "term-ok");
      addCommitRecord("tag: marked the milestones", []);
      state.score += 100;
      const pos = state.positions.main;
      spawnParticles(pos.x, pos.y, "#4fd8ff", 18);
      renderInventory(); renderRepoGraph(); updateHudScore();
      checkWinCondition();
    } else {
      printLine(`Only tagged ${stats.hits}/${stats.total} — not enough. Try git tag again.`, "term-err");
    }
    saveGameState();
  }, lvl.tagGame);
  return "tag-started";
}

// ---------- git stash ----------
function cmdStash(args) {
  const sub = args[0];
  if (sub === "pop") {
    if (!state.stashed) { printLine("No stash entries found.", "term-err"); return "stashpop-empty"; }
    state.inventory = state.stashed;
    state.stashed = null;
    printLine("Dropped stash. Your items are back in your inventory.", "term-ok");
    renderInventory();
    return "stashpop-ok";
  }
  if (state.inventory.length === 0) { printLine("No local changes to stash.", "term-prompt"); return "stash-empty"; }
  state.stashed = state.inventory;
  state.inventory = [];
  printLine("Saved working directory state. Your inventory is stashed (and hidden).", "term-ok");
  renderInventory();
  return "stash-ok";
}

// ---------- git log ----------
function cmdLog() {
  if (!state.commits.length) { printLine("No commits yet.", "term-prompt"); return "log-empty"; }
  [...state.commits].reverse().slice(0, 12).forEach((c) => {
    printLine(`commit ${c.id}  (${c.branch})`, "term-gold");
    printLine(`    ${c.msg}`, "term-info");
  });
  return "log-ok";
}

// ---------- git reflog ----------
function cmdReflog() {
  const lvl = currentLevel();
  if (!lvl.snakeGame) {
    if (!state.commits.length) { printLine("No reflog entries yet.", "term-prompt"); return "reflog-empty"; }
    [...state.commits].reverse().slice(0, 12).forEach((c, i) => {
      printLine(`HEAD@{${i}}: ${c.msg}`, "term-info");
    });
    return "reflog-ok";
  }
  if (state.inventory.find((i) => i.id === "snake-solved")) {
    printLine("Reflog already fully traced.", "term-prompt");
    return "reflog-already";
  }
  printLine("Tracing every place HEAD has been...", "term-info");
  SnakeGame.start((success, stats) => {
    if (success) {
      state.inventory.push({ id: "snake-solved", icon: "🐍", label: "Reflog Traced" });
      printLine(`Traced it! (${stats.score} checkpoints, trail length ${stats.length})`, "term-ok");
      addCommitRecord("reflog: traced the full history", []);
      state.score += 100;
      const pos = state.positions.main;
      spawnParticles(pos.x, pos.y, "#3ef2c8", 18);
      renderInventory(); renderRepoGraph(); updateHudScore();
      checkWinCondition();
    } else {
      printLine("The trail broke. Try git reflog again.", "term-err");
    }
    saveGameState();
  }, lvl.snakeGame);
  return "reflog-started";
}

// ---------- git reset ----------
function cmdReset(args) {
  if (args[0] !== "--hard" || !args[1]) {
    printLine("usage: git reset --hard <commit-id>", "term-err");
    return "reset-usage";
  }
  const id = args[1];
  const c = state.commits.find((x) => x.id === id || x.id.startsWith(id));
  if (!c) { printLine(`fatal: ambiguous argument '${id}': unknown revision`, "term-err"); return "reset-notfound"; }
  state.positions = JSON.parse(JSON.stringify(c.snapshot.positions));
  state.inventory = JSON.parse(JSON.stringify(c.snapshot.inventory));
  if (c.snapshot.cratePositions) state.cratePositions = JSON.parse(JSON.stringify(c.snapshot.cratePositions));
  if (c.snapshot.cargoPositions) state.cargoPositions = JSON.parse(JSON.stringify(c.snapshot.cargoPositions));
  printLine(`HEAD is now at ${c.id} ${c.msg}`, "term-ok");
  render(); renderInventory();
  checkWinCondition();
  return "reset-ok";
}

// ---------- git revert ----------
function cmdRevert() {
  if (!state.commits.length) { printLine("nothing to revert", "term-err"); return "revert-empty"; }
  const last = state.commits[state.commits.length - 1];
  if ((!last.moves || !last.moves.length) && !last.cargoDelta) {
    printLine("Nothing to revert (that commit made no moves).", "term-prompt");
    return "revert-nomove";
  }

  if (last.moves && last.moves.length) {
    const pos = state.positions[last.branch];
    [...last.moves].reverse().forEach((dir) => {
      const opp = { up: "down", down: "up", left: "right", right: "left" }[dir];
      const [dx, dy] = DIRS[opp];
      pos.x += dx; pos.y += dy;
    });
  }
  // undo any crate pushes from this specific commit, precisely — robust even if
  // git reset was used in between, since this only looks at this commit's own
  // recorded deltas rather than assuming commit-array order matches world-state order
  if (last.crateDeltas && last.crateDeltas.length) {
    [...last.crateDeltas].reverse().forEach((d) => {
      state.cratePositions[d.id] = { ...d.from };
    });
  }
  if (last.cargoDelta) {
    state.cargoPositions[last.cargoDelta.id] = { ...last.cargoDelta.from };
  }

  addCommitRecord(`Revert "${last.msg}"`, []);
  printLine(`[${state.branch} ${lastHash()}] Revert "${last.msg}"`, "term-ok");
  render(); renderInventory(); renderRepoGraph();
  checkWinCondition();
  return "revert-ok";
}

// ============================================================
// WIN CONDITIONS
// ============================================================
function checkWinCondition() {
  const lvl = currentLevel();
  const pos = state.positions["main"];

  if (lvl.winCondition === "commit-once") {
    if (state.wokeUp) markCleared();
    return;
  }

  if (lvl.winCondition === "quarry-crates") {
    const allCovered = lvl.plates.every((p) =>
      Object.values(state.cratePositions).some((cp) => cp.x === p.x && cp.y === p.y)
    );
    if (allCovered) markCleared();
    return;
  }

  if (lvl.winCondition === "cargo-deliver") {
    const allDelivered = lvl.cargo.every((c) => {
      const cur = state.cargoPositions[c.id];
      const dest = lvl.destinations.find((d) => d.id === c.destId);
      return cur.x === dest.x && cur.y === dest.y;
    });
    if (allDelivered) markCleared();
    return;
  }

  if (lvl.gate) {
    const atGate = state.branch === "main" && pos.x === lvl.gate.x && pos.y === lvl.gate.y;
    const requirementsMet = !lvl.gate.requires || lvl.gate.requires.every((r) => state.inventory.find((i) => i.id === r));
    if (atGate && requirementsMet) {
      state.reachedGate = true;
      if (lvl.winCondition === "reach-gate") { markCleared(); return; }
      if (lvl.winCondition === "reach-gate-then-push" && state.pushedDone) { markCleared(); return; }
      if (lvl.winCondition === "reach-gate-final") { markCleared(); return; }
      if (lvl.winCondition === "reach-gate-then-push" && !state.pushedDone) {
        toast("Gate reached! Now type: git push");
      }
    }
  }
}

function markCleared() {
  if (state.levelCleared) return;
  state.levelCleared = true;
  state.score += 100;
  updateHudScore();
  const lvl = currentLevel();
  const now = Date.now();
  state.levelCompletionLog.push({
    levelIndex: state.levelIdx,
    id: lvl.id,
    name: lvl.name,
    clearedAt: now,
    elapsedSec: state.sessionStartTime ? Math.round((now - state.sessionStartTime) / 1000) : null,
  });
  const isLast = state.levelIdx === LEVELS.length - 1;
  if (isLast) {
    printLine("★ ALL LEVELS COMPLETE ★", "term-gold");
    setTimeout(() => endGame("complete"), 800);
  } else {
    const next = LEVELS[state.levelIdx + 1];
    printLine(`✅ Objective complete! Type: git checkout ${next.id}`, "term-gold");
    toast("Level complete! Checkout the next level to continue.");
  }
}

function updateHudScore() {
  document.getElementById("hud-score").textContent = state.score;
}

// ============================================================
// END OF GAME — LOG DOWNLOAD + SERVER SAVE
// ============================================================
function sanitizeFilename(raw) {
  const cleaned = (raw || "").trim().replace(/[^a-zA-Z0-9_\- ]/g, "").trim().replace(/\s+/g, "_");
  return cleaned.slice(0, 60) || "player";
}

function formatMMSS(totalSeconds) {
  if (totalSeconds == null || Number.isNaN(totalSeconds)) return "--:--";
  const s = Math.max(0, Math.round(totalSeconds));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function buildReport(reason) {
  const now = Date.now();
  const timeTakenSec = state.sessionStartTime ? (now - state.sessionStartTime) / 1000 : null;
  const levelsCompleted = state.levelIdx + (state.levelCleared ? 1 : 0);

  const lines = [];
  lines.push("GIT QUEST — SESSION REPORT");
  lines.push("============================");
  lines.push(`Student ID: ${state.studentId || "(not set)"}`);
  lines.push(`Finished: ${new Date(now).toISOString()} (${reason})`);
  lines.push(`Time taken: ${formatMMSS(timeTakenSec)}`);
  lines.push(`Score: ${state.score}`);
  lines.push(`Levels completed: ${levelsCompleted} / ${LEVELS.length}`);
  lines.push(`Commands typed: ${state.commandLog.length}`);
  lines.push(`Commits made: ${state.commits.length}`);
  lines.push("");
  lines.push("LEVEL-BY-LEVEL");
  LEVELS.forEach((lvl, i) => {
    const entry = state.levelCompletionLog.find((e) => e.levelIndex === i);
    let status, time;
    if (entry) { status = "cleared"; time = formatMMSS(entry.elapsedSec); }
    else if (i === state.levelIdx) { status = "in progress"; time = "--:--"; }
    else if (i < state.levelIdx) { status = "cleared"; time = "--:--"; } // shouldn't normally happen, but stay safe
    else { status = "not reached"; time = "--:--"; }
    lines.push(`${String(i + 1).padStart(2, "0")}. ${lvl.name.padEnd(28)} ${status.padEnd(12)} ${time}`);
  });
  lines.push("");
  lines.push("COMMANDS");
  state.commandLog.forEach((e) => lines.push(e.cmd));

  return lines.join("\n");
}

function endGame(reason) {
  if (state.ended) return;
  state.ended = true;
  clearSavedSession();

  const safeId = sanitizeFilename(state.studentId);

  // Single downloaded file: session stats + level-by-level breakdown + the
  // full list of commands typed, in that order.
  const report = buildReport(reason);
  const filename = `${safeId}.txt`;
  document.getElementById("end-filename").textContent = filename;

  try {
    const blob = new Blob([report], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch (e) {}

  // A JSON copy is still saved server-side into /save for the teacher's own
  // grading/audit tooling, if PHP is running — separate from the download above.
  const summary = {
    studentId: state.studentId,
    reason,
    finishedAt: new Date().toISOString(),
    levelsCompleted: state.levelIdx + (state.levelCleared ? 1 : 0),
    totalLevels: LEVELS.length,
    score: state.score,
    levelCompletionLog: state.levelCompletionLog,
    commits: state.commits.map(({ id, msg, branch, level, ts }) => ({ id, msg, branch, level, ts })),
    commandLog: state.commandLog,
  };
  fetch(`server.php?action=save&student=${encodeURIComponent(safeId)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(summary),
  }).catch(() => {});

  const title = reason === "timeout" ? "⏱ TIME'S UP" : "★ RUN COMPLETE ★";
  document.getElementById("end-title").textContent = title;
  document.getElementById("end-summary").innerHTML = `
    Levels completed: <b>${summary.levelsCompleted} / ${summary.totalLevels}</b><br>
    Commands entered: <b>${state.commandLog.length}</b><br>
    Commits made: <b>${state.commits.length}</b><br>
    Final score: <b>${state.score}</b>
  `;
  document.getElementById("end-screen").classList.remove("hidden");
}

document.getElementById("end-restart").addEventListener("click", () => {
  clearSavedSession();
  fetch("server.php?action=reset").catch(() => {}).finally(() => window.location.reload());
});
