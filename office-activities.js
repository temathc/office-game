import { actors, drawActor } from "./actors.js?v=10";
import { project } from "./room.js?v=6";
import { workplaces } from "./workplaces.js?v=14";
import { createPranks } from "./office-pranks.js?v=3";

const names = { poker: "Покер", race: "Гонки на креслах", trick: "Подлянки" };
const spots = {
  poker: [[24,48],[23,36],[14,42],[34,42],[18,35],[18,49]],
  race: [[41,48],[41,52]],
};
const name = w => actors[w.id].name;
const card = w => ({ id:w.id, name:name(w) });
const el = (tag, cls, text = "") => {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
};
function button(label, fn, cls = "") {
  const b = el("button", "control " + cls, label);
  b.type = "button";
  b.addEventListener("click", fn);
  return b;
}

export function createActivities(api) {
  const { people, roster, hero, canStart, walkTo, pause, resume, sync, sound, now, needs } = api;
  const dialog = document.querySelector("#office-games");
  const cash = Object.fromEntries(Object.keys(workplaces).map(id => [id, 500]));
  const debts = {};
  const pocket = el("span", "", "500 ₽");
  pocket.id = "pocket";
  const bar = el("div", "");
  bar.id = "pastimes";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "Игры с коллегами");
  const note = el("p", "");
  note.id = "office-event";
  note.setAttribute("role", "status");
  const inform = text => { note.textContent = text; };
  const cancel = button("Отменить", () => release("Сбор отменён"), "wide");
  const repair = button("Починить свой ПК", () => begin("repair", []), "wide");
  const tricks = createPranks({ ...api, inform, repair });
  const commands = Object.keys(names).map(k => button(k === "race" ? "Гонки" : names[k], () => open(k),
    k === "trick" ? "wide trick" : "activity"));

  cancel.hidden = repair.hidden = true;
  bar.append(...commands, note, cancel, repair);
  let job, playing = false;
  function mount() {
    document.querySelector(".day-title").append(pocket);
    document.querySelector(".day-actions").before(bar);
  }
  function update(enabled) {
    for (const b of [...commands,repair]) b.disabled = !enabled || !!job;
    cancel.hidden = !job || playing;
  }
  function close() {
    dialog.close();
    dialog.replaceChildren();
    resume();
  }
  dialog.addEventListener("cancel", e => {
    e.preventDefault();
    if (!playing) close();
  });
  function screen(title, subtitle, portraits = false) {
    const wrap = el("div","invite");
    const header = el("header","");
    header.append(el("h2","",title),button("Закрыть",close));
    const list = el("div","options" + (portraits ? " portraits" : ""));
    wrap.append(header,el("p","lead",subtitle),list);
    dialog.setAttribute("aria-label", title);
    dialog.replaceChildren(wrap);
    if (!dialog.open) { pause(); dialog.showModal(); }
    return { list, wrap };
  }
  function option(label, desc, fn, w) {
    const b = button("",fn,"option");
    if (w) {
      const c = el("canvas","");
      c.width = c.height = 76;
      drawActor(c.getContext("2d"), actors[w.id], 38, 108, { scale:3.2 });
      b.append(c);
    }
    const content = el("span","",label);
    if (desc) content.append(el("small","",desc));
    b.append(content);
    return b;
  }
  function prize(w) { return Math.min(50,cash[hero().id],cash[w.id]); }
  function raceTerms(w) {
    return prize(w) ? "На кону " + prize(w) + " ₽ с каждого" : "Заезд без ставки";
  }
  function pick(kind) {
    const others = roster().filter(w => w !== hero() && w.action?.type !== "injured");
    const poker = kind === "poker";
    const caption = poker ? "Позови от одного до пяти коллег за обеденный стол. Блайнды 5 и 10 ₽."
      : kind === "race" ? "Выбери соперника. Победитель забирает ставку проигравшего." : "Кому подстроить сюрприз?";
    const {list,wrap} = screen(names[kind], others.length ? caption : "Сегодня ты один. В начале нового дня отметь хотя бы одного коллегу.", true);
    if (!others.length) return;
    const picked = new Set();
    const invite = button("",() => begin(kind,[...picked]),"day-primary");
    const refresh = () => {
      invite.disabled = !picked.size;
      invite.textContent = picked.size ? "Позвать за стол · " + picked.size : "Выбери участников";
      others.forEach((w,i) => {
        const b = list.children[i];
        b.setAttribute("aria-pressed",String(picked.has(w)));
        b.disabled = picked.size >= 5 && !picked.has(w);
      });
    };
    for (const w of others) {
      const detail = poker ? cash[w.id] + " ₽" : kind === "race" ? raceTerms(w) : tricks.status(w);
      list.append(option(name(w),detail,() => {
        if (poker) {
          if (picked.has(w)) picked.delete(w);
          else picked.add(w);
          refresh();
        } else if (kind === "race") begin(kind,[w]);
        else prankMenu(w);
      },w));
    }
    if (poker) { wrap.append(invite); refresh(); }
  }
  function prankMenu(w) {
    const {list,wrap} = screen("Подлянки · " + name(w), tricks.status(w) + ". Если тебя заметят, жди ответного хода.");
    for (const trick of tricks.choices(w)) {
      const b = option(trick.label,trick.hint,() => begin("trick",[w],trick));
      b.disabled = trick.disabled;
      list.append(b);
    }
    wrap.append(button("Другой коллега",() => pick("trick"),"back"));
  }
  function open(kind) {
    if (job || !canStart()) return;
    api.endConversation();
    pick(kind);
  }
  function begin(kind, guests, trick) {
    if (dialog.open) close();
    if (job || !canStart()) return;
    api.endConversation();
    const group = [hero(), ...guests];
    const game = !!spots[kind];
    const walkers = game ? group : [hero()];
    job = { kind, group, walkers, trick, ready:new Set(), started:now() };
    api.reserve(group);
    sync();
    inform(game ? (kind === "poker" ? "Собираемся за обеденным столом…" : "Выходим на старт…")
      : kind === "repair" ? "Идём чинить компьютер…" : trick.label + " · " + name(guests[0]));
    sound("chat");
  }
  function release(text) {
    const old = job;
    job = undefined;
    playing = false;
    if (dialog.open) close();
    for (const w of old.walkers) {
      if (w.arrival === "activity") {
        // Stay on the valid entry path until a returning smoker crosses the door.
        if (w.action?.type === "entering") {
          w.arrival = "floor";
          continue;
        }
        w.path = [];
        w.arrival = null;
      }
      if (w !== hero() && people.includes(w) && !w.arrivingForWork && !w.seated && !w.action)
        walkTo(w,workplaces[w.id].exit,"seat");
    }
    pocket.textContent = cash[hero().id] + " ₽";
    const offended = people.filter(tricks.angry).map(name);
    if (old.kind === "poker" && offended.length) text += " Ждут извинений: " + offended.join(", ") + ".";
    inform(text);
    sync();
  }
  async function play(session) {
    playing = true;
    pause();
    const {kind,group} = session;
    const root = el("div","");
    sync();
    dialog.setAttribute("aria-label", names[kind]);
    dialog.replaceChildren(root);
    dialog.showModal();
    const stake = prize(group[1]);
    inform(kind === "poker" ? "За покерным столом" : "На трассе");
    const finish = (text,winner) => {
      if (job !== session) return;
      if (kind === "race" && group.some(w => w.id === winner)) {
        const loser = group.find(w => w.id !== winner);
        cash[loser.id] -= stake;
        cash[winner] += stake;
      }
      needs.stress = Math.max(0,needs.stress - 8);
      release(text || "Вернулись в офис");
    };
    const options = { root, players:group.map(card), finish, sound:(id) => sound(id || "yura") };
    try {
      if (kind === "poker") {
        const {startPoker} = await import("./office-poker.js?v=2");
        startPoker({ ...options,cash,debts,onDebt:tricks.debt });
      } else {
        const {startRace} = await import("./office-race.js?v=2");
        const bystanders = people.filter(w => !group.includes(w) && !api.unavailable(w)).map(card);
        startRace({ ...options, bystanders, prize:stake });
      }
    } catch (error) {
      console.error(error);
      finish("Не удалось открыть игру. Обнови страницу.");
    }
  }
  function step(time) {
    tricks.step(time, w => job?.group.includes(w));
    if (!job || playing) return;
    const {kind,group,walkers,ready,trick,started} = job;
    const present = roster();
    if (time - started > 20000 || group.some(w => !present.includes(w) || w.action?.type === "injured")) {
      release("Не получилось собраться. Попробуй ещё раз.");
      return;
    }
    for (const [i,w] of walkers.entries()) {
      if (ready.has(w) || w.arrival === "activity" || !people.includes(w) || w.arrivingForWork || api.unavailable(w)) continue;
      const point = spots[kind] ? project(...spots[kind][i])
        : kind === "repair" ? workplaces[w.id].exit : tricks.destination(group[1],trick);
      if (!walkTo(w,point,"activity")) {
        release("Сюда сейчас не пройти. Попробуй ещё раз.");
        return;
      }
    }
    if (api.sceneBusy() || ready.size !== walkers.length || group.some(w => !people.includes(w) || w.arrivingForWork || api.unavailable(w))) return;
    job.readyAt ??= time;
    if (time - job.readyAt < 560) return;
    if (spots[kind]) play(job);
    else if (kind === "repair") release(tricks.fix());
    else release(tricks.apply(group[1],trick,time));
  }
  function arrive(w) {
    if (!job?.walkers.includes(w)) return;
    job.ready.add(w);
    const target = job.trick?.id === "food" ? {x:0,y:w.position.y-50} : job.kind === "poker" ? project(24,42) : job.kind === "race" ? project(36,30)
      : workplaces[(job.group[1] || w).id].marker;
    w.facing = Math.sign(target.x - w.position.x) || 1;
    w.back = target.y < w.position.y;
  }
  return {
    mount, update, step, arrive, tricks,
    locked: () => !!job,
    holds:w => !!job?.group.includes(w) || tricks.holds(w),
    reaching:w => job?.ready.has(w) && !spots[job.kind],
    seated:w => job?.ready.has(w) && job.kind === "poker",
  };
}
