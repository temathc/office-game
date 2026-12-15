import { project } from "./room.js";

const pace = .75;
const quoteDuration = 3800;
const tourStops = [
  { point: project(15, 48), pause: 260 }, // By the sofa.
  { point: project(40, 49), pause: 320 }, // Past the dining table.
  { point: project(60, 40), pause: 280 }, // Along the outer row of desks.
];
const center = project(37, 41);

export function createCleaningVisit(navigation, door, moveWorker) {
  let visitor = null;
  let legs;
  let legIndex;
  let pauseUntil;

  function startLeg() {
    const leg = legs[legIndex];
    visitor.path = leg.path;
    visitor.action = leg.action ? { type: leg.action } : null;
    pauseUntil = null;
  }

  function start() {
    if (visitor) return false;

    const stops = [...tourStops, { point: center, quote: true }, { point: door.approach }];
    const indoorLegs = [];
    let from = door.approach;
    for (const stop of stops) {
      const path = navigation.findPath(from, stop.point);
      if (!path) return false;
      indoorLegs.push({ ...stop, path });
      from = stop.point;
    }

    // The doorway is outside the navigation mesh's wall clearance.
    legs = [
      { path: [door.outsideDoor, door.threshold, door.approach], action: "entering" },
      ...indoorLegs,
      { path: [door.threshold] },
      { path: [door.outsideDoor, door.outside], action: "leaving" },
    ];
    visitor = {
      id: "klara",
      position: { ...door.outside },
      facing: 1,
      back: true,
      seated: false,
      stride: 0,
    };
    legIndex = 0;
    startLeg();
    return true;
  }

  function step(now, elapsed) {
    if (!visitor) return;

    moveWorker(visitor, elapsed, pace);
    visitor.stride = visitor.path.length ? Math.round(Math.sin(now / 63) * 2) : 0;
    if (visitor.path.length) return;

    const leg = legs[legIndex];
    if (leg.quote) {
      if (!visitor.action) {
        visitor.facing = 1;
        visitor.back = false;
        visitor.action = { type: "visitorQuote", start: now, doneAt: now + quoteDuration };
        return "quote";
      }
      if (now < visitor.action.doneAt) return;
    }
    if (leg.pause) {
      pauseUntil ??= now + leg.pause;
      if (now < pauseUntil) return;
    }

    legIndex += 1;
    if (legIndex === legs.length) {
      visitor = null;
      return "left";
    }
    startLeg();
  }

  return { start, step, get visitor() { return visitor; } };
}
