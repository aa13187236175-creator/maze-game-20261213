// Rendering: lantern-lit maze, fog of war, explored trail and minimap.

export const VIEW = { w: 1024, h: 640, hud: 64 };

export function cellSize(maze) {
  return Math.floor(Math.min(VIEW.w / maze.cols, (VIEW.h - VIEW.hud) / maze.rows));
}

export function drawScene(ctx, state) {
  const { maze, player, shade, keys, exit, explored, level, steps, seconds, message } = state;
  const cs = cellSize(maze);
  const ox = Math.floor((VIEW.w - cs * maze.cols) / 2);
  const oy = VIEW.hud + Math.floor((VIEW.h - VIEW.hud - cs * maze.rows) / 2);
  ctx.fillStyle = "#0b0e1a";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  drawHud(ctx, state);
  for (const cell of maze.cells) {
    const px = ox + cell.x * cs, py = oy + cell.y * cs;
    const dist = Math.hypot(cell.x - player.x, cell.y - player.y);
    const lit = dist <= state.lantern;
    const known = explored.has(cell.y * maze.cols + cell.x);
    const fade = lit ? Math.max(0.25, 1 - dist / (state.lantern + 1)) : 0.32;
    // Unexplored hedges show as faint silhouettes; the lantern and the
    // explored trail are what actually light the way.
    ctx.fillStyle = lit ? `rgba(58,64,110,${fade})`
      : known ? "rgba(34,40,74,0.85)" : "rgba(24,29,54,0.9)";
    ctx.fillRect(px, py, cs, cs);
    ctx.strokeStyle = lit ? `rgba(255,217,138,${0.25 + fade * 0.75})`
      : known ? "rgba(120,134,190,0.55)" : "rgba(74,86,140,0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (cell.walls.n) { ctx.moveTo(px, py); ctx.lineTo(px + cs, py); }
    if (cell.walls.s) { ctx.moveTo(px, py + cs); ctx.lineTo(px + cs, py + cs); }
    if (cell.walls.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + cs); }
    if (cell.walls.e) { ctx.moveTo(px + cs, py); ctx.lineTo(px + cs, py + cs); }
    ctx.stroke();
  }
  // Golden gate (the way out), chained until every ember key is held.
  drawGate(ctx, ox + exit.x * cs, oy + exit.y * cs, cs, keys.every((k) => k.taken));
  for (const key of keys) {
    if (!key.taken) drawEmberKey(ctx, ox + key.x * cs + cs / 2, oy + key.y * cs + cs / 2, cs);
  }
  if (shade) drawShade(ctx, ox + shade.x * cs + cs / 2, oy + shade.y * cs + cs / 2, cs);
  drawLanternBearer(ctx, ox + player.x * cs + cs / 2, oy + player.y * cs + cs / 2, cs);
  drawMinimap(ctx, state);
  if (message) drawBanner(ctx, message.title, message.body);
}

