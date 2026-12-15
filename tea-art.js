export const teaPourDuration = 850;
export const teaDuration = 2200;

export function paintTeaCup(context, point, age, facing) {
  // Match the reaching and sipping hands in the sprite's coordinate space.
  const pouring = age < teaPourDuration;
  const x = Math.round(point.x + facing * (pouring ? 54 : 31));
  const y = Math.round(point.y - (pouring ? 79 : 69));
  context.save();
  context.translate(x, y);
  context.scale(facing, 1);
  context.fillStyle = "#392b2c";
  context.fillRect(-6, -11, 12, 12);
  context.fillRect(6, -9, 4, 7);
  context.fillStyle = "#e9c997";
  context.fillRect(-5, -8, 10, 7);
  context.fillRect(6, -8, 3, 2);
  context.fillRect(8, -7, 1, 4);
  context.fillStyle = "#b48359";
  context.fillRect(3, -8, 2, 7);
  context.fillStyle = "#f8e4ba";
  context.fillRect(-5, -10, 10, 2);
  context.fillStyle = "#8b503b";
  context.fillRect(-3, -10, 6, 1);

  context.fillStyle = "#fff1d2";
  const baseAlpha = context.globalAlpha;
  for (let index = 0; index < 3; index += 1) {
    const rise = ((age / 750) + index / 3) % 1;
    context.globalAlpha = baseAlpha * (1 - rise) * .68;
    const drift = Math.round(Math.sin(rise * 5 + index) * 3);
    context.fillRect(drift - 1, -13 - Math.floor(rise * 23), 3, 5);
  }
  context.restore();
}
