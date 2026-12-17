// ============================================================
// GIT QUEST — FETCH FRENZY (git fetch vs git merge)
// Catch good packets, dodge bad ones. Catching only fills a
// "fetched" pile — nothing lands in real inventory until the
// player explicitly runs git merge origin/main afterward.
// ============================================================

const FetchFrenzy = (() => {
  const WAVE_DURATION = 1.3; // seconds the catch window stays open
  const GAP_DURATION = 0.35; // pause between waves
  const KEY_TO_LANE = { ArrowLeft: "left", ArrowDown: "center", ArrowRight: "right", a: "left", s: "center", d: "right" };
  const LANE_LABEL = { left: "← LEFT", center: "↓ CENTER", right: "→ RIGHT" };

  let sequence = [];
  let idx = 0;
  let net = 0;
  let threshold = 5;
  let onDone = null;
  let phase = "idle"; // idle | wave | gap | done
  let windowTime = 0;
  let gapTime = 0;
  let lastResult = "";
  let boundKeyHandler = null;

  function scoreWave(type, caught) {
    if (type === "good") return caught ? 1 : 0;
    return caught ? -1 : 0; // catching a bad packet costs you
  }

  function render() {
    const wave = sequence[idx];
    document.getElementById("fz-wave-count").textContent = `${Math.min(idx + 1, sequence.length)} / ${sequence.length}`;
    document.getElementById("fz-net").textContent = net;
    document.getElementById("fz-threshold").textContent = threshold;
    const laneEl = document.getElementById("fz-current-lane");
    const iconEl = document.getElementById("fz-current-icon");
    if (phase === "wave" && wave) {
      laneEl.textContent = LANE_LABEL[wave.lane];
      iconEl.textContent = wave.type === "good" ? "💾" : "🐛";
      iconEl.className = "fz-icon " + (wave.type === "good" ? "fz-good" : "fz-bad");
    } else {
      laneEl.textContent = "";
      iconEl.textContent = "";
    }
    document.getElementById("fz-feedback").textContent = lastResult;
  }

  function beginWave() {
    if (idx >= sequence.length) {
      finish(net >= threshold);
      return;
    }
    phase = "wave";
    windowTime = WAVE_DURATION;
    render();
  }

  function resolveWave(pressedLane) {
    const wave = sequence[idx];
    const caught = pressedLane !== null && pressedLane === wave.lane;
    const delta = scoreWave(wave.type, caught);
    net = Math.max(0, net + delta);

    if (wave.type === "good" && caught) lastResult = "Caught it! +1";
    else if (wave.type === "good" && !caught) lastResult = "Missed one.";
    else if (wave.type === "bad" && caught) lastResult = "Ouch — that was corrupted. -1";
    else lastResult = "Dodged the bad packet.";

    idx++;
    phase = "gap";
    gapTime = GAP_DURATION;
    render();
  }

  function update(dt) {
    if (phase === "wave") {
      windowTime -= dt;
      if (windowTime <= 0) resolveWave(null);
    } else if (phase === "gap") {
      gapTime -= dt;
      if (gapTime <= 0) beginWave();
    }
  }

  function handleKey(e) {
    const lane = KEY_TO_LANE[e.key];
    if (!lane || phase !== "wave") return;
    resolveWave(lane);
  }

  function finish(success) {
    phase = "done";
    document.getElementById("fetch-overlay").classList.add("hidden");
    const ti = document.getElementById("terminal-input");
    if (ti) ti.focus();
    if (onDone) onDone(success, { net, total: sequence.length });
  }

  function start(callback, opts) {
    sequence = opts.sequence;
    threshold = opts.threshold || 5;
    idx = 0;
    net = 0;
    lastResult = "";
    onDone = callback;
    phase = "idle";

    const container = document.getElementById("fz-container");
    if (boundKeyHandler) container.removeEventListener("keydown", boundKeyHandler);
    boundKeyHandler = handleKey;
    container.addEventListener("keydown", boundKeyHandler);
    container.setAttribute("tabindex", "0");

    document.getElementById("fetch-overlay").classList.remove("hidden");
    container.focus(); // must happen AFTER the overlay is unhidden — focus() silently no-ops on a display:none element
    beginWave();
  }

  function isActive() { return phase === "wave" || phase === "gap"; }

  return { start, update, isActive };
})();
