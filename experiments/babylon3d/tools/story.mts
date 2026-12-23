// @ts-nocheck
/**
 * Plays story steps through the real scripts, quickly, and logs what happened.
 * npx tsx tools/story.mts <outdir> "<query>" "<step> <step> ..."
 * go:x,y = tap that tile, walk there, play whatever starts (talk, choices, fights with All out);
 * at:map,x,y[,dir] = be put there, then the same; pick:a|b = the next choices (part of the label; default: Yes, Leave or the first);
 * s:name = picture; bs = a picture in each fight; f:flag; js:code (~ = space); click:selector
 */
import { mkdirSync } from "node:fs";
import { launch } from "./browser.mts";
const [out, query, steps, w = "390", h = "844", dpr = "1"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const b = await launch();
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
p.on("pageerror", (e) => console.log("  ERROR", (e.stack ?? e.message).slice(0, 700)));
p.on("console", (m) => m.type() === "error" && !/404|GPU stall/.test(m.text()) && console.log("  error", m.text().slice(0, 400)));
await p.addInitScript("window.__name=window.__name2=(f)=>f");
await p.goto(`${process.env.URL ?? "http://localhost:5199/index.html"}?manual=1&${query}`);
const picks = [];
let shootFights = false;
const draw = () => p.evaluate(() => {
  const e = window.__eng;
  e.frame(1);
  e.frame(15);
});
const shot = async (n) => {
  await draw();
  await p.waitForTimeout(500);
  await draw();
  await p.screenshot({ path: `${out}/${n}.png` });
};
const play = async () => {
  let shotFight = false;
  for (let round = 0; round < 260; round++) {
    const r = await p.evaluate(async (picks2) => {
      const W = window, e = W.__eng, log = [];
      const tick = () => new Promise((r2) => {
        const c = new MessageChannel();
        c.port1.onmessage = () => r2();
        c.port2.postMessage(0);
      });
      const adv = async (ms) => {
        for (let t = 0; t < ms; t += 40) {
          e.advance(40);
          await tick();
        }
      };
      const key = (k) => window.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
      let used = 0;
      const t0 = Date.now();
      let idle = 0;
      while (Date.now() - t0 < 2500) {
        const loading = !!document.querySelector("#loading:not(.gone)");
        const say = document.querySelector(".say:not(.leaving)");
        const pane = [...document.querySelectorAll(".catch .pane, .win")].filter((x) => !x.closest(".leaving") && !W.__done?.has(x)).at(-1);
        const rows = pane ? [...pane.querySelectorAll("button.row")] : [];
        const battle = !!W.__rpg?.battle;
        if (battle) {
          idle = 0;
          const el = document.querySelector("[data-act=allout]") ?? document.querySelector("[data-act=auto]") ?? document.querySelector(".cmd[data-act=attack]") ?? document.querySelector("[data-act^=target]");
          if (el) el.click();
          else if (say) key("z");
          await adv(500);
          return { log, used, battle: true };
        }
        if (rows.length) {
          idle = 0;
          const title = pane.querySelector(".title")?.textContent ?? "";
          const labels = rows.map((x) => x.querySelector(".lab")?.textContent ?? x.textContent ?? "");
          let want = picks2[used];
          let i = want ? labels.findIndex((l) => l.toLowerCase().includes(want.toLowerCase())) : -1;
          if (i >= 0) used++;
          else i = labels.includes("Leave") ? labels.indexOf("Leave") : labels.includes("Yes") ? labels.indexOf("Yes") : 0;
          log.push(`? ${title} [${labels.join(" / ")}] -> ${labels[i]}`);
          rows[i].click();
          (W.__done ??= new WeakSet()).add(pane);
          await adv(120);
          if (pane.querySelector("button.act")) {
            pane.querySelector("button.act")?.click();
            await adv(120);
          }
          continue;
        }
        if (document.querySelector(".screen")) {
          log.push("screen: " + (document.querySelector(".screen-head")?.textContent ?? ""));
          key("x");
          await adv(300);
          continue;
        }
        if (say) {
          idle = 0;
          const t = say.textContent ?? "";
          if (W.__lastSay !== t && t.length > 6) {
            W.__lastSay = t;
            log.push('"' + t.slice(0, 74) + '"');
          }
          key("z");
          await adv(90);
          continue;
        }
        await adv(100);
        const w2 = W.__rpg?.world;
        if (loading || !w2?.live || w2.busy || w2.loading || w2.moving || w2.path?.length || w2.goal) {
          idle = 0;
          await new Promise((r2) => setTimeout(r2, 8));
        } else if (++idle > 4) return { log, used, idle: true };
      }
      return { log, used };
    }, picks);
    picks.splice(0, r.used);
    for (const l of r.log) if (!/^"/.test(l) || process.env.SAY) console.log("  ", l);
    if (r.battle && shootFights && !shotFight) {
      shotFight = true;
      await shot("fight" + Date.now());
    }
    if (r.idle) return true;
    if (round % 6 === 5) await draw();
    await p.waitForTimeout(r.battle ? 5 : 40);
  }
  console.log("  STUCK", JSON.stringify(await p.evaluate(() => {
    const w2 = window.__rpg.world;
    return { live: w2?.live, busy: w2?.busy, moving: w2?.moving, goal: w2?.goal, battle: !!window.__rpg.battle, text: document.body.innerText.slice(0, 300) };
  })));
  await shot("stuck");
  return false;
};
const state = () => p.evaluate(() => {
  const g = window.__rpg.game;
  return g && { map: g.map, x: g.x, y: g.y, gold: g.gold, flags: [...g.flags], party: g.party.map((h2) => h2.id[0] + h2.level).join(" "), items: { ...g.inv } };
});
if (query.includes("map=")) await play();
else for (let i = 0; i < 400 && !await p.$(".titlescreen"); i++) {
  await p.evaluate(() => window.__eng.advance(100));
  await draw();
  await p.waitForTimeout(50);
}
let last = await state();
for (const s of steps.split(" ").filter(Boolean)) {
  const i = s.indexOf(":"), cmd = i < 0 ? s : s.slice(0, i), arg = s.slice(i + 1);
  if (cmd === "s") {
    await shot(arg);
    continue;
  }
  if (cmd === "bs") {
    shootFights = true;
    continue;
  }
  if (cmd === "pick") {
    picks.push(...arg.replaceAll("_", " ").split("|"));
    continue;
  }
  if (cmd === "f") {
    console.log(arg, last.flags.includes(arg));
    continue;
  }
  console.log(">", s.slice(0, 90));
  if (cmd === "go") {
    const [x, y] = arg.split(",").map(Number);
    await p.evaluate(([x2, y2]) => window.__rpg.world.tapTile(x2, y2), [x, y]);
  } else if (cmd === "at") {
    const [m, x, y, d = "down"] = arg.split(",");
    await p.evaluate(([m2, x2, y2, d2]) => void window.__rpg.world.warp(m2, +x2, +y2, d2), [m, x, y, d]);
    await p.waitForTimeout(30);
  } else if (cmd === "js") {
    const r = await p.evaluate(arg.replaceAll("~", " "));
    if (r !== void 0 && r !== null) console.log("  ", JSON.stringify(r)?.slice(0, 500));
  } else if (cmd === "click") await p.click(arg.replaceAll("_", " "));
  else if (cmd === "w") {
    await p.waitForTimeout(+arg);
    continue;
  }
  const ok = await play();
  const n = await state();
  if (n) {
    const f = n.flags.filter((x) => !last?.flags?.includes(x)), gone = (last?.flags ?? []).filter((x) => !n.flags.includes(x));
    const it = Object.keys({ ...last?.items, ...n.items }).filter((k) => (last?.items?.[k] ?? 0) !== (n.items[k] ?? 0)).map((k) => `${k}${(n.items[k] ?? 0) - (last?.items?.[k] ?? 0) > 0 ? "+" : ""}${(n.items[k] ?? 0) - (last?.items?.[k] ?? 0)}`);
    console.log(`  = ${n.map} ${n.x},${n.y}${n.party !== last?.party ? " party " + n.party : ""}${f.length ? " flags+ " + f.join(" ") : ""}${gone.length ? " flags- " + gone.join(" ") : ""}${it.length ? " items " + it.join(" ") : ""}`);
    last = n;
  }
  if (!ok) break;
}
await b.close();
