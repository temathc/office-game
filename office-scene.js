import { booth, deskBin, desks, dining, diningChairs, project, props, room, sofa, workstationChairs } from "./room.js?v=6";
import { drawChair, drawDesk } from "./workstations.js";
import { drawBookshelf, drawCabinet, drawFridge, drawPlant, drawTeaKettle } from "./office-props.js?v=7";
import { drawDayBottle, drawDayPlate } from "./office-day-art.js";
import { drawDeskBin } from "./desk-smoking.js?v=2";
import { drawOfficeSpeaker, officeSpeaker } from "./office-speaker.js?v=2";

const pixel = 2;

function grainTile() {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 72;
  const context = tile.getContext("2d");
  const shades = ["#452e2c13", "#513c3018", "#efdca418", "#fff1cc14"];
  let state = 1529;
  for (let i = 0; i < 550; i++) {
    state = Math.imul(1664525, state) + 1013904223 | 0;
    const x = ((state >>> 8) % 36) * 2;
    const y = ((state >>> 16) % 36) * 2;
    context.fillStyle = shades[(state >>> 24) % shades.length];
    context.fillRect(x, y, (i % 7 === 0 ? 2 : 1) * pixel, pixel);
  }
  return tile;
}

function makePainter(context, grain) {
  const texture = context.createPattern(grain, "repeat");
  function trace(points) {
    points.forEach(([x, y, z], i) => {
      const point = project(x, y, z);
      if (i === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    });
  }

  function poly(points, color, edge) {
    context.beginPath();
    trace(points);
    context.closePath();
    context.fillStyle = color;
    context.fill();
    if (color.length === 7 && points.length >= 4) {
      const positions = points.map(([x, y, z]) => project(x, y, z));
      const xs = positions.map(({ x }) => x);
      const ys = positions.map(({ y }) => y);
      const area = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
      if (area > 980) {
        context.fillStyle = texture;
        context.fill();
      }
    }
    if (edge) {
      context.strokeStyle = edge;
      context.lineWidth = 1.15;
      context.stroke();
    }
  }

  function line(points, color, width = 1) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    trace(points);
    context.stroke();
  }

  function box(x, y, z, w, d, h, { top, left, right, edge }) {
    const roof = z + h;
    poly([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,roof],[x,y+d,roof]], left, edge);
    poly([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,roof],[x+w,y,roof]], right, edge);
    poly([[x,y,roof],[x+w,y,roof],[x+w,y+d,roof],[x,y+d,roof]], top, edge);
  }

  return { context, project, poly, line, box };
}

const tileColors = ["#a59991", "#a99c91", "#a29590", "#ad9d91", "#9d928c", "#a99a92"];
const wallHeight = 38;
const { width, depth, door } = room;

function paintFloor(painter) {
  const { poly, line, context } = painter;
  const { x, y } = project(width / 2, depth / 2);
  const shadow = context.createRadialGradient(x, y + 100, 30, x, y + 100, 640);
  shadow.addColorStop(0, "#05070e");
  shadow.addColorStop(1, "#10151b");
  context.fillStyle = shadow;
  context.fillRect(0, 0, context.canvas.width * pixel, context.canvas.height * pixel);
  poly([[0,depth,0],[width,depth,0],[width,depth,-1.7],[0,depth,-1.7]], "#514048", "#29272b");
  poly([[width,0,0],[width,depth,0],[width,depth,-1.7],[width,0,-1.7]], "#655352", "#29272b");

  const tileSize = 3.8;
  for (let row = 0; row * tileSize < depth; row++) {
    for (let column = 0; column * tileSize < width; column++) {
      const x = column * tileSize;
      const y = row * tileSize;
      const right = Math.min(x + tileSize, width);
      const bottom = Math.min(y + tileSize, depth);
      const tone = (column * 13 + row * 17 + column * row) % tileColors.length;
      poly([[x,y,0],[right,y,0],[right,bottom,0],[x,bottom,0]], tileColors[tone], "#7b716b");
      line([[x+.08,y+.09,0],[right-.12,y+.09,0],[right-.12,bottom-.08,0]], "#efcf9d45", 2);
    }
  }

  for (const [start, end] of [[14, 28.5], [38, 61]]) {
    poly([[start,0,0],[end,0,0],[end+2.4,22,0],[start+2.4,22,0]], "#ffc57840");
    for (let v = 2.1; v <= 22; v += 4.2) {
      poly([[start+v*.11,v,0],[end+v*.11,v,0],[end+(v+.63)*.11,v+.63,0],[start+(v+.63)*.11,v+.63,0]], "#fff0af70");
    }
    line([[(start+end)/2,0,0],[(start+end)/2+2.5,22,0]], "#9d785746", 5);
  }

  line([[0,depth,0],[width,depth,0],[width,0,0]], "#bc9c85", 2);
  line([[0,depth,1.3],[width,depth,1.3],[width,0,1.3]], "#715a50", 2.5);
}

