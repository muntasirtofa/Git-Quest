// ============================================================
// GIT QUEST — TAG RUSH (git tag)
// A marker sweeps toward each glowing checkpoint — press SPACE
// (or click) exactly when it lands to tag that milestone.
// ============================================================

const TagRush = (() => {
  const TOLERANCE = 0.25;

  let beats = [];
  let idx = 0;
  let elapsed = 0;
  let hits = 0;
  let misses = 0;
  let threshold = 0;
  let onDone = null;
  let active = false;
  let flashT = 0; // brief visual flash on a hit

  function render() {
    const canvas = document.getElementById("tr-canvas");
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0a0818";
    ctx.fillRect(0, 0, w, h);

    const trackY = h / 2;
    ctx.strokeStyle = "rgba(167,139,255,0.3)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(20, trackY);
    ctx.lineTo(w - 20, trackY);
    ctx.stroke();

    // total visible window: current beat +/- a couple seconds either side
    const windowSpan = 3.0;
    const pxPerSec = (w - 40) / windowSpan;

    beats.forEach((bt, i) => {
      const dx = (bt - elapsed) * pxPerSec + w / 2;
      if (dx < -20 || dx > w + 20) return;
      const done = i < idx;
      ctx.beginPath();
      ctx.arc(dx, trackY, 12, 0, Math.PI * 2);
      ctx.fillStyle = done ? "rgba(79,216,255,0.25)" : "#4fd8ff";
      ctx.fill();
      if (!done) {
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    });

    // the moving cursor (fixed at center, track scrolls past it)
    ctx.beginPath();
    ctx.arc(w / 2, trackY, 6, 0, Math.PI * 2);
    ctx.fillStyle = flashT > 0 ? "#a8ff4f" : "#ff4fa3";
    ctx.fill();

    document.getElementById("tr-hits").textContent = hits;
    document.getElementById("tr-total").textContent = beats.length;
    document.getElementById("tr-threshold").textContent = threshold;
  }

  function update(dt) {
    if (!active) return;
    elapsed += dt;
    if (flashT > 0) flashT -= dt;

    while (idx < beats.length && elapsed > beats[idx] + TOLERANCE) {
      idx++; // missed this one, move on
      misses++;
    }
    render();
    if (idx >= beats.length) finish(hits >= threshold);
  }

  function pressTag() {
    if (!active) return;
    if (idx < beats.length && Math.abs(elapsed - beats[idx]) <= TOLERANCE) {
      hits++;
      idx++;
      flashT = 0.15;
    }
    render();
  }

  function finish(success) {
    active = false;
    document.getElementById("tagrush-overlay").classList.add("hidden");
    const ti = document.getElementById("terminal-input");
    if (ti) ti.focus();
    if (onDone) onDone(success, { hits, total: beats.length, misses });
  }

  let boundKey = null, boundClick = null;

  function start(callback, opts) {
    beats = opts.beats;
    threshold = opts.threshold || Math.ceil(beats.length * 0.7);
    idx = 0; elapsed = 0; hits = 0; misses = 0; flashT = 0;
    onDone = callback;
    active = true;

    const container = document.getElementById("tagrush-overlay");
    if (boundKey) container.removeEventListener("keydown", boundKey);
    boundKey = (e) => { if (e.key === " " || e.key === "Enter") pressTag(); };
    container.addEventListener("keydown", boundKey);
    container.setAttribute("tabindex", "0");

    const canvas = document.getElementById("tr-canvas");
    if (boundClick) canvas.removeEventListener("click", boundClick);
    boundClick = () => pressTag();
    canvas.addEventListener("click", boundClick);

    document.getElementById("tagrush-overlay").classList.remove("hidden");
    container.focus(); // must happen AFTER the overlay is unhidden
    render();
  }

  function isActive() { return active; }

  return { start, update, isActive, _pressTag: pressTag };
})();
