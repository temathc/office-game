import { prankLines } from "./office-prank-lines.js";
import { createActivities } from "./office-activities.js?v=4";
import { actors, actorScale, drawActor } from "./actors.js?v=10";
import { createNavigation } from "./navigation.js";
import { boundary, obstacles, project, props, room, targets as originalTargets } from "./room.js?v=6";
import { paintOffice } from "./office-scene.js?v=15";
import { extraTargets, workplaces } from "./workplaces.js?v=14";
import { fanRevealDuration, paintLanding, paintPocketFan, paintSmoking, paintSmokingAnnex, paintVentilation } from "./office-actions.js?v=13";
import { paintComputerGame } from "./computer-game-art.js";
import { createOfficeAuto } from "./office-auto.js";
import { playActionSound } from "./game-sounds.js?v=21";
import { createCleaningVisit } from "./cleaning-visit.js";
import { createMedicVisit } from "./office-medics.js";
import { paintTeaCup, teaDuration, teaPourDuration } from "./tea-art.js";
import { dayFood, dayWater, paintDayMeal, paintDayToilet, paintDayWater } from "./office-day-art.js";
import { createOfficeDayUI } from "./office-day-ui.js?v=7";
import { createConversationPanel } from "./office-conversation.js?v=8";
import { findTalkPoint } from "./office-talk-route.js";
import { busySofaReplies, createLineCycle, napReplies } from "./office-dialogue-lines.js?v=5";
import { dialogueAudioFile } from "./office-dialogue-audio.js?v=5";
import { binOpening, deskSmokeTiming, paintDeskStick, paintDeskVapor, stickEffectDuration } from "./desk-smoking.js?v=2";
import { createOfficeStoryUI } from "./office-story-ui.js?v=3";
import { createWindowStory } from "./story-window.js?v=2";
import { paintSpeakerLight, speakerTarget } from "./office-speaker.js?v=2";
import { createOfficeMusic } from "./office-music.js";

const width = 1536;
const height = 1024;
const speed = 255;
const windowDuration = 600;
const announcementDuration = 2100;
const sittingDuration = 270;
const reactionDuration = 16000;
const reactionPoint = project(40, 26);
const reactionLineDuration = 2200;
const reactionVoiceDeadline = 3800;
const windowShotsFile = "assets/window-shots.wav";
// Shot onsets measured from the start of the trimmed clip.
const windowShotMoments = [1500, 1842];
const windowImpactMoment = windowShotMoments[1] + 70;
const speakerTrackFile = "assets/dinastiya-from-59.mp3";
const deskSmokers = new Set(["oleg", "andrey", "yura", "pasha", "sasha"]);
const deskSmokingDelay = () => 3300 + Math.random() * 8500;
const coldLine = "заебали, холодно же";
const closingSpeakers = ["roman", "oleg", "andrey", "artem", "yura", "pasha", "sasha"];
const closingVoiceVersions = { oleg: 4, andrey: 4, pasha: 4, yura: 3, sasha: 3 };
const lines = {
  roman: { text: "Обожаю Россию", file: "assets/roman.wav?v=4" },
  yura: { text: "Ауди ахуенная машина", file: "assets/yura.wav?v=4" },
  "yura-fresh-air": { text: "обожаю свежий воздух", file: "assets/yura-fresh-air.wav" },
  klara: { text: "да тут и так чисто, хули от меня надо", file: "assets/klara.wav?v=3" },
  yarik: { text: "объявляется проветривание", file: "assets/yarik.wav" },
  pasha: { text: "сейчас будем гонять воздух", file: "assets/pasha.wav?v=3" },
  ...Object.fromEntries(closingSpeakers.map((id) => ["close-" + id, {
    text: coldLine,
    file: `assets/close-${id}.wav?v=${closingVoiceVersions[id] ?? 2}`,
  }])),
};
const dialogueVoiceVersions = { roman: 3, oleg: 3, andrey: 3, artem: 2, yura: 2, pasha: 3, sasha: 2 };
const targets = { ...originalTargets, ...extraTargets };
const params = new URLSearchParams(location.search);
const storyMode = params.get("story") === "window";
const dayMode = storyMode || params.get("mode") === "day";
const dayDoor = targets.andrey;
const dayAnnexPath = targets.sasha.outsidePath.slice(0, -1);
const toiletPath = [...dayAnnexPath, project(2, 66.1)];
const homeExit = project(-8, 62);
const dayDurations = { water: 1400, food: 2000, toilet: 1800 };
const napDuration = 4400;
const talkDuration = 15000;
const highFiveContactDelay = 270;
const highFiveDuration = 720;
const nextNapReply = createLineCycle(napReplies, Math.random, "nap");
const nextBusySofaReply = createLineCycle(busySofaReplies, Math.random, "busy-sofa");
const needRates = [["hunger", -.30], ["thirst", -.45], ["toilet", .38], ["stress", .20], ["fatigue", .26]];
const needs = dayMode ? { hunger: 100, thirst: 100, toilet: 0, stress: 0, fatigue: 0 } : null;
const cabinet = props.cabinet;
const shelfFront = cabinet.x + cabinet.w;
const shelfStart = cabinet.y;
const shelfEnd = shelfStart + cabinet.d * .47;
const kettleY = shelfStart + cabinet.d * .22;
const teaStation = {
  label: "Заварить чай",
  approach: project(shelfFront + 2.55, kettleY),
  marker: project(shelfFront, kettleY, 14.5),
  shape: [project(shelfFront, shelfStart, 18), project(shelfFront, shelfEnd, 18),
    project(shelfFront, shelfEnd, 11), project(shelfFront, shelfStart, 11)],
};
const storyPoints = new Map([
  ["window", targets.yarik.approach],
  ["fan", targets.pasha.approach],
  ["table", dayFood.approach],
]);
const storyDiningSeat = { ...dayFood, exit: dayFood.approach };
const stage = document.querySelector("#stage");
const artwork = document.querySelector("#office-art");
const boothArtwork = document.querySelector("#booth-art");
const paintForeground = paintOffice(document.querySelector("#room"), artwork, boothArtwork, { day: dayMode });
const scene = document.querySelector("#scene").getContext("2d");
const target = document.querySelector("#target");
const deskTarget = document.querySelector("#desk-target");
const windowTarget = document.querySelector("#window-target");
const teaTarget = document.querySelector("#tea-target");
const waterTarget = document.querySelector("#water-target");
const foodTarget = document.querySelector("#food-target");
const napTarget = document.querySelector("#nap-target");
const speakerButton = document.querySelector("#speaker-target");
const storyWaypoint = storyMode ? document.querySelector("#story-waypoint") : null;
const quipBubble = document.querySelector("#day-quip");
const bubbles = {
  roman: document.querySelector("#speech"),
  yura: document.querySelector("#yura-speech"),
  klara: document.querySelector("#klara-speech"),
  window: document.querySelector("#window-speech"),
  yarik: document.querySelector("#yarik-speech"),
  pasha: document.querySelector("#pasha-speech"),
};
const names = document.querySelector("#names");
const hint = document.querySelector("#hint");
const heroName = document.querySelector("#hero-name");
const status = document.querySelector("#status");
const mute = document.querySelector("#mute");
const autoButton = document.querySelector("#auto");
const cleaningButton = document.querySelector("#cleaning");
const indoors = document.querySelector("#indoors");
const chooser = document.querySelector("#chooser");
const hud = document.querySelector("#hud");
const buttons = [...document.querySelectorAll(".hero")];
const navigation = createNavigation({ boundary, obstacles });
const cleaningVisit = createCleaningVisit(navigation, targets.andrey, moveWorker);
const medicVisit = createMedicVisit(navigation, targets.andrey, moveWorker);

const workers = Object.fromEntries(Object.entries(workplaces).map(([id, desk]) => [id, {
  id,
  position: { ...desk.seat },
  facing: desk.facing,
  back: desk.back,
  seated: true,
  path: [],
  stride: 0,
  arrival: null,
  action: null,
}]));
const people = dayMode ? [] : Object.values(workers);
const autopilot = createOfficeAuto(Object.keys(workers));
const arrivals = [];
let deskSticks = [];
const floorCorner = project(0, room.depth);
const floorNext = project(1, room.depth);
const floorSlope = (floorNext.y - floorCorner.y) / (floorNext.x - floorCorner.x);
const wanderStops = [];
for (let x = 6; x <= 62; x += 5) {
  for (let y = 6; y <= 56; y += 5) {
    const point = project(x, y);
    if (navigation.isWalkable(point)) wanderStops.push(point);
  }
}
function createNameTag(id) {
  const clickable = dayMode && !storyMode && id !== "klara";
  const tag = document.createElement(clickable ? "button" : "span");
  tag.className = "name-tag";
  tag.textContent = actors[id].name;
  tag.hidden = true;
  if (clickable) {
    tag.type = "button";
    tag.disabled = true;
    setLabel(tag, `${actors[id].name}. Поговорить`);
    tag.addEventListener("click", (event) => {
      event.stopPropagation();
      requestTalk(workers[id]);
    });
  }
  names.append(tag);
  return tag;
}
for (const worker of Object.values(workers)) worker.tag = createNameTag(worker.id);
const visitorTag = createNameTag("klara");

