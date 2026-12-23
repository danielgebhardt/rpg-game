# core: the original game's rules, without a screen

`core/src/*.ts` imports the live game's own rules, data, story scripts and music from `../../../../src` (read only, never changed) and
wraps them in a headless "director". `node core/build.mjs` bundles it (esbuild from the repo's node_modules, via vite) to
`game/core.js`, an IIFE that sets `globalThis.DS`. Godot (GDScript) draws everything and talks to it with JSON strings.

## Rules
- Nothing here may import Phaser (directly or through `src/ui/*`, `src/game/scenes/*`, `src/game/platform.ts`).
- Own save storage: esbuild `define: { localStorage: 'globalThis.DSStorage' }`; DSStorage prefixes every key with `godot.` and falls
  back to memory. It must never read or write the live game's keys (same web origin).
- Must also run in Node (no window, document, AudioContext) so it can be tested headless.

## API
`DS.tick(ms: number): string`: advance time; called every frame. Returns a JSON array of events since the last call ('' if none).
`DS.req(method: string, argsJson: string): string`: do or ask something now, returns JSON ('null' if nothing). Never throws: `{"error": "..."}`.
`DS.reply(id: number, valueJson: string)`: answer an event that has an `id` (the script behind it is waiting).

All times (step length, npc wandering, script waits) run off `tick`, not setTimeout, so tests can run fast. Promise
continuations run between ticks.

### Events
Waiting ones carry `id`; answer with DS.reply.
- `{t:'map', map: MapView, intro?:bool}`: show this map from scratch (after warp, load, new game). No reply; the core carries on after a 'fade' it asked for.
- `{t:'fade', id, out:bool, ms}` reply null when done.
- `{t:'say', id, text, who?, look?, side?}` dialogue. `who` is the speaker's name; `look` the character look id when known (the npc being
  talked to, or a hero by name, or a map npc / LOOKS entry matching the name), for a portrait. reply null.
- `{t:'ask', id, text, who?, look?}` reply true/false. `{t:'choose', id, options:string[], title?}` reply index or -1.
- `{t:'shop', id, shop, who, look?}` reply null when the player leaves. (Inns are turned into ask + fade + sfx + say by the core.)
- `{t:'battle', id, b: BattleView, bg, music?, loseOk?}` reply null after `battle.finish` was called and the screen has faded out.
- `{t:'move', who:[{k, x, y, dir, hop?}], ms}`: walkers move to these tiles over ms. k = 'p0'..'p3' (party, leader first), 'ship', or 'n:<npc id>'.
- `{t:'face', k, dir}`; `{t:'path', x, y}` marker for a tapped destination, `{t:'path'}` clears it.
- `{t:'npcs', npcs: NpcView[]}`, `{t:'party', party: PartyView}` (whenever HP, MP, gold, level or members change),
  `{t:'cells', cells:[{x,y,base,obj,solid}]}` changed tiles (gates, opened chests, taken crystals).
- `{t:'walkers', who:[{k,look,x,y,dir,visible}]}` party walkers changed (joined, boarded a ship).
- `{t:'shake'}`, `{t:'flash', color}`, `{t:'toast', text}`, `{t:'sfx', name}` (already played by the core; for effects), `{t:'gameover', id}` (reply → back to title),
  `{t:'title', ending?:bool}` go to the title screen, `{t:'busy', on}` whether the player may move/open the menu.

