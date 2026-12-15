const ship = [
  "..tt........",
  "..tcttt.....",
  ".ttccsctt...",
  ".tcsscccttt.",
  "..tccccccttt",
  ".tccpttt....",
  ".tttt.......",
];

const rock = [
  "..ttt...",
  ".ttcct..",
  "ttcppct.",
  "tccppcct",
  ".tcccct.",
  "..tttt..",
];

const rubble = [
  ".tt..",
  "tcct.",
  "tcpct",
  ".tct.",
  "..t..",
];

const shipColors = { t: "#f3c18a", c: "#b76852", s: "#a4ced1", p: "#753f54" };
const rockColors = { t: "#a78387", c: "#725d76", p: "#554661" };
const stars = [
  [3, 6], [17, 15], [22, 38], [30, 8], [35, 44], [43, 22],
  [50, 5], [54, 35], [64, 15], [69, 43], [78, 4], [85, 24],
];

function paintSprite(context, sprite, colors, x, y) {
  for (const [row, pixels] of sprite.entries()) {
    for (const [column, pixel] of [...pixels].entries()) {
      const color = colors[pixel];
      if (!color) continue;
      context.fillStyle = color;
      context.fillRect(x + column * 2, y + row * 2, 2, 2);
    }
  }
}

export function paintComputerGame(context, monitor, age) {
  const left = Math.round(monitor.x) - 65;
  const top = Math.round(monitor.y) - 72;
  const width = 100;
  const height = 58;
  const screenX = left + 5;
  const screenY = top + 5;
  const screenWidth = width - 10;
  const screenHeight = height - 10;
  const scroll = Math.floor(age / 55);

  context.save();
  context.fillStyle = "rgba(48, 29, 36, .24)";
  context.fillRect(left + 3, top + 4, width, height - 1);

  // The stepped pointer joins the inset to the top of the monitor.
  context.fillStyle = "#59414b";
  context.fillRect(left + 55, top + height - 1, 15, 5);
  context.fillRect(left + 59, top + height + 4, 11, 4);
  context.fillRect(left + 63, top + height + 8, 7, 4);
  context.fillStyle = "#b88d76";
  context.fillRect(left + 60, top + height - 1, 8, 4);
  context.fillRect(left + 64, top + height + 3, 4, 4);

  context.fillStyle = "#59414b";
  context.fillRect(left + 2, top, width - 4, height);
  context.fillRect(left, top + 2, width, height - 4);
  context.fillStyle = "#dcb193";
  context.fillRect(left + 3, top + 2, width - 6, 2);
  context.fillStyle = "#a17167";
  context.fillRect(left + 3, top + height - 4, width - 6, 2);

  context.beginPath();
  context.rect(screenX, screenY, screenWidth, screenHeight);
  context.clip();
  context.fillStyle = "#282337";
  context.fillRect(screenX, screenY, screenWidth, screenHeight);
  for (const [index, [x, y]] of stars.entries()) {
    const starX = (x + screenWidth - Math.floor(scroll / 3) % screenWidth) % screenWidth;
    const size = index % 4 === 0 ? 2 : 1;
    context.fillStyle = size === 2 ? "#bba0a2" : "#756d8a";
    context.fillRect(screenX + starX, screenY + y, size, size);
  }

  const shipY = screenY + 18 + Math.round(7 * Math.sin(age / 740));
  const flameLength = 6 + (Math.floor(age / 145) % 3) * 2;
  context.fillStyle = "#ae655f";
  context.fillRect(screenX + 14 - flameLength, shipY + 8, flameLength, 2);
  context.fillStyle = "#e6a970";
  context.fillRect(screenX + 10, shipY + 8, 4, 2);
  paintSprite(context, ship, shipColors, screenX + 13, shipY);

  const rockSpan = screenWidth + 32;
  paintSprite(context, rock, rockColors,
    screenX - 16 + (80 + rockSpan - scroll % rockSpan) % rockSpan, screenY + 9);
  paintSprite(context, rubble, rockColors,
    screenX - 16 + (95 + rockSpan - Math.floor(scroll * .7) % rockSpan) % rockSpan, screenY + 32);
  context.restore();
}