function paintWalls({ poly, line }) {
  function coordinates(side, start, end, lower, upper) {
    return side === "left"
      ? [[0,start,lower],[0,end,lower],[0,end,upper],[0,start,upper]]
      : [[start,0,lower],[end,0,lower],[end,0,upper],[start,0,upper]];
  }

  function panel(side, start, end, lower, upper, color, edge) {
    poly(coordinates(side, start, end, lower, upper), color, edge);
  }

  panel("left", 0, door.from, 0, wallHeight, "#c59b7d");
  panel("left", door.to, depth, 0, wallHeight, "#c59b7d");
  panel("left", door.from, door.to, 24.5, wallHeight, "#c59b7d");
  panel("right", 0, width, 0, wallHeight, "#d5a77c");
  panel("left", door.from, door.to, .12, 24.5, "#383039");
  panel("left", door.from + .28, door.to - .25, 0, 24, "#2c2831");
  panel("left", door.from - .19, door.from + .14, 0, 24.85, "#5e4639");
  panel("left", door.to - .14, door.to + .23, 0, 24.85, "#e1c2a2");
  panel("left", door.from - .19, door.to + .23, 24, 25, "#f1d2af");

  for (const [side, from, to] of [["left",0,door.from],["left",door.to,depth],["right",0,width]]) {
    panel(side, from, to, 0, 1.35, "#8c6956");
    panel(side, from, to, 1.10, 1.37, "#a17c62");
    panel(side, from, to, wallHeight-1.0, wallHeight, "#ebc09b");
    panel(side, from, to, wallHeight-1.55, wallHeight-1.0, "#a7795b");
    for (let index = 1; index < Math.floor((to - from) * 2); index++) {
      const value = from + index * .5;
      const z = 2.4 + (index * 7.3) % 33.5;
      panel(side, value, value + .10, z, z + .34, "#66473f1b");
    }
  }

  function window(side, start, end, bottom, top) {
    panel(side, start-.2, end+.2, bottom-.3, top+.3, "#946c52");
    panel(side, start, end, bottom, top, "#f4dcc0");
    panel(side, start+.31, end-.31, bottom+.65, top-.48, "#aac6cb");
    panel(side, start+.32, end-.32, bottom+.66, bottom+3.1, "#adb477");
    for (let strip = start + .85; strip < end - 1; strip += .53) {
      const raise = (Math.floor(strip * 4.3) % 8) * .62;
      const shade = ["#d0ca88", "#c5c986", "#9ca866", "#e0d098"][Math.floor(strip*13) % 4];
      panel(side, strip, strip+.65, bottom+1.4, bottom+2.6+raise, shade);
    }
    for (let z = (top+bottom)/2; z < top-.57; z += .58) {
      panel(side, start+.33, end-.33, z, z+.15, "#efe1b7");
    }
    for (const vertical of [start + .32, (start+end)/2, end - .33]) {
      panel(side, vertical-.12, vertical+.12, bottom, top, "#fff0cc");
    }
    panel(side, start-.33, end+.34, bottom-.35, bottom+.24, "#ead0ab");
  }

  window("right", 14, 29, 13, 30);
  window("right", 38, 63, 13, 31);
  window("left", 2.8, 12.5, 14, 29);
  window("left", 55.5, 60.3, 14, 31);

  for (const [start, end] of [[14.8, 28.4], [39.2, 61.6]]) {
    panel("right", start-.15, end+.17, 1.15, 10.1, "#ad886c");
    panel("right", start, end, 2.1, 10.3, "#cbb29d", "#886d5f");
    for (let slot = start + .24; slot < end-.2; slot += .53) {
      panel("right", slot, slot+.16, 2.57, 9.84, "#908070");
    }
    panel("right", start-.13, end+.14, 9.98, 10.48, "#e1c4a6");
  }

  panel("left", 34.0, 41.5, 25.55, 30.5, "#ede1c5", "#755b50");
  panel("left", 34.21, 41.29, 25.8, 27.1, "#c9bea9");
  for (let z = 26; z <= 27.1; z += .31) {
    panel("left", 34.52, 40.64, z, z+.12, "#776856");
  }
  panel("left", 39.9, 40.7, 28.45, 28.58, "#868f6d");

  for (const [side, from, to, lower, upper] of [["left",45.1,47.7,17,26],["right",31.6,35.6,16.3,26]]) {
    panel(side, from-.08, to+.08, lower-.18, upper+.2, "#6d5144");
    panel(side, from, to, lower, upper, "#ddd6b8");
    panel(side, from+.13, to-.13, lower+.4, upper-.45, "#4e7291");
    const point = (at,z) => side === "left" ? [0,at,z] : [at,0,z];
    for (let i=0;i<4;i++) {
      const at = from + (to-from)*(.22+i*.17);
      line([point(at,lower+.8),point(at+.33,lower+2.5+i*.35),point(at-.10,lower+4.1),point(at+.25,upper-.7)], "#bdcabd", 3.2);
    }
  }

  const pennants = ["#d5753b", "#d5b557", "#668772", "#b65157", "#4b6f9b", "#98607c"];
  for (const [side, length] of [["left",depth],["right",width]]) {
    const point = (at, z) => side === "left" ? [0,at,z] : [at,0,z];
    line([point(0,35),point(length,35)], "#483b39", 2);
    for (let i = 0; (i + 1) * 2.55 < length; i++) {
      const at = i * 2.55 + .55;
      const color = pennants[(i + (side === "left" ? 0 : 2)) % pennants.length];
      poly([point(at,35),point(at+1.8,35),point(at+.97,31.7)], color, "#553c3566");
      line([point(at+.22,34.8),point(at+.95,32.35)], "#f0d7a646", 2);
    }
  }
}