let selected;
let mode = dayMode ? "setup" : "manual";
let frame = 0;
let deskSmokeTimer;
let lastFrame = 0;
let muted = false;
let audio;
const recordings = new Map();
const dialogueRecordings = new Map();
const voices = new Map();
let voiceQueueEnd = 0;
let dialogueQueue = Promise.resolve();
let voiceGeneration = 0;
let windowOpen = false;
let windowOpenedAt = -Infinity;
let windowMotion;
let windowSpeaker;
let windowIncident;
let windowShotsRecording;
let windowShotsSource;
let conversation;
let pendingTalk;
let quip;
let talkHitAreas = [];
let story;
let storyEnded = false;
let storyDisplayAt = 0;
let storyWorld;
let storyIntervention = 0;
let pendingStoryChoice;
document.querySelector("#day-sidebar").hidden = !dayMode;
const dayRoot = dayMode ? document.querySelector("#day-ui") : null;
const dayUI = dayMode ? createOfficeDayUI({
  root: dayRoot,
  actors,
  onStart: startDay,
  onAction: chooseDayAction,
  storyTitle: storyMode ? "Война за окно" : undefined,
}) : null;
const storyUI = storyMode ? createOfficeStoryUI({
  root: document.querySelector("#office-story"),
  onChoose: chooseStoryAction,
  onCancel: cancelStoryAction,
}) : null;
const conversationPanel = dayMode ? createConversationPanel({
  root: document.querySelector("#conversation-panel"),
  onRound: finishConversationRound,
  onHighFive: startHighFive,
  onClose: () => endConversation(true),
}) : null;
// Keep office timers on one clock while a modal game owns the controls.
let pausedAt = null;
let pauseTotal = 0;
const gameNow = () => (pausedAt ?? performance.now()) - pauseTotal;
const sceneBusy = () => ["announce","shots"].includes(windowIncident?.phase);
const activities = dayMode && !storyMode ? createActivities({
  people, needs, smokers:deskSmokers, now:gameNow, hero:() => selected,
  roster:() => [...people,...arrivals.map(a => a.worker)],
  walkTo, endConversation, sound:playEffect, sync:syncControls,
  quip: (worker, line) => showSpokenQuip(worker, line, gameNow(), 4000),
  sceneBusy,
  canStart() {
    if (!canControlHero() || dayTripLocked() || (isOnLanding(selected) && selected.action?.type !== "smoke")) return false;
    if (sceneBusy()) {
      showQuip(selected,"Секунду, тут такое происходит…");
      return false;
    }
    enableAudio();
    return true;
  },
  unavailable(w) {
    return w === conversation?.partner || inWindowReaction(w) || w.arrivingForWork ||
      ["leaving","entering","injured","window","sit"].includes(w.action?.type) ||
      (w.action?.type === "slam" && !w.action.hit);
  },
  reserve(group) {
    if (windowIncident?.phase === "offer" &&
        (group.includes(windowIncident.yura) || group.includes(windowIncident.andrey))) cancelWindowReaction();
  },
  pause() {
    pausedAt = performance.now();
    stopVoices();
  },
  resume() {
    pauseTotal += performance.now() - pausedAt;
    pausedAt = null;
    lastFrame = 0;
    scheduleFrame();
  },
}) : null;
const music = createOfficeMusic({
  root: document.querySelector("#music-player"),
  getAudio: () => audio,
  enableAudio,
  loadTrack: () => decodeRecording(speakerTrackFile),
  onChange: () => {
    syncControls();
    scheduleFrame();
  },
  onError: () => message("Не удалось загрузить музыку"),
});

const message = (text) => { status.textContent = text; };
const place = (element, x, y) => {
  element.style.setProperty("--x", (100 * x / width) + "%");
  element.style.setProperty("--y", (100 * y / height) + "%");
};

function enableAudio() {
  if (muted || !window.AudioContext) return;
  audio ??= new AudioContext();
  audio.resume().catch(() => {});
  for (const [id, { file }] of Object.entries(lines)) {
    if (!recordings.has(id)) recordings.set(id, decodeRecording(file));
  }
  if (dayMode && !storyMode && !windowShotsRecording) {
    windowShotsRecording = decodeRecording(windowShotsFile).then((buffer) => {
      if (!buffer) windowShotsRecording = undefined;
      return buffer;
    });
  }
}

function decodeRecording(file) {
  return fetch(file)
    .then((response) => response.ok ? response.arrayBuffer() : null)
    .then((bytes) => bytes && audio.decodeAudioData(bytes))
    .catch(() => null);
}

function loadDialogueRecording(worker, text) {
  const file = dialogueAudioFile(worker.id, text);
  if (!file) return null;
  const cached = dialogueRecordings.get(file);
  if (cached) {
    dialogueRecordings.delete(file);
    dialogueRecordings.set(file, cached);
    return cached;
  }
  const version = dialogueVoiceVersions[worker.id];
  const pending = decodeRecording(version ? `${file}?v=${version}` : file).then((buffer) => {
    if (!buffer && dialogueRecordings.get(file) === pending) dialogueRecordings.delete(file);
    return buffer;
  });
  dialogueRecordings.set(file, pending);
  if (dialogueRecordings.size > 48) dialogueRecordings.delete(dialogueRecordings.keys().next().value);
  return pending;
}

function stopMatchingVoices(matches) {
  for (const [voice, info] of voices) {
    if (!matches(info)) continue;
    voice.stop();
    voices.delete(voice);
  }
  voiceQueueEnd = Math.max(0, ...[...voices.values()].map(({ end }) => end));
}

function stopVoices(keepVisitor = false) {
  voiceGeneration += 1;
  dialogueQueue = Promise.resolve();
  stopMatchingVoices(({ id }) => !keepVisitor || id !== "klara");
}

function queueVoice(id, buffer, session) {
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.destination);
  source.onended = () => voices.delete(source);
  const start = Math.max(audio.currentTime + .12, voiceQueueEnd);
  const end = start + buffer.duration;
  voiceQueueEnd = end + .18;
  voices.set(source, { id, end: voiceQueueEnd, session });
  source.start(start);
  return { start, end };
}

function playEffect(id) {
  if (!muted) playActionSound(audio, id);
}

function speak(worker, { line = worker.id, bubble = bubbles[worker.id], sound = line === worker.id } = {}) {
  const text = lines[line].text;
  bubble.textContent = text;
  const anotherSpeaker = Object.values(bubbles).some((other) => other !== bubble && !other.hidden);
  place(bubble, worker.position.x, worker.position.y - (anotherSpeaker ? 205 : 143));
  bubble.hidden = false;
  message(actors[worker.id].name + " говорит «" + text + "»");
  if (sound) playEffect(worker.id);
  if (muted) return;
  const action = worker.action;
  return recordings.get(line)?.then((buffer) => {
    if (!buffer || muted || mode === "ended" || worker.action !== action || audio.state !== "running") return;
    const { start, end } = queueVoice(worker.id, buffer);
    const now = gameNow();
    const voiceEndsAt = now + (end - audio.currentTime) * 1000 + 200;
    if (action.type === "window" && action.open && !action.soundStarted) {
      action.movesAt = Math.max(action.movesAt, voiceEndsAt);
      windowMotion.start = action.movesAt;
      action.doneAt = action.movesAt + windowDuration;
    } else if (Number.isFinite(action.doneAt)) {
      action.doneAt = Math.max(action.doneAt, voiceEndsAt);
    }
    if (action.type === "fan" && !action.fanStarted) {
      action.revealAt = Math.max(action.revealAt, now + (start - audio.currentTime) * 1000 + 650);
    }
  });
}

function setLabel(element, label) {
  element.title = label;
  element.setAttribute("aria-label", label);
}

function setTarget(element, item, label = item.label) {
  const left = Math.min(...item.shape.map((point) => point.x));
  const top = Math.min(...item.shape.map((point) => point.y));
  const boxWidth = Math.max(...item.shape.map((point) => point.x)) - left;
  const boxHeight = Math.max(...item.shape.map((point) => point.y)) - top;
  const clip = item.shape.map(({ x, y }) =>
    (100 * (x - left) / boxWidth) + "% " + (100 * (y - top) / boxHeight) + "%");
  place(element, left, top);
  element.style.setProperty("--w", (100 * boxWidth / width) + "%");
  element.style.setProperty("--h", (100 * boxHeight / height) + "%");
  element.style.setProperty("--marker-x", (100 * (item.marker.x - left) / boxWidth) + "%");
  element.style.setProperty("--marker-y", (100 * (item.marker.y - top) / boxHeight) + "%");
  element.style.clipPath = "polygon(" + clip.join(", ") + ")";
  setLabel(element, label);
}

function isOnLanding(worker) {
  return ["leaving", "smoke", "entering", "toilet"].includes(worker.action?.type);
}

function usesAnnex(worker) {
  return isOnLanding(worker) && (worker.id === "sasha" || worker.action.annex);
}

function canControlHero() {
  return !!selected && !activities?.locked() && !storyEnded && selected.action?.type !== "injured" && !inWindowReaction(selected) &&
    (mode === "manual" || mode === "day");
}

function dayTripLocked() {
  return mode === "day" && (selected?.arrival === "go-home" || !!selected?.action?.dayExit);
}

function canUseSpeaker(worker) {
  return canControlHero() && selected === worker && worker.id === "sasha" &&
    !dayTripLocked() && !isOnLanding(worker);
}

function canOpenWindow(worker) {
  return worker.id === "yarik" || worker.id === "andrey";
}

function canReactToWindow(worker, now = gameNow()) {
  return mode === "day" && !activities?.holds(worker) && windowIncident?.phase === "offer" && worker === windowIncident.yura &&
    now < windowIncident.until && windowOpen && !windowMotion && !isOnLanding(worker) &&
    (worker !== selected || !dayTripLocked());
}

function inWindowReaction(worker) {
  return (windowIncident?.phase === "announce" || windowIncident?.phase === "shots") &&
    (worker === windowIncident.yura || worker === windowIncident.andrey);
}

