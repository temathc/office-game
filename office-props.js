function faces(painter, { x, y, w, d }) {
  const front = (u, z) => [x + w, y + d * u, z];
  const side = (u, z) => [x + w * u, y + d, z];
  const slab = (point) => (u0, z0, u1, z1, color, edge) => {
    painter.poly([point(u0, z0), point(u1, z0), point(u1, z1), point(u0, z1)], color, edge);
  };
  return { front, side, frontSlab: slab(front), sideSlab: slab(side) };
}

export function drawFridge(painter, rect) {
  const { x, y, w, d } = rect;
  const { box, line, poly } = painter;
  const { front, side, frontSlab, sideSlab } = faces(painter, rect);
  const seal = "#645b52";

  box(x + w * .08, y + d * .05, 0, w * .84, d * .90, .60,
    { top: "#655e55", left: "#4b443e", right: "#514841", edge: "#3d3833" });
  box(x, y, .50, w, d, 14.15,
    { top: "#ede7cf", left: "#c5bdac", right: "#9b9488", edge: "#655d55" });

  sideSlab(.045, .92, .91, 14.28, "#c8bfaa");
  sideSlab(.062, 1.12, .128, 13.95, "#d5c9b3");
  sideSlab(.79, .84, .93, 14.30, "#aaa38f");
  line([side(.12, 14.12), side(.84, 14.12)], "#e2d7bf", 1.4);
  for (const [at, z, width] of [[.28, 2.0, .39], [.34, 2.35, .39], [.17, 3.04, .35], [.41, 5.18, .16]]) {
    line([side(at, z), side(at + width, z)], "#b9ad99");
  }

  for (const [bottom, top, color] of [[.77, 9.55, "#e5ddc8"], [9.91, 14.43, "#eee5cf"]]) {
    frontSlab(.030, bottom, .973, top, seal);
    frontSlab(.048, bottom + .13, .954, top - .08, "#c0b7a3");
    frontSlab(.075, bottom + .37, .912, top - .16, color);
    line([front(.105, bottom + .52), front(.105, top - .30), front(.888, top - .30)],
      "#fff2d6", 1.55);
    line([front(.146, bottom + .29), front(.884, bottom + .29)], "#aa9e89", 1.10);
    line([front(.928, bottom + .46), front(.928, top - .24)], "#d6cbb6", 1.3);
  }

  for (const [bottom, top] of [[6.05, 9.18], [10.33, 12.30]]) {
    frontSlab(.178, bottom - .14, .298, top + .04, "#bab1a1");
    frontSlab(.185, bottom, .269, top, "#766e60");
    frontSlab(.185, bottom + .13, .234, top - .11, "#eee1ca");
    frontSlab(.234, bottom + .21, .262, top - .16, "#c9bea9");
  }
  frontSlab(.71, 13.48, .85, 13.72, "#8d8472");
  line([front(.736, 13.61), front(.818, 13.61)], "#e5d7b8");

  const memo = [[.55, 6.01], [.79, 6.22], [.81, 8.00], [.55, 7.79]];
  poly(memo.map(([u, z]) => front(u + .021, z - .11)), "#bfb196");
  poly(memo.map(([u, z]) => front(u, z)), "#f5ecd7");
  for (const [z, end] of [[7.35, .755], [7.03, .723], [6.68, .764]]) {
    line([front(.579, z), front(end, z + .14)], "#988c76", 1.05);
  }
  frontSlab(.64, 7.72, .723, 8.15, "#9d5451");
  frontSlab(.653, 7.96, .712, 8.10, "#cd805f");
  frontSlab(.389, 11.57, .483, 12.06, "#537c79");
  frontSlab(.413, 11.82, .470, 12.00, "#9bb6a0");
  frontSlab(.741, 10.77, .814, 11.11, "#bc864e");
  frontSlab(.504, 3.13, .577, 3.48, "#9b614f");

  box(x + w * .18, y + d * .49, 14.65, w * .48, d * .42, .45,
    { top: "#897451", left: "#746047", right: "#63513d", edge: "#594638" });
  for (const [u, v, tw, td, height, colors] of [
    [.21, .15, .20, .17, 1.85, { top: "#9ca7a1", left: "#577e81", right: "#6d9190", edge: "#526760" }],
    [.50, .28, .23, .18, 1.30, { top: "#e5c588", left: "#a36e49", right: "#bf9258", edge: "#866045" }],
    [.26, .57, .18, .20, 1.55, { top: "#d2a47d", left: "#874f4b", right: "#aa6658", edge: "#754c42" }],
  ]) {
    const base = v > .49 ? 15.10 : 14.65;
    box(x + w * u, y + d * v, base, w * tw, d * td, height, colors);
    line([[x + w * (u + tw), y + d * (v + .025), base + height - .21],
      [x + w * (u + tw), y + d * (v + td - .028), base + height - .21]], colors.top);
  }
}

