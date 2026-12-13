// Lanterndeep: gather 3 ember keys in a fogged maze, dodge the Shade,
// and reach the golden gate before the lantern gutters out.

import { generateMaze, findPath, farthestCell, DIRS } from "./maze.js";
import { drawScene, cellSize, VIEW } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const state = {
  level: 1, steps: 0, seconds: 0, flares: 3, lantern: 4.6,
  maze: null, player: null, shade: null, keys: [], exit: null,
  explored: new Set(), queue: [], message: null, playing: true,
};

function startLevel(level, seed) {
  const cols = 21 + level * 2, rows = 13 + level;
  state.level = level;
  state.maze = generateMaze(cols, rows, seed);
  state.player = state.maze.at(0, rows - 1);
  state.exit = farthestCell(state.maze, state.player);
  state.shade = farthestCell(state.maze, state.exit);
  const spots = [...state.maze.cells]
    .filter((c) => findPath(state.maze, state.player, c).length > 8)
    .sort((a, b) => findPath(state.maze, state.player, b).length
      - findPath(state.maze, state.player, a).length);
  state.keys = [spots[2], spots[Math.floor(spots.length / 2)], spots[spots.length - 3]]
    .map((c) => ({ x: c.x, y: c.y, taken: false }));
  state.explored = new Set();
  state.queue = [];
  state.lantern = Math.max(3.2, 4.8 - level * 0.25);
  reveal();
}

function reveal() {
  for (const cell of state.maze.cells) {
    if (Math.hypot(cell.x - state.player.x, cell.y - state.player.y) <= state.lantern) {
      state.explored.add(cell.y * state.maze.cols + cell.x);
    }
  }
}

function tryMove(dir) {
  if (!state.playing || state.player.walls[dir.wall]) return;
  state.player = state.maze.at(state.player.x + dir.x, state.player.y + dir.y);
  state.steps++;
  reveal();
  for (const key of state.keys) {
    if (!key.taken && key.x === state.player.x && key.y === state.player.y) {
      key.taken = true;
      state.flares++;
    }
  }
  // The Shade hunts: one step toward you for every two of yours.
  if (state.steps % 2 === 0 && state.shade) {
    const path = findPath(state.maze, state.shade, state.player);
    if (path.length) state.shade = path[0];
  }
  if (state.shade && state.shade.x === state.player.x && state.shade.y === state.player.y) {
    state.seconds += 15;
    state.player = state.maze.at(0, state.maze.rows - 1);
    reveal();
  }
  if (state.player === state.exit && state.keys.every((k) => k.taken)) {
    state.message = {
      title: `Depth ${state.level} cleared`,
      body: `Time ${Math.floor(state.seconds)}s · Steps ${state.steps}\nPress Enter to descend deeper`,
    };
    state.playing = false;
  }
}

const KEY_DIRS = {
  ArrowUp: DIRS[3], KeyW: DIRS[3], ArrowDown: DIRS[2], KeyS: DIRS[2],
  ArrowLeft: DIRS[1], KeyA: DIRS[1], ArrowRight: DIRS[0], KeyD: DIRS[0],
};

addEventListener("keydown", (event) => {
  if (KEY_DIRS[event.code]) { state.queue = []; tryMove(KEY_DIRS[event.code]); }
  if (event.code === "Space" && state.flares > 0) {
    state.flares--;
    state.seconds += 5;
    for (const cell of state.maze.cells) {
      if (Math.hypot(cell.x - state.player.x, cell.y - state.player.y) <= state.lantern + 3) {
        state.explored.add(cell.y * state.maze.cols + cell.x);
      }
    }
  }
  if (event.code === "KeyR") { state.steps = 0; state.seconds = 0; startLevel(1, Date.now() % 100000); state.playing = true; state.message = null; }
  if (event.code === "Enter" && !state.playing) {
    state.message = null; state.playing = true;
    startLevel(state.level + 1, Date.now() % 100000);
  }
  drawScene(ctx, state);
});

// Mouse: click a corridor and the bearer walks the shortest known way.
canvas.addEventListener("click", (event) => {
  const rect = canvas.getBoundingClientRect();
  const cs = cellSize(state.maze);
  const ox = Math.floor((VIEW.w - cs * state.maze.cols) / 2);
  const oy = VIEW.hud + Math.floor((VIEW.h - VIEW.hud - cs * state.maze.rows) / 2);
  const cx = Math.floor((event.clientX - rect.left - ox) / cs);
  const cy = Math.floor((event.clientY - rect.top - oy) / cs);
  const target = state.maze.at(cx, cy);
  if (target) state.queue = findPath(state.maze, state.player, target);
});

setInterval(() => {
  if (shot) return;
  if (state.playing) state.seconds += 0.12;
  if (state.queue.length) {
    const next = state.queue.shift();
    const dir = DIRS.find((d) => state.player.x + d.x === next.x && state.player.y + d.y === next.y);
    if (dir) tryMove(dir);
  }
  drawScene(ctx, state);
}, 120);

// Screenshot scenes: deterministic, mid-run states of the real game.
startLevel(1, 20261213);
if (shot === "start") {
  state.message = {
    title: "LANTERNDEEP",
    body: "Gather 3 ember keys. Dodge the Shade.\nReach the golden gate. Press any arrow key.",
  };
} else if (shot === "play" || shot === "end") {
  const route = findPath(state.maze, state.player, state.exit);
  const walk = shot === "play" ? route.slice(0, Math.floor(route.length * 0.55)) : route;
  for (const cell of walk) {
    const dir = DIRS.find((d) => state.player.x + d.x === cell.x && state.player.y + d.y === cell.y);
    if (dir) tryMove(dir);
  }
  state.keys[0].taken = true;
  if (shot === "play") { state.keys[1].taken = true; state.seconds = 74; }
  if (shot === "end") {
    state.keys.forEach((k) => { k.taken = true; });
    state.seconds = 131;
    state.message = {
      title: "Depth 1 cleared",
      body: "Time 2:11 · Steps " + state.steps + "\nPress Enter to descend deeper",
    };
    state.playing = false;
  }
}
drawScene(ctx, state);
