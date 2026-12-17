// ============================================================
// GIT QUEST — LEVEL DATA (v6 — 22 levels, diverse mechanics + arcade minigames)
// Grid legend (cosmetic only — game logic reads the overlay objects,
// not these letters; letters just help a human read the layout):
//   . floor   # wall   ~ hazard/gap   @ player start   G gate
//   C crate   P plate  W/S resources  M/S/B branch treasures
// ============================================================

const THEMES = {
  dungeon:  { floorA:"#14111f", floorB:"#181330", wall:"#241f38", wallEdge:"#3a3255", accent:"#ffb84d", bg:"#0a0812" },
  torchlit: { floorA:"#1f1508", floorB:"#241a0c", wall:"#3a2a12", wallEdge:"#5c4520", accent:"#ff9d3d", bg:"#120c05" },
  quarry:   { floorA:"#1c1c22", floorB:"#222228", wall:"#38383f", wallEdge:"#55555f", accent:"#ffd166", bg:"#101014" },
  forest:   { floorA:"#0f1f16", floorB:"#14261b", wall:"#1f3a28", wallEdge:"#2f5c3d", accent:"#7cffa0", bg:"#08120c" },
  void:     { floorA:"#170f22", floorB:"#1c1329", wall:"#2c1c3e", wallEdge:"#46295e", accent:"#ff3d81", bg:"#0d0814" },
  forge:    { floorA:"#240f0a", floorB:"#2e130c", wall:"#451a10", wallEdge:"#6b2818", accent:"#ff6a3d", bg:"#160805" },
  cargo:    { floorA:"#0c1a1f", floorB:"#102229", wall:"#1a323b", wallEdge:"#2a4f5c", accent:"#2dd4bf", bg:"#070f12" },
  outpost:  { floorA:"#0d1626", floorB:"#10192e", wall:"#1a2a45", wallEdge:"#2a4268", accent:"#7cc7ff", bg:"#070c15" },
  orchard:  { floorA:"#1a1420", floorB:"#201828", wall:"#2e2038", wallEdge:"#452f54", accent:"#ff9dc4", bg:"#0f0b13" },
  vault:    { floorA:"#12081c", floorB:"#170b22", wall:"#2a1238", wallEdge:"#401a54", accent:"#c88bff", bg:"#0a0512" },
  finale:   { floorA:"#0a0818", floorB:"#0e0c20", wall:"#201a3a", wallEdge:"#322a58", accent:"#ffd166", bg:"#050414" },
  mirror:   { floorA:"#0a1420", floorB:"#0e1c2c", wall:"#16283c", wallEdge:"#234258", accent:"#7ce0ff", bg:"#050b12" },
  signal:   { floorA:"#081a12", floorB:"#0c2216", wall:"#163a26", wallEdge:"#245c3c", accent:"#4ef2a0", bg:"#04120a" },
  mystery:  { floorA:"#140f1a", floorB:"#1a1422", wall:"#2c2038", wallEdge:"#453058", accent:"#c9a0ff", bg:"#0c0812" },
  puzzle:   { floorA:"#1a1408", floorB:"#22190c", wall:"#3a2c14", wallEdge:"#5c4620", accent:"#ffd166", bg:"#120d05" },
  arcade:   { floorA:"#1a0a24", floorB:"#22102e", wall:"#3a1a4a", wallEdge:"#5c2a74", accent:"#ff4fa3", bg:"#100616" },
  rhythm:   { floorA:"#1a0620", floorB:"#220a2c", wall:"#3a1248", wallEdge:"#5c1e74", accent:"#4fd8ff", bg:"#100515" },
};

