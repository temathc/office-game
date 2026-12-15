const planLeft = 263;
const planTop = 18;
const planUnit = 20;

const planX = (x) => (x - planLeft) / planUnit;
const planY = (y) => (y - planTop) / planUnit;

export const room = {
  width: planX(1583),
  depth: planY(1240),
  door: { from: planY(995), to: planY(1080) },
};

export function project(x, y, z = 0) {
  return { x: 745 + (x - y) * 11.15, y: 380 + (x + y) * 4.7 - z * 8 };
}

function rect(x1, y1, x2, y2) {
  return { x: planX(x1), y: planY(y1), w: (x2 - x1) / planUnit, d: (y2 - y1) / planUnit };
}

function desk(id, x1, y1, x2, y2, monitor, palette = "warm") {
  return { id, ...rect(x1, y1, x2, y2), monitor, palette };
}

// The coordinates and monitor edges come directly from the overhead plan.
export const desks = [
  desk("behind-booth", 322, 119, 421, 272, "left"),
  desk("upper-wall", 589, 50, 765, 138, "top"),
  desk("inner-row-top", 825, 133, 937, 291, "right"),
  desk("inner-window", 940, 196, 1114, 295, "bottom"),
  desk("outer-window", 1254, 197, 1428, 297, "bottom"),
  desk("inner-row-middle", 830, 299, 925, 442, "right"),
  desk("outer-row-top", 1264, 304, 1360, 446, "left", "plum"),
  desk("inner-row-bottom", 832, 452, 928, 597, "right", "plum"),
  desk("outer-row-middle", 1270, 521, 1365, 665, "left"),
  desk("outer-row-next", 1276, 669, 1371, 812, "left"),
  desk("roman", 1275, 818, 1370, 961, null, "plum"),
  desk("lower-wall", 826, 1066, 1022, 1151, "bottom", "gray"),
];

export const booth = rect(277, 334, 598, 618);
export const dining = rect(584, 795, 888, 923);
export const sofa = rect(336, 1053, 624, 1221);
const romanWorkplace = desks.find(({ id }) => id === "inner-row-bottom");
export const deskBin = {
  x: romanWorkplace.x + romanWorkplace.w + 1.1,
  y: romanWorkplace.y + romanWorkplace.d + .25,
  w: 1.24,
  d: 1.24,
  height: 2.75,
};

// Storage follows the left wall between the booth and the doorway.
export const props = {
  cabinet: { x: .30, y: 30.95, w: 4.65, d: 8.15 },
  fridge: { x: .33, y: 39.55, w: 4.30, d: 5.85 },
  bookshelf: { x: .24, y: 54.85, w: 2.45, d: 4.35 },
  plant: { x: .53, y: room.depth - 1.89, w: 1.60, d: 1.60 },
};

function chairFor(workstation) {
  const { x, y, w, d, monitor } = workstation;
  const size = 2.85;
  const gap = .18;
  let left = x + (w - size) / 2;
  let top = y + (d - size) / 2;
  if (monitor === "left") left = x + w + gap;
  if (monitor === "right") left = x - size - gap;
  if (monitor === "top") top = y + d + gap;
  if (monitor === "bottom") top = y - size - gap;
  return { x: left, y: top, w: size, d: size, facing: monitor, palette: "work" };
}

export const workstationChairs = desks.filter(({ monitor }) => monitor).map(chairFor);
export const diningChairs = [0.26, 0.74].flatMap((column) => {
  const x = dining.x + column * dining.w - 1.25;
  return [
    { x, y: dining.y - 2.65, w: 2.5, d: 2.5, facing: "bottom", palette: "dining" },
    { x, y: dining.y + dining.d + .18, w: 2.5, d: 2.5, facing: "top", palette: "dining" },
  ];
});

function footprint({ x, y, w, d }, inset = 0) {
  return [
    project(x + inset, y + inset), project(x + w - inset, y + inset),
    project(x + w - inset, y + d - inset), project(x + inset, y + d - inset),
  ];
}

const romanDesk = desks.find(({ id }) => id === "roman");
const { x, y, w, d } = romanDesk;
export const spawn = project(planX(1070), planY(1035));
export const boundary = footprint({ x: 0, y: 0, w: room.width, d: room.depth });
export const obstacles = [
  ...[booth, dining, sofa, deskBin, ...desks, ...Object.values(props)].map((object) => footprint(object)),
  ...[...workstationChairs, ...diningChairs].map((chair) => footprint(chair, .46)),
];

export const targets = {
  roman: {
    label: "Стол Романа",
    shape: [
      project(x, y, 7.3), project(x + w, y, 7.3), project(x + w, y),
      project(x + w, y + d), project(x, y + d), project(x, y + d, 7.3),
    ],
    approach: project(x - 2.55, y + d * .74),
    facing: 1,
    marker: project(x + w / 2, y + d / 2, 7.3),
  },
  oleg: {
    label: "Диван Олега",
    shape: [
      project(sofa.x, sofa.y, 4.5), project(sofa.x + sofa.w, sofa.y, 4.5),
      project(sofa.x + sofa.w, sofa.y), project(sofa.x + sofa.w, sofa.y + sofa.d),
      project(sofa.x, sofa.y + sofa.d), project(sofa.x, sofa.y + sofa.d, 6.3),
    ],
    approach: project(sofa.x + sofa.w * .78, sofa.y - 2.25),
    facing: -1,
    marker: project(sofa.x + sofa.w * .50, sofa.y + sofa.d * .30, 3.2),
    sleep: project(sofa.x + sofa.w * .80, sofa.y + sofa.d * .33, 3.2),
    rotation: -1.17,
  },
};
