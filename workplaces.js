import { desks, project, room, workstationChairs } from "./room.js";

const tabletopHeight = 7.24;
const chairHeight = 4.10;
const deskChairs = new Map(desks.filter(({ monitor }) => monitor)
  .map((desk, index) => [desk.id, { desk, chair: workstationChairs[index] }]));

const chairDirections = {
  right: { facing: 1, back: false },
  left: { facing: -1, back: true },
  bottom: { facing: -1, back: false },
  top: { facing: 1, back: true },
};

function rectangle({ x, y, w, d }, height) {
  return [
    project(x, y, height), project(x + w, y, height),
    project(x + w, y + d, height), project(x, y + d, height),
  ];
}

function outline(points) {
  function halfHull(sorted) {
    const edge = [];
    for (const point of sorted) {
      while (edge.length >= 2) {
        const [a, b] = edge.slice(-2);
        const turn = (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x);
        if (turn > 0) break;
        edge.pop();
      }
      edge.push(point);
    }
    return edge.slice(0, -1);
  }

  const sorted = points.sort((a, b) => a.x - b.x || a.y - b.y);
  return halfHull(sorted).concat(halfHull(sorted.reverse()));
}

function workplace(deskId, label, exitX, exitY, seatOffsetX = 0) {
  const { desk, chair } = deskChairs.get(deskId);
  const chairX = chair.x + chair.w / 2;
  const chairY = chair.y + chair.d / 2;
  const seat = project(chairX, chairY);
  seat.x += seatOffsetX;
  return {
    label,
    // Front-facing monitors are visible on the left and top edges of desks.
    screen: desk.monitor === "left" ? { ...project(desk.x+1.04,desk.y+desk.d/2,9.5), slope:-.42 }
      : desk.monitor === "top" ? { ...project(desk.x+desk.w/2,desk.y+1.04,9.5), slope:.42 } : null,
    shape: outline([...rectangle(desk, tabletopHeight), ...rectangle(chair, chairHeight)]),
    marker: project(desk.x + desk.w / 2, desk.y + desk.d / 2, tabletopHeight),
    seat,
    exit: project(chairX + exitX, chairY + exitY),
    ...chairDirections[chair.facing],
  };
}

export const workplaces = {
  roman: workplace("inner-row-bottom", "Стол Романа", -2.25, -1.6),
  // The chair in the painted corner is slightly to the right of its floor-plan center.
  oleg: workplace("behind-booth", "Стол Олега", 2.25, 1.6, 12),
  yarik: workplace("outer-row-next", "Стол Ярика", 2.25, 1.6),
  andrey: workplace("inner-window", "Стол Андрея", -1.6, -2.25),
  artem: workplace("inner-row-middle", "Стол Артёма", -2.25, -1.6),
  yura: workplace("upper-wall", "Стол Юры", -2.25, 1.6),
  pasha: workplace("outer-window", "Стол Паши", -1.6, -2.25),
  sasha: workplace("outer-row-middle", "Стол Саши", 2.25, 1.6),
};

const windowLeft = 54;
const windowRight = 61;
const windowBottom = 13.5;
const windowTop = 30.5;
const windowCenter = (windowLeft + windowRight) / 2;
const { from: doorStart, to: doorEnd } = room.door;
const doorCenter = (doorStart + doorEnd) / 2;
const doorHeight = 24.5;
const gamingDesk = workplace("lower-wall", "Компьютер у обеденного стола", -1.65, -2.15);
const { desk: computer } = deskChairs.get("lower-wall");
const smokingDoor = {
  shape: [
    project(0, doorStart), project(0, doorEnd),
    project(0, doorEnd, doorHeight), project(0, doorStart, doorHeight),
  ],
  marker: project(0, doorCenter, doorHeight / 2),
  approach: project(1.7, doorCenter),
  threshold: project(0, doorCenter),
  outsideDoor: project(-2.2, doorCenter),
  facing: -1,
  back: true,
};
const andreyOutside = project(-1.6, 61.9);
const sashaOutside = project(9, 65);

function floorTarget(label, point) {
  return {
    label,
    shape: [
      { x: point.x, y: point.y - 21 },
      { x: point.x + 37, y: point.y },
      { x: point.x, y: point.y + 21 },
      { x: point.x - 37, y: point.y },
    ],
    marker: point,
    approach: point,
    facing: 1,
  };
}

export const extraTargets = {
  yura: floorTarget("Выйти в центр и сказать реплику", project(42, 33)),
  pasha: floorTarget("Включить вентилятор", project(38, 39)),
  artem: {
    ...gamingDesk,
    approach: gamingDesk.exit,
    monitor: project(computer.x + computer.w / 2, computer.y + computer.d - .91, 10.77),
  },
  yarik: {
    label: "Окно Ярика",
    shape: [
      project(windowLeft, 0, windowBottom), project(windowRight, 0, windowBottom),
      project(windowRight, 0, windowTop), project(windowLeft, 0, windowTop),
    ],
    marker: project(windowCenter, 0, (windowBottom + windowTop) / 2),
    approach: project(windowCenter, 2.4),
    facing: 1,
    back: true,
  },
  andrey: {
    ...smokingDoor,
    label: "Дверь Андрея",
    outside: andreyOutside,
    outsidePath: [smokingDoor.outsideDoor, andreyOutside],
  },
  sasha: {
    ...smokingDoor,
    label: "Дверь Саши",
    outside: sashaOutside,
    outsidePath: [smokingDoor.outsideDoor, project(-2.2, 63.5), project(2.7, 65), sashaOutside],
  },
};