export function drawTeaKettle({ box, line }, { x, y, w, d }) {
  const kettleX = x + w * .57;
  const kettleY = y + d * .191;
  box(kettleX, kettleY, 12.71, .91, .54, 1.86,
    { top: "#798383", left: "#414b50", right: "#50595a", edge: "#2b3034" });
  box(kettleX + .16, kettleY + .07, 14.57, .53, .41, .23,
    { top: "#a6ac9c", left: "#5c6969", right: "#727d78", edge: "#323b3e" });
  line([[kettleX + .76, kettleY + .09, 14.10],
    [kettleX + .91, kettleY - .02, 14.34],
    [kettleX + .95, kettleY - .14, 14.57]], "#bbc3b4", 1.7);
  line([[kettleX + .38, kettleY + .52, 14.32],
    [kettleX + .40, kettleY + .68, 14.15],
    [kettleX + .44, kettleY + .68, 13.42],
    [kettleX + .49, kettleY + .54, 13.19]], "#293438", 2);
}

export function drawCabinet(painter, rect) {
  const { x, y, w, d } = rect;
  const { box, line, poly } = painter;
  const { front, side, frontSlab, sideSlab } = faces(painter, rect);
  const divider = .47;
  const wood = { top: "#ce9b62", left: "#8c5c37", right: "#a97343", edge: "#593b2a" };
  const backing = { top: "#ae784b", left: "#64432f", right: "#6e4b32", edge: "#54392b" };
  const cap = { top: "#d8a56b", left: "#9b683e", right: "#b67e4c", edge: "#68462e" };

  box(x + w * .05, y + d * .025, 0, w * .92, d * .95, .88,
    { top: "#886147", left: "#52392d", right: "#694733", edge: "#422e25" });

  // Draw each shelf from the backing towards the front before closing its frame.
  box(x, y, .79, w * .12, d * divider, 17.60, backing);
  box(x, y, .79, w, d * .048, 17.60, wood);
  function shelfBoard(z) {
    box(x, y, z, w, d * divider, .43, wood);
    line([front(.047, z + .35), front(divider, z + .35)], "#c08c57", 1.15);
  }

  shelfBoard(.81);
  box(x + w * .37, y + d * .101, 1.24, w * .49, d * .206, 2.45,
    { top: "#c29762", left: "#826042", right: "#ae8052", edge: "#634831" });
  box(x + w * .38, y + d * .095, 3.64, w * .49, d * .215, .28,
    { top: "#cca372", left: "#936f4c", right: "#ba8d5d", edge: "#704e36" });
  const label = (u, z) => [x + w * .86, y + d * u, z];
  poly([label(.161, 2.26), label(.234, 2.26), label(.234, 2.83), label(.161, 2.83)], "#ddc6a0");
  line([label(.175, 2.56), label(.220, 2.56)], "#a38565");

  shelfBoard(6.56);
  const microwave = { x: x + w * .27, y: y + d * .080, w: w * .675, d: d * .333 };
  const appliance = faces(painter, microwave);
  box(microwave.x, microwave.y, 6.99, microwave.w, microwave.d, 3.63,
    { top: "#8b8e88", left: "#515453", right: "#686b68", edge: "#343534" });
  appliance.frontSlab(.045, 7.28, .955, 10.36, "#969690");
  appliance.frontSlab(.096, 7.55, .741, 10.10, "#333a3a", "#242829");
  appliance.frontSlab(.153, 7.83, .674, 9.79, "#454c4c");
  line([appliance.front(.172, 9.61), appliance.front(.172, 7.99), appliance.front(.64, 7.99)], "#747a73");
  line([appliance.front(.34, 8.04), appliance.front(.55, 9.62)], "#57605d", 1.1);
  appliance.frontSlab(.689, 7.91, .738, 9.68, "#b7b8ad");
  appliance.frontSlab(.780, 7.55, .923, 10.10, "#484b49");
  appliance.frontSlab(.797, 9.49, .908, 9.91, "#202c29");
  line([appliance.front(.814, 9.67), appliance.front(.881, 9.67)], "#9bb887", 1.2);
  appliance.frontSlab(.816, 8.43, .892, 8.93, "#a3a39b");
  appliance.frontSlab(.818, 7.91, .890, 8.16, "#777d76");
  for (const z of [8.52, 8.77, 9.02]) {
    line([appliance.side(.28, z), appliance.side(.68, z)], "#363c3c");
  }

  shelfBoard(12.28);
  drawTeaKettle(painter, rect);
  for (const [u, top, body, shade] of [
    [.143, "#e5d7bd", "#d4c2a2", "#9e8a73"],
    [.302, "#a4b9ad", "#72958e", "#496f6c"],
  ]) {
    const mug = (dx, dy, z) => [x + w * .71 + dx, y + d * u + dy, z];
    const rim = [mug(-.28, -.17, 14.19), mug(-.19, -.32, 14.19), mug(.16, -.32, 14.19),
      mug(.31, -.09, 14.19), mug(.22, .20, 14.19), mug(-.13, .20, 14.19)];
    line([mug(.19, .16, 13.95), mug(.27, .39, 13.91), mug(.27, .38, 13.45),
      mug(.16, .15, 13.36)], body, 1.45);
    poly([rim[3], rim[4], rim[5], mug(-.08, .16, 12.72), mug(.17, .16, 12.72),
      mug(.26, -.08, 12.72)], body, shade);
    poly(rim, top, shade);
    poly([mug(-.20, -.13, 14.19), mug(-.09, -.24, 14.19), mug(.13, -.24, 14.19),
      mug(.22, -.09, 14.19), mug(.09, .09, 14.19), mug(-.10, .09, 14.19)], shade);
  }
  box(x, y, 17.85, w, d * divider, .54, cap);
  line([front(.030, 18.26), front(divider, 18.26)], "#e0ad73", 1.3);

  const closedY = y + d * divider;
  box(x, closedY, .79, w, d * (1 - divider), 22.56, wood);
  sideSlab(.075, 1.45, .914, 22.79, "#946238", "#7b502f");
  line([side(.12, 1.68), side(.12, 22.57), side(.876, 22.57)], "#b48150", 1.25);
  for (const [u, low, high, shade] of [
    [.24, 3.44, 13.64, "#a57246"], [.32, 8.62, 18.71, "#865633"],
    [.53, 5.55, 22.11, "#a46d41"], [.71, 2.70, 19.51, "#8a5934"],
    [.81, 7.13, 18.62, "#a47143"],
  ]) {
    line([side(u, low), side(u + .021, (low + high) / 2), side(u, high)], shade);
  }

  frontSlab(.493, 1.33, .970, 23.20, "#62412a");
  for (const [a, b, tone, inner] of [
    [.502, .726, "#bc844d", "#ae7441"], [.736, .961, "#c28a51", "#b37a46"],
  ]) {
    frontSlab(a, 1.47, b, 23.04, tone);
    frontSlab(a + .029, 2.70, b - .029, 21.75, "#8d5b35");
    frontSlab(a + .040, 2.97, b - .040, 21.51, inner);
    line([front(a + .014, 1.76), front(a + .014, 22.84), front(b - .014, 22.84)], "#db9f60", 1.25);
    line([front(a + .038, 2.90), front(b - .036, 2.90), front(b - .036, 21.50)], "#c48b51");
    for (const [u, low, high, shade] of [
      [.061, 3.20, 12.35, "#bd8349"], [.085, 8.82, 20.95, "#9a623b"],
      [.121, 3.54, 17.72, "#bc8350"], [.155, 6.55, 21.23, "#a76d40"],
    ]) {
      line([front(a + u, low), front(a + u + .009, (low + high) / 2), front(a + u, high)], shade);
    }
  }
  for (const u of [.683, .751]) {
    frontSlab(u, 8.06, u + .030, 14.15, "#5c4337");
    frontSlab(u + .004, 8.22, u + .023, 13.97, "#b9ae98");
    line([front(u + .007, 8.45), front(u + .007, 13.77)], "#f0d7b2", 1.1);
  }
  box(x, closedY, 23.32, w, d * (1 - divider), .68, cap);
  line([side(.027, 23.84), side(.975, 23.84), front(divider, 23.84)], "#e2af76", 1.3);
}