function syncControls() {
  const manual = canControlHero();
  const playingDay = mode === "day";
  const tripLocked = dayTripLocked();
  speakerButton.hidden = !canUseSpeaker(selected);
  setLabel(speakerButton, music.playing ? "Выключить музыку" : "Включить музыку");
  if (dayMode) {
    stage.hidden = hud.hidden = !playingDay;
    cleaningButton.hidden = !playingDay || !!storyMode;
    dayUI.setActions(manual && !tripLocked &&
      (!isOnLanding(selected) || selected.action.type === "smoke"));
    activities?.update(manual && !tripLocked && (!isOnLanding(selected) || selected.action?.type === "smoke"));
    dayUI.setWindowReaction(manual && canReactToWindow(selected), selected?.arrival === "window-reaction");
  }
  autoButton.setAttribute("aria-pressed", String(mode === "auto"));
  autoButton.textContent = mode === "auto" ? "Авто-режим включён" : "Авто-режим";
  for (const button of buttons) button.disabled = mode !== "manual";
  for (const worker of people) worker.tag.classList.toggle("active", manual && selected === worker);
  document.body.classList.toggle("playing", manual && !tripLocked);
  const injured = selected?.action?.type === "injured";
  const reacting = inWindowReaction(selected);
  heroName.textContent = manual || injured || reacting ? actors[selected.id].name : "";
  waterTarget.hidden = foodTarget.hidden = !manual || !playingDay || !!storyMode || tripLocked || isOnLanding(selected);
  napTarget.hidden = foodTarget.hidden || selected.id === "oleg";
  if (!manual || tripLocked) {
    target.hidden = deskTarget.hidden = windowTarget.hidden = teaTarget.hidden = indoors.hidden = true;
    hint.textContent = activities?.locked() ? (pausedAt !== null ? "Офис на паузе" : "Герои готовятся. Слева можно отменить действие.") : tripLocked ? (selected.arrival === "go-home" || selected.action?.dayExit === "home"
      ? "Герой уходит домой" : "Герой вышел в туалет")
      : mode === "returning" ? "Все возвращаются за свои столы"
      : mode === "auto" ? "Герои ходят по офису и сами выполняют свои действия"
      : reacting ? (windowIncident.phase === "announce" ? "Юра говорит" : "Юра стреляет")
      : injured ? "Андрею помогают врачи"
      : storyEnded ? "Сюжет завершён"
      : "Выбери героя, чтобы им управлять";
    return;
  }
  if (storyMode) {
    target.hidden = windowTarget.hidden = teaTarget.hidden = indoors.hidden = true;
    deskTarget.hidden = selected.seated || selected.action?.type === "sit";
    hint.textContent = "Клик по полу задаёт маршрут. Сюжетные действия находятся в панели.";
    return;
  }
  const outside = selected.action?.type === "smoke";
  const atComputer = selected.action?.type === "gaming" || selected.action?.game === true;
  const fanOn = selected.action?.type === "fan";
  const movingThroughDoor = isOnLanding(selected) && !outside;
  target.hidden = isOnLanding(selected) || atComputer || fanOn || (selected.id === "yarik" && !!windowMotion);
  deskTarget.hidden = selected.seated || selected.action?.type === "sit" || movingThroughDoor;
  windowTarget.hidden = (!windowOpen && selected.id !== "andrey") || !!windowMotion ||
    selected.id === "yarik" || movingThroughDoor;
  if (!windowTarget.hidden) setLabel(windowTarget, windowOpen ? "Закрыть окно" : "Открыть окно");
  teaTarget.hidden = isOnLanding(selected);
  indoors.hidden = !outside;
  if (selected.id === "yarik") setLabel(target, windowOpen ? "Закрыть окно" : "Открыть окно");
  hint.textContent = canReactToWindow(selected) ? "Андрей открыл окно. У Юры появилось действие."
    : !windowTarget.hidden ? (windowOpen ? "Голубая метка у окна закрывает его" : "Голубая метка у окна открывает его")
    : outside ? "Войди в офис или кликни по своему столу"
    : selected.action?.nap ? "Герой отдыхает. Усталость снизится после сна"
    : selected.arrival === "nap" ? "Герой идёт к дивану"
    : !speakerButton.hidden ? "Кликни по колонке на столе Саши, чтобы включить или выключить музыку"
    : playingDay && (people.length > 1 || arrivals.length) ? "Нажми на коллегу или его имя, чтобы поговорить"
    : selected.seated ? "Кликни по полу, чтобы пойти, или по розовой метке у шкафа, чтобы заварить чай"
    : atComputer ? "Кликни по полу, чтобы встать, или по зелёной метке, чтобы вернуться за свой стол"
    : "Жёлтая метка запускает действие, зелёная ведёт к столу, розовая к чайнику";
}

function choose(id) {
  if (mode !== "manual") return;
  enableAudio();
  selectHero(workers[id]);
}

function selectHero(worker) {
  selected = worker;
  const { id } = worker;
  setTarget(target, targets[id]);
  if (dayMode && id === "oleg") setLabel(target, "Вздремнуть на диване");
  setTarget(deskTarget, workplaces[id], "Сесть за свой стол");
  for (const button of buttons) button.setAttribute("aria-pressed", String(button.value === id));
  syncControls();
  scheduleFrame();
}

function startDay(heroId, colleagueIds) {
  if (mode !== "setup" || !Object.hasOwn(workers, heroId)) return;
  const coworkers = Object.keys(workers).filter((id) => id !== heroId && colleagueIds.includes(id));
  const now = gameNow();
  people.push(workers[heroId]);
  mode = "day";
  if (storyMode) {
    people.push(...coworkers.map((id) => workers[id]));
    story = createWindowStory({ heroId });
    dayRoot.hidden = true;
    enableAudio();
    selectHero(workers[heroId]);
    renderStory(now);
    return;
  }
  for (const [index, id] of coworkers.entries()) {
    const path = navigation.findPath(dayDoor.approach, workplaces[id].exit);
    if (!path) continue;
    arrivals.push({ worker: workers[id], path, at: now + 500 + index * 750 });
  }
  dayUI.showDay(heroId);
  activities.mount();
  dayUI.updateNeeds(needs);
  enableAudio();
  autopilot.start(now);
  selectHero(workers[heroId]);
}

function bringInColleagues(now) {
  while (arrivals[0]?.at <= now) {
    const { worker, path } = arrivals.shift();
    Object.assign(worker.position, dayDoor.outside);
    worker.facing = 1;
    worker.back = true;
    worker.seated = false;
    worker.path = [dayDoor.outsideDoor, dayDoor.threshold, dayDoor.approach, ...path];
    worker.arrival = "seat";
    worker.action = { type: "entering" };
    worker.arrivingForWork = true;
    people.push(worker);
  }
}

function walkPrefix(worker) {
  const type = worker.action?.type;
  const door = targets[worker.id];
  if (type === "smoke") return [...door.outsidePath.slice(0, -1).reverse(), door.threshold, door.approach];
  if (type === "gaming") return [targets.artem.exit];
  return navigation.isWalkable(worker.position) ? [] : [worker.storySeat?.exit ?? workplaces[worker.id].exit];
}

function walkTo(worker, point, arrival) {
  if (inWindowReaction(worker)) return false;
  if (worker === selected && arrival === "seat" && activities?.tricks.needsFix()) {
    remindRepair(worker);
    return false;
  }
  if (worker === selected && dayTripLocked()) return false;
  const type = worker.action?.type;
  if (type === "leaving" || type === "entering" || type === "window" || type === "injured") return false;
  if (type === "slam" && !worker.action.hit && mode !== "returning") return false;
  if ((type === "sleep" || type === "fan") && arrival === "action") return false;
  if ((worker.seated || (type === "sit" && !worker.action.game)) && arrival === "seat") return false;
  if ((type === "gaming" || worker.action?.game) && arrival === "action") return false;
  const prefix = walkPrefix(worker);
  const start = prefix.at(-1) ?? worker.position;
  const path = navigation.findPath(start, point, { snap: arrival === "floor" });
  if (!path) {
    if (worker === selected && canControlHero() && arrival !== "floor") message("Сюда сейчас не пройти");
    return false;
  }
  if (windowIncident?.phase === "offer" && worker === windowIncident.andrey) cancelWindowReaction();
  if (worker === selected && pendingStoryChoice && arrival !== "story-choice") clearStoryChoice();
  if (worker === selected && arrival !== "talk") endConversation();
  worker.path = [...prefix, ...path];
  worker.seated = false;
  worker.action = type === "smoke" ? { type: "entering" } : null;
  worker.arrival = arrival;
  if (bubbles[worker.id]) bubbles[worker.id].hidden = true;
  if (worker === selected) syncControls();
  scheduleFrame();
  return true;
}

function storyApproach(targetId) {
  if (!targetId.startsWith("desk:")) return storyPoints.get(targetId);
  const colleague = workers[targetId.slice(5)];
  if (!colleague) return null;
  const from = walkPrefix(selected).at(-1) ?? selected.position;
  const seat = colleague.storySeat ?? workplaces[colleague.id];
  return findTalkPoint(navigation, from, colleague.position, seat.exit);
}

function chooseStoryAction(id) {
  if (!story || storyEnded || pendingStoryChoice) return;
  const choice = story.view().choices.find((item) => item.id === id);
  if (!choice) return;
  storyUI.setNotice("");
  if (choice.target) {
    const point = storyApproach(choice.target);
    if (!point || !walkTo(selected, point, "story-choice")) {
      storyUI.setNotice("Сюда сейчас не пройти. Попробуй другое действие.");
      return;
    }
    pendingStoryChoice = choice;
    place(storyWaypoint, point.x, point.y);
    storyWaypoint.hidden = false;
    storyUI.setNotice("Герой идёт к месту действия.");
  } else {
    story.choose(id);
  }
  renderStory(gameNow());
}

