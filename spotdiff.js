// ============================================================
// GIT QUEST — SPOT THE DIFF (git diff)
// Two nearly-identical rooms; find every tile that changed.
// ============================================================

const SpotDiff = (() => {
  let config = null;
  let found = new Set();
  let clicksLeft = 0;
  let onDone = null;

  function render() {
    const leftEl = document.getElementById("sd-left");
    const rightEl = document.getElementById("sd-right");
    leftEl.innerHTML = "";
    rightEl.innerHTML = "";

    config.icons.forEach((icon, i) => {
      const isDiff = config.diffIndices.includes(i);
      const rightIcon = isDiff ? config.diffIcons[config.diffIndices.indexOf(i)] : icon;

      const leftCell = document.createElement("div");
      leftCell.className = "sd-cell" + (found.has(i) ? " sd-found" : "");
      leftCell.textContent = icon;
      leftCell.addEventListener("click", () => handleClick(i));
      leftEl.appendChild(leftCell);

      const rightCell = document.createElement("div");
      rightCell.className = "sd-cell" + (found.has(i) ? " sd-found" : "");
      rightCell.textContent = rightIcon;
      rightCell.addEventListener("click", () => handleClick(i));
      rightEl.appendChild(rightCell);
    });

    document.getElementById("sd-found-count").textContent = found.size;
    document.getElementById("sd-total-count").textContent = config.diffIndices.length;
    document.getElementById("sd-clicks-left").textContent = clicksLeft;
  }

  function handleClick(i) {
    if (found.has(i)) return; // already found, ignore
    if (config.diffIndices.includes(i)) {
      found.add(i);
      render();
      if (found.size === config.diffIndices.length) {
        setTimeout(() => finish(true), 200);
      }
      return;
    }
    // wrong click — costs a "charge"
    clicksLeft--;
    render();
    if (clicksLeft <= 0) {
      setTimeout(() => finish(false), 200);
    }
  }

  function finish(success) {
    document.getElementById("spotdiff-overlay").classList.add("hidden");
    const ti = document.getElementById("terminal-input");
    if (ti) ti.focus();
    if (onDone) onDone(success);
  }

  function start(callback, opts) {
    config = opts;
    found = new Set();
    clicksLeft = opts.clickBudget || 12;
    onDone = callback;
    render();
    document.getElementById("spotdiff-overlay").classList.remove("hidden");
  }

  return { start };
})();
