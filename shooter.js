// ============================================================
// GIT QUEST — SHOOTING GALLERY (git rm)
// Mouse aims and shoots (click) corrupted files before they land.
// A/D (or ←/→) strafes your shield to block whatever column it covers.
// ============================================================

const ShooterGallery = (() => {
  const COLS = 5;
  let bugs = [];
  let sequence = [];
  let spawnIdx = 0;
  let elapsed = 0;
  let score = 0;
  let lives = 3;
  let winScore = 8;
  let turretCol = 2;
  let crosshairX = 0.5;
  let crosshairY = 0.15;
  let onDone = null;
  let active = false;
  let nextBugId = 1;

  function render() {
    const canvas = document.getElementById("sh-canvas");
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0a0818";
    ctx.fillRect(0, 0, w, h);

    const colW = w / COLS;
    for (let c = 0; c <= COLS; c++) {
      ctx.strokeStyle = "rgba(167,139,255,0.15)";
      ctx.beginPath();
      ctx.moveTo(c * colW, 0);
      ctx.lineTo(c * colW, h);
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(62,242,200,0.28)";
    ctx.fillRect(turretCol * colW, h - 28, colW, 28);

    ctx.font = "26px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    bugs.forEach((b) => {
      ctx.fillText("🐛", b.col * colW + colW / 2, b.y * (h - 28));
    });

    ctx.font = "22px serif";
    ctx.fillText("🛡️", turretCol * colW + colW / 2, h - 14);

    ctx.strokeStyle = "#ff4fa3";
    ctx.lineWidth = 2;
    const cx = crosshairX * w;
    const cy = Math.max(14, Math.min(h - 40, crosshairY * h));
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy); ctx.lineTo(cx + 14, cy);
    ctx.moveTo(cx, cy - 14); ctx.lineTo(cx, cy + 14);
    ctx.stroke();

    document.getElementById("sh-score").textContent = score;
    document.getElementById("sh-lives").textContent = lives;
    document.getElementById("sh-target").textContent = winScore;
  }

  function update(dt) {
    if (!active) return;
    elapsed += dt;
    while (spawnIdx < sequence.length && sequence[spawnIdx].t <= elapsed) {
      const s = sequence[spawnIdx];
      bugs.push({ id: nextBugId++, col: s.col, y: 0, speed: s.speed });
      spawnIdx++;
    }
    bugs.forEach((b) => { b.y += b.speed * dt; });

    const remaining = [];
    bugs.forEach((b) => {
      if (b.y >= 1) {
        if (b.col !== turretCol) lives = Math.max(0, lives - 1);
      } else {
        remaining.push(b);
      }
    });
    bugs = remaining;
    render();
    checkEnd();
  }

  function checkEnd() {
    if (lives <= 0) { finish(false); return; }
    if (spawnIdx >= sequence.length && bugs.length === 0) {
      finish(score >= winScore);
    }
  }

  function shootAt(xFrac, yFrac) {
    if (!active) return;
    crosshairX = xFrac;
    if (yFrac !== undefined) crosshairY = yFrac;
    const col = Math.max(0, Math.min(COLS - 1, Math.floor(xFrac * COLS)));
    let target = null;
    bugs.forEach((b) => { if (b.col === col && (!target || b.y > target.y)) target = b; });
    if (target) {
      bugs = bugs.filter((b) => b !== target);
      score++;
    }
    render();
    checkEnd();
  }

  function moveTurret(dir) {
    turretCol = Math.max(0, Math.min(COLS - 1, turretCol + dir));
    render();
  }

  function finish(success) {
    active = false;
    document.getElementById("shooter-overlay").classList.add("hidden");
    const ti = document.getElementById("terminal-input");
    if (ti) ti.focus();
    if (onDone) onDone(success, { score, lives });
  }

  let boundClick = null, boundMove = null, boundKey = null;

  function start(callback, opts) {
    sequence = opts.sequence;
    winScore = opts.winScore || 8;
    lives = opts.lives || 3;
    bugs = []; spawnIdx = 0; elapsed = 0; score = 0;
    turretCol = Math.floor(COLS / 2);
    crosshairX = 0.5;
    crosshairY = 0.15;
    onDone = callback;
    active = true;
    nextBugId = 1;

    const canvas = document.getElementById("sh-canvas");
    if (boundClick) canvas.removeEventListener("click", boundClick);
    if (boundMove) canvas.removeEventListener("mousemove", boundMove);
    boundClick = (e) => {
      const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: canvas.width, height: canvas.height };
      shootAt((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
    };
    boundMove = (e) => {
      const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: canvas.width, height: canvas.height };
      crosshairX = (e.clientX - rect.left) / rect.width;
      crosshairY = (e.clientY - rect.top) / rect.height;
      render();
    };
    canvas.addEventListener("click", boundClick);
    canvas.addEventListener("mousemove", boundMove);

    const container = document.getElementById("shooter-overlay");
    if (boundKey) container.removeEventListener("keydown", boundKey);
    boundKey = (e) => {
      if (e.key === "a" || e.key === "ArrowLeft") moveTurret(-1);
      else if (e.key === "d" || e.key === "ArrowRight") moveTurret(1);
    };
    container.addEventListener("keydown", boundKey);
    container.setAttribute("tabindex", "0");

    document.getElementById("shooter-overlay").classList.remove("hidden");
    container.focus(); // must happen AFTER the overlay is unhidden
    render();
  }

  function isActive() { return active; }

  return { start, update, isActive, _shootAt: shootAt, _moveTurret: moveTurret, _getCrosshair: () => ({ x: crosshairX, y: crosshairY }) };
})();
