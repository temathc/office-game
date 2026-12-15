import { drawActor } from "./actors.js?v=9";

const needs = [
  ["hunger", "Голод", "запас сытости", 100],
  ["thirst", "Жажда", "запас воды", 100],
  ["toilet", "Туалет", "потребность", 0],
  ["stress", "Стресс", "уровень", 0],
  ["fatigue", "Усталость", "уровень", 0],
];

const dayActions = [
  ["talk", "Поговорить"],
  ["nap", "Вздремнуть"],
  ["toilet", "В туалет"],
  ["home", "Уйти домой"],
];

export function createOfficeDayUI({ root, actors, onStart, onAction, storyTitle }) {
  const document = root.ownerDocument;
  const playable = Object.keys(actors).filter((id) => id !== "klara");
  const meters = new Map();
  const actionButtons = [];
  let windowReaction;

  function element(tag, className = "", text = "") {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }

  function control(label, className = "control") {
    const button = element("button", className, label);
    button.type = "button";
    return button;
  }

  function heading(label) {
    const title = element("h2", "day-title", label);
    title.tabIndex = -1;
    title.id = "day-ui-title";
    return title;
  }

  function showSetup(...items) {
    root.className = "day-ui day-setup";
    root.hidden = false;
    root.replaceChildren(...items);
    items[0].focus();
  }

  function chooseColleagues(heroId) {
    const title = heading("Кто придёт в офис?");
    const selection = element("div", "day-selection");
    const selected = element("p", "day-note", `Выбран герой «${actors[heroId].name}»`);
    const form = element("form", "day-colleague-form");
    const colleagues = element("fieldset", "day-colleagues");
    colleagues.append(element("legend", "sr-only", "Коллеги на этот день"));
    const checkboxes = playable.filter((id) => id !== heroId).map((id) => {
      const label = element("label", "day-colleague");
      const checkbox = element("input");
      checkbox.type = "checkbox";
      checkbox.value = id;
      checkbox.name = "colleagues";
      label.append(checkbox, element("span", "", actors[id].name));
      colleagues.append(label);
      return checkbox;
    });
    const selectAll = control("Все");
    selectAll.setAttribute("aria-label", "Выбрать всех коллег");
    selectAll.addEventListener("click", () => {
      for (const checkbox of checkboxes) checkbox.checked = true;
    });
    selection.append(selected, selectAll);
    const start = control("Начать день", "control day-primary");
    start.type = "submit";
    const tip = element("p", "day-note game-tip", "Для покера, гонок и подлянок выбери хотя бы одного коллегу.");
    form.append(colleagues, tip, start);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (start.disabled) return;
      start.disabled = true;
      onStart(heroId, checkboxes.filter(({ checked }) => checked).map(({ value }) => value));
    });
    showSetup(title, selection, form);
  }

  function chooseHero() {
    const title = heading(storyTitle || "Выбери героя на день");
    const choices = element("div", "day-heroes");
    for (const id of playable) {
      const actor = actors[id];
      const button = control("", `hero ${id}`);
      const portrait = element("canvas");
      portrait.width = portrait.height = 76;
      portrait.setAttribute("aria-hidden", "true");
      const context = portrait.getContext("2d");
      if (context) drawActor(context, actor, 38, 108, { scale: 3.2 });
      button.append(portrait, element("strong", "", actor.name));
      button.addEventListener("click", () => {
        if (storyTitle) onStart(id, playable.filter((other) => other !== id));
        else chooseColleagues(id);
      });
      choices.append(button);
    }
    if (storyTitle) showSetup(title, element("p", "day-note", "Выбери, за кого играть."), choices);
    else showSetup(title, choices);
  }

  function showDay(heroId) {
    const title = heading(actors[heroId].name);
    const scales = element("div", "day-needs");
    const actions = element("div", "day-actions");
    actions.setAttribute("role", "group");
    actions.setAttribute("aria-label", "Действия героя");
    meters.clear();
    actionButtons.length = 0;
    for (const [id, label, meaning, initial] of needs) {
      const scale = element("div", `day-need day-need-${id}`);
      const readout = element("div", "day-readout");
      const number = element("span", "day-value", String(initial));
      number.setAttribute("aria-hidden", "true");
      readout.append(element("span", "", label), number);
      const meter = element("meter");
      meter.min = 0;
      meter.max = 100;
      meter.value = initial;
      meter.setAttribute("aria-label", `${label}, ${meaning}`);
      scale.append(readout, meter);
      scales.append(scale);
      meters.set(id, { meter, number });
    }
    for (const [id, label] of dayActions) {
      const button = control(label);
      button.addEventListener("click", () => onAction(id));
      actions.append(button);
      actionButtons.push(button);
    }
    windowReaction = control("Выстрелить");
    windowReaction.hidden = true;
    windowReaction.addEventListener("click", () => onAction("window-reaction"));
    actions.append(windowReaction);
    root.className = "day-ui day-running";
    root.replaceChildren(title, scales, element("p", "day-reserves", "Голод и жажда показывают запас еды и воды."), actions);
    title.focus();
  }

  function updateNeeds(values) {
    for (const [id, { meter, number }] of meters) {
      const value = Math.round(values[id]);
      if (meter.value === value) continue;
      meter.value = value;
      number.textContent = String(value);
    }
  }

  function setActions(enabled) {
    for (const button of actionButtons) button.disabled = !enabled;
  }

  function setWindowReaction(visible, disabled) {
    if (!windowReaction) return;
    windowReaction.hidden = !visible;
    windowReaction.disabled = disabled;
  }

  function showEnd(title = "Рабочий день окончен") {
    const again = element("a", "control day-primary", "Начать новый день");
    again.href = "?mode=day";
    showSetup(heading(title), again);
  }

  root.setAttribute("aria-labelledby", "day-ui-title");
  chooseHero();
  return { showDay, updateNeeds, setActions, setWindowReaction, showEnd };
}
