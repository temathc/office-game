import { actorScale } from "./actors.js?v=10";
import { deskBin, project } from "./room.js?v=6";

const binX = deskBin.x + deskBin.w / 2;
const binY = deskBin.y + deskBin.d / 2;
export const binOpening = project(binX, binY, deskBin.height);
export const deskSmokeTiming = { lift: 280, toss: 3760, release: 3960, end: 4850 };
export const stickFlight = 760;
export const stickEffectDuration = stickFlight + 130;

export function drawDeskBin({ context }) {
  const { x, y } = binOpening;
  const base = project(binX, binY);
  context.fillStyle = "#34283858";
  context.beginPath();
  context.ellipse(base.x + 5, base.y + 1, 16, 5, -.11, 0, 2 * Math.PI);
  context.fill();
  context.fillStyle = "#292831";
  context.beginPath();
  context.moveTo(x - 15, y);
  context.lineTo(x + 15, y);
  context.lineTo(x + 11, base.y);
  context.ellipse(x, base.y, 11, 4, 0, 0, Math.PI);
  context.closePath();
  context.fill();
  for (const [offset, color] of [[-9, "#55505a"], [-5, "#494750"], [5, "#3d3944"]]) {
    context.fillStyle = color;
    context.fillRect(x + offset, y + 4, 2, base.y - y - 5);
  }
  context.fillStyle = "#726975";
  context.beginPath();
  context.ellipse(x, y, 15, 6, 0, 0, 2 * Math.PI);
  context.fill();
  context.fillStyle = "#19171f";
  context.beginPath();
  context.ellipse(x, y, 12, 4, 0, 0, 2 * Math.PI);
  context.fill();
}

export function paintDeskVapor(context, point, age, facing) {
  context.save();
  context.fillStyle = "#e6e9e3";
  for (const delay of [1500, 1640, 1810, 1950, 2120, 2260]) {
    const life = (age - delay) / 1170;
    if (life < 0 || life >= 1) continue;
    context.globalAlpha = .68 * (1 - life);
    const x = Math.round(point.x + facing * (9 * actorScale + 35 * life));
    const y = Math.round(point.y - 24 * actorScale - 31 * life);
    const size = 5 + Math.floor(12 * life);
    context.fillRect(x, y, size, size - 2);
    context.fillRect(x + 3, y - 3, size - 2, 4);
  }
  context.restore();
}

export function paintDeskStick(context, { from, start }, now) {
  const progress = (now - start) / stickFlight;
  if (progress >= 1) {
    context.save();
    context.globalAlpha = Math.max(0, 1 - (now - start - stickFlight) / 130);
    context.fillStyle = "#e5ccb0";
    context.fillRect(binOpening.x - 6, binOpening.y - 6, 3, 2);
    context.fillRect(binOpening.x + 4, binOpening.y - 8, 2, 4);
    context.restore();
    return;
  }
  const x = from.x + (binOpening.x - from.x) * progress;
  const arc = 38 + Math.abs(from.x - binOpening.x) * .14;
  const y = from.y + (binOpening.y - from.y) * progress - arc * 4 * progress * (1 - progress);
  context.save();
  context.translate(Math.round(x), Math.round(y));
  context.rotate(progress * Math.PI * 3);
  context.fillStyle = "#654537";
  context.fillRect(-7, -3, 14, 6);
  context.fillStyle = "#f4ead4";
  context.fillRect(-6, -2, 9, 4);
  context.fillStyle = "#c09463";
  context.fillRect(3, -2, 3, 4);
  context.restore();
}
