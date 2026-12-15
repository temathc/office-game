import { actors, drawActor } from "./actors.js?v=10";
import { booth, deskBin, desks, dining, props, room, sofa } from "./room.js?v=6";

// Floor coordinates from room.js. The last point is the start/finish line.
const course = [
  [10.5, 48.8, "К дивану"],
  [10.5, 34.4, "К будке"],
  [46, 34.4, "Вдоль обеденного стола"],
  [46, 4.5, "Между столами к окнам"],
  [61.5, 4.5, "В правый угол"],
  [61.5, 51, "Вдоль стены"],
  [41, 50, "К финишу"],
];
const finishLine = course.at(-1);
const furniture = [booth, dining, sofa, deskBin, ...desks, ...Object.values(props)];
const crossings = [
  [36, 24, 36, 43], [7, 42, 14, 42], [57, 27, 64, 27],
  [48, 41, 48, 59], [53, 2, 53, 7], [19, 32, 27, 37],
];
const radius = 1.65;
const gold = "#ffca62";
const blue = "#72deff";
const ink = "#211e26";
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));

function makeChair(player, index) {
  return {
    ...player, x: finishLine[0], y: finishLine[1] + (index ? 2.4 : -2.4),
    vx: 0, vy: 0, facing: -1, next: 0, color: index ? blue : gold, bump: 0,
  };
}

function walk(person, i, time) {
  const [x, y, endX, endY] = crossings[i];
  const phase = time * 4.5 / Math.hypot(endX - x, endY - y) + person.offset;
  const t = 1 - Math.abs(phase % 2 - 1);
  person.x = x + (endX - x) * t;
  person.y = y + (endY - y) * t;
  person.facing = phase % 2 < 1 ? 1 : -1;
}

function keepClear(chair) {
  chair.x = clamp(chair.x, radius, room.width - radius);
  chair.y = clamp(chair.y, radius, room.depth - radius);
  for (const { x, y, w, d } of furniture) {
    const dx = chair.x - clamp(chair.x, x, x + w);
    const dy = chair.y - clamp(chair.y, y, y + d);
    const distance = Math.hypot(dx, dy);
    if (distance >= radius || !distance) continue;
    const nx = dx / distance, ny = dy / distance;
    chair.x += nx * (radius - distance);
    chair.y += ny * (radius - distance);
    const normal = Math.min(0, chair.vx * nx + chair.vy * ny);
    chair.vx -= normal * nx;
    chair.vy -= normal * ny;
  }
}

function drive(chair, dx, dy, speed, people, dt) {
  const scale = speed / Math.max(1, Math.hypot(dx, dy));
  const grip = 1 - Math.exp(-5.4 * dt);
  chair.vx += (dx * scale - chair.vx) * grip;
  chair.vy += (dy * scale - chair.vy) * grip;
  if (Math.abs(chair.vx) > 1) chair.facing = Math.sign(chair.vx);
  chair.x += chair.vx * dt;
  chair.y += chair.vy * dt;
  chair.bump = Math.max(0, chair.bump - dt);
  for (const person of people) {
    if (chair.bump || Math.hypot(person.x - chair.x, person.y - chair.y) > 2.6) continue;
    chair.vx *= -.38;
    chair.vy *= -.38;
    chair.bump = .72;
  }
  keepClear(chair);
}

function bumpChairs(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  if (distance >= radius * 2) return;
  const nx = distance ? dx / distance : 1, ny = distance ? dy / distance : 0;
  const impulse = Math.max(0, (a.vx - b.vx) * nx + (a.vy - b.vy) * ny) * .9;
  for (const [chair, sign] of [[a, -1], [b, 1]]) {
    chair.x += sign * nx * (radius - distance / 2);
    chair.y += sign * ny * (radius - distance / 2);
    chair.vx += sign * nx * impulse;
    chair.vy += sign * ny * impulse;
    keepClear(chair);
  }
}

