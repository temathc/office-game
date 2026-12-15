const directions = {
  left: [-1, 0],
  right: [1, 0],
  top: [0, -1],
  bottom: [0, 1],
};

const finishes = {
  warm: {
    top: "#ae7753", left: "#784a3b", right: "#58382f", edge: "#462d29",
    grain: "#9b6749", highlight: "#c69066", shelf: "#85563f",
  },
  plum: {
    top: "#65526a", left: "#49394e", right: "#352a3e", edge: "#2c2334",
    grain: "#5b475f", highlight: "#7a6380", shelf: "#53435a",
  },
  gray: {
    top: "#a7a29c", left: "#6d696b", right: "#54515a", edge: "#34323b",
    grain: "#928d8a", highlight: "#bcb6af", shelf: "#77747b",
  },
};

const metal = { top: "#56515a", left: "#393744", right: "#282833", edge: "#26242e" };
const desktopHeight = 7.24;

function furnitureFrame(x, y, forward) {
  const [dx, dy] = forward;
  return (across, ahead, z) => [
    x + Math.abs(dy) * across + dx * ahead,
    y + Math.abs(dx) * across + dy * ahead,
    z,
  ];
}

function frameBox(painter, point, across, ahead, z, width, depth, height, faceColors) {
  const a = point(across, ahead, z);
  const b = point(across + width, ahead + depth, z);
  painter.box(Math.min(a[0], b[0]), Math.min(a[1], b[1]), z,
    Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), height, faceColors);
}

function drawMonitor(painter, point, across, screenFacesCamera) {
  const screenWidth = Math.min(3.55, across * .76);
  const half = screenWidth / 2;
  const z = desktopHeight;
  const lower = z + 1.04;
  const upper = z + 3.44;
  const face = .13;
  const rear = -.22;

  frameBox(painter, point, -.72, -.36, z, 1.44, .75, .12, metal);
  frameBox(painter, point, -.18, -.21, z + .12, .36, .34, 1.39, metal);
  painter.line([point(-.61, .31, z + .13), point(.50, .31, z + .13)], "#696372");

  painter.poly([
    point(-half, rear, upper), point(half, rear, upper),
    point(half, face, upper), point(-half, face, upper),
  ], "#62616c");
  painter.poly([
    point(half, rear, lower), point(half, face, lower),
    point(half, face, upper), point(half, rear, upper),
  ], "#393945");

  const visible = screenFacesCamera ? face : rear;
  const panel = (left, bottom, right, top, color) => painter.poly([
    point(left, visible, bottom), point(right, visible, bottom),
    point(right, visible, top), point(left, visible, top),
  ], color);

  panel(-half, lower, half, upper, screenFacesCamera ? "#272632" : "#40404b");
  if (screenFacesCamera) {
    panel(-half + .15, lower + .24, half - .15, upper - .13, "#577184");
    panel(-half + .16, upper - .42, half - .16, upper - .14, "#a9bdc7");
    panel(-half + .24, lower + .38, -half + .81, upper - .48, "#435663");
    panel(-half + 1.00, lower + .51, half - .34, upper - .53, "#849cad");
    for (const [height, width] of [[1.63, .99], [1.32, .82], [1.01, .59]]) {
      panel(-half + 1.16, lower + height, -half + 1.16 + width,
        lower + height + .075, "#bdd0d6");
    }
    panel(half - .30, lower + .07, half - .17, lower + .15, "#a6c895");
  } else {
    panel(-half + .19, lower + .19, half - .19, upper - .17, "#494955");
    panel(-.30, lower + .83, .30, lower + 1.24, "#343441");
    for (const shift of [0, .19, .38, .57, .76]) {
      painter.line([
        point(-.43 + shift, rear, upper - .42),
        point(-.43 + shift, rear, upper - .58),
      ], "#2e2f39");
    }
    painter.line([point(.04, rear, lower + .42), point(.57, rear, lower + .42)], "#60606d");
  }
}

