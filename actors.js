export const actors = {
  roman: {
    name: "Роман",
    shirt: "#b65f46",
    light: "#ed9870",
    dark: "#713d36",
    hair: "#332321",
    pants: "#343d56",
    skin: "#e9ab80",
    shade: "#b8725d",
  },
  oleg: {
    name: "Олег",
    shirt: "#437f6e",
    light: "#83ba9b",
    dark: "#2b554f",
    hair: "#79513b",
    pants: "#3d4851",
    skin: "#f0bf90",
    shade: "#b78061",
  },
  yarik: {
    name: "Ярик",
    shirt: "#586c9a",
    light: "#99acd7",
    dark: "#3d496f",
    hair: "#6d4730",
    pants: "#34384c",
    skin: "#edbd91",
    shade: "#b47d65",
    glasses: true,
  },
  andrey: {
    name: "Андрей",
    shirt: "#87628a",
    light: "#c399bd",
    dark: "#57415f",
    hair: "#3b2b30",
    pants: "#39394d",
    skin: "#dfad83",
    shade: "#a66f59",
    beard: true,
  },
  artem: {
    name: "Артём",
    shirt: "#a88739",
    light: "#e4be63",
    dark: "#6e5630",
    hair: "#4d352b",
    pants: "#374853",
    skin: "#e8b58c",
    shade: "#ae745d",
  },
  yura: {
    name: "Юра",
    shirt: "#397f97",
    light: "#83c1cc",
    dark: "#254f64",
    hair: "#a65736",
    hairLight: "#d1854e",
    pants: "#343e59",
    skin: "#edbd9c",
    shade: "#ad785e",
    jacket: true,
  },
  pasha: {
    name: "Паша",
    shirt: "#3d6599",
    light: "#83add6",
    dark: "#2b466e",
    hair: "#433027",
    pants: "#444758",
    skin: "#eac099",
    shade: "#b88167",
  },
  sasha: {
    name: "Саша",
    shirt: "#9b513e",
    light: "#d99267",
    dark: "#693a35",
    hair: "#483c2d",
    pants: "#494d43",
    skin: "#e2af88",
    shade: "#ab765f",
  },
  klara: {
    name: "Клара",
    shirt: "#796487",
    light: "#aa8eb3",
    dark: "#52445f",
    hair: "#a099a0",
    hairBun: "#e2dbd4",
    pants: "#3e414d",
    skin: "#e5b694",
    shade: "#ad796b",
    apron: "#e1cda8",
  },
};

const ink = "#211e26";
export const actorScale = 2.72;

