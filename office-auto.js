export function createOfficeAuto(ids, random = Math.random) {
  const people = [...ids];
  const states = new Map();
  const between = (min, max) => min + random() * (max - min);

  function planCycle(state, readyAt) {
    const walks = 1 + Math.floor(random() * 3);
    const actionIndex = Math.floor(random() * (walks + 1));
    state.commands = Array(walks).fill("wander");
    state.commands.splice(actionIndex, 0, "action");
    state.commands.push("seat");
    state.commandIndex = 0;
    state.attempts = 0;
    state.sawBusy = false;
    state.readyAt = readyAt;
  }

  function finish(state, readyAt) {
    state.commandIndex += 1;
    if (state.commandIndex === state.commands.length) {
      planCycle(state, readyAt);
      return;
    }
    state.attempts = 0;
    state.sawBusy = false;
    state.readyAt = readyAt;
  }

  function start(now) {
    states.clear();
    const order = [...people];
    for (let index = order.length - 1; index > 0; index--) {
      const other = Math.floor(random() * (index + 1));
      [order[index], order[other]] = [order[other], order[index]];
    }
    for (const [index, id] of order.entries()) {
      const state = { holdingAction: false };
      planCycle(state, now + 800 * index + between(700, 1300));
      states.set(id, state);
    }
  }

  function next(id, now, { busy, seated, acting }) {
    const state = states.get(id);
    if (!state) return null;
    if (busy) {
      if (state.attempts) state.sawBusy = true;
      return null;
    }

    const command = state.commands[state.commandIndex];
    if (acting && !state.holdingAction) {
      state.holdingAction = true;
      const readyAt = Math.max(state.readyAt, now + between(3000, 7000));
      if (command === "action") finish(state, readyAt);
      else state.readyAt = readyAt;
      return null;
    }
    if (!acting) state.holdingAction = false;

    if (command === "seat" && seated) {
      finish(state, now + between(4000, 9000));
      return null;
    }
    if (state.sawBusy) {
      if (command !== "seat") {
        finish(state, now + between(1000, 3000));
        return null;
      }
      state.sawBusy = false;
      state.readyAt = now + between(800, 1400);
    }
    if (now < state.readyAt) return null;

    // A command without a visible transition can be retried after a short pause.
    if (state.attempts >= 3 || (command === "action" && acting)) {
      finish(state, now + between(1000, 3000));
      return null;
    }
    state.attempts += 1;
    state.readyAt = now + between(800, 1400);
    return command;
  }

  return { start, next };
}
