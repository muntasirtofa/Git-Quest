// ============================================================
// GIT QUEST — CLONE RACE (git clone)
// Race down a 4-lane track: W accelerates, S brakes, A/D steer.
// Reach the distance target before time runs out — but crashing
// into obstacles costs you precious seconds.
// ============================================================

const CloneRace = (() => {
  const LANES = 4;
  const TRAVEL_TIME = 1.1; // seconds from spawn to collision zone
  const MIN_SPEED = 0.3, MAX_SPEED = 2.0, SPEED_STEP = 0.3;
  const CRASH_PENALTY = 1.5; // seconds lost on a crash
  const MAX_CRASHES = 3;

  let lane = 1;
  let speed = 1.0;
  let distance = 0;
  let distanceTarget = 10;
  let timeLimit = 12;
  let elapsed = 0;
  let timePenalty = 0;
  let crashes = 0;
  let sequence = [];
  let spawnIdx = 0;
  let obstacles = [];
  let nextId = 1;
  let onDone = null;
  let active = false;

  function render() {
    const canvas = document.getElementById("cr-canvas");
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0a0818";
    ctx.fillRect(0, 0, w, h);

    const laneW = w / LANES;
    for (let l = 1; l < LANES; l++) {
      ctx.strokeStyle = "rgba(167,139,255,0.2)";
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(l * laneW, 0);
      ctx.lineTo(l * laneW, h);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.font = "22px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    obstacles.forEach((o) => {
      const y = o.z * (h - 60) + 10;
      ctx.fillText("🚧", o.lane * laneW + laneW / 2, y);
    });

    ctx.font = "28px serif";
    ctx.fillText("🏎️", lane * laneW + laneW / 2, h - 30);

    const remaining = Math.max(0, timeLimit + timePenalty - elapsed);
    document.getElementById("cr-distance").textContent = Math.min(distance, distanceTarget).toFixed(1);
    document.getElementById("cr-target").textContent = distanceTarget.toFixed(1);
    document.getElementById("cr-time").textContent = remaining.toFixed(1);
    document.getElementById("cr-speed").textContent = speed.toFixed(1) + "x";
    document.getElementById("cr-crashes").textContent = crashes;
  }

  function update(dt) {
    if (!active) return;
    elapsed += dt;
    distance += speed * dt;

    while (spawnIdx < sequence.length && sequence[spawnIdx].t <= elapsed) {
      const s = sequence[spawnIdx];
      obstacles.push({ id: nextId++, lane: s.lane, z: 0 });
      spawnIdx++;
    }
    obstacles.forEach((o) => { o.z += dt / TRAVEL_TIME; });

    const remaining = [];
    obstacles.forEach((o) => {
      if (o.z >= 1) {
        if (o.lane === lane) {
          crashes++;
          timePenalty -= CRASH_PENALTY;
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
    if (crashes >= MAX_CRASHES) { finish(false); return; }
    if (distance >= distanceTarget) { finish(true); return; }
    if (elapsed >= timeLimit + timePenalty) { finish(false); return; }
  }

  function pressLane(dir) { lane = Math.max(0, Math.min(LANES - 1, lane + dir)); render(); }
  function accelerate() { speed = Math.min(MAX_SPEED, speed + SPEED_STEP); render(); }
  function brake() { speed = Math.max(MIN_SPEED, speed - SPEED_STEP); render(); }

  function finish(success) {
    active = false;
    document.getElementById("race-overlay").classList.add("hidden");
    const ti = document.getElementById("terminal-input");
    if (ti) ti.focus();
    if (onDone) onDone(success, { distance, crashes, timeUsed: elapsed });
  }

  let boundKey = null;

  function start(callback, opts) {
    sequence = opts.sequence || [];
    distanceTarget = opts.distanceTarget || 10;
    timeLimit = opts.timeLimit || 12;
    lane = 1; speed = 1.0; distance = 0; elapsed = 0; timePenalty = 0; crashes = 0;
    obstacles = []; spawnIdx = 0; nextId = 1;
    onDone = callback;
    active = true;

    const container = document.getElementById("race-overlay");
    if (boundKey) container.removeEventListener("keydown", boundKey);
    boundKey = (e) => {
      if (e.key === "a" || e.key === "ArrowLeft") pressLane(-1);
      else if (e.key === "d" || e.key === "ArrowRight") pressLane(1);
      else if (e.key === "w" || e.key === "ArrowUp") accelerate();
      else if (e.key === "s" || e.key === "ArrowDown") brake();
    };
    container.addEventListener("keydown", boundKey);
    container.setAttribute("tabindex", "0");

    document.getElementById("race-overlay").classList.remove("hidden");
    container.focus(); // must happen AFTER the overlay is unhidden
    render();
  }

  function isActive() { return active; }

  return { start, update, isActive, _pressLane: pressLane, _accelerate: accelerate, _brake: brake, _getLane: () => lane };
})();