### Requests
- `title` → `{save: SaveInfo|null, manual, auto, chapters:[{n,name,place,level}]}`; `new` starts a new game (after Godot's prologue; runs intro);
  `continue {slot}`; `chapter {n}` starts chapter n (2 to 9) with a party of the level and gear a player would have there, the right flags and
  shards, standing in the right place, so later chapters can be seen without playing to them (keeps its own autosave but asks nothing).
- `tap {x,y}` a tile was tapped (walk there / interact), `hold {dir|null}` joystick, `act` interact with what the leader faces,
  `menu` the field menu wants to open: returns bool ok (and holds the world still) , `menuClose`.
- Menus (view models, all text ready to show): `m.party` → PartyView with full stats; `m.items` → [{id,name,desc,kind,count,usable,target}]; `m.useItem {id,hero}`;
  `m.skills {hero}` → [{id,name,desc,facts,mp,usable,why,target}]; `m.useSkill {hero,id,target}`; `m.teleports`, `m.teleport {hero, i}`;
  `m.quickHeal` → {text, ok} ; `m.equip {hero}` → [{slot,label,cur:{id,name,desc}|null, options:[{id|null,name,desc,delta,stats}]}]; `m.setEquip {hero,slot,id}`;
  `m.shards` → [{id,name,blurb,sp,next,holder,complete, tier2:bool, versions:{<hero id>:{t1:[node], t2:[node]}}}] node = {name,desc,open,own}; `m.attune {shard,hero|null}` → {text};
  `m.quests` → [{title,from,step,state,tag}]; `m.save` → bool; `m.settings`, `m.set {…}`; `m.status {hero}` → everything for a status page.
- Shop: `s.list {shop}` → {gold, buy:[{id,name,desc,price,have,afford,kind,gear:[{hero,name,delta,better:-1|0|1}]}], sell:[{id,name,desc,price,have}]}; `s.buy {shop,id,n}`, `s.sell {id,n}`, both → {ok,text,gold}.
- Battle: `b.view` → BattleView (current truth); `b.menu {hero}` → {skills:[{id,name,desc,facts,cost,usable,target,tide}], items:[{id,name,desc,count,target}], canRun};
  `b.partner {hero, skill}` → index of the Dawn Art partner or -1; `b.round {actions}` → {events, over}; `b.auto`, `b.allout`, `b.repeat {actions}` → actions for
  this round; `b.finish` → {result, lines:[{text,sfx?}], xp, gold} (applies rewards, once).
  Target kinds: 'enemy' (pick one), 'enemies', 'ally', 'allies', 'deadAlly', 'self', 'none'.
- `audio.unlock` on the first tap; `sfx {name}`; `music {name|null}`; `noEnc {on}` for tests; `debug.warp {map,x,y}`, `debug.battle {troop}`, `debug.flag {flag}`, `debug.level {level}`.

### Shapes
- MapView: `{id,name,kind,theme,w,h,dark,night,bg, music, rows, base:string[w*h], obj:(string|'')[w*h], solid:01-string, chests:[{id,x,y,open}], npcs:NpcView[], walkers:[{k,look,x,y,dir,visible}],
  exits:[{dir,cells:[{x,y}],to?,label?,sign?:{x,y}}], warps:[{x,y,to}], filler:{base,obj?}|null, ship?:{x,y}, party:PartyView, title:string}`. base/obj names are those of `src/world/legend.ts` `cellAt`
  (after gates and emptied objects). `night` from `nightWash`.
- NpcView: `{id,k,x,y,dir,look,looks?:Look,mon?:enemy id,visible,body?}`; when the npc's look is an inline object, `look` is a stable generated id and it is listed by `core/looks.mjs`.
- PartyView: `{gold,playtime,place,bar:bool,heroes:[{id,name,cls,level,hp,mhp,mp,mmp,poison,xp,next,stats?,equip?,attuned?}]}`.
- BattleView: `{troop,boss,tide,phase,opening:string[],round,canRun,tutorial?:string[],heroes:[Unit],enemies:[Unit]}`, Unit = `{idx,id,name,hp,mhp,mp,mmp,alive,boss,reserve,tint?,icons:[{k,n?}],canAct}`; icons use the same
  keys and order as BattleScene.statusIcons. Battle events are `src/game/battle.ts` `Ev` as they are; after each round Godot asks `b.view` for icons.

## As built (notes to the contract above)
`node core/build.mjs` (0.2 s) checks that the bundle starts before it replaces `game/core.js`; `node core/test.mjs [name]` plays it headless (about 1 s).

Where the text above left room:
- **Fades.** After every `map` the core asks for a fade in (`{t:'fade', id, out:false}`); an arrival scene waits for its reply, walking doesn't.
  After a battle's reply it asks for one too (250 ms).
- **Portraits.** `look` may also be `mon:<enemy id>` when a monster speaks. `side` is never sent. Lines without `who` are narration.
- **Chests** are only in `MapView.chests`, not in `obj`; opening one sends a `cells` entry with `obj: 'chestOpen'`. Signposts are in `obj` as `sign`.
- **`title`** in MapView is the map's name to show on arrival, '' on the world map. `theme` is '' when there is none.
- **BattleView.opening** starts with the "A Gel appeared!" line; `tutorial` is only in the first battle's event. Units also have `learned` (an element) for
  the glow of `adapt` bosses, and `tint` only when a foe's colour differs from its own.
- **Actions** are those of `battle.ts` (`Action`); a hero who can't act takes `null`. A hero with no action given defends. `b.repeat` works from the last round if given nothing.
- **Battle items** have target 'none', 'ally' or 'deadAlly' ('none': damage and escape items, which hit whatever they hit; send target 0).
- **`m.teleport`** closes the menu itself. `m.useSkill` refuses `teleport`. Actions answer `{ok, text}`; heroes are named by id or party index.
- **`m.equip` options** include `{id: null, name: '(Remove)'}`; `delta` is short ("+5 ATK"), `stats` lists every change. `m.setEquip` also works while a shop is open.
- **`m.party`** has an extra `quickHeal: bool` (Tobin is here). `m.skills` rows have `teleport: bool`.
- **`gameover`** may be answered `"load"` to pick up the last manual save; anything else goes to the title.
- **`menu`** finishes the step in progress, and answers false if that step led to something (a door, a scene, a fight).
- **`chapter {n}`** writes the ordinary autosave slot, so it replaces the autosave (never the manual save).
- **`{t:'error', text}`** is an extra event: a script or tick failed; the game goes on.
- Extra requests: `state`, `looks`, `maps`, `troops`, `debug.script {id}`, `debug.talk {id}`, `debug.gold {gold}`; `debug.warp` picks a spot when x is missing.
- Unlike the phone game: taps find paths across a whole map, and the party walks round people who wander into the way.
- `look_<hash>` ids exist for inline looks, but no map uses one at present, so `art/looks.json` is just LOOKS.