function clearStoryChoice(stopWalk = false) {
  if (stopWalk && selected.arrival === "story-choice") {
    selected.arrival = null;
    selected.path = [];
  }
  pendingStoryChoice = undefined;
  storyWaypoint.hidden = true;
  storyUI.setNotice("");
}

function cancelStoryAction() {
  if (!pendingStoryChoice) return;
  clearStoryChoice(true);
  renderStory(gameNow());
}

function renderStory(now) {
  const view = story.view();
  if (view.ending && !storyEnded) {
    storyEnded = true;
    clearStoryChoice(true);
    music.close();
    syncControls();
  }
  storyUI.render(view, !!pendingStoryChoice);
  updateStoryWorld(now);
  storyDisplayAt = now + 200;
}

function updateStoryWorld(now) {
  storyWorld = story.world();
  const { intervention, windowOpen: wantsWindowOpen, movedIds } = storyWorld;
  const interveningWorker = intervention && workers[intervention.actor];
  if (interveningWorker && intervention.sequence !== storyIntervention) {
    storyIntervention = intervention.sequence;
    if (interveningWorker !== selected) walkTo(interveningWorker, storyPoints.get(intervention.target), "story-intervene");
  }
  if (windowMotion?.story && now >= windowMotion.start + windowDuration) {
    windowOpen = windowMotion.open;
    windowMotion = undefined;
  }
  const approachingWindow = intervention?.target === "window" && interveningWorker?.arrival === "story-intervene";
  if (!windowMotion && !approachingWindow && wantsWindowOpen !== windowOpen) {
    windowMotion = { start: now, open: wantsWindowOpen, story: true };
    playEffect("yarik");
  }
  for (const worker of people) {
    if (worker === selected || worker.arrival === "story-intervene" || worker.action?.type === "story-intervene") continue;
    const desk = movedIds.includes(worker.id) ? storyDiningSeat : workplaces[worker.id];
    if (desk === worker.storySeatPlan) continue;
    const atOwnDesk = desk === workplaces[worker.id] && worker.seated && !worker.storySeat && !worker.path.length;
    if (atOwnDesk || walkTo(worker, desk.exit, "story-seat")) worker.storySeatPlan = desk;
  }
}

function canTalkTo(worker) {
  if (mode !== "day" || storyMode || !canControlHero() || worker === selected ||
      worker === windowIncident?.andrey || worker.arrivingForWork || dayTripLocked() ||
      (isOnLanding(selected) && selected.action?.type !== "smoke") || selected.action?.type === "window" ||
      (selected.action?.type === "slam" && !selected.action.hit)) return false;
  const action = worker.action;
  return !action || action.type === "gaming" || (action.type === "fan" && action.fanStarted);
}

function showTalkChoices() {
  endConversation();
  const colleagues = [...people, ...arrivals.map(({ worker }) => worker)]
    .filter((worker) => worker !== selected)
    .map(({ id }) => ({ id, name: actors[id].name }));
  conversationPanel.choose(colleagues, (id) => requestTalk(workers[id]));
}

function requestTalk(partner) {
  if (mode !== "day" || conversation?.partner === partner || pendingTalk === partner) return;
  if (people.includes(partner) && canTalkTo(partner)) {
    talkTo(partner);
    return;
  }
  endConversation();
  pendingTalk = partner;
  conversationPanel.notice(`${actors[partner.id].name} пока занят. Герой подойдёт, когда коллега освободится.`);
}

function talkTo(partner) {
  const from = walkPrefix(selected).at(-1) ?? selected.position;
  const nearby = partner.seated ? workplaces[partner.id].exit
    : partner.action?.type === "gaming" ? targets.artem.exit : undefined;
  const point = findTalkPoint(navigation, from, partner.position, nearby);
  endConversation();
  if (!point || !walkTo(selected, point, "talk")) {
    conversationPanel.notice("Сюда сейчас не подойти. Мебель опять победила.", "Закрыть");
    return;
  }
  enableAudio();
  partner.stride = 0;
  conversation = { partner, captions: [] };
  conversationPanel.notice("Герой идёт к коллеге. Собеседник ждёт на месте.");
}

function showQuip(worker, line, now = gameNow(), until = now + 3100, session) {
  quip = { worker, until, session };
  quipBubble.textContent = line;
  scheduleFrame();
  return quip;
}

function speakDialogue(turns, { session, caption } = {}) {
  if (muted || !audio) return;
  const generation = voiceGeneration;
  const ready = Promise.all(turns.map(({ worker, line }) => loadDialogueRecording(worker, line)));
  dialogueQueue = dialogueQueue.then(() => ready).then((buffers) => {
    if (muted || generation !== voiceGeneration || mode !== "day" || audio.state !== "running" ||
        (session ? conversation !== session : quip !== caption)) return;
    const now = gameNow();
    for (const [index, buffer] of buffers.entries()) {
      if (!buffer) continue;
      const { worker, line } = turns[index];
      const { start, end } = queueVoice(worker.id, buffer, session);
      const at = now + (start - audio.currentTime) * 1000;
      const until = now + (end - audio.currentTime) * 1000 + 350;
      if (session) {
        session.until = Math.max(session.until, until + 650);
        session.captions.push({ worker, line, at, until });
      } else {
        caption.until = Math.max(caption.until, until);
      }
    }
  }).catch(() => {});
}

function remindRepair(worker) {
  if (quip?.worker === worker && quipBubble.textContent === prankLines.repair) return;
  showSpokenQuip(worker, prankLines.repair);
}

function showSpokenQuip(worker, line, now = gameNow(), duration = 3100) {
  const caption = showQuip(worker, line, now, now + duration);
  speakDialogue([{ worker, line }], { caption });
}

function advanceDialogueCaptions(now) {
  while (conversation?.captions[0]?.at <= now) {
    const { worker, line, until } = conversation.captions.shift();
    if (now < until) showQuip(worker, line, now, until, conversation);
  }
}

function startConversation(worker, now) {
  if (!conversation) return;
  const { partner } = conversation;
  const dx = partner.position.x - worker.position.x;
  if (Math.abs(dx) > 1) worker.facing = Math.sign(dx);
  worker.back = partner.position.y < worker.position.y - Math.abs(dx) * .28;
  conversation.until = now + talkDuration;
  const { greeting, reply } = conversationPanel.open({
    playerName: actors[worker.id].name,
    partnerName: actors[partner.id].name,
    partnerId: partner.id,
  });
  showQuip(partner, reply, now, undefined, conversation);
  speakDialogue([{ worker, line: greeting }, { worker: partner, line: reply }], { session: conversation });
  needs.stress = Math.max(0, needs.stress - 28);
  playEffect("chat");
  message("Герой поговорил с коллегой. Стресс снизился");
}

function finishConversationRound({ line }) {
  if (!conversation?.until) return;
  const now = gameNow();
  conversation.until = Math.max(conversation.until, now + 4500);
  showQuip(conversation.partner, line, now, undefined, conversation);
  speakDialogue([{ worker: conversation.partner, line }], { session: conversation });
  needs.stress = Math.max(0, needs.stress - 10);
  playEffect("chat");
}

function startHighFive(line) {
  if (!conversation?.until || conversation.highFive) return;
  const now = gameNow();
  conversation.highFive = { start: now, line, hit: false };
  conversation.until = Math.max(conversation.until, now + 4200);
}

function advanceHighFive(now) {
  const highFive = conversation?.highFive;
  if (!highFive || highFive.hit || now - highFive.start < highFiveContactDelay) return;
  highFive.hit = true;
  activities?.tricks.forgive(conversation.partner);
  needs.stress = Math.max(0, needs.stress - 8);
  showQuip(conversation.partner, highFive.line, now, undefined, conversation);
  speakDialogue([{ worker: conversation.partner, line: highFive.line }], { session: conversation });
  playEffect("high-five");
  message("Герои дали пять. Стресс снизился");
}

function endConversation(restoreFocus = false) {
  if (!conversationPanel) return;
  const session = conversation;
  const partner = conversation?.partner ?? pendingTalk;
  conversation = undefined;
  pendingTalk = undefined;
  if (session) stopMatchingVoices((voice) => voice.session === session);
  if ((session && quip?.session === session) || (partner && quip?.worker === partner)) quip = undefined;
  if (selected?.arrival === "talk") {
    const entering = selected.action?.type === "entering";
    selected.arrival = entering ? "floor" : null;
    if (!entering) selected.path = [];
  }
  conversationPanel.hide();
  if (restoreFocus && partner && !partner.tag.hidden && !partner.tag.disabled) partner.tag.focus();
}

function sofaOccupied(worker) {
  return people.some((other) => other !== worker && (other.action?.type === "sleep" || other.arrival === "nap" ||
    (other.id === "oleg" && other.arrival === "action")));
}

function chooseNap() {
  if (mode !== "day" || dayTripLocked() || selected.arrival === "nap" || selected.action?.nap) return;
  enableAudio();
  if (sofaOccupied(selected)) {
    showSpokenQuip(selected, nextBusySofaReply());
    return;
  }
  walkTo(selected, targets.oleg.approach, "nap");
}

function chooseDayAction(action) {
  if (mode !== "day" || !canControlHero() || dayTripLocked() || selected.action?.type === action) return;
  if (action === "window-reaction") {
    if (canReactToWindow(selected) && selected.arrival !== action) {
      enableAudio();
      walkTo(selected, reactionPoint, action);
    }
    return;
  }
  if (action === "talk") {
    showTalkChoices();
    return;
  }
  if (action === "nap") {
    chooseNap();
    return;
  }
  const approach = { water: dayWater.approach, food: dayFood.approach, toilet: dayDoor.approach, home: dayDoor.approach };
  const arrival = { toilet: "go-toilet", home: "go-home" }[action] ?? action;
  if (!Object.hasOwn(approach, action) || selected.arrival === arrival) return;
  enableAudio();
  if (selected.action?.type === "smoke" && (action === "home" || action === "toilet")) {
    leaveForDayAction(selected, action, true);
    return;
  }
  walkTo(selected, approach[action], arrival);
}

