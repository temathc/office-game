import { desks, project } from "./room.js?v=6";

const desk = desks.find(({ id }) => id === "outer-row-middle");
export const officeSpeaker = {
  x: desk.x + desk.w - 1.42,
  y: desk.y + .32,
  w: 1.17,
  d: 1.37,
  z: 7.24,
  h: 2.85,
};
const { x, y, w, d, z, h } = officeSpeaker;
const top = project(x + w / 2, y + d / 2, z + h);
const marker = { x: top.x + 37, y: top.y - 28 };
const light = project(x + w, y + d * .24, z + h - .38);
export const speakerTarget = {
  marker,
  approach: project(desk.x + desk.w + 1.7, desk.y - .9),
  shape: [
    { x: top.x - 18, y: top.y - 10 }, { x: marker.x - 15, y: marker.y - 15 },
    { x: marker.x + 15, y: marker.y - 15 }, { x: marker.x + 15, y: marker.y + 15 },
    { x: top.x + 18, y: top.y + 32 }, { x: top.x - 18, y: top.y + 32 },
  ],
};

export function drawOfficeSpeaker({ box, poly }) {
  box(x, y, z, w, d, h, {
    top: "#49505a", left: "#343840", right: "#262a31", edge: "#1d1b25",
  });
  const face = (depth, height) => [x + w, y + depth, z + height];
  const driver = (center, radius) => Array.from({ length: 8 }, (_, index) => {
    const angle = index * Math.PI / 4;
    return face(d / 2 + Math.cos(angle) * radius, center + Math.sin(angle) * radius * 1.4);
  });
  for (const [center, radius] of [[.91, .49], [1.97, .35]]) {
    poly(driver(center, radius), "#555d67", "#161721");
    poly(driver(center, radius * .63), "#262b33");
  }
}

export function paintSpeakerLight(context) {
  context.fillStyle = "#88ecc3";
  context.fillRect(Math.round(light.x) - 1, Math.round(light.y) - 1, 3, 3);
}
