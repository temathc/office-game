import { createLineCycle, greetings, highFiveReplies, replies, roundReplies } from "./office-dialogue-lines.js?v=5";

const choices = ["Камень", "Ножницы", "Бумага"];
const results = {
  win: "Ты выиграл",
  draw: "Ничья",
  loss: "Коллега выиграл",
};

export function createConversationPanel({ root, onRound, onHighFive, onClose, random = Math.random }) {
  const document = root.ownerDocument;
  const nextGreeting = createLineCycle(greetings, random, "greeting");
  const nextHighFiveReply = createLineCycle(highFiveReplies, random, "high-five");
  const nextReply = Object.fromEntries(Object.entries(replies)
    .map(([id, lines]) => [id, createLineCycle(lines, random, `reply:${id}`)]));
  const nextRoundReply = Object.fromEntries(Object.entries(roundReplies)
    .map(([outcome, lines]) => [outcome, createLineCycle(lines, random, `round:${outcome}`)]));
  root.classList.add("conversation-panel");
  const titleId = root.id + "-title";
  root.setAttribute("aria-labelledby", titleId);

  function element(tag, className = "", text = "") {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }

  function speech(name, line) {
    const block = element("p", "conversation-speech");
    block.append(element("strong", "", name), element("span", "", line));
    return block;
  }

  root.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || root.hidden) return;
    event.preventDefault();
    event.stopPropagation();
    onClose();
  });

  function show(titleText, closeText, ...contents) {
    const header = element("div", "conversation-header");
    const title = element("h2", "", titleText);
    title.id = titleId;
    title.tabIndex = -1;
    const close = element("button", "control conversation-close", closeText);
    close.type = "button";
    close.addEventListener("click", () => onClose());
    header.append(title, close);
    root.replaceChildren(header, ...contents);
    root.hidden = false;
    title.focus();
  }

  function choose(colleagues, onPick) {
    if (!colleagues.length) {
      notice("В этот день ты в офисе один", "Закрыть");
      return;
    }
    const list = element("div", "conversation-choices conversation-colleagues");
    for (const { id, name } of colleagues) {
      const option = element("button", "control", name);
      option.type = "button";
      option.addEventListener("click", () => onPick(id));
      list.append(option);
    }
    show("С кем поговорить?", "Закрыть", list);
  }

  function notice(line, closeText = "Отмена") {
    const status = element("p", "conversation-speech", line);
    status.setAttribute("role", "status");
    show("Разговор", closeText, status);
  }

  function open({ playerName, partnerName, partnerId }) {
    const greeting = nextGreeting();
    const reply = nextReply[partnerId]();
    const round = element("fieldset", "conversation-game");
    round.append(element("legend", "", "Камень, ножницы, бумага"));
    const buttons = element("div", "conversation-choices");
    const status = element("p", "conversation-result");
    status.setAttribute("role", "status");
    status.tabIndex = -1;
    let played = false;
    for (const [index, choice] of choices.entries()) {
      const option = element("button", "control", choice);
      option.type = "button";
      option.addEventListener("click", () => {
        if (played || root.hidden) return;
        played = true;
        const rival = Math.floor(random() * choices.length);
        const outcome = index === rival ? "draw" : (index + 1) % choices.length === rival ? "win" : "loss";
        const line = nextRoundReply[outcome]();
        buttons.hidden = true;
        status.append(element("strong", "", results[outcome]),
          element("span", "", `${playerName} — ${choice.toLowerCase()}. ${partnerName} — ${choices[rival].toLowerCase()}.`),
          element("span", "", line));
        status.focus();
        onRound({ outcome, line });
      });
      buttons.append(option);
    }
    round.append(buttons, status);
    const highFive = element("button", "control conversation-high-five", "Дать пять");
    highFive.type = "button";
    highFive.addEventListener("click", () => {
      if (highFive.disabled || root.hidden) return;
      highFive.disabled = true;
      highFive.textContent = "Дали пять";
      onHighFive(nextHighFiveReply());
    });
    show("Разговор", "Закончить", speech(playerName, greeting), speech(partnerName, reply), highFive, round);
    return { greeting, reply };
  }

  function hide() {
    root.hidden = true;
    root.replaceChildren();
  }

  return { choose, notice, open, hide };
}
