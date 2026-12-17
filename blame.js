// ============================================================
// GIT QUEST — BLAME TRAIL (git blame)
// A deduction puzzle: read the clues, accuse the right suspect.
// ============================================================

const BlameTrail = (() => {
  let config = null;
  let guessesLeft = 0;
  let onDone = null;
  let eliminated = new Set();

  function render() {
    const cluesEl = document.getElementById("bt-clues");
    cluesEl.innerHTML = "";
    config.clues.forEach((c) => {
      const li = document.createElement("div");
      li.className = "bt-clue";
      li.textContent = "• " + c.text;
      cluesEl.appendChild(li);
    });

    const suspectsEl = document.getElementById("bt-suspects");
    suspectsEl.innerHTML = "";
    config.suspects.forEach((s) => {
      const card = document.createElement("div");
      card.className = "bt-suspect" + (eliminated.has(s.id) ? " bt-eliminated" : "");
      card.innerHTML = `<div class="bt-icon">${s.icon}</div><div class="bt-name">${s.name}</div><div class="bt-tags">${s.color} · ${s.location}</div>`;
      card.addEventListener("click", () => handleAccuse(s));
      suspectsEl.appendChild(card);
    });

    document.getElementById("bt-guesses-left").textContent = guessesLeft;
  }

  function handleAccuse(suspect) {
    if (eliminated.has(suspect.id)) return;
    if (suspect.id === config.correctId) {
      finish(true);
      return;
    }
    // find a clue this suspect violates, to explain the elimination
    const violated = config.clues.find((c) => c.eliminates.includes(suspect.id));
    eliminated.add(suspect.id);
    guessesLeft--;
    document.getElementById("bt-feedback").textContent = violated
      ? `Not ${suspect.name} — ${violated.text}`
      : `Not ${suspect.name}.`;
    render();
    if (guessesLeft <= 0) {
      setTimeout(() => finish(false), 400);
    }
  }

  function finish(success) {
    document.getElementById("blame-overlay").classList.add("hidden");
    const ti = document.getElementById("terminal-input");
    if (ti) ti.focus();
    if (onDone) onDone(success);
  }

  function start(callback, opts) {
    config = opts;
    guessesLeft = opts.guesses || 3;
    eliminated = new Set();
    onDone = callback;
    document.getElementById("bt-feedback").textContent = "";
    render();
    document.getElementById("blame-overlay").classList.remove("hidden");
  }

  return { start };
})();