export function drawActor(context, actor, x, y, {
  scale = actorScale,
  facing = 1,
  stride = 0,
  arm = "rest",
  rotation = 0,
  back = false,
  seated = false,
  typing = 0,
} = {}) {
  context.save();
  context.translate(Math.round(x), Math.round(y));
  context.rotate(rotation);
  context.scale(scale * facing, scale);
  const pixel = (color, left, top, width, height) => {
    context.fillStyle = color;
    context.fillRect(left, top, width, height);
  };
  const head = seated ? 3 : -Math.abs(stride);
  const shoulder = -23 + head;
  const typingOffset = typing === 1 ? 1 : 0;

  if (seated) {
    // The cushion is 33 screen pixels above the chair's floor anchor.
    const seat = -12;
    const knee = seat + (back ? 0 : 2);
    const floor = back ? -2 : 0;
    for (const [hip, depth] of [[-4, -2], [1, 0]]) {
      pixel(ink, hip, seat - 2 + depth, 10, knee - seat + 5);
      pixel(ink, hip + 5, knee + depth, 5, floor - knee);
      pixel(actor.pants, hip + 1, seat - 1 + depth, 8, knee - seat + 3);
      pixel(actor.pants, hip + 6, knee + 1 + depth, 3, floor - knee - 3);
      pixel(ink, hip + 5, floor - 3 + depth, 7, 3);
      pixel("#776958", hip + 6, floor - 2 + depth, 5, 1);
    }
  } else {
    for (const [leg, lift] of [[-5, Math.max(0, stride)], [1, Math.max(0, -stride)]]) {
      pixel(ink, leg - 1, -12, 6, 12 - lift);
      pixel(actor.pants, leg, -12, 4, 9 - lift);
      pixel(ink, leg, -3 - lift, 7, 3);
      pixel("#776958", leg + 1, -2 - lift, 5, 1);
    }
  }

  if (seated) {
    pixel(ink, 3, -20, 12, 5);
    pixel(actor.dark, 4, -19, 7, 3);
    pixel(actor.shade, 11 + typingOffset, -19, 3, 3);
  }
  pixel(ink, -9, shoulder, 17, seated ? 7 : 13);
  pixel(actor.dark, -7, shoulder + 1, 14, seated ? 5 : 11);
  pixel(actor.shirt, -5, shoulder + 1, 11, seated ? 4 : 9);
  pixel(actor.light, -4, shoulder + 2, 8, 2);
  if (actor.jacket) {
    pixel(actor.shirt, -4, shoulder + 2, 8, 2);
    if (!back) {
      pixel(actor.dark, 0, shoulder + 2, 2, seated ? 3 : 8);
      pixel(actor.light, -2, shoulder + 2, 2, 2);
      pixel(actor.light, 2, shoulder + 2, 2, 2);
    }
  }
  if (!seated) {
    pixel(actor.dark, -5, shoulder + 9, 11, 3);
    pixel(ink, -10, shoulder + 2, 4, 8);
    pixel(actor.shirt, -9, shoulder + 2, 3, 5);
    pixel(actor.skin, -9, shoulder + 7, 2, 2);
    if (actor.apron) {
      if (back) {
        pixel(actor.apron, -3, shoulder + 3, 1, 4);
        pixel(actor.apron, 3, shoulder + 3, 1, 4);
        pixel(actor.apron, -6, shoulder + 7, 12, 1);
        pixel(actor.apron, -2, shoulder + 8, 5, 1);
        pixel(actor.apron, -2, shoulder + 9, 1, 2);
        pixel(actor.apron, 2, shoulder + 9, 1, 3);
      } else {
        pixel(actor.apron, -3, shoulder + 3, 2, 4);
        pixel(actor.apron, 3, shoulder + 3, 2, 4);
        pixel(actor.apron, -3, shoulder + 5, 8, 3);
        pixel(actor.apron, -5, shoulder + 8, 11, 4);
        pixel(actor.dark, 1, shoulder + 9, 3, 1);
      }
    }
  }

  pixel(ink, -5, -36 + head, 10, 15);
  pixel(ink, -7, -33 + head, 15, 10);
  pixel(actor.hair, -5, -35 + head, 10, 6);
  pixel(actor.hair, -6, -33 + head, 2, 8);
  if (actor.hairBun) {
    pixel(ink, -8, -37 + head, 6, 6);
    pixel(actor.hair, -7, -36 + head, 5, 4);
    pixel(actor.hairBun, -7, -36 + head, 3, 2);
    pixel(actor.hairBun, -2, -35 + head, 6, 1);
  } else if (actor.hairLight) {
    pixel(ink, -6, -37 + head, 7, 3);
    pixel(actor.hair, -5, -36 + head, 6, 3);
    pixel(actor.hairLight, -5, -35 + head, 4, 1);
    pixel(actor.hairLight, 1, -34 + head, 3, 1);
  }
  if (back) {
    pixel(actor.hair, -5, -31 + head, 11, 6);
    pixel(actor.shade, -4, -25 + head, 8, 2);
    if (actor.hairBun) {
      pixel(actor.hairBun, -5, -33 + head, 2, 4);
      pixel(actor.hairBun, -3, -29 + head, 3, 1);
    }
  } else {
    pixel(actor.shade, -3, -30 + head, 10, 7);
    pixel(actor.skin, -2, -30 + head, 9, 5);
    pixel(actor.hair, -3, -32 + head, 9, 2);
    pixel(ink, 3, -28 + head, 2, 2);
    pixel(actor.shade, 5, -25 + head, 2, 1);
    if (actor.hairBun) {
      pixel(actor.hairBun, -3, -32 + head, 8, 1);
      pixel(actor.hair, -3, -31 + head, 2, 4);
      pixel(actor.shade, 5, -27 + head, 1, 1);
    }
    if (actor.glasses) {
      pixel(ink, 0, -29 + head, 7, 1);
      pixel(ink, 2, -28 + head, 1, 2);
      pixel(ink, 6, -28 + head, 1, 2);
      pixel(actor.light, 3, -28 + head, 3, 1);
    }
    if (actor.beard) {
      pixel(actor.hair, -3, -27 + head, 2, 3);
      pixel(actor.hair, -2, -25 + head, 7, 2);
    }
  }
  pixel(actor.skin, -2, -23 + head, 6, 2);

  if (arm === "up") {
    pixel(ink, 5, -26, 7, 9);
    pixel(actor.light, 6, -24, 4, 6);
    pixel(actor.skin, 8, -27, 4, 3);
  } else if (arm === "hit") {
    pixel(ink, 5, -22, 12, 5);
    pixel(actor.light, 5, -21, 7, 3);
    pixel(actor.skin, 12, -21, 4, 3);
  } else if (arm === "reach") {
    pixel(ink, 5, -24 + head, 7, 6);
    pixel(ink, 10, -28 + head, 7, 7);
    pixel(ink, 15, -31 + head, 6, 6);
    pixel(actor.shirt, 6, -23 + head, 5, 4);
    pixel(actor.light, 11, -27 + head, 5, 5);
    pixel(actor.skin, 16, -30 + head, 4, 4);
    pixel(actor.skin, 19, -31 + head, 2, 2);
  } else if (arm === "sip") {
    pixel(ink, 6, -23 + head, 6, 8);
    pixel(ink, 9, -27 + head, 5, 7);
    pixel(actor.shirt, 7, -22 + head, 4, 5);
    pixel(actor.light, 9, -24 + head, 4, 4);
    pixel(actor.skin, 10, -26 + head, 3, 3);
  } else if (arm === "smoke" || arm === "desk-puff") {
    pixel(ink, 6, -23 + head, 6, 7);
    pixel(ink, 9, -28 + head, 5, 8);
    pixel(actor.shirt, 7, -22 + head, 4, 5);
    pixel(actor.light, 10, -25 + head, 3, 4);
    pixel(actor.skin, 9, -27 + head, 4, 3);
    if (arm === "desk-puff") {
      pixel("#ddc9aa", 7, -28 + head, 3, 1);
      pixel(ink, 10, -29 + head, 7, 3);
      pixel("#d1d9d6", 11, -28 + head, 5, 1);
      pixel("#7fcdbe", 16, -28 + head, 1, 1);
    } else {
      pixel("#eadcc8", 7, -28 + head, 6, 1);
      pixel("#f18a5c", 13, -28 + head, 1, 1);
    }
  } else if (seated) {
    pixel(ink, 5, -20, 6, 7);
    pixel(ink, 9, -18, 8, 5);
    pixel(actor.shirt, 6, -19, 4, 5);
    pixel(actor.light, 10, -17, 3, 3);
    pixel(actor.skin, 13, -17 + typingOffset, 3, 3 - typingOffset);
  } else {
    pixel(ink, 6, -21 + head, 5, 10);
    pixel(actor.shirt, 7, -20 + head, 3, 6);
    pixel(actor.skin, 7, -14 + head, 3, 2);
  }
  context.restore();
}