const LEVELS = [

  // ---------------------------------------------------------
  {
    id: "level-1",
    index: 1,
    name: "01 · BOOT CAMP",
    theme: THEMES.dungeon,
    commandsTaught: ["git config", "git status", "git commit"],
    objective: 'First, set your identity: git config user.name "Your ID". Then check your status, then commit to wake up.',
    intro: [
      "You blink awake in a dim stone chamber. This world doesn't know who you are yet.",
      'Try: git config user.name "Your ID"  (use your real student ID or name — it will label everything you do here)',
    ],
    grid: [
      "########",
      "#......#",
      "#..@...#",
      "#......#",
      "#......#",
      "#......#",
      "#......#",
      "########",
    ],
    start: { x: 3, y: 2 },
    items: [],
    gate: null,
    npc: null,
    requiresIdentity: true,
    winCondition: "commit-once",
  },

  // ---------------------------------------------------------
  {
    id: "level-2",
    index: 2,
    name: "02 · FIRST STEPS",
    theme: THEMES.torchlit,
    commandsTaught: ["git add <dir>", "git commit"],
    objective: "Stage moves with git add <up/down/left/right>, then git commit to apply them and reach the gate ⛩",
    intro: [
      "A torch-lit corridor stretches ahead. A key glints on the floor, and a gate waits beyond it.",
      "Remember: git add only STAGES a move. Nothing happens in the world until you git commit.",
      "Tip: you can stage several moves in one line — git add right right up — or use a shorthand count: git add right 3"
    ],
    grid: [
      "##########",
      "#........#",
      "#..@.....#",
      "#........#",
      "#....K...#",
      "#........#",
      "#.......G#",
      "##########",
    ],
    start: { x: 3, y: 2 },
    items: [ { x: 5, y: 4, id: "key", icon: "🔑", label: "Rusty Key" } ],
    gate: { x: 8, y: 6, requires: [] },
    npc: null,
    winCondition: "reach-gate",
  },

  // ---------------------------------------------------------
  {
    id: "level-3",
    index: 3,
    name: "03 · THE QUARRY",
    theme: THEMES.quarry,
    commandsTaught: ["git add <dir> (pushing)", "git commit"],
    objective: "Push both crates onto their glowing plates. Walk into a crate to push it forward.",
    intro: [
      "Stone crates block an old supply route. Two pressure plates on the far wall look like they were built to hold them.",
      "Walk into a crate and it slides one tile — as long as there's open floor behind it.",
      "Tip: git add right 6 pushes 6 times in one line — no need to repeat yourself."
    ],
    grid: [
      "###########",
      "#.........#",
      "#.........#",
      "#.@.......#",
      "#..C.....P#",
      "#.........#",
      "#..C.....P#",
      "#.........#",
      "###########",
    ],
    start: { x: 2, y: 3 },
    items: [],
    gate: null,
    npc: null,
    crates: [
      { id: "crate-a", x: 3, y: 4 },
      { id: "crate-b", x: 3, y: 6 },
    ],
    plates: [
      { x: 9, y: 4 },
      { x: 9, y: 6 },
    ],
    winCondition: "quarry-crates",
  },

  // ---------------------------------------------------------
  {
    id: "level-4",
    index: 4,
    name: "04 · FORK IN THE ROAD",
    theme: THEMES.forest,
    commandsTaught: ["git branch <name>", "git checkout <name>"],
    objective: "Branch off to explore both paths, collect both relics, then checkout main and reach the gate.",
    intro: [
      "The corridor splits in two at a mossy fork. Some treasures can only be reached by branching off the main line.",
      "Try: git branch north  →  git checkout north"
    ],
    grid: [
      "##########",
      "#........#",
      "#...@....#",
      "#........#",
      "#........#",
      "#........#",
      "#.......G#",
      "##########",
    ],
    start: { x: 4, y: 2 },
    items: [],
    gate: { x: 8, y: 6, requires: ["sunstone", "moonstone"] },
    branches: {
      north: {
        grid: [
          "##########",
          "#....M...#",
          "#........#",
          "#..#######",
          "##########",
        ],
        start: { x: 4, y: 2 },
        items: [ { x: 5, y: 1, id: "moonstone", icon: "🌙", label: "Moonstone" } ],
      },
      south: {
        grid: [
          "##########",
          "#..#######",
          "#........#",
          "#....S...#",
          "##########",
        ],
        start: { x: 4, y: 2 },
        items: [ { x: 5, y: 3, id: "sunstone", icon: "☀️", label: "Sunstone" } ],
      }
    },
    npc: null,
    winCondition: "reach-gate",
  },

  // ---------------------------------------------------------
  {
    id: "level-5",
    index: 5,
    name: "05 · CONFLICT ZONE",
    theme: THEMES.void,
    commandsTaught: ["git merge <branch>"],
    objective: "Branch, explore both paths again, then git merge them both into main to resolve the conflict.",
    intro: [
      "Two spectral bridges shimmer over the same chasm — one drawn by your north self, one by your south self.",
      "When you merge them, they'll collide. You'll need to resolve the conflict by hand."
    ],
    grid: [
      "##########",
      "#........#",
      "#...@....#",
      "#........#",
      "#........#",
      "#........#",
      "#.......G#",
      "##########",
    ],
    start: { x: 4, y: 2 },
    items: [],
    gate: { x: 8, y: 6, requires: ["bridge-key"] },
    branches: {
      north: {
        grid: [
          "##########",
          "#....B...#",
          "#........#",
          "#..#######",
          "##########",
        ],
        start: { x: 4, y: 2 },
        items: [],
      },
      south: {
        grid: [
          "##########",
          "#..#######",
          "#........#",
          "#....B...#",
          "##########",
        ],
        start: { x: 4, y: 2 },
        items: [],
      }
    },
    npc: null,
    mergeConflict: true,
    winCondition: "reach-gate",
  },

  // ---------------------------------------------------------
  {
    id: "level-6",
    index: 6,
    name: "06 · SPOT THE DIFF",
    theme: THEMES.mirror,
    commandsTaught: ["git diff"],
    objective: "Something in this room doesn't match its reflection. git diff the two versions and find every change.",
    intro: [
      "A strange mirror-chamber holds two copies of the same room — but they've drifted apart.",
      "Try: git diff"
    ],
    grid: [
      "#########",
      "#.......#",
      "#..@....#",
      "#.......#",
      "#......G#",
      "#########",
    ],
    start: { x: 3, y: 2 },
    items: [],
    gate: { x: 7, y: 4, requires: ["diff-solved"] },
    npc: null,
    diffGame: {
      icons: ["🕯️","🪑","📜","🗿","⚱️","🖼️","🏺","🔔","🪔","🧵","🗝️","📿","⚗️","🪞","🧿","🍶","🎻","🪗","🧭","🪶"],
      diffIndices: [3, 7, 12, 17],
      diffIcons: ["👁️", "💀", "🐍", "🕷️"],
      clickBudget: 12,
    },
    winCondition: "reach-gate",
  },

  // ---------------------------------------------------------
  {
    id: "level-7",
    index: 7,
    name: "07 · THE FORGE",
    theme: THEMES.forge,
    commandsTaught: ["git add <file>", "git commit (build)"],
    objective: "Gather wood and stone, then git add bridge.md and git commit to build a bridge across the gap.",
    intro: [
      "A forge glows at the edge of a molten gap. Two raw materials lie nearby — wood and stone.",
      "git add isn't just for movement — it can stage a whole new file. Try: git add bridge.md, then commit."
    ],
    grid: [
      "###########",
      "#.........#",
      "#.@.......#",
      "#....W....#",
      "#.........#",
      "#..S..~~..#",
      "#.........#",
      "#........G#",
      "###########",
    ],
    start: { x: 2, y: 2 },
    items: [
      { x: 5, y: 3, id: "wood", icon: "🪵", label: "Wood" },
      { x: 3, y: 5, id: "stone", icon: "🪨", label: "Stone" },
    ],
    gate: { x: 9, y: 7, requires: [] },
    npc: null,
    craft: {
      buildName: "bridge.md",
      recipe: ["wood", "stone"],
      resultLabel: "Bridge",
      resultIcon: "🌉",
    },
    hazard: { tiles: [[6,5],[7,5]], clearedBy: "craft" },
    winCondition: "reach-gate",
  },

  // ---------------------------------------------------------
  {
    id: "level-8",
    index: 8,
    name: "08 · CARGO BAY",
    theme: THEMES.cargo,
    commandsTaught: ["git mv <item> <destination>"],
    objective: "Use git mv to relocate the crystal and the gear directly onto their pads — no need to carry them.",
    intro: [
      "A cargo crane hums overhead. git mv doesn't just rename files — here, it relocates cargo in one motion.",
      "Try: git mv crystal pad-a"
    ],
    grid: [
      "###########",
      "#.........#",
      "#.@.......#",
      "#....X....#",
      "#.........#",
      "#..Y......#",
      "#.......A.#",
      "#......B..#",
      "###########",
    ],
    start: { x: 2, y: 2 },
    items: [],
    gate: null,
    npc: null,
    cargo: [
      { id: "crystal", x: 5, y: 3, icon: "💎", label: "Crystal", destId: "pad-a" },
      { id: "gear", x: 3, y: 5, icon: "⚙️", label: "Gear", destId: "pad-b" },
    ],
    destinations: [
      { id: "pad-a", x: 8, y: 6, label: "Pad A" },
      { id: "pad-b", x: 7, y: 7, label: "Pad B" },
    ],
    winCondition: "cargo-deliver",
  },

  // ---------------------------------------------------------
  {
    id: "level-9",
    index: 9,
    name: "09 · FETCH FRENZY",
    theme: THEMES.signal,
    commandsTaught: ["git fetch", "git merge origin/main"],
    objective: "Catch good data packets and dodge corrupted ones. Fetching only piles them up — git merge origin/main afterward to actually apply them.",
    intro: [
      "A signal tower crackles to life. Packets are inbound from a remote — some good, some corrupted.",
      "Try: git fetch — then, once you've caught enough, git merge origin/main to bring it all in."
    ],
    grid: [
      "#########",
      "#.......#",
      "#..@....#",
      "#.......#",
      "#......G#",
      "#########",
    ],
    start: { x: 3, y: 2 },
    items: [],
    gate: { x: 7, y: 4, requires: ["fetched-data"] },
    npc: null,
    fetchGame: {
      sequence: [
        { lane: "left", type: "good" },
        { lane: "center", type: "good" },
        { lane: "right", type: "bad" },
        { lane: "left", type: "bad" },
        { lane: "center", type: "good" },
        { lane: "right", type: "good" },
        { lane: "left", type: "good" },
        { lane: "center", type: "bad" },
        { lane: "right", type: "good" },
        { lane: "center", type: "good" },
      ],
      threshold: 5,
    },
    winCondition: "reach-gate",
  },

  // ---------------------------------------------------------
  {
    id: "level-10",
    index: 10,
    name: "10 · OUTPOST SYNC",
    theme: THEMES.outpost,
    commandsTaught: ["git pull", "git push"],
    objective: "A teammate is working this outpost too. git pull before crossing — then git push to submit the level.",
    intro: [
      "You reach a broken bridge over a chasm. A fellow traveler, PIXY, is working somewhere out of sight.",
      "PIXY just laid down new planks on the remote. If you don't git pull first, your push will be rejected."
    ],
    grid: [
      "##########",
      "#........#",
      "#..@..~~.#",
      "#.....~~.#",
      "#........#",
      "#.......G#",
      "##########",
    ],
    start: { x: 3, y: 2 },
    items: [],
    gate: { x: 8, y: 5, requires: [] },
    npc: { id: "pixy", name: "PIXY", x: 7, y: 1, icon: "🧚" },
    hazard: { tiles: [[6,2],[7,2],[6,3],[7,3]], clearedBy: "pull" },
    winCondition: "reach-gate-then-push",
  },

  // ---------------------------------------------------------
  {
    id: "level-11",
    index: 11,
    name: "11 · CHERRY ORCHARD",
    theme: THEMES.orchard,
    commandsTaught: ["git cherry-pick <item>"],
    objective: "You only need one fruit from each tree. git branch to reveal a tree, then git cherry-pick the fruit you need — no need to walk in and check it out.",
    intro: [
      "Two orchard trees stand behind you, each holding a mix of ripe and rotten fruit.",
      "You don't need to visit a branch to take just one thing from it. Try: git branch tree-a  →  git cherry-pick golden-apple"
    ],
    grid: [
      "##########",
      "#........#",
      "#...@....#",
      "#........#",
      "#........#",
      "#........#",
      "#.......G#",
      "##########",
    ],
    start: { x: 4, y: 2 },
    items: [],
    gate: { x: 8, y: 6, requires: ["golden-apple", "silver-pear"] },
    branches: {
      "tree-a": {
        grid: [
          "##########",
          "#..#######",
          "#........#",
          "#........#",
          "##########",
        ],
        start: { x: 1, y: 2 },
        items: [
          { x: 4, y: 2, id: "golden-apple", icon: "🍏", label: "Golden Apple" },
          { x: 6, y: 2, id: "rotten-apple", icon: "🍎", label: "Rotten Apple" },
        ],
      },
      "tree-b": {
        grid: [
          "##########",
          "#..#######",
          "#........#",
          "#........#",
          "##########",
        ],
        start: { x: 1, y: 2 },
        items: [
          { x: 4, y: 2, id: "silver-pear", icon: "🍐", label: "Silver Pear" },
          { x: 6, y: 2, id: "wormy-pear", icon: "🐛", label: "Wormy Pear" },
        ],
      },
    },
    npc: null,
    winCondition: "reach-gate",
  },

  // ---------------------------------------------------------
  {
    id: "level-12",
    index: 12,
    name: "12 · BLAME TRAIL",
    theme: THEMES.mystery,
    commandsTaught: ["git blame"],
    objective: "Someone cracked this wall. Read the clues, then git blame the suspect who did it.",
    intro: [
      "A vandalized wall glows faintly with five suspects' auras. Something here was broken — and left a trail.",
      "Try: git blame"
    ],
    grid: [
      "#########",
      "#.......#",
      "#..@....#",
      "#.......#",
      "#......G#",
      "#########",
    ],
    start: { x: 3, y: 2 },
    items: [],
    gate: { x: 7, y: 4, requires: ["blame-solved"] },
    npc: null,
    blameGame: {
      suspects: [
        { id: "farmer", icon: "🧑\u200d🌾", name: "Farmer Joss", color: "red", location: "well" },
        { id: "wizard", icon: "🧙", name: "Wizard Elu", color: "blue", location: "tower" },
        { id: "cook", icon: "🧑\u200d🍳", name: "Cook Bram", color: "green", location: "kitchen" },
        { id: "artist", icon: "🧑\u200d🎨", name: "Artist Vex", color: "purple", location: "gallery" },
        { id: "explorer", icon: "🧑\u200d🚀", name: "Explorer Kip", color: "orange", location: "gate" },
      ],
      clues: [
        { text: "The culprit's colors were not red or green.", eliminates: ["farmer", "cook"] },
        { text: "The culprit was not seen at the gallery or the gate.", eliminates: ["artist", "explorer"] },
        { text: "The culprit was last seen heading toward the tower.", eliminates: [] },
      ],
      correctId: "wizard",
      guesses: 3,
    },
    winCondition: "reach-gate",
  },

  // ---------------------------------------------------------
  {
    id: "level-13",
    index: 13,
    name: "13 · THE VAULT",
    theme: THEMES.vault,
    commandsTaught: ["git stash", "git stash pop"],
    objective: "The vault door only opens for travelers carrying nothing. git stash your items, pass through, then git stash pop to get them back.",
    intro: [
      "A narrow vault door, sized for someone empty-handed. You're weighed down with relics from your journey.",
      "Try: git stash — then walk through — then git stash pop on the other side."
    ],
    grid: [
      "###########",
      "#.........#",
      "#..@......#",
      "#....#.#..#",
      "#....#.#..#",
      "#.........#",
      "#........G#",
      "###########",
    ],
    start: { x: 3, y: 2 },
    items: [],
    narrowGate: { x: 6, y: 3, x2: 6, y2: 4 },
    gate: { x: 9, y: 6, requires: [] },
    npc: null,
    winCondition: "reach-gate-final",
  },

  // ---------------------------------------------------------
  {
    id: "level-14",
    index: 14,
    name: "14 · SQUASH MATCH",
    theme: THEMES.puzzle,
    commandsTaught: ["git rebase --squash (simplified)"],
    objective: "Your history here is a mess of tiny commits. Slide and merge them until you've squashed it down to one clean commit.",
    intro: [
      "A pile of numbered commit-tiles clutters the floor — the result of way too many tiny, sloppy commits.",
      "Try: git rebase --squash — then slide with arrow keys (or WASD) to merge matching tiles."
    ],
    grid: [
      "#########",
      "#.......#",
      "#..@....#",
      "#.......#",
      "#......G#",
      "#########",
    ],
    start: { x: 3, y: 2 },
    items: [],
    gate: { x: 7, y: 4, requires: ["squash-solved"] },
    npc: null,
    squashGame: { target: 32 },
    winCondition: "reach-gate",
  },

  // ---------------------------------------------------------
  {
    id: "level-15",
    index: 15,
    name: "15 · BUG HUNT",
    theme: THEMES.arcade,
    commandsTaught: ["git rm"],
    objective: "Corrupted files are raining down. git rm to open fire — aim with your mouse, click to shoot, A/D to slide your shield.",
    intro: [
      "Alarms blare — corrupted files are falling from a broken build pipeline, and they're heading for the repo floor.",
      "Try: git rm — then aim with your mouse and click to shoot. A/D slides your shield to block a column."
    ],
    grid: [
      "#########",
      "#.......#",
      "#..@....#",
      "#.......#",
      "#......G#",
      "#########",
    ],
    start: { x: 3, y: 2 },
    items: [],
    gate: { x: 7, y: 4, requires: ["bughunt-solved"] },
    npc: null,
    shooterGame: {
      winScore: 8,
      lives: 3,
      sequence: [
        { t: 0.5, col: 0, speed: 0.28 },
        { t: 1.4, col: 2, speed: 0.30 },
        { t: 2.2, col: 4, speed: 0.28 },
        { t: 3.0, col: 1, speed: 0.32 },
        { t: 3.8, col: 3, speed: 0.30 },
        { t: 4.6, col: 0, speed: 0.34 },
        { t: 5.3, col: 4, speed: 0.34 },
        { t: 6.0, col: 2, speed: 0.36 },
        { t: 6.6, col: 1, speed: 0.38 },
        { t: 7.2, col: 3, speed: 0.40 },
      ],
    },
    winCondition: "reach-gate",
  },

  // ---------------------------------------------------------
  {
    id: "level-16",
    index: 16,
    name: "16 · ESCAPE RUN",
    theme: THEMES.arcade,
    commandsTaught: ["git checkout --force"],
    objective: "The corridor is collapsing behind you. git checkout --force to bolt for the exit — A/D to switch lanes, W to jump, S to duck.",
    intro: [
      "The floor cracks beneath you — this whole wing of the repo is collapsing. There's no time to be gentle about it.",
      "Try: git checkout --force — then A/D to switch lanes, W (or space) to jump, S to duck."
    ],
    grid: [
      "#########",
      "#.......#",
      "#..@....#",
      "#.......#",
      "#......G#",
      "#########",
    ],
    start: { x: 3, y: 2 },
    items: [],
    gate: { x: 7, y: 4, requires: ["escaperun-solved"] },
    npc: null,
    runnerGame: {
      lives: 3,
      sequence: [
        { t: 0.5, lane: 1, type: "jump" },
        { t: 1.2, lane: 0, type: "duck" },
        { t: 1.9, lane: 2, type: "jump" },
        { t: 2.6, lane: 1, type: "duck" },
        { t: 3.3, lane: 0, type: "jump" },
        { t: 4.0, lane: 2, type: "duck" },
        { t: 4.7, lane: 1, type: "jump" },
        { t: 5.4, lane: 1, type: "duck" },
        { t: 6.1, lane: 0, type: "jump" },
        { t: 6.8, lane: 2, type: "jump" },
      ],
    },
    winCondition: "reach-gate",
  },

  // ---------------------------------------------------------
  {
    id: "level-17",
    index: 17,
    name: "17 · CLONE RACE",
    theme: THEMES.arcade,
    commandsTaught: ["git clone"],
    objective: "Race down the wire to clone the remote before the connection times out. W accelerates, S brakes, A/D steer around packet loss.",
    intro: [
      "A racetrack of light stretches ahead — this is what git clone looks like from the inside, data screaming down the wire.",
      "Try: git clone — then W to accelerate, S to brake, A/D to steer around the packet loss."
    ],
    grid: [
      "#########",
      "#.......#",
      "#..@....#",
      "#.......#",
      "#......G#",
      "#########",
    ],
    start: { x: 3, y: 2 },
    items: [],
    gate: { x: 7, y: 4, requires: ["clonerace-solved"] },
    npc: null,
    raceGame: {
      distanceTarget: 10,
      timeLimit: 12,
      sequence: [
        { t: 0.8, lane: 2 },
        { t: 1.6, lane: 1 },
        { t: 2.4, lane: 3 },
        { t: 3.2, lane: 0 },
        { t: 4.0, lane: 2 },
        { t: 4.8, lane: 1 },
        { t: 5.6, lane: 3 },
        { t: 6.4, lane: 0 },
      ],
    },
    winCondition: "reach-gate",
  },

  // ---------------------------------------------------------
  {
    id: "level-18",
    index: 18,
    name: "18 · TAG RUSH",
    theme: THEMES.rhythm,
    commandsTaught: ["git tag"],
    objective: "Milestones are flying past. git tag to start, then press SPACE (or click) exactly when the cursor meets each glowing checkpoint.",
    intro: [
      "A timeline of milestones stretches out, each one a moment worth marking before it's gone.",
      "Try: git tag — then press SPACE (or click) right as the cursor reaches each checkpoint."
    ],
    grid: [
      "#########",
      "#.......#",
      "#..@....#",
      "#.......#",
      "#......G#",
      "#########",
    ],
    start: { x: 3, y: 2 },
    items: [],
    gate: { x: 7, y: 4, requires: ["tagrush-solved"] },
    npc: null,
    tagGame: {
      beats: [0.6, 1.4, 2.2, 3.0, 3.8, 4.6, 5.4, 6.2, 7.0, 7.8],
      threshold: 7,
    },
    winCondition: "reach-gate",
  },

  // ---------------------------------------------------------
  {
    id: "level-19",
    index: 19,
    name: "19 · THE GAUNTLET",
    theme: THEMES.finale,
    commandsTaught: ["git branch", "git checkout", "git cherry-pick", "git stash"],
    objective: "No new tricks — just mastery. Run git branch to see what paths exist, then create each one to see what it holds. Walk into one relic, cherry-pick the other without ever leaving main, then stash to slip through the narrow gate.",
    intro: [
      "The last chamber before the finale doesn't teach anything new. It just expects you to remember everything — including how to find things out for yourself.",
      "Try: git branch — that lists every path from here. Then git branch <name> on each one to see what it's holding before you decide how to grab it."
    ],
    grid: [
      "###########",
      "#.........#",
      "#..@......#",
      "#....#.#..#",
      "#....#.#..#",
      "#.........#",
      "#........G#",
      "###########",
    ],
    start: { x: 3, y: 2 },
    items: [],
    narrowGate: { x: 6, y: 3, x2: 6, y2: 4 },
    gate: { x: 9, y: 6, requires: ["vault-relic", "seed-relic"] },
    branches: {
      "vault-path": {
        grid: [
          "##########",
          "#....M...#",
          "#........#",
          "#..#######",
          "##########",
        ],
        start: { x: 4, y: 2 },
        items: [ { x: 5, y: 1, id: "vault-relic", icon: "💠", label: "Vault Relic" } ],
      },
      "seed-branch": {
        grid: [
          "##########",
          "#..#######",
          "#........#",
          "#........#",
          "##########",
        ],
        start: { x: 1, y: 2 },
        items: [ { x: 4, y: 2, id: "seed-relic", icon: "🌱", label: "Seed Relic" } ],
      },
    },
    npc: null,
    winCondition: "reach-gate",
  },

  // ---------------------------------------------------------
  {
    id: "level-20",
    index: 20,
    name: "20 · REFLOG SNAKE",
    theme: THEMES.rhythm,
    commandsTaught: ["git reflog"],
    objective: "Your reflog is a trail of everywhere HEAD has been. git reflog to watch it grow — steer with arrow keys or WASD, eat 8 checkpoints without crossing your own trail or hitting a wall.",
    intro: [
      "A glowing trail flickers to life — this is what git reflog actually tracks: every place HEAD has ever pointed, in order.",
      "Try: git reflog — then steer with arrow keys or WASD. Eat the checkpoints. Don't hit the wall or your own trail."
    ],
    grid: [
      "#########",
      "#.......#",
      "#..@....#",
      "#.......#",
      "#......G#",
      "#########",
    ],
    start: { x: 3, y: 2 },
    items: [],
    gate: { x: 7, y: 4, requires: ["snake-solved"] },
    npc: null,
    snakeGame: { target: 8 },
    winCondition: "reach-gate",
  },

  // ---------------------------------------------------------
  {
    id: "level-21",
    index: 21,
    name: "21 · FORCE PUSH HILL CLIMB",
    theme: THEMES.arcade,
    commandsTaught: ["git push --force"],
    objective: "The terrain ahead won't move for you. git push --force to gun it — hold W (or ↑) for gas, S (or ↓) to brake. Gunning it on steep ground risks flipping.",
    intro: [
      "A rutted, hilly track stretches out ahead — the kind of terrain that punishes anyone who just holds the gas down blindly.",
      "Try: git push --force — then hold W (or ↑) for gas, S (or ↓) to brake. Watch your fuel and your stability."
    ],
    grid: [
      "#########",
      "#.......#",
      "#..@....#",
      "#.......#",
      "#......G#",
      "#########",
    ],
    start: { x: 3, y: 2 },
    items: [],
    gate: { x: 7, y: 4, requires: ["hillclimb-solved"] },
    npc: null,
    hillClimbGame: { distanceTarget: 24, ampA: 1.5, freqA: 0.18, ampB: 0.8, freqB: 0.4 },
    winCondition: "reach-gate",
  },

  // ---------------------------------------------------------
  {
    id: "level-22",
    index: 22,
    name: "22 · GRAND REBASE",
    theme: THEMES.finale,
    commandsTaught: ["git rebase <branch>"],
    objective: "Branch off, grab the astral shard, then git rebase main to replay your journey cleanly onto main's timeline. Reach the gate to finish the game.",
    intro: [
      "The final chamber hums with starlight. A side path holds one last relic — the astral shard.",
      "This time, don't merge. While checked out on the branch, try: git rebase main"
    ],
    grid: [
      "##########",
      "#........#",
      "#..@.....#",
      "#........#",
      "#........#",
      "#........#",
      "#.......G#",
      "##########",
    ],
    start: { x: 3, y: 2 },
    items: [],
    gate: { x: 8, y: 6, requires: ["astral-shard"] },
    branches: {
      starpath: {
        grid: [
          "##########",
          "#....A...#",
          "#........#",
          "#..#######",
          "##########",
        ],
        start: { x: 3, y: 2 },
        items: [ { x: 5, y: 1, id: "astral-shard", icon: "✨", label: "Astral Shard" } ],
      }
    },
    npc: null,
    winCondition: "reach-gate",
    finalLevel: true,
  },

];

