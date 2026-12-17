// ============================================================
// GIT QUEST — REFLOG SNAKE (git reflog)
// Classic grid snake: your reflog trail grows every time you
// revisit (eat) a past state. Hit a wall or yourself and the
// trail is lost.
// ============================================================

const SnakeGame = (() => {
  const COLS = 12, ROWS = 12;
  const TICK = 0.16; // seconds per grid step

  let snake = [];
  let dir = { x: 1, y: 0 };
  let queuedDir = null;
  let food = { x: 8, y: 6 };
  let score = 0;
  let target = 8;
  let tickAccum = 0;
  let onDone = null;
  let active = false;
  let rng = Math.random;
  let foodSequence = null;
  let foodIdx = 0;

  function render() {
    const canvas = document.getElementById("sn-canvas");
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    const cw = w / COLS, ch = h / ROWS;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0a0818";
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#ff4fa3";
    ctx.fillRect(food.x * cw + 2, food.y * ch + 2, cw - 4, ch - 4);

    snake.forEach((seg, i) => {
      ctx.fillStyle = i === 0 ? "#a8ff4f" : "#3ef2c8";
      ctx.fillRect(seg.x * cw + 1, seg.y * ch + 1, cw - 2, ch - 2);
    });

    document.getElementById("sn-score").textContent = score;
    document.getElementById("sn-target").textContent = target;
  }

  function placeFood() {
    if (foodSequence && foodIdx < foodSequence.length) {
      food = { ...foodSequence[foodIdx++] };
      return;
    }
    let pos;
    let attempts = 0;
    do {
      pos = { x: Math.floor(rng() * COLS), y: Math.floor(rng() * ROWS) };
      attempts++;
    } while (snake.some((s) => s.x === pos.x && s.y === pos.y) && attempts < 200);
    food = pos;
  }

  function update(dt) {
    if (!active) return;
    tickAccum += dt;
    if (tickAccum < TICK) return;
    tickAccum -= TICK;

    if (queuedDir) { dir = queuedDir; queuedDir = null; }
    const head = snake[0];
    const nx = head.x + dir.x, ny = head.y + dir.y;

    if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) { finish(false); return; }
    if (snake.some((s) => s.x === nx && s.y === ny)) { finish(false); return; }

    snake.unshift({ x: nx, y: ny });
    if (nx === food.x && ny === food.y) {
      score++;
      if (score >= target) { render(); finish(true); return; }
      placeFood();
    } else {
      snake.pop();
    }
    render();
  }

  function setDirection(nx, ny) {
    // can't reverse straight into your own neck
    if (snake.length > 1) {
      const head = snake[0], neck = snake[1];
      if (head.x + nx === neck.x && head.y + ny === neck.y) return;
    }
    queuedDir = { x: nx, y: ny };
  }

  function finish(success) {
    active = false;
    document.getElementById("snake-overlay").classList.add("hidden");
    const ti = document.getElementById("terminal-input");
    if (ti) ti.focus();
    if (onDone) onDone(success, { score, length: snake.length });
  }

  let boundKey = null;

  function start(callback, opts) {
    target = opts.target || 8;
    rng = opts.rng || Math.random;
    foodSequence = opts.foodSequence || null;
    foodIdx = 0;
    snake = [{ x: 5, y: 6 }, { x: 4, y: 6 }, { x: 3, y: 6 }];
    dir = { x: 1, y: 0 };
    queuedDir = null;
    score = 0;
    tickAccum = 0;
    onDone = callback;
    active = true;
    placeFood();

    const container = document.getElementById("snake-overlay");
    if (boundKey) container.removeEventListener("keydown", boundKey);
    boundKey = (e) => {
      if (e.key === "ArrowUp" || e.key === "w") setDirection(0, -1);
      else if (e.key === "ArrowDown" || e.key === "s") setDirection(0, 1);
      else if (e.key === "ArrowLeft" || e.key === "a") setDirection(-1, 0);
      else if (e.key === "ArrowRight" || e.key === "d") setDirection(1, 0);
    };
    container.addEventListener("keydown", boundKey);
    container.setAttribute("tabindex", "0");

    document.getElementById("snake-overlay").classList.remove("hidden");
    container.focus(); // AFTER unhide — a hidden element can't be focused
    render();
  }

  function isActive() { return active; }

  return { start, update, isActive, _setDirection: setDirection, _getSnake: () => snake, _getFood: () => food };
})();