function drawHud(ctx, state) {
  ctx.fillStyle = "#141a33";
  ctx.fillRect(0, 0, VIEW.w, VIEW.hud);
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 24px Georgia";
  ctx.fillText(`Depth ${state.level}`, 18, 40);
  ctx.fillStyle = "#f3e9d2";
  ctx.font = "20px Georgia";
  const held = state.keys.filter((k) => k.taken).length;
  ctx.fillText(`Ember keys  ${"\u25c6".repeat(held)}${"\u25c7".repeat(3 - held)}`, 170, 40);
  ctx.fillText(`Time  ${formatTime(state.seconds)}`, 430, 40);
  ctx.fillText(`Steps  ${state.steps}`, 610, 40);
  ctx.fillText(`Flares  ${state.flares}`, 760, 40);
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function drawGate(ctx, px, py, cs, open) {
  ctx.fillStyle = open ? "#ffd98a" : "#8a6d2f";
  ctx.fillRect(px + 4, py + 4, cs - 8, cs - 8);
  ctx.fillStyle = "#141a33";
  ctx.font = `bold ${Math.floor(cs * 0.7)}px Georgia`;
  ctx.textAlign = "center";
  ctx.fillText(open ? "\u2726" : "\u26bf", px + cs / 2, py + cs * 0.78);
  ctx.textAlign = "left";
}

function drawEmberKey(ctx, cx, cy, cs) {
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, cs);
  glow.addColorStop(0, "rgba(255,170,60,0.9)");
  glow.addColorStop(1, "rgba(255,170,60,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(cx - cs, cy - cs, cs * 2, cs * 2);
  ctx.fillStyle = "#ffb84d";
  ctx.beginPath();
  ctx.arc(cx, cy, cs * 0.18, 0, Math.PI * 2);
  ctx.fill();
}

function drawShade(ctx, cx, cy, cs) {
  ctx.fillStyle = "rgba(10,6,24,0.92)";
  ctx.beginPath();
  ctx.arc(cx, cy, cs * 0.36, Math.PI, 0);
  ctx.lineTo(cx + cs * 0.36, cy + cs * 0.4);
  ctx.lineTo(cx - cs * 0.36, cy + cs * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#b18cff";
  ctx.beginPath();
  ctx.arc(cx - cs * 0.13, cy - cs * 0.05, 3, 0, Math.PI * 2);
  ctx.arc(cx + cs * 0.13, cy - cs * 0.05, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawLanternBearer(ctx, cx, cy, cs) {
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, cs * 3.2);
  glow.addColorStop(0, "rgba(255,217,138,0.55)");
  glow.addColorStop(1, "rgba(255,217,138,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(cx - cs * 3.2, cy - cs * 3.2, cs * 6.4, cs * 6.4);
  ctx.fillStyle = "#fff3d6";
  ctx.beginPath();
  ctx.arc(cx, cy - cs * 0.12, cs * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c9552e";
  ctx.beginPath();
  ctx.moveTo(cx - cs * 0.26, cy + cs * 0.42);
  ctx.lineTo(cx, cy - cs * 0.02);
  ctx.lineTo(cx + cs * 0.26, cy + cs * 0.42);
  ctx.closePath();
  ctx.fill();
}

// The map that fills as you go: explored cells only, gate and keys marked.
function drawMinimap(ctx, state) {
  const { maze, explored, player, exit } = state;
  const scale = 5;
  const w = maze.cols * scale, h = maze.rows * scale;
  const x0 = 14, y0 = VIEW.hud + 10;
  ctx.fillStyle = "rgba(10,13,28,0.88)";
  ctx.fillRect(x0 - 6, y0 - 6, w + 12, h + 12);
  ctx.strokeStyle = "#3a4470";
  ctx.strokeRect(x0 - 6, y0 - 6, w + 12, h + 12);
  for (const cell of maze.cells) {
    if (!explored.has(cell.y * maze.cols + cell.x)) continue;
    ctx.fillStyle = "#5a6bb0";
    ctx.fillRect(x0 + cell.x * scale, y0 + cell.y * scale, scale - 1, scale - 1);
  }
  ctx.fillStyle = "#ffd98a";
  ctx.fillRect(x0 + exit.x * scale - 1, y0 + exit.y * scale - 1, scale + 1, scale + 1);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(x0 + player.x * scale + 2, y0 + player.y * scale + 2, 3.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawBanner(ctx, title, body) {
  ctx.fillStyle = "rgba(8,10,22,0.78)";
  ctx.fillRect(0, VIEW.h / 2 - 110, VIEW.w, 220);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 52px Georgia";
  ctx.fillText(title, VIEW.w / 2, VIEW.h / 2 - 24);
  ctx.fillStyle = "#f3e9d2";
  ctx.font = "22px Georgia";
  body.split("\n").forEach((line, i) => ctx.fillText(line, VIEW.w / 2, VIEW.h / 2 + 22 + i * 30));
  ctx.textAlign = "left";
}
