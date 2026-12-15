import { actorScale } from "./actors.js?v=5";
import { project, room } from "./room.js?v=5";

const sash = { left: 50.6, right: 62.55, bottom: 13.85, top: 30.55 };
const skyline = [
  [50.8, .74, 3.5], [51.7, .88, 5.7], [52.75, .65, 4.7],
  [53.6, 1.15, 6.8], [54.9, .92, 4.6], [55.91, .54, 7.6],
  [56.58, .96, 5.85], [57.7, .69, 4.5], [58.56, 1.14, 6.6],
  [59.86, .60, 4.6], [60.59, .87, 5.7], [61.6, .95, 4.25],
];

function polygon(context, points, fill, stroke) {
  context.beginPath();
  for (const [index, [x, y, z]] of points.entries()) {
    const point = project(x, y, z);
    if (index === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  }
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = 1.4;
    context.stroke();
  }
}

function pane(context, point, left, right, bottom, top, color, edge) {
  polygon(context, [
    point(left, bottom), point(right, bottom), point(right, top), point(left, top),
  ], color, edge);
}

const wallPoint = (x, z) => [x, 0, z];

function paintDaylight(context) {
  const { left, right, bottom, top } = sash;
  pane(context, wallPoint, left, right, bottom, top, "#c8dce2", "#785743");
  pane(context, wallPoint, left + .10, right - .10, bottom + .12, bottom + 7.6, "#e1e2ad");
  pane(context, wallPoint, left + .42, left + 6.79, top - 4.5, top - 4.1, "#f7eac895");
  pane(context, wallPoint, left + 1.21, left + 5.42, top - 4.1, top - 3.75, "#f7eac880");

  for (const [index, [x, width, height]] of skyline.entries()) {
    const base = bottom + .35;
    pane(context, wallPoint, x, x + width, base, base + height,
      ["#aab597", "#a9b5a2", "#c5bf8b"][index % 3]);
    pane(context, wallPoint, x + .12, x + width, base + height - .35, base + height, "#e9daa0");
    pane(context, wallPoint, x + .18, x + .31, base + .25, base + height - .65, "#f7e5a377");
  }

  pane(context, wallPoint, left + .09, left + .29, bottom, top, "#a26e49");
  pane(context, wallPoint, left + .29, left + .48, bottom, top, "#e8b785");
  pane(context, wallPoint, left, right, top - .38, top, "#976645");
  pane(context, wallPoint, left, right, bottom, bottom + .35, "#fff0b8");
}

export function paintVentilation(context, opening, age) {
  if (opening <= 0) return;
  const { left, right, bottom, top } = sash;
  context.save();
  context.globalAlpha *= Math.min(1, opening * 8);
  paintDaylight(context);

  const angle = opening * .44;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const frame = (x, z) => [right + (x - right) * cosine, (x - right) * sine, z];
  pane(context, frame, left, right, bottom, top, "#b8c5bdcc", "#865a42");
  pane(context, frame, left + .43, right - .28, bottom + 1.05, top - .75, "#dbe6ca50");
  pane(context, frame, left, left + .38, bottom, top, "#fff0c1");
  pane(context, frame, right - .28, right, bottom, top, "#a0714d");
  pane(context, frame, left, right, top - .64, top, "#f1c394");
  pane(context, frame, left, right, bottom, bottom + .64, "#ead0a4");
  for (let z = (top + bottom) / 2; z < top - .85; z += .67) {
    pane(context, frame, left + .38, right - .28, z, z + .22, "#f9d5a5");
  }
  pane(context, frame, left + .39, left + .69, bottom + 7.5, bottom + 8.6, "#705850");
  context.restore();

  const { x, y } = project(right - 7.1, 0, bottom + 6.1);
  context.save();
  context.fillStyle = "#fff2c4";
  for (let i = 0; i < 5; i++) {
    const travel = ((age + i * 307) % 1610) / 1610;
    const px = x - travel * (48 + i * 4);
    const py = y + travel * (11 + i * 5) + Math.sin(travel * 4.8 + i) * 5 + i * 7;
    context.globalAlpha = .48 * opening * Math.sin(Math.PI * travel);
    context.fillRect(Math.floor(px / 2) * 2, Math.floor(py / 2) * 2, i % 2 ? 4 : 6, 2);
  }
  context.restore();
}

export function paintSmoking(context, position, age, facing) {
  const emberX = Math.round(position.x) + 13.5 * actorScale * facing;
  const emberY = Math.round(position.y) - 28 * actorScale;
  context.save();
  for (let i = 0; i < 6; i++) {
    const life = ((age + i * 187) % 1450) / 1450;
    const drift = 32 * life + Math.sin(life * 7 + i) * 7 * life;
    const x = Math.floor((emberX + facing * drift) / 2) * 2;
    const y = Math.floor((emberY - 43 * life) / 2) * 2;
    const size = 4 + 2 * Math.floor(life * 4);
    context.fillStyle = "#c4c6c6";
    context.globalAlpha = .47 * (1 - life);
    context.fillRect(x, y, size, size - 2);
    context.fillStyle = "#ebe5d7";
    context.globalAlpha *= .75;
    context.fillRect(x + 2, y - 2, size - 2, 2);
  }
  context.restore();
}

