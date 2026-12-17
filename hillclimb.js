// ============================================================
// GIT QUEST — FORCE PUSH HILL CLIMB (git push --force)
// Side-view terrain climb. Hold gas to accelerate, hold brake
// to slow down. Gun it up a steep slope and you'll lose
// stability; run out of fuel or flip 3 times and you fail.
// ============================================================

const HillClimb = (() => {
  const THRUST = 6, BRAKE_FORCE = 8, GRAVITY = 4, MAX_SPEED = 8, FRICTION = 0.6;
  const RISK_THRESHOLD = 2.2, STAB_DECAY = 60, RECOVER_RATE = 25;
  const MAX_CRASHES = 3;
  const FUEL_BURN_GAS = 4.2, FUEL_BURN_IDLE = 1.4;

  let carX = 0;
  let speed = 0;
  let stability = 100;
  let fuel = 100;
  let crashes = 0;
  let distanceTarget = 30;
  let gasHeld = false;
  let brakeHeld = false;
  let onDone = null;
  let active = false;
  let ampA = 3, freqA = 0.15, ampB = 1.5, freqB = 0.37;

  function terrainHeight(x) {
    return ampA * Math.sin(x * freqA) + ampB * Math.sin(x * freqB + 1.3);
  }
  function terrainSlope(x) {
    return ampA * freqA * Math.cos(x * freqA) + ampB * freqB * Math.cos(x * freqB + 1.3);
  }

  function render() {
    const canvas = document.getElementById("hc-canvas");
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0a0818";
    ctx.fillRect(0, 0, w, h);

    // draw a window of terrain centered on the car
    const viewSpan = 16;
    const startX = carX - viewSpan * 0.3;
    ctx.strokeStyle = "#a8ff4f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const wx = startX + (i / 60) * viewSpan;
      const px = (i / 60) * w;
      const py = h * 0.65 - terrainHeight(wx) * 14;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // car marker at its fixed screen position (30% across), terrain scrolls under it
    const carScreenX = w * 0.3;
    const carScreenY = h * 0.65 - terrainHeight(carX) * 14;
    ctx.font = "26px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🚙", carScreenX, carScreenY - 14);

    document.getElementById("hc-distance").textContent = carX.toFixed(1);
    document.getElementById("hc-target").textContent = distanceTarget.toFixed(1);
    document.getElementById("hc-fuel").textContent = Math.max(0, fuel).toFixed(0);
    document.getElementById("hc-stability").textContent = Math.max(0, stability).toFixed(0);
  }

  function update(dt) {
    if (!active) return;
    const slope = terrainSlope(carX);
    let accel = 0;
    if (gasHeld) accel += THRUST;
    if (brakeHeld) accel -= BRAKE_FORCE;
    accel -= slope * GRAVITY;
    accel -= FRICTION * speed;
    const speedFloor = gasHeld ? 0.4 : 0; // guarantee a minimum crawl so steep terrain can never permanently stall forward progress
    speed = Math.max(speedFloor, Math.min(MAX_SPEED, speed + accel * dt));
    carX += speed * dt;

    const risk = Math.abs(slope) * speed;
    if (risk > RISK_THRESHOLD) stability -= (risk - RISK_THRESHOLD) * STAB_DECAY * dt;
    else stability = Math.min(100, stability + RECOVER_RATE * dt);

    fuel -= dt * (gasHeld ? FUEL_BURN_GAS : FUEL_BURN_IDLE);

    if (stability <= 0) {
      crashes++;
      stability = 50;
      speed *= 0.2;
    }

    render();

    if (carX >= distanceTarget) { finish(true); return; }
    if (fuel <= 0 || crashes >= MAX_CRASHES) { finish(false); return; }
  }

  function setGas(v) { gasHeld = v; }
  function setBrake(v) { brakeHeld = v; }

  function finish(success) {
    active = false;
    document.getElementById("hillclimb-overlay").classList.add("hidden");
    const ti = document.getElementById("terminal-input");
    if (ti) ti.focus();
    if (onDone) onDone(success, { distance: carX, crashes, fuelLeft: Math.max(0, fuel) });
  }

  let boundKeyDown = null, boundKeyUp = null;

  function start(callback, opts) {
    distanceTarget = opts.distanceTarget || 30;
    ampA = opts.ampA ?? 3; freqA = opts.freqA ?? 0.15;
    ampB = opts.ampB ?? 1.5; freqB = opts.freqB ?? 0.37;
    carX = 0; speed = 0; stability = 100; fuel = 100; crashes = 0;
    gasHeld = false; brakeHeld = false;
    onDone = callback;
    active = true;

    const container = document.getElementById("hillclimb-overlay");
    if (boundKeyDown) container.removeEventListener("keydown", boundKeyDown);
    if (boundKeyUp) container.removeEventListener("keyup", boundKeyUp);
    boundKeyDown = (e) => {
      if (e.key === "w" || e.key === "ArrowUp" || e.key === " ") setGas(true);
      else if (e.key === "s" || e.key === "ArrowDown") setBrake(true);
    };
    boundKeyUp = (e) => {
      if (e.key === "w" || e.key === "ArrowUp" || e.key === " ") setGas(false);
      else if (e.key === "s" || e.key === "ArrowDown") setBrake(false);
    };
    container.addEventListener("keydown", boundKeyDown);
    container.addEventListener("keyup", boundKeyUp);
    container.setAttribute("tabindex", "0");

    document.getElementById("hillclimb-overlay").classList.remove("hidden");
    container.focus(); // AFTER unhide — a hidden element can't be focused
    render();
  }

  function isActive() { return active; }

  return { start, update, isActive, _setGas: setGas, _setBrake: setBrake, _getState: () => ({ carX, speed, stability, fuel, crashes }) };
})();
