import { actors, drawActor } from "./actors.js?v=10";

const blind = 10;
const streets = ["Префлоп", "Флоп", "Тёрн", "Ривер"];
const combinations = ["Старшая карта", "Пара", "Две пары", "Тройка", "Стрит", "Флеш", "Фулл-хаус", "Каре", "Стрит-флеш"];
const suits = ["♠", "♥", "♦", "♣"];
const rank = card => 2 + card % 13;
const suit = card => Math.floor(card / 13);
const sum = (players, key) => players.reduce((total, player) => total + player[key], 0);
const signed = n => n > 0 ? "+" + n : String(n);

function shuffledDeck() {
  const deck = Array.from({ length: 52 }, (_, index) => index);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function straightHigh(ranks) {
  const values = new Set(ranks);
  if (values.has(14)) values.add(1);
  let length = 0;
  for (let i = 14; i >= 1; i--) {
    length = values.has(i) ? length + 1 : 0;
    if (length === 5) return i + 4;
  }
  return 0;
}

// A category followed by five base-15 digits compares every kicker, including board ties.
function evaluate(cards) {
  const ranks = cards.map(rank).sort((a, b) => b - a);
  const unique = [...new Set(ranks)];
  const groups = count => unique.filter(r => ranks.filter(v => v === r).length >= count);
  const score = (kind, ...values) => {
    let value = kind;
    for (let i = 0; i < 5; i++) value = value * 15 + (values[i] || 0);
    return { kind, value, name: kind === 8 && values[0] === 14 ? "Флеш-рояль" : combinations[kind] };
  };
  const flush = suits.map((_, s) => cards.filter(c => suit(c) === s)).find(group => group.length >= 5);
  const suited = flush?.map(rank).sort((a, b) => b - a);
  const straightFlush = suited && straightHigh(suited);
  if (straightFlush) return score(8, straightFlush);
  const [four] = groups(4);
  if (four) return score(7, four, unique.find(v => v !== four));
  const [three] = groups(3);
  const pairs = groups(2);
  if (three && pairs.length > 1) return score(6, three, pairs.find(v => v !== three));
  if (suited) return score(5, ...suited);
  const straight = straightHigh(unique);
  if (straight) return score(4, straight);
  if (three) return score(3, three, ...unique.filter(v => v !== three).slice(0, 2));
  const [a, b] = pairs;
  if (b) return score(2, a, b, unique.find(v => v !== a && v !== b));
  if (a) return score(1, a, ...unique.filter(v => v !== a).slice(0, 3));
  return score(0, ...unique);
}

function settle(hand, cash) {
  const { seats, board, dealer } = hand;
  const live = seats.filter(p => !p.fold);
  hand.done = true;
  hand.show = live.length > 1;
  if (hand.show) for (const p of live) p.result = evaluate([...p.cards, ...board]);
  // Each stack boundary starts a side pot. Odd chips go clockwise from the button.
  const order = [...seats.slice(dealer + 1), ...seats.slice(0, dealer + 1)];
  let previous = 0;
  for (const level of [...new Set(seats.map(p => p.total))].sort((a, b) => a - b)) {
    const paid = order.filter(p => p.total >= level);
    const amount = (level - previous) * paid.length;
    previous = level;
    if (!amount) continue;
    const eligible = paid.filter(p => !p.fold);
    const best = Math.max(...eligible.map(p => p.result?.value ?? 0));
    const winners = eligible.filter(p => (p.result?.value ?? 0) === best);
    winners.forEach((p, index) => {
      p.payout += Math.floor(amount / winners.length) + Number(index < amount % winners.length);
    });
  }
  for (const p of seats) {
    cash[p.id] += p.payout;
    p.net = p.payout - p.total;
  }
}

function pay(p, amount, cash) {
  const paid = Math.min(amount, cash[p.id]);
  cash[p.id] -= paid;
  p.bet += paid;
  p.total += paid;
}

function deal(players, cash, dealer) {
  const deck = shuffledDeck();
  const seats = players.map(({ id, name }) => ({
    id, name, cards: [deck.pop(), deck.pop()], total: 0, bet: 0, payout: 0,
    fold: false, lastBet: null, action: "",
  }));
  const small = (dealer + (seats.length === 2 ? 0 : 1)) % seats.length;
  const big = (small + 1) % seats.length;
  pay(seats[small], blind / 2, cash);
  pay(seats[big], blind, cash);
  seats[small].action = "МБ";
  seats[big].action = "ББ";
  const hand = { seats, dealer, deck, board: [], street: 0, target: blind, increment: blind, turn: big };
  advance(hand, cash);
  return hand;
}

function advance(hand, cash) {
  const { seats, dealer, board, deck } = hand;
  const live = seats.filter(p => !p.fold);
  const active = live.filter(p => cash[p.id] > 0);
  while (live.length > 1) {
    // No betting against an all-in opponent beyond matching the actual contribution.
    if (active.length === 1) hand.target = Math.max(...live.map(p => p.bet));
    for (let n = 0; n < seats.length; n++) {
      hand.turn = (hand.turn + 1) % seats.length;
      const p = seats[hand.turn];
      if (active.includes(p) && (p.bet < hand.target || (active.length > 1 && p.lastBet === null))) return;
    }
    if (hand.street === 3) break;
    hand.street++;
    board.push(...deck.splice(hand.street === 1 ? -3 : -1));
    hand.target = 0;
    hand.increment = blind;
    hand.turn = dealer;
    for (const p of seats) {
      p.lastBet = null;
      p.bet = 0;
      if (!p.fold && cash[p.id]) p.action = "";
    }
  }
  settle(hand, cash);
}

function options(hand, cash) {
  const p = hand.seats[hand.turn];
  const max = p.bet + cash[p.id];
  const cost = Math.min(cash[p.id], hand.target - p.bet);
  const min = Math.min(max, hand.target + hand.increment);
  const raise = max > hand.target && (p.lastBet === null || hand.target - p.lastBet >= hand.increment)
    && hand.seats.some(other => other !== p && !other.fold && other.bet + cash[other.id] > hand.target);
  return { p, cost, min, max, raise };
}

function play(hand, cash, action, to) {
  const { p, cost, min, max, raise } = options(hand, cash);
  if (action === "fold") {
    p.fold = true;
    p.action = "Пас";
  } else {
    if (action === "raise" && raise && Number.isInteger(to) && to >= min && to <= max) {
      pay(p, to - p.bet, cash);
      p.action = hand.target ? "Рейз" : "Ставка";
      hand.increment = Math.max(hand.increment, to - hand.target);
      hand.target = to;
    } else {
      pay(p, cost, cash);
      p.action = cost ? "Колл" : "Чек";
    }
    if (!cash[p.id]) p.action = "Ва-банк";
    p.lastBet = hand.target;
  }
  advance(hand, cash);
}

const styles = {
  roman:  { label: "Напористый", risk: .18, bluff: .22 },
  oleg:   { label: "Осторожный", risk: -.09, bluff: .02 },
  yarik:  { label: "Блефует", risk: .04, bluff: .3 },
  andrey: { label: "Расчётливый", risk: -.04, bluff: .06 },
  artem:  { label: "Терпеливый", risk: -.07, bluff: .1 },
  yura:   { label: "Рисковый", risk: .14, bluff: .14 },
  pasha:  { label: "Любит колл", risk: .12, bluff: .03 },
  sasha:  { label: "Хитрый", risk: .02, bluff: .18 },
};
const styleOf = p => styles[p.id] ?? styles.andrey;

function bot(hand, cash) {
  const { p, cost, min, max, raise } = options(hand, cash);
  const { risk, bluff } = styleOf(p);
  const [a, b] = p.cards.map(rank);
  const { kind } = evaluate([...p.cards, ...hand.board]);
  const pot = sum(hand.seats, "total");
  const strength = hand.street ? [.08, .42, .65, .78, .87, .92, .97, .99, 1][kind] + Math.max(a, b) / 140
    : (a + b) / 48 + (a === b ? .36 : suit(p.cards[0]) === suit(p.cards[1]) ? .07 : 0);
  const nerve = strength + risk + (Math.random() - .5) * .28;
  const pressure = cost / (pot + cost) + .3 * cost / cash[p.id];
  const feint = nerve < .58 && pressure < .3 && Math.random() < bluff;
  if (raise && (feint || (nerve > .63 && Math.random() < .36 + risk))) {
    const target = hand.target + blind * Math.ceil(pot / blind * (.3 + Math.random() * .4));
    p.bluffed ||= feint;
    play(hand, cash, "raise", Math.min(max, Math.max(min, target)));
  } else {
    play(hand, cash, cost && nerve < pressure + .12 ? "fold" : "call");
  }
}

function cardFace(card) {
  if (card === undefined) return '<span class="pk-card pk-gap" aria-hidden="true"></span>';
  const s = suit(card);
  const r = rank(card);
  const face = r <= 10 ? r : "JQKA"[r - 11];
  const label = [null, null, "Двойка", "Тройка", "Четвёрка", "Пятёрка", "Шестёрка", "Семёрка", "Восьмёрка", "Девятка", "Десятка", "Валет", "Дама", "Король", "Туз"][r];
  return `<span class="pk-card ${s === 1 || s === 2 ? "pk-red" : ""}" role="img"
    aria-label="${label} ${["пик", "червей", "бубен", "треф"][s]}">${face}<b>${suits[s]}</b></span>`;
}

function pocket(p, reveal) {
  if (!p) return cardFace() + cardFace();
  if (reveal) return p.cards.map(cardFace).join("");
  return '<span class="pk-card pk-back"></span>'.repeat(2);
}

function button(action, label, primary = false, disabled = false) {
  return `<button type="button" class="${primary ? "pk-primary" : ""}" data-pk="${action}" ${disabled ? "disabled" : ""}>${label}</button>`;
}

function portrait(id, pose = "") {
  return `<canvas width="76" height="76" data-actor="${id}" class="${pose}" aria-hidden="true"></canvas>`;
}

function slam() {
  const lines = ["Я вообще-то по столу чекал!", "Так, а стол тоже в банке был?", "Сдавайте заново, я моргнул!", "У этой колоды баг!"];
  return `<div class="pk-slam"><div>${portrait("roman", "up")}${portrait("roman", "hit")}</div>
    <strong>БАХ!</strong> Роман стукнул по столу. «${lines[Math.floor(Math.random() * lines.length)]}»</div>`;
}

export function startPoker({ root, players, cash, debts, finish, sound, onDebt }) {
  const [hero, ...others] = players;
  const dialog = root.closest("dialog");
  let hand;
  let dealer = -1;
  let number = 0;
  let timer;
  let closed = false;
  let notice = "";
  let showLedger = false;

  root.innerHTML = `<div class="pk-game">
    <div class="pk-top"><h2>Техасский холдем</h2><small>Блайнды 5 / 10 ₽</small>${button("leave", "В офис")}</div>
    <div class="pk-table"></div>
    <div class="pk-news" role="status" aria-live="polite"></div>
    <div class="pk-controls"></div>
  </div>`;
  const table = root.querySelector(".pk-table");
  const news = root.querySelector(".pk-news");
  const controls = root.querySelector(".pk-controls");
  const participants = () => players.filter(p => cash[p.id] > 0);
  const loans = () => Object.values(debts).reduce((a, b) => a + b, 0);
  const lenders = () => [
    ...others,
    ...Object.keys(debts).filter(id => debts[id] && actors[id] && !players.some(p => p.id === id))
      .map(id => ({ id, name: actors[id].name })),
  ];
  const seat = player => hand?.seats.find(p => p.id === player.id);
  const playing = () => hand && !hand.done;
  const tag = p => p && p === hand.seats[hand.dealer] ? '<i class="pk-dealer" title="Дилер">D</i>' : "";
  const balance = p => `<span class="pk-money">${cash[p.id]} ₽</span>`;

  function rival(player) {
    const p = seat(player);
    const current = playing() && p && p === hand.seats[hand.turn];
    let status = styleOf(player).label;
    if (p && hand.done) status = p.fold ? "Пас" : p.result?.name || "Без вскрытия";
    else if (p) status = current ? "Ходит" : p.action || status;
    else if (!cash[player.id] || hand) status = "Вне раздачи";
    return `<div class="pk-rival ${current ? "pk-now" : ""} ${p?.fold || (!p && hand) ? "pk-out" : ""}">
      <div class="pk-name">${portrait(player.id)}<div><strong>${player.name}${tag(p)}</strong>${balance(player)}</div></div>
      <div class="pk-hole">${pocket(p, p?.result)}</div>
      <small>${status}${p?.bet && playing() ? " " + p.bet : ""}${p && hand.done ? " · " + signed(p.net) : ""}</small>
    </div>`;
  }

  function paintTable() {
    const p = seat(hero);
    const board = hand?.board ?? [];
    const stage = hand ? `№${number} · ${hand.done ? "Итог" : streets[hand.street]}` : "Общие карты";
    const strength = p && !p.fold ? evaluate([...p.cards, ...board]).name : "";
    table.innerHTML = `<div class="pk-rivals">${others.map(rival).join("")}</div>
      <div class="pk-pot"><span>${stage}</span><strong>Банк ${hand ? sum(hand.seats, "total") : 0} ₽</strong></div>
      <div class="pk-board">${Array.from({ length: 5 }, (_, i) => cardFace(board[i])).join("")}</div>
      <div class="pk-hero">
        <div class="pk-name">${portrait(hero.id)}<div><strong>${hero.name}${tag(p)}</strong>${balance(hero)}</div></div>
        <div class="pk-hole">${pocket(p, true)}</div>
        <div><strong>${p?.fold ? "Пас" : strength || "Ваши карты"}</strong>
          <small>${playing() ? "Ставка " + p.bet + " ₽" : p ? "Итог " + signed(p.net) + " ₽" : "По 2 на руки"}</small></div>
      </div>`;
  }

  function result() {
    const winners = hand.seats.filter(p => p.payout && p.net >= 0);
    const winnerText = winners.map(p => `${p.name} ${signed(p.net)} ₽${p.result ? " (" + p.result.name.toLowerCase() + ")" : ""}`).join(", ");
    const bluffs = hand.seats.filter(p => p.bluffed).map(p => p.name);
    return (hand.show ? "Вскрытие" : "Все остальные сбросили карты") + " · " + winnerText
      + (bluffs.length ? ". Блеф в раздаче · " + bluffs.join(", ") : "");
  }

  function betting() {
    const { cost, min, max, raise } = options(hand, cash);
    const call = cost ? (cost === cash[hero.id] ? "Ва-банк " : "Колл ") + cost + " ₽" : "Чек";
    const verb = hand.target ? "Рейз до " : "Ставка ";
    return `<div class="pk-actions">${button("fold", "Пас")}${button("call", call, true)}
      ${raise ? `<input type="range" min="${min}" max="${max}" value="${min}" aria-label="Сумма ставки на этом круге">
        ${button("raise", (min === max ? "Ва-банк " : verb) + min + " ₽")}${min < max ? button("all", "Ва-банк") : ""}` : ""}
    </div>`;
  }

  function ledger() {
    return lenders().map(({ id, name }, index) => {
      const debt = debts[id] || 0;
      const amount = Math.min(100, cash[id] - blind);
      const repay = Math.min(debt, cash[hero.id]);
      return `<div class="pk-line" data-lender="${index}"><strong>${name}</strong>
        ${debt ? `Долг ${debt} ₽ ${button("pay", repay ? "Вернуть " + repay + " ₽" : "Вернуть", false, !repay)}${button("refuse", "Не возвращать")}`
          : amount > 0 ? button("borrow", "Занять " + amount + " ₽") : "Нет свободных денег"}
        </div>`;
    }).join("");
  }

  function transfer(id, name, action) {
    const debt = debts[id] || 0;
    if (action === "refuse") {
      onDebt?.(id,true);
      notice = `${name} обиделся. Верните ${debt} ₽, иначе в офисе он может отомстить.`;
      return;
    }
    const amount = action === "pay" ? -Math.min(debt, cash[hero.id]) : Math.min(100, cash[id] - blind);
    if ((action === "borrow" && (debt || amount <= 0)) || !amount) return;
    cash[id] -= amount;
    cash[hero.id] += amount;
    debts[id] = debt + amount;
    if (!debts[id]) {
      delete debts[id];
      onDebt?.(id,false);
    }
    notice = amount > 0 ? `${name} одолжил вам ${amount} ₽.` : `Вы вернули ${-amount} ₽. Осталось вернуть ${debts[id] || 0} ₽.`;
  }

  function render(justEnded = false) {
    paintTable();
    let message = "";
    if (playing()) {
      const p = hand.seats[hand.turn];
      const { cost } = options(hand, cash);
      message = hand.turn ? "Ходит " + p.name : "Ваш ход · " + (cost ? "для колла нужно " + cost + " ₽" : "можно сделать чек");
      controls.innerHTML = hand.turn ? "" : betting();
    } else {
      const canPlay = cash[hero.id] > 0 && participants().length > 1;
      message = notice || (hand ? result() : "Соберите лучшую пятёрку из двух своих карт и пяти общих.");
      if (!canPlay) message += cash[hero.id] ? " У соперников закончились деньги." : " Для новой раздачи нужен заём.";
      controls.innerHTML = `<div class="pk-actions">
        ${button("deal", hand ? "Следующая раздача" : "Раздать карты", true, !canPlay)}
        ${button("ledger", (showLedger ? "Скрыть займы" : "Займы") + (loans() ? " · долг " + loans() + " ₽" : ""))}
        </div>${showLedger ? ledger() : ""}`;
    }
    news.textContent = message;
    if (justEnded && hand.seats.some(p => p.id === "roman" && p.net < 0)) {
      news.insertAdjacentHTML("beforeend", slam());
      sound("roman");
    }
    for (const canvas of root.querySelectorAll("canvas")) {
      const actor = actors[canvas.dataset.actor];
      if (actor) drawActor(canvas.getContext("2d"), actor, canvas.className ? 30 : 38, 108, { scale: 3.2, arm: canvas.className });
    }
  }

  function proceed() {
    while (playing() && hand.seats[0].fold) bot(hand, cash);
    render(hand.done);
    if (playing() && hand.turn !== 0) timer = setTimeout(() => {
      bot(hand, cash);
      proceed();
    }, 420);
  }

  function leave(event) {
    event?.preventDefault();
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    // Fold at the next decision. An all-in hand keeps its claim to the pot.
    while (playing()) {
      if (hand.turn === 0) play(hand, cash, "fold");
      else bot(hand, cash);
    }
    dialog?.removeEventListener("cancel", leave);
    root.removeEventListener("click", click);
    root.removeEventListener("input", updateBet);
    finish(`Покер · на руках ${cash[hero.id]} ₽${loans() ? ", долг " + loans() + " ₽" : ""}.`);
  }

  function updateBet(event) {
    const input = event.target;
    if (input.type !== "range") return;
    const label = input.value === input.max ? "Ва-банк " : hand.target ? "Рейз до " : "Ставка ";
    controls.querySelector('[data-pk="raise"]').textContent = label + input.value + " ₽";
  }

  function click(event) {
    const control = event.target.closest("[data-pk]");
    if (!control || control.disabled || closed) return;
    const action = control.dataset.pk;
    sound();
    if (action === "leave") return leave();
    if (playing()) {
      if (hand.turn !== 0) return;
      const to = action === "all" ? options(hand, cash).max : Number(controls.querySelector("input")?.value);
      play(hand, cash, action === "all" ? "raise" : action, to);
      proceed();
    } else if (action === "deal") {
      const funded = participants();
      if (!cash[hero.id] || funded.length < 2) return;
      do dealer = (dealer + 1) % players.length;
      while (!cash[players[dealer].id]);
      hand = deal(funded, cash, funded.indexOf(players[dealer]));
      number++;
      showLedger = false;
      notice = "";
      proceed();
    } else {
      if (action === "ledger") showLedger = !showLedger;
      else {
        const lender = lenders()[Number(control.closest("[data-lender]").dataset.lender)];
        transfer(lender.id, lender.name, action);
      }
      render();
    }
  }

  dialog?.addEventListener("cancel", leave);
  root.addEventListener("click", click);
  root.addEventListener("input", updateBet);
  render();
  return leave;
}