function paintBooth({ box, line, poly }, { x,y,w,d }) {
  const u = x+w;
  const v = y+d;
  const roof = 22.5;
  box(x,y,0,w,d,roof,{top:"#4d4140",left:"#30292d",right:"#393134",edge:"#1f1b22"});
  box(x-.17,y-.17,roof,w+.34,d+.34,.53,{top:"#4c4040",left:"#63514b",right:"#745c51",edge:"#251d24"});
  line([[x+.15,y+.15,roof+.54],[u-.15,y+.15,roof+.54],[u-.15,v-.15,roof+.54],
    [x+.15,v-.15,roof+.54],[x+.15,y+.15,roof+.54]], "#a6836f", 2.6);
  for (const [offsetX,offsetY,boxWidth,boxDepth,height,color] of [
    [2.4,2.1,3.8,2.9,2.05,{top:"#526d80",left:"#2e465d",right:"#3e586c",edge:"#272c3e"}],
    [8.6,3.1,3.05,2.4,2.28,{top:"#b6936b",left:"#866245",right:"#a37a51",edge:"#45372e"}],
  ]) {
    const px=x+offsetX, py=y+offsetY;
    box(px,py,roof+.54,boxWidth,boxDepth,height,color);
    line([[px+.16,py+boxDepth,roof+.54+height-.50],
      [px+boxWidth-.17,py+boxDepth,roof+.54+height-.50]], "#cbb29264", 2.2);
  }
  for (let panel=x+1;panel<u;panel+=2) {
    line([[panel,v+.01,0],[panel,v+.01,roof]], "#736063", 1.7);
    line([[panel+.18,v+.01,0],[panel+.18,v+.01,roof]], "#241d23", 2);
  }
  for (let panel=y+1.5;panel<v;panel+=2.2) {
    line([[u+.01,panel,0],[u+.01,panel,roof]], "#776464", 1.6);
  }

  const a = u+.04;
  for (const [v0,v1] of [[y+.7,y+6.6],[y+7.0,v-.6]]) {
    poly([[a,v0,6.6],[a,v1,6.6],[a,v1,19],[a,v0,19]], "#586b67", "#b19885");
    for (let z=7.1;z<18.8;z+=.42) {
      line([[a,v0+.18,z],[a,v1-.18,z]], "#bcaf96", 1.5);
    }
    const divider=(v0+v1)/2;
    line([[a,divider,6.6],[a,divider,19]], "#4d433d", 3);
  }

  const v0 = y+.7, v1 = y+6.6;
  poly([[a,v0,13],[a,v1,13],[a,v1,21],[a,v0,21]], "#e1dbcc", "#302c33");
  line([[a,v0,13],[a,v1,21]], "#2c5e95", 8);
  line([[a,v0,21],[a,v1,13]], "#2c5e95", 8);

  const b = v+.04;
  const doorLeft=u-5.5, doorRight=u-.72;
  poly([[doorLeft,b,.12],[doorRight,b,.12],[doorRight,b,19.5],[doorLeft,b,19.5]], "#252026", "#9a8072");
  poly([[doorLeft+.36,b+.01,3],[doorRight-.38,b+.01,3],[doorRight-.38,b+.01,17.35],[doorLeft+.36,b+.01,17.35]], "#565953", "#79707a");
  for (let z=3.45;z<17;z+=.56) {
    line([[doorLeft+.46,b+.02,z],[doorRight-.47,b+.02,z]], "#8b806e", 1.5);
  }
  line([[doorRight-.25,b+.02,7.25],[doorRight-.84,b+.02,7.25]], "#d1b393", 2.5);

  poly([[x+2,b,13],[x+8,b,13],[x+8,b,21],[x+2,b,21]], "#242229");
  const skull = [[3.5,17.1],[4.05,19],[5.75,19],[6.3,18.3],[6.3,17.1],[5.7,16.9],[5.7,16.04],[4.3,16.04],[4.3,16.9]];
  poly(skull.map(([u,z]) => [x+u,b,z]), "#ddd1bc");
  for (const u of [4.1,5.1]) line([[x+u,b,17.65],[x+u+.52,b,17.65]], "#242229", 3.5);
  line([[x+3.45,b,14.4],[x+6.4,b,15.95]], "#d8cbb8", 2.8);
  line([[x+3.45,b,15.95],[x+6.4,b,14.4]], "#d8cbb8", 2.8);
}