function drawControls(painter, point, across, depth) {
  const z = desktopHeight;
  const keyboardWidth = Math.min(2.48, across * .54);
  const left = -keyboardWidth / 2 - .23;
  const ahead = Math.min(1.40, depth * .34);

  frameBox(painter, point, left, ahead, z, keyboardWidth, .77, .12,
    { top: "#46444f", left: "#31303c", right: "#252631", edge: "#2c2935" });
  for (const row of [.15, .34, .53]) {
    const keys = 8;
    const step = (keyboardWidth - .28) / keys;
    for (let column = 0; column < keys; column++) {
      const start = left + .14 + column * step;
      painter.line([point(start, ahead + row, z + .13),
        point(start + step * .69, ahead + row, z + .13)], "#878391");
    }
  }

  const mouse = Math.min(across * .38, keyboardWidth / 2 + .54);
  frameBox(painter, point, mouse - .31, ahead - .13, z, .77, 1.03, .025,
    { top: "#5d535c", left: "#4b424b", right: "#4a404a" });
  frameBox(painter, point, mouse - .15, ahead + .04, z + .025, .40, .59, .15,
    { top: "#b3a9a7", left: "#7b737a", right: "#5f5966" });
  painter.line([point(mouse + .05, ahead + .36, z + .18),
    point(mouse + .05, ahead + .52, z + .18)], "#55515b");
}

export function drawDesk(painter, desk) {
  const { x, y, w, d } = desk;
  const edge = directions[desk.monitor];
  const finish = edge ? (finishes[desk.palette] ?? finishes.warm) : finishes.plum;
  const leg = .33;
  const inset = .30;
  const frontX = x + w - inset - leg;
  const frontY = y + d - inset - leg;

  painter.poly([
    [x + .09, y + .24, .01], [x + w + .24, y + .24, .01],
    [x + w + .24, y + d + .27, .01], [x + .09, y + d + .27, .01],
  ], "rgba(36, 24, 31, .12)");

  const drawLeg = (legX, legY) => {
    painter.box(legX - .055, legY - .055, .02, leg + .11, leg + .11, .13, metal);
    painter.box(legX, legY, .15, leg, leg, 6.64, metal);
  };

  drawLeg(x + inset, y + inset);
  drawLeg(frontX, y + inset);
  drawLeg(x + inset, frontY);
  if (!edge || edge[1] === -1) {
    painter.box(x + inset, y + inset + .05, 2.33, w - inset * 2, .30, .32,
      { ...finish, top: finish.shelf });
  } else if (edge[1] === 1) {
    painter.box(x + inset, frontY, 2.33, w - inset * 2, .30, .32,
      { ...finish, top: finish.shelf });
  } else {
    const side = edge[0] === -1 ? x + inset : frontX;
    painter.box(side, y + inset, 2.33, .30, d - inset * 2, .32,
      { ...finish, top: finish.shelf });
  }
  drawLeg(frontX, frontY);

  painter.box(x, y, 6.70, w, d, desktopHeight - 6.70, finish);
  const acrossX = w >= d;
  for (const [a, b, span] of [[.11, .22, .61], [.53, .41, .32], [.28, .62, .55], [.08, .83, .47]]) {
    const start = [x + w * (acrossX ? a : b), y + d * (acrossX ? b : a), desktopHeight];
    const end = [
      start[0] + (acrossX ? w * span : 0),
      start[1] + (acrossX ? 0 : d * span),
      desktopHeight,
    ];
    painter.line([start, end], finish.grain);
  }
  painter.line([[x, y + d, desktopHeight], [x + w, y + d, desktopHeight],
    [x + w, y, desktopHeight]], finish.highlight);

  if (!edge) return;
  const [dx, dy] = edge;
  const margin = .91;
  const point = furnitureFrame(
    x + w / 2 + dx * (w / 2 - margin),
    y + d / 2 + dy * (d / 2 - margin),
    [-dx, -dy],
  );
  const across = dx ? d : w;
  const depth = dx ? w : d;
  const screenFacesCamera = dx + dy < 0;
  if (screenFacesCamera) {
    drawMonitor(painter, point, across, true);
    drawControls(painter, point, across, depth);
  } else {
    drawControls(painter, point, across, depth);
    drawMonitor(painter, point, across, false);
  }
}

