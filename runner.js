// ============================================================
// GIT QUEST — ESCAPE RUN (git checkout --force)
// Temple-Run style: switch lanes (A/D), jump (W), duck (S) as
// obstacles rush toward you down a collapsing corridor.
// ============================================================

const EscapeRunner = (() => {
  const LANES = 3;
  const JUMP_DURATION = 0.45;
  const DUCK_DURATION = 0.45;
  const TRAVEL_TIME = 1.4; // seconds from spawn to player

  let lane = 1;
  let jumping = false, jumpT = 0;
  let ducking = false, duckT = 0;
  let sequence = [];
  let spawnIdx = 0;
  let elapsed = 0;
  let obstacles = [];
  let lives = 3;
  let score = 0;
  let onDone = null;
  let active = false;
  let nextId = 1;

  function render() {
    const canvas = document.getElementById("rn-canvas");
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0a0818";
    ctx.fillRect(0, 0, w, h);

    const laneW = w / LANES;
    for (let l = 1; l < LANES; l++) {
      ctx.strokeStyle = "rgba(167,139,255,0.2)";
      ctx.beginPath();
      ctx.moveTo(l * laneW, 0);
      ctx.lineTo(l * laneW, h);
      ctx.stroke();
    }

    ctx.font = "22px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    obstacles.forEach((o) => {
      const y = o.z * (h - 60) + 10;
      const icon = o.type === "jump" ? "🕳️" : "🚧";
      ctx.fillText(icon, o.lane * laneW + laneW / 2, y);
    });

    const playerY = h - 40;
    const bob = jumping ? -18 : ducking ? 10 : 0;
    ctx.font = "30px serif";
    ctx.fillText(jumping ? "🤸" : ducking ? "🧎" : "🏃", lane * laneW + laneW / 2, playerY + bob);

    document.getElementById("rn-score").textContent = score;
    document.getElementById("rn-lives").textContent = lives;
  }

  function update(dt) {
    if (!active) return;
    elapsed += dt;
    if (jumping) { jumpT -= dt; if (jumpT <= 0) jumping = false; }
    if (ducking) { duckT -= dt; if (duckT <= 0) ducking = false; }

    while (spawnIdx < sequence.length && sequence[spawnIdx].t <= elapsed) {
      const s = sequence[spawnIdx];
      obstacles.push({ id: nextId++, lane: s.lane, type: s.type, z: 0 });
      spawnIdx++;
    }
    obstacles.forEach((o) => { o.z += dt / TRAVEL_TIME; });

    const remaining = [];
    obstacles.forEach((o) => {
      if (o.z >= 1) {
        if (o.lane === lane) {
          const dodged = (o.type === "jump" && jumping) || (o.type === "duck" && ducking);
          if (dodged) score++;
          else lives = Math.max(0, lives - 1);
        } else {
          score++;
        }
      } else {
        remaining.push(o);
      }
    });
    obstacles = remaining;
    render();
    checkEnd();
  }

  function checkEnd() {
    if (lives <= 0) { finish(false); return; }
    if (spawnIdx >= sequence.length && obstacles.length === 0) {
      finish(true);
    }
  }

  function pressLane(dir) {
    lane = Math.max(0, Math.min(LANES - 1, lane + dir));
    render();
  }
  function jump() { if (!ducking) { jumping = true; jumpT = JUMP_DURATION; render(); } }
  function duck() { if (!jumping) { ducking = true; duckT = DUCK_DURATION; render(); } }

  function finish(success) {
    active = false;
    document.getElementById("runner-overlay").classList.add("hidden");
    const ti = document.getElementById("terminal-input");
    if (ti) ti.focus();
    if (onDone) onDone(success, { score, lives });
  }

  let boundKey = null;

  function start(callback, opts) {
    sequence = opts.sequence;
    lives = opts.lives || 3;
    lane = 1; jumping = false; ducking = false;
    obstacles = []; spawnIdx = 0; elapsed = 0; score = 0; nextId = 1;
    onDone = callback;
    active = true;

    const container = document.getElementById("runner-overlay");
    if (boundKey) container.removeEventListener("keydown", boundKey);
    boundKey = (e) => {
      if (e.key === "a" || e.key === "ArrowLeft") pressLane(-1);
      else if (e.key === "d" || e.key === "ArrowRight") pressLane(1);
      else if (e.key === "w" || e.key === "ArrowUp" || e.key === " ") jump();
      else if (e.key === "s" || e.key === "ArrowDown") duck();
    };
    container.addEventListener("keydown", boundKey);
    container.setAttribute("tabindex", "0");

    document.getElementById("runner-overlay").classList.remove("hidden");
    container.focus(); // must happen AFTER the overlay is unhidden
    render();
  }

  function isActive() { return active; }

  return { start, update, isActive, _pressLane: pressLane, _jump: jump, _duck: duck };
})();