function paintSofa({ box, line }, { x,y,w,d }) {
  const fabric = { top:"#9d8b81",left:"#6c5955",right:"#5f504c",edge:"#483b3a" };
  const padding = { top:"#b5a397",left:"#8d7770",right:"#7d665e",edge:"#61504c" };
  const cushion = { top:"#c1b09d",left:"#9d877c",right:"#88736b",edge:"#716057" };
  box(x+.2,y+.2,0,w-.4,d-.4,1.0,{top:"#6e6465",left:"#41363c",right:"#46393d",edge:"#31292f"});
  box(x,y,1,w,d,1.15,fabric);
  for (let i=0; i<3; i++) {
    const start = x+.80+i*(w-1.60)/3;
    const deep = i === 2 ? d-1.55 : d-1.7;
    box(start,y+.16,2.14,(w-1.60)/3-.09,deep-.24,1.1,padding);
    box(start+.16,y+d-2.0,3.24,(w-1.60)/3-.41,1.05,2.20,cushion);
    line([[start+.38,y+d-1.56,5.47],[start+(w-1.60)/3-.52,y+d-1.56,5.47]], "#c9b9a8", 1.5);
    line([[start+.15,y+.44,3.26],[start+(w-1.60)/3-.27,y+.44,3.26]], "#d6bbab", 2);
    line([[start+.32,y+.72,3.25],[start+.32,y+d-2.17,3.25]], "#7b61585f", 2);
  }
  box(x,y+d-1.04,2.12,w,1.04,4.0,fabric);
  for (const u of [x,x+w-.80]) box(u,y+.12,2.13,.77,d-1.18,2.44,cushion);
  const throwColors = ["#d9c6a9","#e4d4b8","#cbb69d","#e9dbc0"];
  for (let i=0;i<8;i++) {
    const u = x+w*.78+i*.23;
    line([[u,y+2.3,3.41],[u+.21,y+3.64,3.41],[u+.07,y+4.2,3.36]], throwColors[i%4], 4.2);
  }

  for (let i=0;i<5;i++) {
    const u = x+w*.33+i*.28;
    line([[u,y+4.4,3.35],[u+.16,y+5.25,3.35]], ["#49444f","#665965","#807077"][i%3], 3.2);
  }
}

