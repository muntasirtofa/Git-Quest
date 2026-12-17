// ============================================================
// GIT QUEST — MERGE CONFLICT MINIGAME (match-3 style)
// Resolve "conflicting shards" by matching 3+ identical symbols.
// ============================================================

const MiniGame = (() => {
  const SIZE = 7;
  const SHARDS = ["🟥", "🟦", "🟩", "🟨", "🟪"];
  let grid = [];
  let selected = null;
  let moves = 15;
  let resolved = 0;
  let target = 5;
  let onDone = null;
  let locked = false;

  function randomShard() {
    return SHARDS[Math.floor(Math.random() * SHARDS.length)];
  }

  function buildGrid() {
    grid = [];
    for (let r = 0; r < SIZE; r++) {
      const row = [];
      for (let c = 0; c < SIZE; c++) {
        let s;
        do {
          s = randomShard();
        } while (
          (c >= 2 && row[c - 1] === s && row[c - 2] === s) ||
          (r >= 2 && grid[r - 1][c] === s && grid[r - 2][c] === s)
        );
        row.push(s);
      }
      grid.push(row);
    }
  }

  function render() {
    const el = document.getElementById("mg-grid");
    el.innerHTML = "";
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const cell = document.createElement("div");
        cell.className = "mg-cell";
        cell.textContent = grid[r][c] || "";
        cell.dataset.r = r;
        cell.dataset.c = c;
        if (selected && selected.r === r && selected.c === c) {
          cell.classList.add("selected");
        }
        cell.addEventListener("click", () => handleClick(r, c));
        el.appendChild(cell);
      }
    }
    document.getElementById("mg-moves").textContent = moves;
    document.getElementById("mg-resolved").textContent = resolved;
    document.getElementById("mg-target").textContent = target;
  }

  function isAdjacent(a, b) {
    return (
      (a.r === b.r && Math.abs(a.c - b.c) === 1) ||
      (a.c === b.c && Math.abs(a.r - b.r) === 1)
    );
  }

  function findMatches() {
    const toClear = new Set();
    // horizontal
    for (let r = 0; r < SIZE; r++) {
      let runStart = 0;
      for (let c = 1; c <= SIZE; c++) {
        if (c < SIZE && grid[r][c] === grid[r][runStart] && grid[r][c] !== null) continue;
        const runLen = c - runStart;
        if (runLen >= 3) {
          for (let k = runStart; k < c; k++) toClear.add(r + "," + k);
        }
        runStart = c;
      }
    }
    // vertical
    for (let c = 0; c < SIZE; c++) {
      let runStart = 0;
      for (let r = 1; r <= SIZE; r++) {
        if (r < SIZE && grid[r][c] === grid[runStart][c] && grid[r][c] !== null) continue;
        const runLen = r - runStart;
        if (runLen >= 3) {
          for (let k = runStart; k < r; k++) toClear.add(k + "," + c);
        }
        runStart = r;
      }
    }
    return toClear;
  }

  function collapse() {
    for (let c = 0; c < SIZE; c++) {
      let pointer = SIZE - 1;
      for (let r = SIZE - 1; r >= 0; r--) {
        if (grid[r][c] !== null) {
          grid[pointer][c] = grid[r][c];
          if (pointer !== r) grid[r][c] = null;
          pointer--;
        }
      }
      for (let r = pointer; r >= 0; r--) {
        grid[r][c] = randomShard();
      }
    }
  }

  function resolveCascade() {
    let matches = findMatches();
    let totalCleared = 0;
    while (matches.size > 0) {
      totalCleared += matches.size;
      matches.forEach((key) => {
        const [r, c] = key.split(",").map(Number);
        grid[r][c] = null;
      });
      collapse();
      matches = findMatches();
    }
    return totalCleared;
  }

  function handleClick(r, c) {
    if (locked) return;
    if (!selected) {
      selected = { r, c };
      render();
      return;
    }
    if (selected.r === r && selected.c === c) {
      selected = null;
      render();
      return;
    }
    if (!isAdjacent(selected, { r, c })) {
      selected = { r, c };
      render();
      return;
    }
    // attempt swap
    const a = selected;
    const b = { r, c };
    swap(a, b);
    const matches = findMatches();
    if (matches.size === 0) {
      // invalid swap, revert
      swap(a, b);
      selected = null;
      moves--;
      render();
      checkEnd();
      return;
    }
    // valid swap
    selected = null;
    moves--;
    locked = true;
    const cleared = resolveCascade();
    resolved += Math.floor(cleared / 3);
    render();
    locked = false;
    checkEnd();
  }

  function swap(a, b) {
    const tmp = grid[a.r][a.c];
    grid[a.r][a.c] = grid[b.r][b.c];
    grid[b.r][b.c] = tmp;
  }

  function checkEnd() {
    if (resolved >= target) {
      finish(true);
    } else if (moves <= 0) {
      finish(false);
    }
  }

  function finish(success) {
    document.getElementById("minigame-overlay").classList.add("hidden");
    const ti = document.getElementById("terminal-input");
    if (ti) ti.focus();
    if (onDone) onDone(success);
  }

  function start(callback, opts = {}) {
    moves = opts.moves || 15;
    resolved = 0;
    target = opts.target || 5;
    selected = null;
    locked = false;
    onDone = callback;
    buildGrid();
    // avoid pre-existing matches by re-rolling until clean (buildGrid already avoids initial runs)
    render();
    document.getElementById("minigame-overlay").classList.remove("hidden");
  }

  return { start };
})();