const shelfColors = { top: "#886045", left: "#553b32", right: "#6e4a36", edge: "#422f29" };
const books = [
  [["#8f5e4d", "#b4876c", 1.98], ["#737953", "#a4a675", 2.32], ["#5e7779", "#8ba6a2", 2.52], ["#916752", "#be9672", 1.61]],
  [["#796455", "#a69076", 2.19], ["#556a6b", "#99a39b", 2.27], ["#985d4d", "#c28768", 2.09], ["#8b7b51", "#c1a473", 2.46]],
  [["#947958", "#c6aa79", 2.22], ["#7d625e", "#ac8980", 1.79], ["#627858", "#93a582", 2.38], ["#ac7755", "#dbaf7e", 2.12]],
];

export function drawBookshelf(painter, rect) {
  const { x, y, w, d } = rect;
  const { box, line } = painter;
  const { front, side, frontSlab } = faces(painter, rect);
  const levels = [.65, 4.08, 7.51];
  box(x, y, .48, w * .26, d, 10.73,
    { top: "#73553e", left: "#4e352c", right: "#42312c", edge: "#3e2d28" });
  box(x, y, 0, w, d * .10, 11.20, shelfColors);
  levels.forEach((base, row) => {
    box(x, y, base, w, d, .34, shelfColors);
    const left = row === 1 ? .17 : .125;
    books[row].forEach(([color, light, height], index) => {
      const u = left + index * .164 + (index === 3 ? .025 : 0);
      const back = row === 1 && index === 3 ? .39 : .29;
      const fore = index % 2 === 0 ? .85 : .90;
      const depth = index === 1 ? .143 : .126;
      box(x + w * back, y + d * u, base + .34, w * (fore - back), d * depth, height,
        { top: light, left: "#b1a087", right: color, edge: "#50382c" });
      for (const band of [.41, height - .47]) {
        line([[x + w * fore, y + d * (u + .021), base + .34 + band],
          [x + w * fore, y + d * (u + depth - .018), base + .34 + band]], light, 1.25);
      }
    });
    frontSlab(.10, base + .14, .91, base + .30, "#a57652");
  });
  box(x, y + d * .90, 0, w, d * .10, 11.20, shelfColors);
  box(x, y, 11.17, w, d, .54, shelfColors);
  line([side(.035, 11.58), side(.97, 11.58), front(.022, 11.58)], "#ad7a53", 1.35);
  for (const [u, low, high] of [[.22, 1.30, 8.90], [.38, 2.33, 6.05], [.76, 3.02, 10.60]]) {
    line([side(u, low), side(u + .016, high)], "#684737", 1.07);
  }
}