function paintCup({ poly, line }, x, y, z, color, radius = .32) {
  const ring = Array.from({length:8}, (_,i) => [x+radius*Math.cos(i*Math.PI/4), y+radius*Math.sin(i*Math.PI/4)]);
  poly([
    [...ring[0],z], [...ring[1],z], [...ring[2],z], [...ring[3],z],
    [...ring[3],z+.74], [...ring[2],z+.74], [...ring[1],z+.74], [...ring[0],z+.74],
  ], color, "#553c35");
  poly(ring.map(([u,v]) => [u,v,z+.74]), color, "#dac3a4");
  poly(ring.map(([u,v]) => [x+(u-x)*.64,y+(v-y)*.64,z+.76]), "#4d3832");
  line([[x+radius-.04,y+.11,z+.57],[x+radius+.18,y+.18,z+.54],
    [x+radius+.19,y+.18,z+.26],[x+radius,y+.10,z+.17]], color, 3.5);
}

function paintDining(painter, { x,y,w,d }) {
  const { box, line } = painter;
  const steel = { top:"#5b4945",left:"#373036",right:"#454046",edge:"#2d272c" };
  for (const u of [x+.32,x+w-.70]) {
    for (const v of [y+.33,y+d-.70]) box(u,v,0,.38,.38,6.65,steel);
  }
  box(x,y,6.6,w,d,.38,{top:"#ebdfce",left:"#bba990",right:"#c6b59e",edge:"#685b56"});
  line([[x+.1,y+.14,6.99],[x+w-.1,y+.14,6.99]], "#f7e9d8", 1.4);
  for (const [u,v,color] of [[.19,.25,"#65846c"],[.35,.67,"#ad6d47"],[.60,.69,"#dbbb8d"],[.77,.32,"#667e8b"]]) {
    paintCup(painter,x+w*u,y+d*v,6.99,color);
  }
  box(x+w*.48,y+d*.26,7,.50,.51,1.14,{top:"#d7bb8d",left:"#7c5a45",right:"#95735a",edge:"#5f4c40"});
  box(x+w*.49,y+d*.27,8.14,.28,.28,.54,{top:"#aa9b85",left:"#948177",right:"#786452"});
  box(x+w*.54,y+d*.44,7,1.48,.93,.15,{top:"#eaca94",left:"#b78b60",right:"#b48456",edge:"#a97a58"});
  for (let i=0;i<3;i++) {
    box(x+w*.55+i*.35,y+d*.48,7.15,.22,.21,.23,{top:"#edb851",left:"#b57535",right:"#c58937"});
  }
}