function step(chairs, people, time, dt, dx, dy) {
  const [hero, rival] = chairs;
  people.forEach((person, i) => walk(person, i, time));
  drive(hero, dx, dy, 18, people, dt);
  const [x, y] = course[rival.next];
  drive(rival, x - rival.x, y - rival.y, 10.5, people, dt);
  bumpChairs(hero, rival);
  for (const chair of chairs) {
    const [tx, ty] = course[chair.next];
    if (chair.next === course.length - 1) {
      if (Math.abs(chair.x - tx) <= .8 && Math.abs(ty - chair.y) <= 5) return chair;
    } else if (Math.hypot(chair.x - tx, chair.y - ty) <= (chair === hero ? 4.5 : 2.3)) {
      chair.next++;
    }
  }
}

const unit = 10, border = 2;
const width = (room.width + 2 * border) * unit;
const height = Math.ceil(room.depth + 2 * border) * unit;

function box(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function disc(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function arrow(ctx, x, y, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-.95, -1.15);
  ctx.lineTo(-.15, -1.15);
  ctx.lineTo(1, 0);
  ctx.lineTo(-.15, 1.15);
  ctx.lineTo(-.95, 1.15);
  ctx.lineTo(.2, 0);
  ctx.fill();
  ctx.restore();
}

function drawCourse(ctx) {
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (const [x, y] of course) ctx.lineTo(x, y);
  ctx.closePath();
  for (const [color, size] of [["#dbb788", 8.6], ["#534e50", 8.15], ["#464349", 7.3]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.stroke();
  }
  course.forEach(([x, y], i) => {
    const [fromX, fromY] = course.at(i - 1);
    const dx = x - fromX, dy = y - fromY;
    const count = Math.floor(Math.hypot(dx, dy) / 7);
    for (let j = 1; j < count; j++) {
      arrow(ctx, fromX + dx * j / count, fromY + dy * j / count, Math.atan2(dy, dx), "#c7b9a2");
    }
  });
  const [x, y] = finishLine;
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 2; col++) {
      box(ctx, (row + col) % 2 ? ink : "#fff3de", x + col - 1, y + row - 5, 1, 1);
    }
  }
}

function paintDesk(ctx, { x, y, w, d, monitor, palette }) {
  const wood = palette === "plum" ? "#886f8a" : palette === "gray" ? "#aea59a" : "#c68c61";
  box(ctx, wood, x, y, w, d - .55);
  box(ctx, "#ffdaa068", x, y, w, .29);
  ctx.save();
  ctx.translate(x + w / 2, y + d / 2);
  ctx.rotate(({ left: -.5, right: .5, bottom: 1 }[monitor] || 0) * Math.PI);
  if (monitor) {
    box(ctx, ink, -2, -1.96, 4, 1.9);
    box(ctx, "#75acbc", -1.75, -1.76, 3.5, 1.23);
    box(ctx, "#c8e5e2", -1.52, -1.54, 2, .26);
    box(ctx, ink, -.44, -.2, .88, .66);
    box(ctx, "#3b3541", -1.54, .71, 2.86, 1);
    for (let i = 0; i < 6; i++) box(ctx, "#88868f", -1.39 + i * .44, .87, .31, .55);
    box(ctx, "#eae3db", 1.65, .78, .56, .8);
  }
  disc(ctx, -2.78, .95, .53, "#efcf9b");
  disc(ctx, -2.78, .95, .32, "#5e3937");
  ctx.restore();
}

