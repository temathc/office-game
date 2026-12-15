import { workplaces } from "./workplaces.js?v=14";
import { actors } from "./actors.js?v=10";
import { dayWater } from "./office-day-art.js";
import { prankLines } from "./office-prank-lines.js";

const tricks = [
  { id:"wire", label:"Выдернуть провод", hint:"Компьютер погаснет, придётся лезть под стол.", badge:"OFF", line:prankLines.wire },
  { id:"photo", label:"Сменить заставку", hint:"На рабочем столе появится портрет шефа.", badge:"БОСС", line:prankLines.photo },
  { id:"chair", label:"Отодвинуть кресло", hint:"Сдвинуть кресло вместе с хозяином.", badge:"↔", line:prankLines.chair },
  { id:"lock", label:"Заблокировать ПК", hint:"Нужно дождаться, пока коллега отойдёт.", badge:"PIN", line:prankLines.lock },
  { id:"vape", label:"Спрятать айкос", hint:"Придётся сделать перерыв в перекурах.", badge:"?", line:prankLines.vape },
  { id:"food", label:"Съесть чужой обед", hint:"В холодильнике. Сытость +30.", badge:"−1", line:prankLines.food },
  { id:"song", label:"Врубить музыку", hint:"Устроить дискотеку на компьютере коллеги.", badge:"♫", line:prankLines.song },
];
const paybacks = [
  ["Сеть отключена",prankLines.network],
  ["Клавиатура не работает",prankLines.keyboard],
  ["На экране пароль",prankLines.pin],
];
const name = w => actors[w.id].name;

// The usual chair exits are almost directly behind the seated sprites.
const besideChair = {
  roman:[-60,0], oleg:[52,0], yarik:[-52,18], andrey:[60,0],
  artem:[-60,-35], yura:[-60,0], pasha:[60,0], sasha:[60,0],
};
function deskSide(w) {
  const {seat} = workplaces[w.id];
  const [dx,dy] = besideChair[w.id];
  return {x:seat.x+dx,y:seat.y+dy};
}