function paintDesk(painter, desk) {
  drawDesk(painter, desk);
  if (!desk.monitor) return;
  const { box, line } = painter;
  const { x, y, w, d } = desk;
  const vertical = desk.monitor === "left" || desk.monitor === "right";
  const u = vertical ? x + w * .57 : x + .93;
  const v = vertical ? y + .81 : y + d * .48;
  const color = {gray:"#657d8a",plum:"#c29755",warm:"#b65d48"}[desk.palette];
  if (desk.id === "behind-booth") {
    box(u-.13,v-.20,7.25,1.18,.88,.12,{top:"#756c76",left:"#493c49",right:"#584659",edge:"#372f3e"});
    painter.poly([[u-.13,v-.20,7.37],[u-.13,v+.68,7.37],[u-.29,v+.68,8.56],[u-.29,v-.20,8.56]], "#3a3b4e", "#292b37");
    line([[u-.26,v-.11,8.38],[u-.26,v+.60,8.38]], "#a5b8d5", 2.5);
  } else if (desk.id === "inner-row-middle" || desk.id === "inner-window" || desk.id === "outer-row-next") {
    box(u-.24,v-.31,7.25,1.22,.93,.18,{top:"#778575",left:"#504d40",right:"#5e6759",edge:"#574d3d"});
    box(u-.13,v-.28,7.43,1.00,.82,.13,{top:"#d3b58a",left:"#9d785d",right:"#9f7657",edge:"#76604d"});
    box(u-.08,v-.24,7.56,.86,.75,.10,{top:"#f4e3bf",left:"#a99a7c",right:"#b4a083"});
  } else {
    paintCup(painter,u,v,7.25,color,.26);
  }
}

function paintShadows({ poly }) {
  for (const {x,y,w,d} of [booth, dining, sofa, ...desks, ...workstationChairs, ...diningChairs, ...Object.values(props)]) {
    const u = Math.min(width, x+w+1.10), v = Math.min(depth, y+d+1.25);
    poly([[x,y,0],[u,Math.min(y+.18,depth),0],[u,v,0],[x,v,0]], "#3c25233b");
    poly([[x,y,0],[x+w,y,0],[Math.min(width,x+w+.35),Math.min(depth,y+d+.4),0],
      [x,Math.min(depth,y+d+.25),0]], "#50383050");
  }
}

function layerFor(object, height, paint, grain, chair = false) {
  const { x,y,w,d } = object;
  const min = project(x, y+d, height);
  const max = project(x+w, y, 0);
  const top = project(x, y, height);
  const bottom = project(x+w, y+d, 0);
  const left = Math.floor((min.x - 14) / pixel) * pixel;
  const upper = Math.floor((top.y - 10) / pixel) * pixel;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((max.x - left + 14) / pixel);
  canvas.height = Math.ceil((bottom.y - upper + 14) / pixel);
  const context = canvas.getContext("2d");
  context.scale(1/pixel,1/pixel);
  context.translate(-left,-upper);
  paint(makePainter(context,grain), object);
  const front = [project(x,y+d), bottom, project(x+w,y)];
  const seat = chair ? project(x+w/2,y+d/2) : null;
  return { canvas, left, top: upper, depth: bottom.y, front, seat, w: canvas.width*pixel, h: canvas.height*pixel };
}

function frontDepth(front, x) {
  const [left, near, right] = front;
  const [first, last] = x < near.x ? [left, near] : [near, right];
  const progress = Math.max(0, Math.min(1, (x-first.x)/(last.x-first.x)));
  return first.y + (last.y-first.y)*progress;
}

function paintBoothArtwork(context, image) {
  const { naturalWidth: width, naturalHeight: height } = image;
  if (width !== 565 || height !== 414) return;
  const patch = document.createElement("canvas");
  patch.width = width;
  patch.height = height;
  const layer = patch.getContext("2d");
  layer.drawImage(image, 0, 0);
  layer.globalCompositeOperation = "destination-in";
  const fade = 14;
  for (const [x, y] of [[width, 0], [0, height]]) {
    const span = x || y;
    const gradient = layer.createLinearGradient(0, 0, x, y);
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(fade / span, "black");
    gradient.addColorStop(1 - fade / span, "black");
    gradient.addColorStop(1, "transparent");
    layer.fillStyle = gradient;
    layer.fillRect(0, 0, width, height);
  }
  context.drawImage(patch, 225, 238);
}

