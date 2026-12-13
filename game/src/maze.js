// Maze generation: seeded recursive backtracker with a few loops carved,
// so a wrong turn can be recovered from instead of ending the run.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DIRS = [
  { x: 1, y: 0, wall: "e", opp: "w" },
  { x: -1, y: 0, wall: "w", opp: "e" },
  { x: 0, y: 1, wall: "s", opp: "n" },
  { x: 0, y: -1, wall: "n", opp: "s" },
];

export function generateMaze(cols, rows, seed) {
  const rng = makeRng(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { n: true, s: true, e: true, w: true }, seen: false });
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : cells[y * cols + x]);
  const stack = [at(0, 0)];
  at(0, 0).seen = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ d, cell: at(cur.x + d.x, cur.y + d.y) }))
      .filter((o) => o.cell && !o.cell.seen);
    if (!options.length) { stack.pop(); continue; }
    const pick = options[Math.floor(rng() * options.length)];
    cur.walls[pick.d.wall] = false;
    pick.cell.walls[pick.d.opp] = false;
    pick.cell.seen = true;
    stack.push(pick.cell);
  }
  // Carve loops: knock down ~8% of remaining inner walls.
  for (const cell of cells) {
    for (const d of DIRS) {
      const n = at(cell.x + d.x, cell.y + d.y);
      if (n && cell.walls[d.wall] && rng() < 0.08) {
        cell.walls[d.wall] = false;
        n.walls[d.opp] = false;
      }
    }
  }
  return { cols, rows, cells, at };
}

// Breadth-first path between two cells; returns a list of cells to walk.
export function findPath(maze, from, to) {
  const key = (c) => c.y * maze.cols + c.x;
  const prev = new Map([[key(from), null]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    if (cur === to) break;
    for (const d of DIRS) {
      if (cur.walls[d.wall]) continue;
      const n = maze.at(cur.x + d.x, cur.y + d.y);
      if (n && !prev.has(key(n))) { prev.set(key(n), cur); queue.push(n); }
    }
  }
  if (!prev.has(key(to))) return [];
  const path = [];
  let cur = to;
  while (cur && cur !== from) { path.unshift(cur); cur = prev.get(key(cur)); }
  return path;
}

export function farthestCell(maze, from) {
  let best = from, bestDist = -1;
  for (const cell of maze.cells) {
    const d = findPath(maze, from, cell).length;
    if (d > bestDist) { bestDist = d; best = cell; }
  }
  return best;
}
