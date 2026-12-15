export function createOfficeStoryUI({ root, onChoose, onCancel }) {
  const document = root.ownerDocument;
  const make = (tag, className = "", text = "") => {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  };
  const title = make("h2", "story-title");
  title.id = "office-story-title";
  title.tabIndex = -1;
  const subtitle = make("p", "story-subtitle");
  const goal = make("p", "story-goal");
  const stats = make("dl", "story-stats");
  const log = make("ol", "story-log");
  log.setAttribute("role", "log");
  log.setAttribute("aria-label", "Записи по сюжету");
  log.tabIndex = 0;
  const choices = make("div", "story-choices");
  choices.setAttribute("aria-label", "Сюжетные действия");
  choices.setAttribute("role", "group");
  const notice = make("p", "story-notice");
  notice.setAttribute("role", "status");
  const cancel = make("button", "control story-cancel", "Отменить действие");
  cancel.type = "button";
  cancel.hidden = true;
  cancel.addEventListener("click", onCancel);
  const ending = make("div", "story-ending");
  ending.hidden = true;
  root.setAttribute("aria-labelledby", title.id);
  root.className = "story-panel";
  root.append(title, subtitle, goal, stats, log, notice, cancel, choices, ending);

  let choiceKey;
  let logKey;
  let statKey;
  const choiceButtons = new Map();

  function render(view, pending = false) {
    if (root.hidden) {
      title.textContent = view.title;
      root.hidden = false;
      title.focus();
    }
    if (subtitle.textContent !== view.subtitle) subtitle.textContent = view.subtitle;
    if (goal.textContent !== view.goal) goal.textContent = view.goal;

    const nextStats = JSON.stringify(view.stats);
    if (nextStats !== statKey) {
      stats.replaceChildren(...view.stats.map(({ label, value }) => {
        const group = make("div");
        group.append(make("dt", "", label), make("dd", "", value));
        return group;
      }));
      statKey = nextStats;
    }

    const nextLog = JSON.stringify(view.log);
    if (nextLog !== logKey) {
      log.replaceChildren(...view.log.map(({ speaker, text }) => {
        const row = make("li");
        if (speaker) row.append(make("strong", "", speaker));
        row.append(make("span", "", text));
        return row;
      }));
      log.scrollTop = log.scrollHeight;
      logKey = nextLog;
    }

    const nextChoices = JSON.stringify([view.choices, pending]);
    if (nextChoices !== choiceKey) {
      const currentIds = new Set(view.choices.map(({ id }) => id));
      for (const [id, entry] of choiceButtons) {
        if (currentIds.has(id)) continue;
        entry.button.remove();
        choiceButtons.delete(id);
      }
      for (const [index, { id, label, detail = "" }] of view.choices.entries()) {
        if (!choiceButtons.has(id)) {
          const button = make("button", "control story-choice");
          button.type = "button";
          button.dataset.choice = id;
          const heading = make("strong");
          const description = make("small");
          button.append(heading, description);
          button.addEventListener("click", () => onChoose(id));
          choiceButtons.set(id, { button, heading, description });
        }
        const { button, heading, description } = choiceButtons.get(id);
        button.disabled = pending;
        if (heading.textContent !== label) heading.textContent = label;
        if (description.textContent !== detail) description.textContent = detail;
        description.hidden = !detail;
        if (choices.children[index] !== button) choices.insertBefore(button, choices.children[index] ?? null);
      }
      cancel.hidden = !pending;
      choiceKey = nextChoices;
    }

    if (view.ending && ending.hidden) {
      choices.hidden = true;
      goal.hidden = true;
      cancel.hidden = true;
      setNotice("");
      const heading = make("h3", "", view.ending.title);
      heading.tabIndex = -1;
      const again = make("a", "control mode-link", "Начать заново");
      again.href = location.search;
      const workday = make("a", "control mode-link", "Обычный день");
      workday.href = "?mode=day";
      ending.append(heading, make("p", "", view.ending.text), again, workday);
      ending.hidden = false;
      heading.focus();
    }
  }

  function setNotice(text) {
    notice.textContent = text;
    notice.hidden = !text;
  }

  setNotice("");
  return { render, setNotice };
}
