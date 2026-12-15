import { dining, diningChairs, project, props } from "./room.js?v=5";

const fridge = props.fridge;
const bottle = { x: fridge.x + fridge.w * .70, y: fridge.y + fridge.d * .25, z: 14.65 };
const chair = diningChairs[3];
const seatX = chair.x + chair.w / 2;
const seatY = chair.y + chair.d / 2;
const plate = { x: seatX, y: dining.y + dining.d * .70, z: 7.1 };

const waterMarker = project(bottle.x + .45, bottle.y, bottle.z + 1.65);
export const dayWater = {
  label: "Выпить воды",
  marker: waterMarker,
  shape: [
    { x: waterMarker.x - 20, y: waterMarker.y - 22 },
    { x: waterMarker.x + 23, y: waterMarker.y - 22 },
    { x: waterMarker.x + 28, y: waterMarker.y + 22 },
    { x: waterMarker.x - 20, y: waterMarker.y + 22 },
  ],
  approach: project(fridge.x + fridge.w + 1.9, bottle.y),
  facing: -1,
  back: false,
};

export const dayFood = {
  label: "Поесть за столом",
  marker: project(plate.x + .95, plate.y, plate.z),
  shape: [
    project(dining.x, dining.y, plate.z),
    project(dining.x + dining.w, dining.y, plate.z),
    project(dining.x + dining.w, dining.y + dining.d, plate.z),
    project(dining.x, dining.y + dining.d, plate.z),
  ],
  approach: project(seatX - 2.35, seatY),
  seat: project(seatX, seatY),
  facing: 1,
  back: true,
};

export function drawDayBottle({ box, line }) {
  const { x, y, z } = bottle;
  box(x - .32, y - .27, z, .64, .54, 2.5,
    { top: "#91c3dc", left: "#3e7698", right: "#5c9ab4", edge: "#26465e" });
  box(x - .24, y - .20, z + 2.48, .48, .40, .43,
    { top: "#9bccdc", left: "#5789a7", right: "#6aaac3", edge: "#325e76" });
  box(x - .15, y - .13, z + 2.91, .30, .26, .38,
    { top: "#b0d7e3", left: "#4e6d9a", right: "#699cc7", edge: "#294963" });
  line([[x + .33, y - .20, z + 1.45], [x + .33, y + .20, z + 1.45]], "#c2e0eb", 4);
  line([[x + .33, y - .16, z + .30], [x + .33, y - .16, z + 1.10]], "#9dc8db", 1.8);
}

export function drawDayPlate({ poly, box }) {
  const { x, y, z } = plate;
  const rim = (radius) => Array.from({ length: 8 }, (_, index) => {
    const angle = index * Math.PI / 4;
    return [x + radius * Math.cos(angle), y + radius * Math.sin(angle), z];
  });
  poly(rim(.98), "#eee2cb", "#765c54");
  poly(rim(.71), "#c8d0bb", "#b6b398");
  box(x - .43, y - .37, z, .83, .67, .21,
    { top: "#d79a5b", left: "#9e653c", right: "#b57744", edge: "#875038" });
  box(x - .39, y - .33, z + .22, .76, .60, .12,
    { top: "#aaba73", left: "#6b864f", right: "#859d5c", edge: "#6b8249" });
  box(x - .36, y - .33, z + .35, .72, .57, .19,
    { top: "#efd19a", left: "#b47e4b", right: "#c69a68", edge: "#9c6443" });
}

function pixelAt(context, color, x, y, width, height) {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), width, height);
}

export function paintDayWater(context, point, age, facing) {
  const x = point.x + facing * 32;
  const y = point.y - 70;
  context.save();
  context.translate(Math.round(x), Math.round(y));
  context.scale(facing, 1);
  context.rotate(-.23 - .21 * Math.sin(Math.PI * Math.min(1, age / 1400)));
  pixelAt(context, "#29465e", -5, -12, 12, 20);
  pixelAt(context, "#619bb9", -4, -11, 10, 17);
  pixelAt(context, "#b7dbe3", -3, -6, 8, 4);
  pixelAt(context, "#afd1e4", -1, -17, 5, 6);
  pixelAt(context, "#597ea7", -1, -17, 5, 2);
  context.restore();
}

export function paintDayMeal(context, point, age, facing) {
  if (age < 320 || age > 1710) return;
  const x = point.x + facing * 33;
  const y = point.y - 65;
  const bite = 2 * Math.floor((age - 320) / 420);
  pixelAt(context, "#794f37", x - 5, y - 3, 12 - bite, 8);
  pixelAt(context, "#f0ce91", x - 5, y - 4, 12 - bite, 3);
  pixelAt(context, "#a8b470", x - 4, y, 10 - bite, 2);
}

export function paintDayToilet(context, point, age, facing) {
  if (age < 220 || age > 1510) return;
  context.save();
  context.globalAlpha *= .64;
  for (let index = 0; index < 3; index += 1) {
    const phase = ((age - 220 + index * 75) % 310) / 310;
    const x = point.x + facing * (17 + phase * 14);
    const y = point.y - 19 + phase * 16;
    pixelAt(context, "#e4cb83", x, y, 2, phase > .8 ? 2 : 4);
  }
  context.restore();
}