function makeFloor() {
  const image = document.createElement("canvas");
  image.width = width;
  image.height = height;
  const ctx = image.getContext("2d");
  ctx.scale(unit, unit);
  ctx.translate(border, border);
  box(ctx, "#4a3935", -border, -border, width / unit, height / unit);
  box(ctx, "#c79573", -.8, -.8, room.width + 1.6, room.depth + 1.6);
  for (const start of [14, 38]) {
    for (let i = 0; i < 4; i++) box(ctx, "#a9d2d7", start + i * 4, -1.4, 3.6, 1.3);
  }
  box(ctx, "#151923", -2, room.door.from, 2.1, room.door.to - room.door.from);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, room.width, room.depth);
  ctx.clip();
  box(ctx, "#716464", 0, 0, room.width, room.depth);
  for (let i = 0; i < room.width / 4; i++) {
    for (let j = 0; j < room.depth / 4; j++) {
      box(ctx, ["#968880", "#a09285", "#a6988c"][(i * 13 + j * 7 + i * j) % 3], i * 4, j * 4, 3.9, 3.9);
    }
  }
  drawCourse(ctx);
  for (const { x, y, w, d } of furniture) {
    box(ctx, "#27192563", x + .4, y + .5, w + .45, d + .5);
    box(ctx, "#493535", x - .16, y - .16, w + .32, d + .32);
  }
  desks.forEach(desk => paintDesk(ctx, desk));
  for (const { x, y, w, d } of [props.fridge, props.cabinet, props.bookshelf]) {
    box(ctx, "#d4c7b4", x, y, w, d - .54);
    box(ctx, "#6b6365", x + w - .6, y + .5, .4, d * .4);
  }
  disc(ctx, 1.35, 60, 1.25, "#477656");
  disc(ctx, 1.02, 59.4, .8, "#7ca262");
  box(ctx, "#6c5955", sofa.x, sofa.y, sofa.w, sofa.d - .55);
  for (let i = 0; i < 3; i++) {
    box(ctx, "#c1b09d", sofa.x + .7 + i * 4.4, sofa.y + .28, 4.2, 5.52);
    box(ctx, "#968279", sofa.x + .6 + i * 4.4, sofa.y + 6, 4.4, 1.5);
  }
  box(ctx, "#ebdfce", dining.x, dining.y, dining.w, dining.d - .68);
  for (const [x, y, color] of [[19, 40.7, "#608576"], [21, 43, "#c9764d"], [28, 40.7, "#658799"]]) {
    disc(ctx, x, y, .83, color);
    disc(ctx, x, y, .52, "#5e3937");
  }
  disc(ctx, 25, 42, 1.65, "#b0a392");
  disc(ctx, 25, 41.8, 1.54, "#fff8de");
  box(ctx, "#ca773f", 24, 41, 2, 1.7);
  box(ctx, "#8da460", 24, 42, 2, .31);
  box(ctx, "#4d4140", booth.x, booth.y, booth.w, booth.d - 3.5);
  for (let i = 0; i < 8; i++) box(ctx, "#756161", booth.x + i * 2, 26.5, .3, 3.5);
  box(ctx, "#526d80", 3, 17.8, 4, 3);
  box(ctx, "#b6936b", 9.5, 18.4, 3.2, 2.5);
  box(ctx, "#201f29", 11.5, 26.2, 4.2, 3.8);
  box(ctx, "#797974", 11.9, 26.7, 3.4, 3.3);
  box(ctx, "#dac4a8", 14.5, 28.5, .56, .33);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f4dbb8";
  ctx.font = "bold 2px monospace";
  ctx.fillText("БУДКА", 8.7, 24.7);
  ctx.restore();
  return image;
}

function drawChair(ctx, chair) {
  const { x, y, facing, color, id, bump } = chair;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * .14, .14);
  box(ctx, "#201d2680", -13, 9, 25, 6);
  box(ctx, color, -12, 12, 23, 2);
  if (bump) ctx.rotate(Math.sin(bump * 28) * .2);
  box(ctx, ink, -12, -11, 6, 15);
  box(ctx, color, -11, -10, 4, 12);
  box(ctx, ink, -11, 0, 19, 5);
  box(ctx, color, -10, 1, 17, 3);
  box(ctx, ink, -4, 4, 4, 6);
  box(ctx, ink, -11, 8, 19, 2);
  for (const wheel of [-12, 5]) {
    box(ctx, ink, wheel, 9, 5, 5);
    box(ctx, "#a29b99", wheel + 1, 10, 2, 2);
  }
  drawActor(ctx, actors[id], -1, 10, { seated: true, scale: .92, arm: bump ? "up" : "rest" });
  box(ctx, ink, -10, -3, 12, 3);
  box(ctx, color, -10, -3, 11, 2);
  ctx.restore();
}