function leaveForDayAction(worker, action, fromSmoking = false) {
  const goingHome = action === "home";
  if (fromSmoking) {
    const alreadyOnAnnex = worker.id === "sasha";
    const annexPath = dayAnnexPath.slice(1);
    worker.path = goingHome
      ? [...(alreadyOnAnnex ? annexPath.reverse() : []), homeExit]
      : [...(alreadyOnAnnex ? annexPath.slice(-1) : annexPath), toiletPath.at(-1)];
  } else {
    worker.path = [dayDoor.threshold, ...(goingHome ? [...dayDoor.outsidePath, homeExit] : toiletPath)];
  }
  worker.action = { type: "leaving", dayExit: action, annex: !goingHome || worker.id === "sasha" };
  worker.arrival = goingHome ? "finish-day" : "toilet";
  syncControls();
  scheduleFrame();
}

function finishDay(title = "Рабочий день окончен") {
  mode = "ended";
  endConversation();
  stopVoices();
  stopWindowShots();
  music.close();
  dayUI.showEnd(title);
  syncControls();
  message(title);
}

function offerWindowReaction(andrey, now) {
  const yura = workers.yura;
  if (mode !== "day" || storyMode || andrey.id !== "andrey" || windowIncident || activities?.locked() ||
      (!people.includes(yura) && !arrivals.some(({ worker }) => worker === yura))) return;
  windowIncident = { phase: "offer", andrey, yura, until: now + reactionDuration, nextAttempt: now + 2000 };
}

function cancelWindowReaction() {
  const { yura } = windowIncident;
  if (yura.arrival === "window-reaction") {
    yura.path = [];
    yura.arrival = null;
  }
  if (yura.action?.type === "window-announce") {
    yura.action = null;
    bubbles.yura.hidden = true;
  }
  windowIncident = undefined;
  syncControls();
}

function startWindowReaction(yura, now) {
  if (!canReactToWindow(yura, now)) return;
  const { andrey } = windowIncident;
  endConversation();
  windowIncident.phase = "announce";
  yura.facing = Math.sign(andrey.position.x - yura.position.x) || 1;
  yura.back = false;
  const action = { type: "window-announce", start: now, doneAt: now + reactionLineDuration };
  yura.action = action;
  const playback = speak(yura, { line: "yura-fresh-air", sound: false });
  if (playback) {
    action.waitForVoiceUntil = now + reactionVoiceDeadline;
    const ready = () => { action.waitForVoiceUntil = undefined; };
    playback.then(ready, ready);
  }
  syncControls();
}

function stopWindowShots() {
  if (!windowShotsSource) return;
  windowShotsSource.stop();
  windowShotsSource = undefined;
}

function startWindowShots(now, buffer) {
  const { yura } = windowIncident;
  windowIncident.shotsAt = now;
  yura.action = { type: "window-flash", start: now, doneAt: now + windowImpactMoment + 320 };
  if (!muted && buffer && audio?.state === "running") {
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(audio.destination);
    source.onended = () => {
      source.disconnect();
      if (windowShotsSource === source) windowShotsSource = undefined;
    };
    windowShotsSource = source;
    source.start();
  }
}

function prepareWindowShots(now) {
  const incident = windowIncident;
  incident.phase = "shots";
  incident.waitForShotsUntil = now + 900;
  bubbles.yura.hidden = true;
  if (muted || !windowShotsRecording) startWindowShots(now);
  else windowShotsRecording.then((buffer) => {
    if (windowIncident === incident && incident.shotsAt === undefined && mode === "day") {
      startWindowShots(gameNow(), buffer);
    }
  });
  syncControls();
}

function finishWindowReaction(now) {
  const { andrey } = windowIncident;
  if (!medicVisit.start(andrey.position, now)) {
    cancelWindowReaction();
    return;
  }
  windowIncident.phase = "rescue";
  andrey.seated = false;
  andrey.path = [];
  andrey.arrival = null;
  andrey.action = { type: "injured", start: now };
  bubbles.yura.hidden = true;
  message("После второго выстрела Андрей упал. Вызвали врачей.");
  syncControls();
}

function advanceWindowIncident(now, elapsed) {
  if (!windowIncident) return;
  const { yura, andrey } = windowIncident;
  if (windowIncident.phase === "offer") {
    if (now >= windowIncident.until) {
      cancelWindowReaction();
    } else if (yura !== selected && yura !== conversation?.partner && !yura.arrivingForWork &&
        yura.arrival !== "window-reaction" && now >= windowIncident.nextAttempt && people.includes(yura)) {
      windowIncident.nextAttempt = now + 650;
      if (canReactToWindow(yura, now)) walkTo(yura, reactionPoint, "window-reaction");
    }
    return;
  }
  if (windowIncident.phase === "announce") {
    const { doneAt, waitForVoiceUntil = 0 } = yura.action;
    if (now >= Math.max(doneAt, waitForVoiceUntil)) prepareWindowShots(now);
    return;
  }
  if (windowIncident.phase === "shots") {
    const { shotsAt, waitForShotsUntil } = windowIncident;
    if (shotsAt === undefined && now >= waitForShotsUntil) startWindowShots(now);
    if (shotsAt !== undefined && now >= shotsAt + windowImpactMoment) finishWindowReaction(now);
    return;
  }
  const event = medicVisit.step(now, elapsed);
  if (event === "lifted") {
    andrey.tag.hidden = true;
    message("Врачи положили Андрея на носилки");
  }
  if (event === "left") {
    andrey.tag.hidden = true;
    people.splice(people.indexOf(andrey), 1);
    windowIncident = undefined;
    if (andrey === selected) finishDay("Андрея увезли врачи");
    else {
      message("Врачи увезли Андрея");
      syncControls();
    }
  }
}

function startWindow(worker, now, open) {
  if (windowMotion || (open && !canOpenWindow(worker)) || open === windowOpen) return;
  if (!open && windowIncident?.phase === "offer") cancelWindowReaction();
  worker.facing = targets.yarik.facing;
  worker.back = targets.yarik.back;
  const withLine = !open && worker.id !== "yarik";
  const announcesOpening = open && worker.id === "yarik";
  const movesAt = now + (announcesOpening ? announcementDuration : 0);
  const action = { type: "window", start: now, open, movesAt, doneAt: movesAt + (withLine ? 1800 : windowDuration) };
  worker.action = action;
  windowMotion = { start: movesAt, open };
  if (announcesOpening) speak(worker, { sound: false });
  if (withLine) {
    windowSpeaker = action;
    speak(worker, { line: "close-" + worker.id, bubble: bubbles.window, sound: false });
  }
  syncControls();
}

function startAction(worker, now) {
  const item = targets[worker.id];
  worker.facing = item.facing;
  worker.back = item.back ?? false;
  switch (worker.id) {
    case "roman":
      worker.action = { type: "slam", start: now, hit: false };
      break;
    case "oleg":
      worker.action = { type: "sleep", start: now };
      playEffect(worker.id);
      message("Олег лёг спать");
      break;
    case "yarik":
      startWindow(worker, now, mode === "auto" || !windowOpen);
      break;
    case "andrey":
    case "sasha":
      worker.action = { type: "leaving" };
      worker.path = [item.threshold, ...item.outsidePath];
      worker.arrival = "smoke";
      if (worker === selected) syncControls();
      break;
    case "artem":
      worker.action = { type: "sit", start: now, game: true };
      if (worker === selected) syncControls();
      break;
    case "yura":
      worker.action = { type: "boast", start: now };
      speak(worker);
      break;
    case "pasha":
      worker.action = { type: "fan", start: now, revealAt: now + 800, doneAt: now + 2600 };
      speak(worker, { sound: false });
      if (worker === selected) syncControls();
      break;
  }
}

function arrive(worker, now) {
  const destination = worker.arrival;
  if (destination === "payback" || destination === "check-wire") {
    activities.tricks.arrive(worker,now);
    return;
  }
  worker.arrival = null;
  switch (destination) {
    case "activity":
      activities.arrive(worker);
      break;
    case "speaker":
      if (canUseSpeaker(worker)) {
        worker.facing = -1;
        worker.back = true;
        worker.action = { type: "speaker-switch", start: now };
        music.toggleSpeaker();
        message(music.playing ? "Саша включил музыку" : "Саша выключил музыку");
      }
      break;
    case "story-choice": {
      const { id } = pendingStoryChoice;
      clearStoryChoice();
      if (story.view().choices.some((choice) => choice.id === id)) story.choose(id);
      else storyUI.setNotice("Пока герой шёл, условия изменились. Выбери действие ещё раз.");
      renderStory(now);
      break;
    }
    case "story-seat":
      worker.action = { type: "sit", start: now, desk: worker.storySeatPlan };
      break;
    case "story-intervene":
      worker.action = { type: "story-intervene", start: now };
      break;
    case "action":
      startAction(worker, now);
      break;
    case "open-window":
    case "close-window":
      startWindow(worker, now, destination === "open-window");
      break;
    case "window-reaction":
      startWindowReaction(worker, now);
      if (worker === selected) syncControls();
      break;
    case "seat":
      if (worker === selected && activities?.tricks.needsFix()) {
        remindRepair(worker);
        break;
      }
      worker.action = { type: "sit", start: now };
      if (worker === selected) syncControls();
      break;
    case "tea":
      worker.facing = -1;
      worker.back = false;
      worker.action = { type: "tea", start: now };
      playEffect("tea");
      message(actors[worker.id].name + " заваривает чай");
      break;
    case "talk":
      startConversation(worker, now);
      break;
    case "nap":
      worker.action = { type: "sleep", start: now, nap: true };
      playEffect("oleg");
      message("Герой лёг вздремнуть");
      syncControls();
      break;
    case "water":
    case "food": {
      const { facing, back } = destination === "water" ? dayWater : dayFood;
      worker.facing = facing;
      worker.back = back;
      worker.action = { type: destination, start: now };
      message(destination === "water" ? "Герой пьёт воду" : "Герой ест за столом");
      break;
    }
    case "go-toilet":
      leaveForDayAction(worker, "toilet");
      break;
    case "toilet":
      worker.facing = -1;
      worker.back = true;
      worker.action = { type: "toilet", start: now, dayExit: "toilet", annex: true };
      message("Герой вышел в туалет");
      break;
    case "go-home":
      leaveForDayAction(worker, "home");
      break;
    case "finish-day":
      finishDay();
      break;
    case "smoke":
      worker.action = { type: "smoke", start: now };
      worker.facing = 1;
      worker.back = false;
      if (mode !== "returning") playEffect(worker.id);
      message(actors[worker.id].name + " вышел покурить");
      if (worker === selected) syncControls();
      break;
  }
}