export const fanRevealDuration = 270;

export function paintPocketFan(context, position, age, facing) {
  if (age <= 0) return;
  const reveal = Math.min(1, age / fanRevealDuration);
  const runningFor = Math.max(0, age - fanRevealDuration);

  context.save();
  context.translate(Math.round(position.x), Math.round(position.y));
  context.scale(actorScale * facing, actorScale);
  context.translate(16.5 - 4 * (1 - reveal), -27 + 8 * (1 - reveal));
  context.globalAlpha *= reveal;

  context.fillStyle = "#263237";
  context.fillRect(-2, 3, 3, 6);
  context.fillStyle = "#7aaa9d";
  context.fillRect(-1.5, 4, 1.5, 4);

  context.fillStyle = "#202d37";
  context.fillRect(-4, -5, 8, 10);
  context.fillRect(-5, -4, 10, 8);
  context.fillStyle = "#96c2b6";
  context.fillRect(-3, -4, 6, 8);
  context.fillRect(-4, -3, 8, 6);
  context.fillStyle = "#31474f";
  context.fillRect(-3, -3, 6, 6);

  context.save();
  context.rotate(runningFor / 42);
  context.fillStyle = "#b9d6cb";
  for (let blade = 0; blade < 3; blade++) {
    context.fillRect(-.65, -2.96, 1.8, 2.85);
    context.rotate(2 * Math.PI / 3);
  }
  context.restore();
  context.fillStyle = "#e7e6cb";
  context.fillRect(-.75, -.75, 1.5, 1.5);

  if (runningFor) {
    for (let i = 0; i < 3; i++) {
      const travel = ((runningFor + i * 168) % 540) / 540;
      context.globalAlpha = .55 * Math.sin(Math.PI * travel);
      context.fillRect(Math.floor(6 + travel * 12), i * 3 - 4 - Math.floor(travel * 2), 3, .7);
    }
  }
  context.restore();
}

const origin = project(0, 0);
const unit = project(1, 0);

function ground(point) {
  const difference = (point.x - origin.x) / (unit.x - origin.x);
  const sum = (point.y - origin.y) / (unit.y - origin.y);
  return { x: (sum + difference) / 2, y: (sum - difference) / 2 };
}

export function paintLanding(context, target) {
  const outside = ground(target.outside);
  const edge = outside.x - 1.95;
  const start = outside.y - 1.8;
  const end = outside.y + 1.6;
  const width = end - start;
  const inner = -.025;
  const face = (x, y, z = 0) => [x, y, z];

  context.save();
  context.beginPath();
  context.rect(0, 0, project(0, room.depth).x, context.canvas.height);
  context.clip();
  polygon(context, [
    face(edge, end), face(inner, end), face(inner - .91, end, -1.05), face(edge, end, -1.05),
  ], "#574752", "#302b36");
  polygon(context, [
    face(edge, start), face(edge, end), face(edge, end, -1.05), face(edge, start, -1.05),
  ], "#433b46", "#302b36");

  const rowLength = (inner - edge) / 3;
  for (let row = 0; row < 3; row++) {
    const left = edge + row * rowLength;
    const right = left + rowLength;
    for (let column = 0; column < 2; column++) {
      const top = start + column * width / 2;
      const bottom = top + width / 2;
      polygon(context, [
        face(left, top), face(right, top), face(right, bottom), face(left, bottom),
      ], ["#7d7472", "#8b7b74", "#807779"][(row + column) % 3], "#5c5356");
    }
  }
  polygon(context, [
    face(inner - .39, start), face(inner, start),
    face(inner, end), face(inner - .39, end),
  ], "#b58e70");
  polygon(context, [
    face(edge, start), face(inner, start), face(inner, start + .14), face(edge, start + .14),
  ], "#a18e815e");
  context.restore();
}

export function paintSmokingAnnex(context, target) {
  const outside = ground(target.outside);
  const left = outside.x - 12;
  const right = outside.x + 3;
  const start = outside.y - 1.62;
  const end = outside.y + 2.1;
  const colors = ["#827778", "#908178", "#8b807e"];

  context.save();
  polygon(context, [
    [left, end], [right, end], [right, end, -1.05], [left, end, -1.05],
  ], "#574752", "#302b36");
  polygon(context, [
    [right, start], [right, end], [right, end, -1.05], [right, start, -1.05],
  ], "#433b46", "#302b36");

  const rowLength = (right - left) / 5;
  const middle = (start + end) / 2;
  for (let row = 0; row < 5; row++) {
    const from = left + row * rowLength;
    const to = from + rowLength;
    polygon(context, [
      [from, start], [to, start], [to, middle], [from, middle],
    ], colors[row % colors.length], "#5c5356");
    polygon(context, [
      [from, middle], [to, middle], [to, end], [from, end],
    ], colors[(row + 1) % colors.length], "#5c5356");
  }
  polygon(context, [
    [left, start], [right, start], [right, start + .14], [left, start + .14],
  ], "#a18e815e");
  context.restore();
}
