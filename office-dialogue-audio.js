import { busySofaReplies, greetings, highFiveReplies, napReplies, replies, roundReplies } from "./office-dialogue-lines.js?v=5";
import { prankLines } from "./office-prank-lines.js";

const sharedGroups = {
  greeting: greetings,
  ...roundReplies,
  "high-five": highFiveReplies,
  nap: napReplies,
  sofa: busySofaReplies,
};

function indexLines(group, lines) {
  return lines.map((text, index) => [text, `${group}-${String(index + 1).padStart(2, "0")}`]);
}

const shared = new Map(Object.entries(sharedGroups).flatMap(([group, lines]) => indexLines(group, lines)));
for (const [id, text] of Object.entries(prankLines)) shared.set(text, "prank-" + id);
const personal = new Map(Object.entries(replies).map(([id, lines]) => [id, new Map(indexLines("reply", lines))]));

export function dialogueAudioFile(id, text) {
  const clip = personal.get(id)?.get(text) ?? shared.get(text);
  return clip ? `assets/dialogue/${id}-${clip}.mp3` : null;
}

export function dialogueAudioEntries(id) {
  return [...shared.keys(), ...personal.get(id).keys()].map((text) => ({ text, file: dialogueAudioFile(id, text) }));
}