function moveWorker(worker, elapsed, pace = 1) {
  let distance = speed * pace * elapsed;
  while (worker.path.length && distance > 0) {
    const next = worker.path[0];
    const dx = next.x - worker.position.x;
    const dy = next.y - worker.position.y;
    const length = Math.hypot(dx, dy);
    if (Math.abs(dx) > 1) worker.facing = Math.sign(dx);
    worker.back = dy < -Math.abs(dx) * .28;
    if (length <= distance) {
      Object.assign(worker.position, next);
      distance -= length;
      worker.path.shift();
    } else {
      worker.position.x += dx * distance / length;
      worker.position.y += dy * distance / length;
      distance = 0;
    }
  }
}

function tossFacing(worker) {
  return binOpening.x < worker.position.x ? -1 : 1;
}

function advance(worker, now, elapsed) {
  moveWorker(worker, elapsed);
  worker.stride = worker.path.length ? Math.round(Math.sin(now / 63) * 2) : 0;
  if (worker.action?.type === "entering" && navigation.isWalkable(worker.position)) {
    worker.action = null;
    if (worker === selected) syncControls();
  }
  if (!worker.path.length && worker.arrival) arrive(worker, now);
  const action = worker.action;
  if (!action) {
    if (worker.seated && mode !== "returning" && deskSmokers.has(worker.id)) {
      worker.deskSmokeAt ??= now + deskSmokingDelay();
      if (now >= worker.deskSmokeAt) {
        worker.action = { type: "desk-smoke", start: now };
        worker.deskSmokeAt = now + deskSmokeTiming.end + 18500 + Math.random() * 24000;
      }
    }
    return;
  }
  const age = now - action.start;
  if (action.type === "window-flash" && now >= action.doneAt) worker.action = null;
  if (action.type === "speaker-switch" && age >= 360) worker.action = null;
  if (action.type === "story-intervene" && age >= 650) {
    worker.action = null;
    worker.storySeatPlan = undefined;
  }
  if (action.type === "desk-smoke") {
    if (!action.thrown && age >= deskSmokeTiming.release && age < deskSmokeTiming.end) {
      const { x, y } = worker.position;
      deskSticks.push({
        from: { x: x + 19 * actorScale * tossFacing(worker), y: y - 27 * actorScale },
        start: now,
      });
      action.thrown = true;
    }
    if (age >= deskSmokeTiming.end) worker.action = null;
  }
  if (action.type === "slam") {
    if (age >= 320 && !action.hit) {
      action.hit = true;
      speak(worker);
    }
    if (age >= 2870) {
      worker.action = null;
      bubbles.roman.hidden = true;
    }
  }
  if (action.type === "boast" && age >= 2700) {
    worker.action = null;
    bubbles.yura.hidden = true;
  }
  if (action.nap && age >= napDuration) {
    worker.action = null;
    needs.fatigue = Math.max(0, needs.fatigue - 48);
    showSpokenQuip(worker, nextNapReply(), now);
    message("Герой отдохнул. Усталость снизилась");
    syncControls();
  }
  if (action.type === "tea" && age >= teaDuration) {
    worker.action = null;
    if (mode === "day" && worker === selected) needs.stress = Math.max(0, needs.stress - 14);
    message("Чай готов");
  }
  if ((action.type === "water" || action.type === "food") && age >= dayDurations[action.type]) {
    const drank = action.type === "water";
    needs[drank ? "thirst" : "hunger"] = 100;
    worker.action = null;
    message(drank ? "Герой выпил воды" : "Герой поел");
  }
  if (action.type === "toilet" && age >= dayDurations.toilet) {
    needs.toilet = 0;
    worker.action = { type: "entering", dayExit: "toilet", annex: true };
    worker.path = [...dayAnnexPath].reverse().concat(dayDoor.threshold, dayDoor.approach);
    worker.arrival = "floor";
    message("Герой возвращается в офис");
  }
  if (action.type === "fan") {
    if (!action.fanStarted && now >= action.revealAt + fanRevealDuration) {
      action.fanStarted = true;
      playEffect(worker.id);
      message("Паша включил вентилятор");
    }
    if (now >= action.doneAt) bubbles.pasha.hidden = true;
  }
  if (action.type === "sit" && age >= sittingDuration) {
    const desk = action.desk ?? (action.game ? targets.artem : workplaces[worker.id]);
    Object.assign(worker.position, desk.seat);
    worker.seated = !action.game;
    worker.facing = desk.facing;
    worker.back = desk.back;
    worker.storySeat = action.desk && desk !== workplaces[worker.id] ? desk : undefined;
    worker.action = action.game ? { type: "gaming", start: now } : null;
    if (worker.seated && deskSmokers.has(worker.id)) {
      worker.deskSmokeAt = Math.max(worker.deskSmokeAt ?? 0, now + deskSmokingDelay());
    }
    if (worker.arrivingForWork) {
      worker.arrivingForWork = false;
      worker.autoAt = now + 1400;
    }
    if (action.game) playEffect(worker.id);
    message(action.game ? "Артём играет за компьютером у обеденного стола"
      : actors[worker.id].name + " вернулся за свой стол");
    if (worker === selected) syncControls();
  }
  if (action.type === "window") {
    if (!action.soundStarted && now >= action.movesAt) {
      action.soundStarted = true;
      playEffect("yarik");
      if (action.open) bubbles.yarik.hidden = true;
    }
    if (!action.motionDone && now >= action.movesAt + windowDuration) {
      action.motionDone = true;
      windowOpen = action.open;
      if (windowOpen) windowOpenedAt = now;
      windowMotion = undefined;
      if (windowOpen) offerWindowReaction(worker, now);
      message(actors[worker.id].name + (windowOpen ? " открыл окно" : " закрыл окно"));
      syncControls();
    }
    if (now >= action.doneAt) {
      worker.action = null;
      if (windowSpeaker === action) {
        windowSpeaker = undefined;
        bubbles.window.hidden = true;
      }
    }
  }
}

function mix(start, end, amount) {
  return { x: start.x + (end.x - start.x) * amount, y: start.y + (end.y - start.y) * amount };
}

function poseFor(worker, now) {
  const action = worker.action;
  const age = action ? now - action.start : 0;
  if (action?.type === "injured") {
    const fall = Math.min(1, age / 280);
    return {
      point: { x: worker.position.x - 12 * fall, y: worker.position.y },
      options: { facing: -1, rotation: -1.32 * fall, scale: actorScale - .12 * fall },
    };
  }
  if (action?.type === "sleep") {
    const progress = Math.min(1, age / 380, action.nap ? (napDuration - age) / 380 : 1);
    const { sleep, rotation } = targets.oleg;
    return {
      point: mix(worker.position, sleep, progress),
      options: { facing: -1, rotation: rotation * progress, scale: actorScale - .12 * progress },
      sleeping: progress === 1,
    };
  }
  if (action?.type === "sit") {
    const { seat, facing, back } = action.desk ?? (action.game ? targets.artem : workplaces[worker.id]);
    const progress = Math.min(1, age / sittingDuration);
    return { point: mix(worker.position, seat, progress), options: { facing, back, seated: progress > .45 } };
  }
  if (action?.type === "gaming") {
    return {
      point: worker.position,
      options: { facing: worker.facing, back: worker.back, seated: true, typing: Math.floor(age / 180) % 2 },
    };
  }
  if (action?.type === "food") {
    const progress = Math.min(1, age / 270, (dayDurations.food - age) / 270);
    const seated = progress > .55;
    return {
      point: mix(worker.position, dayFood.seat, progress),
      options: { facing: dayFood.facing, back: dayFood.back, seated, arm: seated ? "sip" : "rest" },
    };
  }
  if (action?.type === "desk-smoke") {
    const tossing = age >= deskSmokeTiming.toss && age < deskSmokeTiming.release + 160;
    const arm = tossing ? "reach" : age >= deskSmokeTiming.lift && age < deskSmokeTiming.toss ? "desk-puff" : "rest";
    return {
      point: worker.position,
      options: { facing: tossing ? tossFacing(worker) : worker.facing, back: worker.back, seated: true, arm },
    };
  }
  let arm = "rest";
  if (action?.type === "window-flash") arm = "hit";
  if (action?.type === "story-intervene" || action?.type === "speaker-switch") arm = "reach";
  if (action?.type === "slam") arm = age < 320 ? "up" : age < 620 ? "hit" : "rest";
  if (action?.type === "window" && action.soundStarted && !action.motionDone) arm = "reach";
  if (action?.type === "fan" && now >= action.revealAt) arm = "hit";
  if (action?.type === "smoke") arm = "smoke";
  if (action?.type === "tea") arm = age < teaPourDuration ? "reach" : "sip";
  if (action?.type === "water") arm = "sip";
  return {
    point: worker.position,
    options: { facing: worker.facing, back: worker.back, stride: worker.stride, arm, seated: worker.seated },
  };
}

