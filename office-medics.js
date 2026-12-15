import { actors, drawActor } from "./actors.js?v=10";

const crew = [
  { shirt: "#67a28e", light: "#d8eee4", dark: "#3e7268", pants: "#24494a", hair: "#594033", skin: "#e7ae87", shade: "#af755a" },
  { shirt: "#6c9ca6", light: "#e2efee", dark: "#416b7a", pants: "#294452", hair: "#352d31", skin: "#d39e79", shade: "#925d4c" },
];
const cartHeight = 24;
const approachPace = .92;
const exitPace = .78;
const pickupDelay = 690;

function clamp(value) {
  return Math.max(0, Math.min(1, value));
}

function direction(from, to) {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

function nearDoorOpacity(point, door) {
  return clamp((point.x - door.threshold.x + 5) / 23);
}

function paintDoctor(context, actor, point, view, side) {
  const scale = 2.13;
  const facing = Math.sign(Math.cos(view.angle)) * -side || 1;
  const back = Math.sin(view.angle) < -.3;
  drawActor(context, actor, point.x, point.y, { facing, back, stride: side * view.stride, arm: "hit", scale });
  const x = Math.round(point.x);
  const y = Math.round(point.y - (32 + Math.abs(view.stride)) * scale);
  context.fillStyle = "#234248";
  context.fillRect(x - 13, y - 9, 26, 10);
  context.fillStyle = actor.light;
  context.fillRect(x - 10, y - 8, 21, 6);
  context.fillStyle = "#48917c";
  context.fillRect(x - 3, y - 7, 6, 2);
}

function paintStretcher(context, view, carrying) {
  const { position, angle } = view;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  context.save();
  context.translate(Math.round(position.x), Math.round(position.y));

  context.fillStyle = "#201c2b50";
  context.beginPath();
  context.ellipse(0, 0, 44, 13, angle, 0, Math.PI * 2);
  context.fill();
  for (const end of [-29, 29]) {
    for (const side of [-9, 9]) {
      const x = Math.round(end * cos - side * sin);
      const y = Math.round(end * sin + side * cos);
      context.fillStyle = "#3e4047";
      context.fillRect(x - 2, y - cartHeight, 4, cartHeight - 3);
      context.fillStyle = "#d5b98d";
      context.fillRect(x - 1, y - cartHeight, 2, cartHeight - 5);
      context.fillStyle = "#242532";
      context.fillRect(x - 4, y - 5, 8, 8);
      context.fillStyle = "#727485";
      context.fillRect(x - 2, y - 3, 4, 4);
    }
  }

  context.translate(0, -cartHeight);
  context.rotate(angle);
  context.fillStyle = "#302a33";
  context.fillRect(-50, -3, 100, 6);
  context.fillRect(-43, -15, 86, 30);
  context.fillStyle = "#c87936";
  context.fillRect(-41, -14, 82, 28);
  context.fillStyle = "#3a8b7b";
  context.fillRect(-37, -11, 74, 22);
  context.fillStyle = "#d9eedf";
  context.fillRect(22, -9, 13, 18);

  if (carrying) {
    drawActor(context, actors.andrey, -29, 0, { scale: 1.65, rotation: Math.PI / 2 });
    context.fillStyle = "#c0dbcc";
    context.fillRect(-31, -10, 29, 20);
    context.fillStyle = "#98bbb3";
    context.fillRect(-31, 7, 29, 3);
  }
  context.fillStyle = "#ffd38a";
  context.fillRect(-39, -14, 78, 3);
  context.fillRect(-39, 11, 78, 3);
  context.restore();
}

export function createMedicVisit(navigation, door, moveWorker) {
  let visit;

  function start(point, now) {
    if (visit) return false;
    const inward = navigation.findPath(door.approach, point);
    const outward = navigation.findPath(point, door.approach);
    if (!inward || !outward) return false;

    // The doorway connects the room's walkable floor to the exterior.
    const inDoor = [door.outsideDoor, door.threshold, door.approach];
    const outDoor = [door.threshold, door.outsideDoor, door.outside];
    visit = {
      position: { ...door.outside },
      path: [...inDoor, ...inward],
      outward: [...outward, ...outDoor],
      angle: direction(door.outside, door.outsideDoor),
      stride: 0,
      phase: "entering",
      departAt: now + 650,
    };
    return true;
  }

  function step(now, elapsed) {
    if (!visit || now < visit.departAt) return;
    if (visit.phase === "pickup") {
      visit.phase = "leaving";
      visit.path = visit.outward;
      return "lifted";
    }
    if (visit.path.length) {
      const next = direction(visit.position, visit.path[0]);
      const change = Math.atan2(Math.sin(next - visit.angle), Math.cos(next - visit.angle));
      visit.angle += change * clamp(elapsed * 11);
      moveWorker(visit, elapsed, visit.phase === "leaving" ? exitPace : approachPace);
    }
    visit.stride = visit.path.length ? Math.round(Math.sin(now / 83) * 2) : 0;
    if (visit.path.length) return;
    if (visit.phase === "entering") {
      visit.phase = "pickup";
      visit.departAt = now + pickupDelay;
      return;
    }
    visit = undefined;
    return "left";
  }

  function paint(context, paintForeground) {
    if (!visit) return;
    const { angle, position } = visit;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const carrying = visit.phase === "leaving";
    const entities = crew.map((actor, index) => {
      const side = index ? 1 : -1;
      const point = { x: position.x + 53 * cos * side, y: position.y + 53 * sin * side };
      return { point, paint: () => paintDoctor(context, actor, point, visit, side) };
    });
    entities.push({ point: position, paint: () => paintStretcher(context, visit, carrying) });
    entities.sort((a, b) => a.point.y - b.point.y);
    for (const entity of entities) {
      const opacity = nearDoorOpacity(entity.point, door);
      if (!opacity) continue;
      context.save();
      context.globalAlpha *= opacity;
      entity.paint();
      context.restore();
      if (opacity === 1) paintForeground(context, entity.point, false);
    }
  }

  return {
    start,
    step,
    paint,
    get active() { return !!visit; },
    get carrying() { return visit?.phase === "leaving"; },
  };
}
