const minDistance = 45;
const maxDistance = 110;
const preferredDistance = 80;

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function findTalkPoint(navigation, from, position, preferred) {
  const points = [from];
  if (preferred) points.push(preferred);

  const reference = preferred ?? from;
  const angle = Math.atan2(reference.y - position.y, reference.x - position.x);
  for (const radius of [58, 76, 96]) {
    for (let direction = 0; direction < 8; direction += 1) {
      const bearing = angle + direction * Math.PI / 4;
      points.push({
        x: position.x + Math.cos(bearing) * radius,
        y: position.y + Math.sin(bearing) * radius,
      });
    }
  }

  const candidates = points.map((point) => ({
    point,
    gap: distance(point, position),
    detour: distance(point, from) + (preferred ? distance(point, preferred) : 0),
  })).filter(({ gap }) => gap >= minDistance && gap <= maxDistance);
  candidates.sort((a, b) =>
    Number(a.gap > preferredDistance) - Number(b.gap > preferredDistance) || a.detour - b.detour);
  const reachable = candidates.find(({ point }) =>
    navigation.isWalkable(point) && navigation.findPath(from, point));
  return reachable?.point ?? null;
}
