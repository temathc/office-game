const officeHours = 600;
const calmRequired = 120;
const limits = { air: 35, draft: 57, noise: 62 };
const conditions = [
  { at: 0, heat: 16, wind: 7, street: 10, title: "Батареи шпарят", detail: "При закрытом окне воздух быстро становится тяжёлым." },
  { at: 55, heat: 12, wind: 29, street: 12, title: "Поднялся ветер", detail: "Открытое окно теперь сильнее продувает стол у прохода." },
  { at: 120, heat: 16, wind: 16, street: 46, title: "Начался созвон", detail: "Окно и вентилятор, направленный на столы, вместе заглушают разговор." },
  { at: 185, heat: 36, wind: 8, street: 14, title: "Все разогрели обед", detail: "Духота растёт даже с вентилятором. Поможет свежий воздух." },
  { at: 250, heat: 13, wind: 18, street: 71, title: "Во дворе разгружают мебель", detail: "Пока грузовик под окном, лучше гонять воздух в сторону двери." },
  { at: 325, heat: 16, wind: 26, street: 21, title: "Офис снова затих", detail: "Подойди к общему столу и предложи две минуты перемирия." },
];

const names = { yarik: "Ярик", oleg: "Олег", pasha: "Паша", artem: "Артём", sasha: "Саша", roman: "Роман", andrey: "Андрей" };
const windowLabels = { closed: "Закрыто", open: "Настежь", timer: "По таймеру" };
const fanLabels = { off: "Выключен", desks: "На столы", door: "К двери" };
const bound = (value) => Math.round(Math.max(0, Math.min(100, value)));

function showTime(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
}