export function drawChair(painter, chair) {
  const { x, y, w, d } = chair;
  const facing = directions[chair.facing] ?? directions.bottom;
  const point = furnitureFrame(x + w / 2, y + d / 2, facing);
  const across = facing[0] ? d : w;
  const depth = facing[0] ? w : d;
  const cushion = { top: "#454450", left: "#30303c", right: "#24242f", edge: "#23232d" };
  const top = 4.10;
  const seatHalf = across * .32;
  const seatBack = -depth * .32;
  const seatFront = depth * .27;

  painter.poly([
    point(-across * .44, -.09, .01), point(-across * .25, -depth * .31, .01),
    point(across * .24, -depth * .31, .01), point(across * .44, .08, .01),
    point(across * .26, depth * .36, .01), point(-across * .28, depth * .36, .01),
  ], "rgba(35, 25, 32, .19)");

  const casters = [[0, -.40], [-.40, -.09], [.40, -.09], [-.28, .35], [.28, .35]];
  for (const [a, b] of casters) {
    const end = point(a * across, b * depth, .44);
    painter.line([point(0, 0, .77), end], "#30313b", 3);
    const wheel = .20;
    frameBox(painter, point, a * across - wheel / 2, b * depth - wheel / 2,
      .05, wheel, wheel, .26, metal);
  }

  frameBox(painter, point, -.19, -.19, .60, .38, .38, 2.95, metal);
  frameBox(painter, point, -.39, -.36, 3.45, .78, .72, .24, metal);

  const arm = (side) => {
    const armX = side * (seatHalf + .14) - .10;
    frameBox(painter, point, armX, .03, top - .38, .20, .22, 1.18, metal);
    frameBox(painter, point, armX - .06, -depth * .17, top + .68,
      .32, depth * .40, .22, cushion);
  };

  const drawBackrest = () => {
    const back = seatBack - .14;
    const bottom = top + .54;
    const cap = top + 3.32;
    const backHalf = seatHalf * .96;
    const face = (ahead, color) => painter.poly([
      point(-backHalf * .82, ahead, bottom), point(backHalf * .82, ahead, bottom),
      point(backHalf, ahead, cap - .36), point(backHalf * .80, ahead, cap),
      point(-backHalf * .80, ahead, cap), point(-backHalf, ahead, cap - .36),
    ], color);

    frameBox(painter, point, -.14, back, top - .20, .28, .23, 1.38, metal);
    painter.poly([
      point(backHalf * .82, back - .22, bottom), point(backHalf * .82, back + .12, bottom),
      point(backHalf, back + .12, cap - .36), point(backHalf, back - .22, cap - .36),
    ], "#282832");
    painter.poly([
      point(-backHalf * .80, back - .22, cap), point(backHalf * .80, back - .22, cap),
      point(backHalf * .80, back + .12, cap), point(-backHalf * .80, back + .12, cap),
    ], "#5c5b67");

    const towardCamera = facing[0] + facing[1] > 0;
    const visible = back + (towardCamera ? .12 : -.22);
    face(visible, towardCamera ? "#41404e" : "#363642");
    if (towardCamera) {
      painter.line([point(-backHalf * .68, visible, cap - .34),
        point(backHalf * .68, visible, cap - .34)], "#62616e");
      painter.line([point(-backHalf * .64, visible, bottom + .54),
        point(backHalf * .64, visible, bottom + .54)], "#32323e", 2);
    } else {
      painter.line([point(-backHalf * .67, visible, bottom + .49),
        point(backHalf * .67, visible, bottom + .49)], "#262630", 2);
      painter.line([point(-.37, visible, bottom + .56),
        point(.37, visible, bottom + .56)], "#52515e");
    }
  };

  const backIsFar = facing[0] + facing[1] > 0;
  if (backIsFar) drawBackrest();
  arm(-1);
  frameBox(painter, point, -seatHalf, seatBack, top - .48,
    seatHalf * 2, seatFront - seatBack, .48, cushion);
  painter.line([point(-seatHalf * .75, seatFront - .08, top),
    point(seatHalf * .75, seatFront - .08, top)], "#51505c");
  arm(1);
  if (!backIsFar) drawBackrest();
}