function paint(ctx, image, chairs, people, time) {
  ctx.drawImage(image, 0, 0);
  ctx.save();
  ctx.scale(unit, unit);
  ctx.translate(border, border);
  const hero = chairs[0];
  const [tx, ty] = course[hero.next];
  const pulse = .26 * Math.sin(time * 6);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 2.45px monospace";
  course.forEach(([x, y], i) => {
    const active = i === hero.next;
    if (active) {
      ctx.lineWidth = .4;
      ctx.strokeStyle = gold;
      ctx.beginPath();
      ctx.arc(x, y, 4.2 + pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (i === course.length - 1) return;
    disc(ctx, x, y, 2.15, ink);
    disc(ctx, x, y, 1.84, active ? gold : i < hero.next ? "#75bb95" : "#c2b5a9");
    ctx.fillStyle = ink;
    ctx.fillText(i + 1, x, y + .14);
  });
  for (const person of people) {
    ctx.save();
    ctx.translate(person.x, person.y);
    box(ctx, "#201d2666", -1, .9, 2, .5);
    drawActor(ctx, actors[person.id], 0, 1, {
      scale: .083, facing: person.facing, stride: Math.sin(time * 10) * 2,
    });
    ctx.restore();
  }
  drawChair(ctx, chairs[1]);
  drawChair(ctx, hero);
  const angle = Math.atan2(ty - hero.y, tx - hero.x);
  const x = hero.x + Math.cos(angle) * 3.8, y = hero.y + Math.sin(angle) * 3.8;
  disc(ctx, x, y, 1.56, ink);
  arrow(ctx, x, y, angle, gold);
  ctx.restore();
}

const excuses = [
  "Да у тебя колёсики на подшипниках, а у меня на крошках от печенья!",
  "Ну и лети теперь с такой скоростью сдавать отчёт!",
  "Ты срезал через бухгалтерию! Я видел!",
  "Чтоб у тебя на каждом созвоне кресло скрипело!",
];

const directionKeys = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
};

export function startRace({ root, players, bystanders, finish, sound, prize }) {
  root.innerHTML = `
    <section class="chair-race">
      <div class="race-arena">
        <canvas width="${width}" height="${height}" aria-label="Гонки на креслах. Пройди метки от 1 до 6 и пересеки финишную черту."></canvas>
        <div class="race-result" role="status" hidden><strong></strong><p></p></div>
      </div>
      <div class="race-side">
        <div class="race-heading"><h2>Гонки на креслах</h2><strong></strong></div>
        <div class="race-stats"></div>
        <div class="race-guide">
          <strong aria-live="polite"></strong>
          <p>Пройди все метки по порядку. Жёлтая стрелка указывает путь.</p>
          <p>Рули стрелками, WASD или веди пальцем по трассе. Тормози перед поворотом.</p>
          <p>Соперника можно толкать. Коллег лучше объезжать.</p>
        </div>
        <button type="button" class="control race-exit">Выйти из гонки</button>
      </div>
    </section>`;
  const arena = root.querySelector("canvas");
  const ctx = arena.getContext("2d");
  const image = makeFloor();
  const exit = root.querySelector(".race-exit");
  const prompt = root.querySelector(".race-guide strong");
  const result = root.querySelector(".race-result");
  const chairs = players.map(makeChair);
  const [hero] = chairs;
  const people = bystanders.slice(0, crossings.length).map((person, i) => {
    const walker = { ...person, offset: Math.random() * 2 };
    walk(walker, i, 0);
    return walker;
  });
  root.querySelector(".race-heading strong").textContent = prize ? `Приз ${prize} ₽` : "Без ставки";
  const scores = chairs.map((chair, i) => {
    const row = document.createElement("div");
    row.style.color = chair.color;
    row.innerHTML = "<strong></strong><span></span><progress></progress>";
    row.querySelector("strong").textContent = (i ? "" : "Ты · ") + chair.name;
    row.querySelector("progress").max = course.length;
    row.querySelector("progress").setAttribute("aria-label", chair.name);
    root.querySelector(".race-stats").append(row);
    return row;
  });

  const controller = new AbortController();
  const { signal } = controller;
  const keys = new Set();
  let time = 0, frame, last, target, winner;
  let message = "Гонку прервали.";
  function leave() {
    if (signal.aborted) return;
    controller.abort();
    cancelAnimationFrame(frame);
    finish(message, winner?.id ?? null);
  }

  function updateScores() {
    chairs.forEach((chair, i) => {
      const score = chair === winner ? course.length : chair.next;
      scores[i].querySelector("span").textContent = `${score} / ${course.length}`;
      scores[i].querySelector("progress").value = score;
    });
    prompt.textContent = last === undefined ? "Стартуй влево ←" : hero.next === course.length - 1
      ? "К финишной черте!" : `${hero.next + 1}. ${course[hero.next][2]}`;
  }

  function endRace() {
    const loser = chairs.find(chair => chair !== winner);
    const line = excuses[Math.floor(Math.random() * excuses.length)];
    const outcome = prize ? `${winner.name} выигрывает ${prize} ₽` : `${winner.name} финиширует первым`;
    const remark = `${loser.name} бурчит «${line}»`;
    message = `${outcome}. ${remark}`;
    result.querySelector("strong").textContent = `${winner === hero ? "Победа!" : "Финиш!"} ${outcome}`;
    result.querySelector("p").textContent = remark;
    result.hidden = false;
    prompt.textContent = `Время победителя ${time.toFixed(1)} с`;
    exit.textContent = "В офис";
    exit.focus({ preventScroll: true });
    sound();
  }

  function tick(now) {
    let remaining = Math.min(.08, Math.max(0, (now - last) / 1000));
    last = now;
    const before = chairs.map(chair => chair.next);
    let dx = 0, dy = 0;
    for (const key of keys) {
      dx += directionKeys[key][0];
      dy += directionKeys[key][1];
    }
    while (remaining > 0 && !winner) {
      const dt = Math.min(1 / 120, remaining);
      remaining -= dt;
      time += dt;
      winner = step(chairs, people, time, dt, target ? target.x - hero.x : dx, target ? target.y - hero.y : dy);
    }
    paint(ctx, image, chairs, people, time);
    if (winner || chairs.some((chair, i) => chair.next !== before[i])) updateScores();
    if (winner) return endRace();
    if (hero.next !== before[0]) sound();
    frame = requestAnimationFrame(tick);
  }

  function start() {
    if (last !== undefined) return;
    last = performance.now();
    updateScores();
    sound();
    frame = requestAnimationFrame(tick);
  }

  function point(event) {
    const bounds = arena.getBoundingClientRect();
    target = {
      x: (event.clientX - bounds.left) * width / bounds.width / unit - border,
      y: (event.clientY - bounds.top) * height / bounds.height / unit - border,
    };
  }

  arena.addEventListener("pointerdown", event => {
    if (winner || !event.isPrimary || event.button !== 0) return;
    arena.setPointerCapture(event.pointerId);
    point(event);
    start();
  }, { signal });
  arena.addEventListener("pointermove", event => {
    if (arena.hasPointerCapture(event.pointerId)) point(event);
  }, { signal });
  arena.addEventListener("lostpointercapture", () => { target = null; }, { signal });
  window.addEventListener("keydown", event => {
    if (winner || !directionKeys[event.code] || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    keys.add(event.code);
    target = null;
    start();
  }, { signal });
  window.addEventListener("keyup", event => keys.delete(event.code), { signal });
  window.addEventListener("blur", () => { keys.clear(); target = null; }, { signal });
  exit.addEventListener("click", leave, { signal });
  root.closest("dialog").addEventListener("cancel", event => {
    event.preventDefault();
    leave();
  }, { signal });
  paint(ctx, image, chairs, people, 0);
  updateScores();
}