export function createWindowStory({ heroId } = {}) {
  const freshAir = heroId === "yarik" ? "andrey" : "yarik";
  const coldSeat = heroId === "oleg" ? "roman" : "oleg";
  const fanOwner = heroId === "pasha" ? "sasha" : "pasha";
  const onCall = heroId === "artem" ? "andrey" : "artem";
  const desk = (id) => "desk:" + id;
  const log = [];
  const say = (id, text) => log.push({ speaker: names[id] ?? id, text });

  let time = 0;
  let remainder = 0;
  let stage = 0;
  let window = "open";
  let lastWindowChange = 0;
  let fan = "off";
  let moved = false;
  let trial = false;
  let calm = 0;
  let fights = 0;
  let nextFightAt = 8;
  let pressure = { air: 0, draft: 0, noise: 0 };
  let air = 62;
  let draft = 49;
  let noise = conditions[0].street;
  let ending = null;
  let intervention = null;

  say(freshAir, "Я окно открыл. Тут уже дышать нечем.");
  say(coldSeat, "А меня с моего стула сейчас нахер выдует.");
  say(fanOwner, "Принёс вентилятор. Можем направить его на столы или в проход.");

  function isOpen() {
    return window === "open" || (window === "timer" && (time - lastWindowChange) % 34 < 16);
  }

  function changeWindow(setting) {
    window = setting;
    lastWindowChange = time;
  }

  function choices() {
    if (ending) return [];
    const options = [];
    if (window !== "timer") options.push({ id: "timer", label: "Проветривать по таймеру", detail: "16 с открыто, 18 с закрыто.", target: "window" });
    if (window !== "closed") options.push({ id: "close", label: "Закрыть окно", detail: "Убрать сквозняк и шум с улицы.", target: "window" });
    if (window !== "open") options.push({ id: "open", label: "Открыть настежь", detail: "Быстро проветрить весь офис.", target: "window" });
    if (fan !== "door") options.push({ id: "fan-door", label: "Направить вентилятор к двери", detail: "Воздух пойдёт по проходу.", target: "fan" });
    if (fan !== "desks") options.push({ id: "fan-desks", label: "Направить вентилятор на столы", detail: "Станет свежее, но шумнее.", target: "fan" });
    if (fan !== "off") options.push({ id: "fan-off", label: "Выключить вентилятор", detail: "Станет тише.", target: "fan" });
    options.push(moved
      ? { id: "move", label: "Вернуть на прежнее место", detail: names[coldSeat] + " снова сядет у прохода.", target: "table" }
      : { id: "move", label: "Предложить место без сквозняка", detail: names[coldSeat] + " пересядет подальше от окна.", target: desk(coldSeat) });
    if (stage === conditions.length - 1 && !trial) options.push({ id: "trial", label: "Договориться о перемирии", detail: "Две минуты без новой ссоры.", target: "table" });
    return options;
  }

  function choose(id) {
    if (!choices().some((option) => option.id === id)) return false;
    switch (id) {
      case "timer":
        changeWindow("timer");
        say(freshAir, "Ладно. Открыли, проветрили, закрыли. Если таймер работает, я руками не трогаю.");
        break;
      case "close":
        changeWindow("closed");
        say(coldSeat, "Спасибо. А то я уже перепутал офис с остановкой.");
        break;
      case "open":
        changeWindow("open");
        say(freshAir, "Вот. Хоть запах вчерашней еды проветрится.");
        break;
      case "fan-door":
        fan = "door";
        say(fanOwner, "Развернул в проход. Воздух будет ходить вдоль столов.");
        break;
      case "fan-desks":
        fan = "desks";
        say(fanOwner, "Дует прямо на столы. Теперь хоть понятно, на что я потратил деньги.");
        break;
      case "fan-off":
        fan = "off";
        say(fanOwner, "Вырубил. У кого на созвоне переспрашивали про шум, можете продолжать.");
        break;
      case "move":
        moved = !moved;
        say(coldSeat, moved ? "Здесь хоть не продувает. Кружку только заберу." : "Вернусь обратно. Если опять задует, поговорим.");
        break;
      case "trial":
        trial = true;
        calm = 0;
        pressure = { air: 0, draft: 0, noise: 0 };
        say(onCall, "Две минуты работаем спокойно. Если кто-то не выдержит, начнём отсчёт заново.");
        break;
    }
    return true;
  }

  function fight(reason, open) {
    fights += 1;
    calm = 0;
    nextFightAt = time + 25;
    pressure = { air: 0, draft: 0, noise: 0 };
    if (reason === "air") {
      changeWindow("open");
      intervention = { sequence: fights, actor: freshAir, target: "window" };
      say(freshAir, "Всё, заебался глотать этот воздух. Открываю.");
    } else if (reason === "draft") {
      if (open) changeWindow("closed");
      else fan = "off";
      intervention = { sequence: fights, actor: coldSeat, target: open ? "window" : "fan" };
      say(coldSeat, open ? "Да сколько можно! Окно закрыл. У меня руки ледяные." : "Выключил вентилятор. Попробуй с ним целый день просидеть.");
    } else {
      const hasLoudFan = fan === "desks";
      if (hasLoudFan) fan = "off";
      else changeWindow("closed");
      intervention = { sequence: fights, actor: onCall, target: hasLoudFan ? "fan" : "window" };
      say(onCall, hasLoudFan ? "Я вентилятор вырубил. Мне на созвоне сказали, что слышно один мотор." : "Я закрыл окно. Из-за улицы ни хрена не слышно.");
    }
  }

  function step() {
    time += 1;
    const next = conditions[stage + 1];
    if (next?.at === time) {
      stage += 1;
      say("Офис", next.detail);
    }
    const current = conditions[stage];
    const open = isOpen();
    const airflow = fan === "door" ? 22 : fan === "desks" ? 16 : 0;
    const desiredAir = (open ? 91 : 45) - current.heat + airflow;
    const desiredDraft = (open ? 48 + current.wind : 0) + (fan === "desks" ? 45 : fan === "door" ? 4 : 0) - (moved ? 35 : 0);
    air += (bound(desiredAir) - air) * 0.075;
    draft += (bound(desiredDraft) - draft) * 0.14;
    noise = bound((open ? current.street : 4) + (fan === "desks" ? 28 : fan === "door" ? 10 : 0));

    pressure.air = air < limits.air ? pressure.air + 1 : 0;
    pressure.draft = draft > limits.draft ? pressure.draft + 1 : 0;
    pressure.noise = noise > limits.noise ? pressure.noise + 1 : 0;
    const issue = Object.keys(pressure).find((key) => pressure[key] >= 7);
    if (issue && time >= nextFightAt) fight(issue, open);
    else if (trial && !issue) calm += 1;

    if (calm >= calmRequired) {
      ending = {
        title: fights ? "Уговор держится" : "Договорились с первого раза",
        text: "Две минуты все спокойно работали. " + (fights
          ? "Успели поругаться, но в итоге подобрали режим, с которым офис готов жить."
          : "Никому не пришлось самому захлопывать окно, глушить вентилятор или идти за свитером."),
      };
    } else if (time >= officeHours) {
      ending = { title: "Перемирие сорвалось", text: "Офис так и не продержался две минуты без спора. На завтра коллеги принесли градусник, плед и удлинитель для вентилятора." };
    }
  }

  function advance(elapsedSeconds) {
    if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0 || ending) return;
    remainder += elapsedSeconds;
    while (remainder + 1e-8 >= 1 && !ending) {
      remainder -= 1;
      step();
    }
  }

  function view() {
    const current = conditions[stage];
    const next = conditions[stage + 1];
    let goal = current.detail;
    if (trial && !ending) goal = "Следи за воздухом, сквозняком и шумом. После ссоры отсчёт начнётся заново.";
    return {
      title: "Война за окно",
      subtitle: current.title + (next ? " · следующие условия через " + showTime(next.at - time) : ""),
      goal,
      stats: [
        { label: "До конца", value: showTime(officeHours - time) },
        { label: "Без ссор", value: trial ? showTime(calm) + " / 2:00" : "Перемирие впереди" },
        { label: "Свежий воздух", value: bound(air) + "%" + (air < limits.air ? " · душно" : "") },
        { label: "Сквозняк", value: bound(draft) + "%" + (draft > limits.draft ? " · дует" : "") },
        { label: "Шум", value: noise + "%" + (noise > limits.noise ? " · громко" : "") },
        { label: "Окно", value: windowLabels[window] + (window === "timer" ? (isOpen() ? " · открыто" : " · закрыто") : "") },
        { label: "Вентилятор", value: fanLabels[fan] },
      ],
      log: log.slice(-7),
      choices: choices(),
      ending,
    };
  }

  return {
    choose,
    advance,
    view,
    world: () => ({ windowOpen: isOpen(), fan, movedIds: moved ? [coldSeat] : [], intervention }),
  };
}