export function paintOffice(canvas, artwork, boothArtwork, { day = false } = {}) {
  const context = canvas.getContext("2d");
  const grain = grainTile();
  const ground = document.createElement("canvas");
  ground.width = canvas.width / pixel;
  ground.height = canvas.height / pixel;
  const raster = ground.getContext("2d");
  raster.scale(1/pixel,1/pixel);
  const painter = makePainter(raster,grain);
  paintFloor(painter);
  paintShadows(painter);
  paintWalls(painter);
  context.imageSmoothingEnabled = false;
  context.drawImage(ground,0,0,canvas.width,canvas.height);
  const boothLayer = layerFor(booth, 27, paintBooth, grain);
  const binLayer = layerFor(deskBin, deskBin.height, drawDeskBin, grain);
  const speakerLayer = layerFor(officeSpeaker, officeSpeaker.z + officeSpeaker.h, drawOfficeSpeaker, grain);
  const addedProps = [binLayer, speakerLayer];
  const layers = [
    boothLayer,
    ...addedProps,
    layerFor(dining, 9, (layer, object) => {
      paintDining(layer, object);
      if (day) drawDayPlate(layer);
    }, grain),
    layerFor(sofa, 8, paintSofa, grain),
    layerFor(props.fridge, 19, (layer, object) => {
      drawFridge(layer, object);
      if (day) drawDayBottle(layer);
    }, grain),
    layerFor(props.bookshelf, 13, drawBookshelf, grain),
    layerFor(props.plant, 9, drawPlant, grain),
    ...desks.map((desk) => layerFor(desk, 17, paintDesk, grain)),
    ...[...workstationChairs,...diningChairs].map((chair) => layerFor(chair, 14, drawChair, grain, true)),
  ].sort((a,b) => a.depth - b.depth);
  // The cabinet is in front of the booth along the room's Y axis.
  layers.splice(layers.indexOf(boothLayer) + 1, 0, layerFor(props.cabinet, 24, drawCabinet, grain));
  for (const { canvas,left,top,w,h } of layers) context.drawImage(canvas,left,top,w,h);

  function applyArtwork() {
    if (artwork?.naturalWidth !== canvas.width || artwork?.naturalHeight !== canvas.height) return;
    context.drawImage(artwork, 0, 0);
    if (boothArtwork?.complete) paintBoothArtwork(context, boothArtwork);
    const decorations = makePainter(context, grain);
    drawTeaKettle(decorations, props.cabinet);
    if (day) {
      drawDayBottle(decorations);
      drawDayPlate(decorations);
    }
    for (const layer of layers) {
      const { canvas, left, top, w, h } = layer;
      if (addedProps.includes(layer)) continue;
      const painted = document.createElement("canvas");
      painted.width = w;
      painted.height = h;
      const masked = painted.getContext("2d");
      masked.imageSmoothingEnabled = false;
      masked.drawImage(context.canvas, left, top, w, h, 0, 0, w, h);
      masked.globalCompositeOperation = "destination-in";
      masked.drawImage(canvas, 0, 0, w, h);
      layer.painted = painted;
    }
    for (const { canvas, left, top, w, h } of addedProps) context.drawImage(canvas, left, top, w, h);
  }
  if (artwork?.complete) applyArtwork();
  else artwork?.addEventListener("load", applyArtwork, { once: true });
  if (boothArtwork && !boothArtwork.complete) boothArtwork.addEventListener("load", applyArtwork, { once: true });

  return (foreground, position, seated = false) => {
    foreground.imageSmoothingEnabled = false;
    for (const { canvas,left,top,front,seat,w,h,painted } of layers) {
      if (frontDepth(front,position.x) <= position.y || top > position.y ||
          left > position.x + 46 || left + w < position.x - 46) continue;
      if (seated && seat && Math.hypot(seat.x-position.x,seat.y-position.y) < 16) continue;
      foreground.drawImage(painted ?? canvas,left,top,w,h);
    }
  };
}