export function drawPlant({ line, poly }, { x, y, w, d }) {
  const anchor = (u, v, z) => [x + w * u, y + d * v, z];
  const rim = (radius, z) => [
    [.38, 0], [.62, 0], [1, .38], [1, .62], [.62, 1], [.38, 1], [0, .62], [0, .38],
  ].map(([u, v]) => anchor(.50 + radius * (u - .50), .50 + radius * (v - .50), z));

  const foot = rim(.54, .12);
  const neck = rim(.83, 2.01);
  const lip = rim(.86, 2.52);
  const terracotta = ["#9a654c", "#a5684c", "#c07954", "#bc7753", "#9d5e47", "#88513f", "#704439", "#8d5c45"];
  for (let i = 0; i < lip.length; i++) {
    const next = (i + 1) % lip.length;
    poly([foot[i], foot[next], neck[next], neck[i]], terracotta[i], "#82523f");
    poly([neck[i], neck[next], lip[next], lip[i]], terracotta[(i + 1) % lip.length], "#88573f");
  }
  poly(lip, "#ce956a", "#925d46");
  poly(rim(.65, 2.53), "#4f4232");
  line([anchor(.56, .71, 2.54), anchor(.76, .58, 2.54)], "#79634b");

  for (const [u, v, height, bend, fill, shade, vein] of [
    [.23, .19, 7.36, -.04, "#58724d", "#3f573b", "#839461"],
    [.72, .12, 8.25, .02, "#5d794d", "#426040", "#8b9b64"],
    [.12, .65, 5.30, -.03, "#6e835a", "#4d6549", "#a0a876"],
    [.86, .32, 6.40, .05, "#7a8a5a", "#516949", "#a1a970"],
    [.27, .88, 7.15, -.04, "#607b4e", "#465f43", "#8c9d6c"],
    [.92, .60, 4.60, .04, "#728459", "#4b6646", "#9da575"],
    [.61, .83, 6.12, .04, "#82915e", "#506a46", "#a1a86d"],
    [.79, .87, 4.22, .02, "#59744d", "#3c593f", "#889661"],
  ]) {
    const root = anchor(.50, .51, 2.52);
    const base = anchor((.50 + u) / 2, (.51 + v) / 2, height * .74);
    const tip = anchor(u, v, height);
    const spine = anchor(u * .81 + .095, v * .81 + .095, height * .88);
    const shoulders = [
      anchor(u * .74 + .13 + bend, v * .81 + .095 - .105, height * .90),
      anchor(u * .91 + .045, v * .94 + .030 - .065, height * .985),
      anchor(u * .89 + .055 - .055, v * .93 + .035 + .039, height * .90),
      anchor(u * .71 + .145 - .036, v * .75 + .125 + .089, height * .80),
    ];
    line([root, anchor(.48 + bend, .50, 3.45), base], shade, 1.7);
    poly([base, shoulders[0], shoulders[1], tip, shoulders[2], shoulders[3]], fill, shade);
    poly([base, spine, tip, shoulders[2], shoulders[3]], shade);
    line([base, spine], vein, 1);
  }
}