function drawPose(worker, now) {
  const pose = poseFor(worker, now);
  if (activities) {
    activities.tricks.pose(worker,pose,now);
    if (activities.reaching(worker)) pose.options.arm = "reach";
    if (activities.seated(worker)) pose.options.seated = true;
  }
  if (!conversation?.highFive || (worker !== selected && worker !== conversation.partner)) return pose;
  const age = now - conversation.highFive.start;
  if (age >= highFiveDuration) return pose;
  const other = worker === selected ? conversation.partner : selected;
  const dx = other.position.x - worker.position.x;
  pose.options.facing = Math.sign(dx) || (worker === selected ? 1 : -1);
  pose.options.back = other.position.y < worker.position.y - Math.abs(dx) * .28;
  pose.options.arm = age < highFiveContactDelay * .55 ? "up" : "reach";
  return pose;
}

function paintHighFive(now) {
  if (!conversation?.highFive?.hit) return;
  const age = now - conversation.highFive.start - highFiveContactDelay;
  if (age < 0 || age > 250) return;
  const { position: other } = conversation.partner;
  const x = Math.round((selected.position.x + other.x) / 2);
  const y = Math.round((selected.position.y + other.y) / 2 - 79);
  const spread = Math.round(age / 16);
  scene.save();
  scene.globalAlpha = 1 - age / 250;
  scene.fillStyle = "#fff1c4";
  scene.fillRect(x - 2, y - 10 - spread, 4, 8);
  scene.fillRect(x - 2, y + 3 + spread, 4, 8);
  scene.fillRect(x - 14 - spread, y - 2, 8, 4);
  scene.fillRect(x + 6 + spread, y - 2, 8, 4);
  scene.fillStyle = "#f6b971";
  scene.fillRect(x - 3, y - 3, 6, 6);
  scene.restore();
}

function paintSleep(age) {
  const { sleep: bed, rotation } = targets.oleg;
  const rise = (age % 1700) / 1700;
  scene.save();
  scene.globalAlpha = 1 - rise;
  scene.font = "bold 28px monospace";
  scene.fillStyle = "#fff3db";
  scene.strokeStyle = "#25202a";
  scene.lineWidth = 5;
  const headX = bed.x + Math.sin(rotation) * 90 + 20 * rise;
  const headY = bed.y - Math.cos(rotation) * 90 - 15 - 47 * rise;
  scene.strokeText("z z", headX, headY);
  scene.fillText("z z", headX, headY);
  scene.restore();
}

function workerOpacity(worker, point) {
  const type = worker.action?.type;
  if (type !== "leaving" && type !== "entering") return 1;
  const doorOpacity = (point.x - targets.andrey.threshold.x + 4) / 18;
  const outsideOpacity = (75 - point.x) / 26;
  const floorY = floorCorner.y + (point.x - floorCorner.x) * floorSlope;
  const annexOpacity = usesAnnex(worker) ? (point.y - floorY) / 14 : 0;
  return Math.min(1, Math.max(0, doorOpacity, outsideOpacity, annexOpacity));
}

function paintWorker(worker, pose, now) {
  const { point, options, sleeping } = pose;
  const { x, y } = point;
  const action = worker.action;
  const age = action ? now - action.start : 0;
  scene.save();
  scene.globalAlpha = workerOpacity(worker, point);
  if (action?.type !== "sleep" && action?.type !== "injured" && !options.seated) {
    scene.fillStyle = "#19172252";
    scene.beginPath();
    scene.ellipse(x, y - 2, 22, 8, 0, 0, 2 * Math.PI);
    scene.fill();
  }
  drawActor(scene, actors[worker.id], x, y, options);
  if (!isOnLanding(worker) && action?.type !== "sleep") paintForeground(scene, point, options.seated);
  if (sleeping) paintSleep(age);
  if (action?.type === "smoke") paintSmoking(scene, point, age, worker.facing);
  if (action?.type === "desk-smoke") paintDeskVapor(scene, point, age, worker.facing);
  if (action?.type === "fan") paintPocketFan(scene, point, now - action.revealAt, worker.facing);
  if (action?.type === "tea") paintTeaCup(scene, point, age, worker.facing);
  if (action?.type === "water") paintDayWater(scene, point, age, worker.facing);
  if (action?.type === "food") paintDayMeal(scene, point, age, worker.facing);
  if (action?.type === "toilet") paintDayToilet(scene, point, age, worker.facing);
  if (action?.type === "window-flash") {
    scene.save();
    scene.translate(x + 42 * worker.facing, y - 58);
    scene.scale(worker.facing, 1);
    scene.fillStyle = "#28232b";
    scene.fillRect(-2, -3, 10, 4);
    scene.fillRect(-2, 0, 4, 5);
    if (windowShotMoments.some((moment) => age >= moment && age < moment + 115)) {
      scene.fillStyle = "#ffe09a";
      scene.fillRect(10, -2, 11, 4);
      scene.fillRect(13, -7, 4, 14);
      scene.fillRect(22, -9, 3, 3);
    }
    scene.restore();
  }
  if (action?.type === "slam" && age >= 320 && age < 570) {
    scene.fillStyle = "#fff0bc";
    scene.fillRect(x + 43, y - 56, 13, 4);
    scene.fillRect(x + 39, y - 68, 4, 9);
    scene.fillRect(x + 50, y - 48, 8, 3);
  }
  scene.restore();
}

function paintNames(poses) {
  const placed = [];
  for (const { worker, point, options, sleeping } of poses) {
    const opacity = workerOpacity(worker, point);
    worker.tag.hidden = opacity < .1;
    if (worker.tag.hidden) continue;
    if (dayMode && worker.id !== "klara") {
      const available = canTalkTo(worker);
      worker.tag.classList.toggle("offended", !!activities?.tricks.angry(worker));
      worker.tag.disabled = !available;
      worker.tag.classList.toggle("chat-ready", available);
    }
    const x = Math.max(34, Math.min(width - 34, point.x - (sleeping ? 33 : 0)));
    let y = point.y - (worker.action?.type === "injured" ? 42 : sleeping ? 53 : options.seated ? 96 : 104);
    while (placed.some((other) => Math.abs(x-other.x) < 60 && Math.abs(y-other.y) < 24)) y -= 25;
    place(worker.tag, x, y);
    worker.tag.style.opacity = opacity;
    placed.push({ x, y });
  }
}

function paint(now) {
  scene.clearRect(0, 0, width, height);
  const visitor = cleaningVisit.visitor;
  if (medicVisit.active || people.some(isOnLanding) || (visitor && isOnLanding(visitor))) paintLanding(scene, dayDoor);
  if (people.some(usesAnnex)) paintSmokingAnnex(scene, targets.sasha);
  const phase = windowMotion ? Math.max(0, Math.min(1, (now - windowMotion.start) / windowDuration)) : 0;
  const openness = windowMotion ? (windowMotion.open ? phase : 1 - phase) : Number(windowOpen);
  if (openness > 0) paintVentilation(scene, openness, now);

  const visiblePeople = medicVisit.carrying ? people.filter((worker) => worker !== windowIncident.andrey) : people;
  const occupants = visitor ? [...visiblePeople, visitor] : visiblePeople;
  const poses = occupants.map((worker) => ({ worker, ...drawPose(worker, now) }))
    .sort((a, b) => a.point.y - b.point.y);
  if (dayMode && !story) talkHitAreas = poses.filter(({ worker }) => worker.id !== "klara" && canTalkTo(worker));
  for (const pose of poses) paintWorker(pose.worker, pose, now);
  medicVisit.paint(scene, paintForeground);
  if (music.playing) paintSpeakerLight(scene);
  for (const stick of deskSticks) paintDeskStick(scene, stick, now);
  if (storyWorld?.fan && storyWorld.fan !== "off") {
    const direction = storyWorld.fan === "door" ? -1 : 1;
    const { x, y } = targets.pasha.approach;
    paintPocketFan(scene, { x: x - 16.5 * actorScale * direction, y: y + 15 * actorScale }, now + fanRevealDuration, direction);
  }
  const computerGame = workers.artem.action;
  if (computerGame?.type === "gaming") {
    paintComputerGame(scene, targets.artem.monitor, now - computerGame.start);
  }
  activities?.tricks.paint(scene,now);
  paintHighFive(now);
  paintNames(poses);
  quipBubble.hidden = !quip || now >= quip.until;
  if (!quipBubble.hidden) {
    const { x, y } = quip.worker.position;
    place(quipBubble, Math.max(108, Math.min(width - 108, x)), Math.max(94, y - 120));
  }
}

function wander(worker) {
  const candidates = wanderStops.filter((point) => {
    if (Math.hypot(point.x-worker.position.x, point.y-worker.position.y) < 108) return false;
    return people.every((other) => {
      if (other === worker) return true;
      const reserved = other.path.at(-1) ?? other.position;
      return Math.hypot(point.x-reserved.x, point.y-reserved.y) >= 55;
    });
  });
  for (let tries = 0; tries < 4 && candidates.length; tries++) {
    const choice = Math.floor(Math.random() * candidates.length);
    const [point] = candidates.splice(choice, 1);
    if (walkTo(worker, point, "floor")) return;
  }
}

