// ============================================================
// GIT QUEST — SQUASH MATCH (rebase --squash, simplified)
// Standard 2048 rules: slide tiles, merge equal values, reach target.
// ============================================================

const SquashMatch = (() => {
  const SIZE = 4;
  let grid = [];
  let target = 32;
  let onDone = null;
  let rng = Math.random;
  let finished = false;

  function emptyCells() {
    const cells = [];
    for (let r = 0; r < SIZE; r++)
      for (let c = 0; c < SIZE; c++)
        if (!grid[r][c]) cells.push([r, c]);
    return cells;
  }

  function spawnTile() {
    const cells = emptyCells();
    if (!cells.length) return;
    const [r, c] = cells[Math.floor(rng() * cells.length)];
    grid[r][c] = rng() < 0.8 ? 2 : 4;
  }

  function render() {
    const el = document.getElementById("sq-grid");
    el.innerHTML = "";
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const cell = document.createElement("div");
        const v = grid[r][c];
        cell.className = "sq-cell" + (v ? " sq-v" + v : "");
        cell.textContent = v || "";
        el.appendChild(cell);
      }
    }
    document.getElementById("sq-target").textContent = target;
    const best = Math.max(0, ...grid.flat());
    document.getElementById("sq-best").textContent = best;
  }

  // slides+merges one row toward index 0 (left). Returns {row, moved}
  function slideRow(row) {
    const vals = row.filter((v) => v);
    const result = [];
    let moved = false;
    for (let i = 0; i < vals.length; i++) {
      if (i < vals.length - 1 && vals[i] === vals[i + 1]) {
        result.push(vals[i] * 2);
        i++;
      } else {
        result.push(vals[i]);
      }
    }
    while (result.length < SIZE) result.push(0);
    for (let i = 0; i < SIZE; i++) if (result[i] !== row[i]) moved = true;
    return { row: result, moved };
  }

  function move(dir) {
    if (finished) return;
    let anyMoved = false;
    const rotated = rotateForDir(grid, dir);
    const newRotated = [];
    rotated.forEach((row) => {
      const { row: newRow, moved } = slideRow(row);
      if (moved) anyMoved = true;
      newRotated.push(newRow);
    });
    grid = rotateBackForDir(newRotated, dir);

    if (anyMoved) {
      spawnTile();
      render();
      checkEnd();
    }
  }

  // rotate the grid so that "dir" always slides toward index 0 of each row
  function rotateForDir(g, dir) {
    if (dir === "left") return g.map((row) => row.slice());
    if (dir === "right") return g.map((row) => row.slice().reverse());
    if (dir === "up") return transpose(g);
    if (dir === "down") return transpose(g).map((row) => row.slice().reverse());
  }
  function rotateBackForDir(g, dir) {
    if (dir === "left") return g;
    if (dir === "right") return g.map((row) => row.slice().reverse());
    if (dir === "up") return transpose(g);
    if (dir === "down") return transpose(g.map((row) => row.slice().reverse()));
  }
  function transpose(g) {
    const out = [];
    for (let c = 0; c < SIZE; c++) {
      const row = [];
      for (let r = 0; r < SIZE; r++) row.push(g[r][c]);
      out.push(row);
    }
    return out;
  }

  function hasAnyMove() {
    if (emptyCells().length) return true;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const v = grid[r][c];
        if (c < SIZE - 1 && grid[r][c + 1] === v) return true;
        if (r < SIZE - 1 && grid[r + 1][c] === v) return true;
      }
    }
    return false;
  }

  function checkEnd() {
    const best = Math.max(0, ...grid.flat());
    if (best >= target) { finish(true); return; }
    if (!hasAnyMove()) { finish(false); }
  }

  function finish(success) {
    finished = true;
    document.getElementById("squash-overlay").classList.add("hidden");
    const ti = document.getElementById("terminal-input");
    if (ti) ti.focus();
    if (onDone) onDone(success);
  }

  const KEY_TO_DIR = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };

  function handleKey(e) {
    const dir = KEY_TO_DIR[e.key];
    if (!dir) return;
    move(dir);
  }

  let boundKeyHandler = null;

  function start(callback, opts = {}) {
    grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
    target = opts.target || 32;
    rng = opts.rng || Math.random;
    finished = false;
    onDone = callback;
    spawnTile();
    spawnTile();
    render();
    const overlay = document.getElementById("squash-overlay");
    overlay.classList.remove("hidden");
    const container = document.getElementById("sq-container");
    container.setAttribute("tabindex", "0");
    if (boundKeyHandler) container.removeEventListener("keydown", boundKeyHandler);
    boundKeyHandler = handleKey;
    container.addEventListener("keydown", boundKeyHandler);
    container.focus();
  }

  // exposed for headless testing only — not used by normal play
  function _move(dir) { move(dir); }
  function _getGrid() { return grid; }

  return { start, _move, _getGrid };
})();