export function createPranks({hero,people,needs,sound,inform,repair,unavailable,walkTo,quip,smokers,now}) {
  const grudges = new Map();
  const effects = new Map();
  const lunches = new Set();
  let broken;
  function choices(w) {
    return tricks.filter(t => t.id !== "vape" || smokers.has(w.id)).map(t => {
      const disabled = (t.id === "lock" && w.seated) || (t.id === "chair" && !w.seated) ||
        (t.id === "food" && lunches.has(w));
      return {...t, disabled, hint:!disabled ? t.hint : t.id === "food" ? "Сегодня контейнер уже пуст."
        : t.id === "chair" ? "Дождись, пока коллега сядет." : t.hint};
    });
  }
  function status(w) {
    const g = grudges.get(w);
    return g?.walking ? "Идёт мстить" : g ? "Обиделся · дай пять, пока не поздно" : w.seated ? "За столом" : "Отошёл";
  }
  function apply(w,t,time) {
    if (t.id === "chair" && !w.seated) return name(w) + " успел встать.";
    if (t.id === "lock" && w.seated) return name(w) + " успел вернуться. Попробуй позже.";
    if (t.id === "food") {
      lunches.add(w);
      needs.hunger = Math.min(100,needs.hunger+30);
    }
    if (t.id === "vape" || (w.seated && w.action?.type === "desk-smoke")) {
      if (w.action?.type === "desk-smoke") w.action = null;
      w.deskSmokeAt = time + (t.id === "vape" ? 60000 : 10000);
    }
    const previous = grudges.get(w);
    const count = (previous?.count ?? 0) + 1;
    const caught = w.seated || t.id === "song" || Math.random() < .6;
    if (caught) {
      grudges.set(w,{ count, at:time + (count > 1 ? 4500 : 11000 + Math.random()*6000) });
    }
    const fx = { t, start:time, until:time + 7000 };
    effects.set(w,fx);
    if (t.id === "song") sound("prank-song");
    else sound(t.id === "chair" ? "roman" : "artem");
    quip(w,t.line);
    needs.stress = Math.max(0,needs.stress-12);
    if (t.id === "chair" && w.seated) w.autoAt = time + 7100;
    if (t.id === "lock" || (w.seated && t.id === "wire")) {
      walkTo(w,workplaces[w.id].exit,"check-wire");
    }
    return caught ? name(w) + " обиделся. Дай пять, пока он не добрался до твоего ПК."
      : previous ? name(w) + " всё ещё помнит прошлую подлянку." : "Обошлось. " + name(w) + " не понял, кто это сделал.";
  }
  function debt(id,refused) {
    const w = people.find(p => p.id === id);
    if (!w) return;
    if (refused && !grudges.has(w)) grudges.set(w,{ count:1, at:now()+13000, loan:true });
    if (!refused && grudges.get(w)?.loan) grudges.delete(w);
  }
  function forgive(w) {
    if (grudges.delete(w)) inform(name(w) + " принял извинения. Мстить не будет.");
  }
  function arrive(w,time) {
    if (w.arrival === "check-wire") {
      w.facing = workplaces[w.id].facing;
      w.autoAt = time+2200;
      const fx = effects.get(w);
      if (fx) fx.restore = time + 2100;
      w.arrival = null;
      return;
    }
    w.arrival = null;
    const g = grudges.get(w);
    if (!g) return;
    g.hit = time+650;
    w.facing = Math.sign(workplaces[hero().id].seat.x - w.position.x) || 1;
  }
  function step(time, busy) {
    for (const [w,fx] of effects) {
      if (fx.restore && time >= fx.restore && !busy(w) && !unavailable(w)) {
        if (!w.path.length && !w.seated && !w.action) walkTo(w,workplaces[w.id].exit,"seat");
        effects.delete(w);
      }
      if (time >= fx.until || !people.includes(w)) effects.delete(w);
    }
    for (const [w,g] of grudges) {
      if (!people.includes(w) || w.action?.type === "injured") { grudges.delete(w); continue; }
      if (g.walking && w.arrival !== "payback" && !g.hit) g.walking = false;
      if (busy(w) || busy(hero()) || unavailable(w) || time < g.at || broken) continue;
      if (g.hit) {
        if (time < g.hit) continue;
        const [issue,line] = paybacks[Math.floor(Math.random()*paybacks.length)];
        broken = issue;
        repair.hidden = false;
        if (hero().seated || hero().action?.type === "sit") walkTo(hero(),workplaces[hero().id].exit,"floor");
        needs.stress = Math.min(100,needs.stress+15);
        inform(name(w) + " отомстил. " + issue + ". Стресс +15.");
        sound("roman");
        quip(w,line);
        grudges.delete(w);
        w.autoAt = time+1600;
      } else if (!g.walking && ![...grudges.values()].some(other => other.walking)) {
        g.walking = walkTo(w,deskSide(hero()),"payback");
        if (g.walking) inform(name(w) + " идёт к твоему компьютеру!");
      }
    }
  }
  function fix() {
    broken = undefined;
    repair.hidden = true;
    needs.stress = Math.max(0,needs.stress-5);
    sound("chat");
    return "Компьютер снова работает. Можно садиться за стол.";
  }
  function pose(w,pose,time) {
    const fx = effects.get(w);
    if (fx?.t.id === "chair" && w.seated) {
      const dt = time - fx.start;
      const shift = Math.min(1,dt/340,(fx.until-time)/400);
      pose.point = { x:pose.point.x-w.facing*shift*35, y:pose.point.y+shift*12 };
    }
    if (grudges.get(w)?.hit || (fx?.restore && !w.seated && !w.path.length && !w.action)) pose.options.arm = "reach";
    return pose;
  }
  function paint(ctx,time) {
    ctx.save();
    function badge(w,label,color) {
      const {x,y} = workplaces[w.id].marker;
      ctx.save();
      ctx.translate(Math.round(x),Math.round(y-52+2*Math.sin(time/230)));
      ctx.fillStyle = "#1d1b25";
      ctx.fillRect(-28,-15,56,30);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(-27,-14,54,28);
      ctx.fillStyle = color;
      ctx.font = "bold 16px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(label,0,6);
      if (label === "БОСС") {
        ctx.fillStyle = "#ffd19b"; ctx.fillRect(-10,-39,20,22);
        ctx.fillStyle = "#582f29"; ctx.fillRect(-12,-42,24,7);
        ctx.fillRect(-7,-31,4,4); ctx.fillRect(3,-31,4,4); ctx.fillRect(-6,-24,12,3);
      }
      ctx.restore();
    }
    for (const [w,fx] of effects) {
      const screen = workplaces[w.id].screen;
      if (screen && ["wire","lock","photo"].includes(fx.t.id)) {
        ctx.save();
        ctx.translate(screen.x,screen.y);
        ctx.transform(1,screen.slope,0,1,0,0);
        ctx.fillStyle = fx.t.id === "photo" ? "#ca674a" : "#161622";
        ctx.fillRect(-18,-9,36,18);
        if (fx.t.id === "photo") {
          ctx.fillStyle = "#ffca97"; ctx.fillRect(-6,-6,12,12);
          ctx.fillStyle = "#37242b"; ctx.fillRect(-7,-8,14,4);
          ctx.fillRect(-4,-2,3,2); ctx.fillRect(2,-2,3,2); ctx.fillRect(-2,3,5,1);
        } else if (fx.t.id === "lock") {
          ctx.fillStyle = "#fff1bd";
          for (let x = -10; x <= 10; x+=5) ctx.fillRect(x,-1,2,2);
        }
        ctx.restore();
      }
      badge(w,fx.t.badge,"#ffcf7e");
    }
    if (broken) badge(hero(),"!","#ff8775");
    ctx.restore();
  }
  return {
    choices,status,apply,arrive,forgive,step,fix,pose,paint,debt,
    destination:(w,t) => t.id === "food" ? dayWater.approach : deskSide(w),
    holds:w => !!grudges.get(w)?.walking,
    needsFix:() => !!broken,
    angry:w => grudges.has(w),
  };
}
