/** Dev page (ui.html?s=<screen>): each screen with a made-up state, for looking at. Not part of the build. */
import { SHOPS } from '@game/data/items';
import { setGame, updateSettings } from '@game/game/session';
import { addItem, attune, autosave, newGame, newHero, saveGame, setFlag } from '@game/game/state';
import { Hud } from './hud';
import { openMenu } from './menu';
import { innFlow, shopFlow } from './shop';
import { titleScreen } from './title';
import { ui } from './ui';

const q = new URLSearchParams(location.search);
const s = q.get('s') ?? 'hud';
localStorage.clear();
const st = newGame();
st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id, i) => newHero(id, 14 + i));
Object.assign(st, { gold: 12480, playtime: 41234 });
st.party[1].hp = 21;
st.party[2].mp = 9;
st.party[3].poison = true;
for (const i of ['dawnshard', ...Object.keys(SHOPS).slice(0, 5).flatMap((k) => SHOPS[k])]) addItem(st, i, 2);
const { SHARDS } = await import('@game/data/shards');
for (const id of Object.keys(SHARDS).slice(0, 3)) addItem(st, id, 1);
st.shardSp = Object.fromEntries(Object.keys(SHARDS).map((k) => [k, 150]));
attune(st, Object.keys(SHARDS)[0], 'kael');
for (const f of ['met_elder', 'grotto_quest', 'barrow_quest', 'cove_quest', 'bond:kael-lyra:1', 'visited:brindle', 'visited:port_wyn']) setFlag(st, f);
setGame(st);
updateSettings({ textSpeed: 3, music: false });
const w = window as unknown as Record<string, unknown>;
w.ui = ui;
w.st = st;
if (s === 'title') {
  saveGame(st);
  autosave(st);
  void titleScreen().then((r) => (w.result = r));
} else if (s === 'titlenew') void titleScreen().then((r) => (w.result = r));
else {
  const hud = new Hud();
  w.hud = hud;
  hud.update();
  hud.setShown(true);
  hud.onMenu = () => void openMenu('Brindle').then((r) => (w.result = r));
  const cx = innerWidth / 2;
  if (s === 'hud') {
    hud.hint('Talk', cx, innerHeight / 2);
    hud.plate('a', 'To the field', cx, innerHeight * 0.36);
    hud.joy(true, 110, innerHeight - 150, 30, -20);
    ui.banner('Mosslight Cave');
  } else if (s === 'say') void ui.say('The shard sleeps under the moss, child, and something has made its bed on top of it. Take the lantern, and take each other. Nobody comes back from Mosslight Cave alone. '.repeat(2), 'Elder Maren');
  else if (s === 'ask') void ui.ask('Will you go to the cave?', 'Elder Maren').then((r) => (w.result = r));
  else if (s === 'narrate') void ui.say('You found a Potion!');
  else if (s === 'menu') hud.onMenu();
  else if (s === 'shop') void shopFlow(q.get('id') ?? Object.keys(SHOPS)[1], 'Smith Garrow').then(() => (w.result = 'left'));
  else if (s === 'inn') void innFlow(10, 'Innkeeper', () => ui.fade(true, 200).then(() => ui.fade(false, 200))).then(() => (w.result = 'left'));
}