// Flavor lines shown on correct-but-arbitrary commands, to keep tone playful
const FLAVOR_LINES = [
  "A distant torch flickers.",
  "You hear the soft hum of a version control spirit nearby.",
  "Dust particles drift through a beam of light.",
  "Somewhere, a merge conflict waits patiently.",
  "The walls are covered in ancient commit hashes.",
];

// Command reference shown by `git help`
const HELP_TEXT = [
  "Available commands in this world:",
  "  git config user.name \"ID\" — set your identity (required on level 1)",
  "  git status                — show your stats & objective",
  "  git add <dir>              — stage a move (up/down/left/right)",
  "  git add <dir> <dir> ...     — stage several moves at once, e.g. git add right right up",
  "  git add <dir> <count>       — shorthand for repeats, e.g. git add right 6",
  "  git add <file>              — stage a build order (where craftable)",
  "  git commit -m \"msg\"        — apply staged moves/build permanently",
  "  git branch                — list every path available from here",
  "  git branch <name>          — open a path (also reveals what it's holding)",
  "  git checkout <name>        — switch to a path (or 'main')",
  "  git merge <name>           — fuse a path into your current one",
  "  git mv <item> <dest>       — relocate cargo directly (where present)",
  "  git cherry-pick <item>     — grab one item from a branch you've created",
  "  git rebase <name>          — replay a branch's moves onto that target",
  "  git rebase --squash        — squash a messy commit pile (where present)",
  "  git diff                   — compare two versions and spot what changed",
  "  git blame                  — deduce who's responsible from the clues",
  "  git fetch                   — catch incoming remote data (then merge to apply it)",
  "  git rm                       — shooting gallery (where present)",
  "  git checkout --force        — Temple-Run style escape sequence (where present)",
  "  git clone                   — racing minigame (where present)",
  "  git tag                      — rhythm minigame (where present)",
  "  git reflog                   — replay HEAD's history (snake minigame, where present)",
  "  git push --force            — hill climb racing minigame (where present)",
  "  git pull                   — sync changes from a teammate",
  "  git push                   — submit / lock in your progress",
  "  git stash / git stash pop  — hide / restore your inventory",
  "  git log                    — replay your commit history",
  "  git reset --hard <id>      — rewind to an earlier commit",
  "  clear                      — clear the terminal screen",
];