function runAuto(now) {
  if (mode === "manual") return;
  if (mode === "day") bringInColleagues(now);
  if (mode === "returning") {
    for (const worker of people) {
      if (worker.seated || worker.arrival === "seat") continue;
      if (worker.action?.type === "sit" && !worker.action.game) continue;
      walkTo(worker, workplaces[worker.id].exit, "seat");
    }
    if (people.every(({ seated }) => seated)) {
      mode = "manual";
      message("Все вернулись за свои столы");
      syncControls();
    }
    return;
  }
  for (const worker of people) {
    if (mode === "day" && (worker === selected || worker === conversation?.partner || worker === windowIncident?.andrey ||
        activities?.holds(worker) || worker.arrivingForWork || worker.autoAt > now)) continue;
    const acting = ["sleep", "smoke", "gaming", "fan"].includes(worker.action?.type);
    const command = autopilot.next(worker.id, now, {
      acting,
      busy: worker.path.length > 0 || worker.arrival !== null || (!!worker.action && !acting),
      seated: worker.seated,
    });
    if (command === "wander") {
      const canOpen = worker.id === "andrey" && !windowOpen && !windowMotion && !people.some((other) =>
        other.arrival === "open-window" || (other.id === "yarik" && other.arrival === "action"));
      if (canOpen && walkTo(worker, targets.yarik.approach, "open-window")) continue;
      const canClose = worker.id !== "yarik" && windowOpen && !windowMotion &&
        (!windowIncident || windowIncident.phase === "rescue") &&
        now - windowOpenedAt >= 3300 && !people.some((other) => other.arrival === "close-window");
      if (!canClose || Math.random() >= .45 || !walkTo(worker, targets.yarik.approach, "close-window")) wander(worker);
    }
    if (command === "action") {
      if ((worker.id === "yarik" && (windowOpen || windowMotion)) ||
          (mode === "day" && worker.id === "oleg" && sofaOccupied(worker))) wander(worker);
      else walkTo(worker, targets[worker.id].approach, "action");
    }
    if (command === "seat") walkTo(worker, workplaces[worker.id].exit, "seat");
  }
}

function scheduleFrame() {
  clearTimeout(deskSmokeTimer);
  if (!frame) frame = requestAnimationFrame(tick);
}

function advanceVisit(now, elapsed) {
  const visitor = cleaningVisit.visitor;
  if (!visitor) return;
  const event = cleaningVisit.step(now, elapsed);
  if (event === "quote") speak(visitor);
  if (visitor.action?.type !== "visitorQuote") bubbles.klara.hidden = true;
  if (event === "left") {
    visitorTag.hidden = true;
    cleaningButton.disabled = false;
    cleaningButton.removeAttribute("aria-busy");
    message("Клара ушла из офиса");
  }
}

function tick(timestamp) {
  frame = 0;
  if (pausedAt !== null) return;
  const now = Math.max(lastFrame, timestamp - pauseTotal);
  if (mode === "setup" || mode === "ended") return;
  const frameSeconds = lastFrame ? (now - lastFrame) / 1000 : 0;
  const elapsed = Math.min(frameSeconds, .05);
  lastFrame = now;
  if (story) {
    if (!storyEnded && !document.hidden) story.advance(Math.min(frameSeconds, 1));
    if (now >= storyDisplayAt) renderStory(now);
  } else if (mode === "day") {
    for (const [need, rate] of needRates) needs[need] = Math.max(0, Math.min(100, needs[need] + elapsed * rate));
    if (conversation?.until <= now) endConversation();
    if (pendingTalk && people.includes(pendingTalk) && canTalkTo(pendingTalk)) talkTo(pendingTalk);
    advanceHighFive(now);
    advanceDialogueCaptions(now);
    if (quip?.until <= now) quip = undefined;
    activities.step(now);
    if (pausedAt !== null) return;
  }
  if (!story) runAuto(now);
  for (const worker of people) {
    if (worker !== conversation?.partner) advance(worker, now, elapsed);
    if (mode === "ended") return;
  }
  advanceWindowIncident(now, elapsed);
  if (mode === "ended") return;
  if (mode === "day" && !story) dayUI.updateNeeds(needs);
  advanceVisit(now, elapsed);
  if (deskSticks.length) deskSticks = deskSticks.filter(({ start }) => now < start + stickEffectDuration);
  paint(now);
  if (storyEnded && !windowMotion && people.every(({ path, action }) => !path.length && action?.type !== "sit")) return;
  if (mode !== "manual" || windowOpen || windowMotion || cleaningVisit.visitor || deskSticks.length ||
      people.some(({ path, arrival, action }) => path.length || arrival || action)) {
    scheduleFrame();
  } else {
    lastFrame = 0;
    const next = Math.min(...people.filter(({ seated }) => seated).map(({ deskSmokeAt }) => deskSmokeAt ?? Infinity));
    if (Number.isFinite(next)) deskSmokeTimer = setTimeout(scheduleFrame, Math.max(0, next - gameNow()));
  }
}

stage.addEventListener("click", (event) => {
  if (!canControlHero()) return;
  const rect = stage.getBoundingClientRect();
  const point = {
    x: (event.clientX - rect.left) * width / rect.width,
    y: (event.clientY - rect.top) * height / rect.height,
  };
  const hit = talkHitAreas.findLast(({ point: feet, options }) => Math.abs(point.x - feet.x) < 25 &&
    point.y >= feet.y - (options.seated ? 86 : 100) && point.y <= feet.y + 3);
  if (hit && canTalkTo(hit.worker)) {
    requestTalk(hit.worker);
    return;
  }
  walkTo(selected, point, "floor");
});

target.addEventListener("click", (event) => {
  event.stopPropagation();
  if (!canControlHero()) return;
  if (mode === "day" && selected.id === "oleg") {
    chooseNap();
    return;
  }
  enableAudio();
  const arrival = selected.id === "yarik" ? (windowOpen ? "close-window" : "open-window") : "action";
  if (selected.id !== "yarik" || !windowMotion) walkTo(selected, targets[selected.id].approach, arrival);
});

windowTarget.addEventListener("click", (event) => {
  event.stopPropagation();
  if (!canControlHero() || selected.id === "yarik" || (!windowOpen && selected.id !== "andrey") || windowMotion) return;
  enableAudio();
  walkTo(selected, targets.yarik.approach, windowOpen ? "close-window" : "open-window");
});

teaTarget.addEventListener("click", (event) => {
  event.stopPropagation();
  if (!canControlHero() || isOnLanding(selected)) return;
  if (people.some(({ arrival, action }) => arrival === "tea" || action?.type === "tea")) {
    message("Чайник пока занят");
    return;
  }
  enableAudio();
  walkTo(selected, teaStation.approach, "tea");
});

waterTarget.addEventListener("click", (event) => {
  event.stopPropagation();
  chooseDayAction("water");
});

foodTarget.addEventListener("click", (event) => {
  event.stopPropagation();
  chooseDayAction("food");
});

speakerButton.addEventListener("click", (event) => {
  event.stopPropagation();
  if (!canUseSpeaker(selected) || selected.arrival === "speaker" || selected.action?.type === "speaker-switch") return;
  enableAudio();
  walkTo(selected, speakerTarget.approach, "speaker");
});

napTarget.addEventListener("click", (event) => {
  event.stopPropagation();
  chooseNap();
});

deskTarget.addEventListener("click", (event) => {
  event.stopPropagation();
  if (canControlHero()) walkTo(selected, workplaces[selected.id].exit, "seat");
});

indoors.addEventListener("click", () => {
  if (canControlHero() && selected.action?.type === "smoke") {
    walkTo(selected, targets[selected.id].approach, "floor");
  }
});

autoButton.addEventListener("click", () => {
  if (dayMode) return;
  if (mode === "auto") {
    mode = "returning";
    stopVoices(true);
    message("Авто-режим выключен. Все возвращаются за столы");
  } else {
    enableAudio();
    mode = "auto";
    autopilot.start(gameNow());
    message("Авто-режим включён");
  }
  syncControls();
  scheduleFrame();
});

cleaningButton.addEventListener("click", () => {
  if (dayMode && mode !== "day") return;
  if (!cleaningVisit.start()) return;
  enableAudio();
  cleaningVisit.visitor.tag = visitorTag;
  cleaningButton.disabled = true;
  cleaningButton.setAttribute("aria-busy", "true");
  message("Клара идёт в офис");
  scheduleFrame();
});

mute.addEventListener("click", () => {
  muted = !muted;
  mute.setAttribute("aria-pressed", String(muted));
  mute.textContent = muted ? "Звук выключен" : "Звук включён";
  if (muted) stopVoices();
  else enableAudio();
  if (muted) stopWindowShots();
  music.setMuted(muted);
});

for (const image of [artwork, boothArtwork]) image.addEventListener("load", scheduleFrame);
setTarget(windowTarget, targets.yarik, "Закрыть окно");
setTarget(teaTarget, teaStation);
setTarget(waterTarget, dayWater);
setTarget(foodTarget, dayFood);
setTarget(napTarget, targets.oleg, "Вздремнуть на диване");
setTarget(speakerButton, speakerTarget, "Включить музыку");
document.querySelector("#new-game").hidden = dayMode && !storyMode;
document.querySelector("#free-mode").hidden = !dayMode;
if (dayMode) names.removeAttribute("aria-hidden");
chooser.hidden = autoButton.hidden = dayMode;
document.body.classList.toggle("office-day", dayMode);
document.body.classList.toggle("office-story", !!storyMode);
for (const button of buttons) {
  drawActor(button.querySelector("canvas").getContext("2d"), actors[button.value], 38, 108, { scale: 3.2 });
  button.addEventListener("click", () => choose(button.value));
}
syncControls();
scheduleFrame();
