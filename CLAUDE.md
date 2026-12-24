# Dawnshard (rpg-game): notes for Claude

## About
- An original JRPG-style game (genre mechanics only: our own story, names, art and music; never copy an
  existing game's look, characters, music or maps). Personal project, played on the owner's Android phone
  as an installed web app from GitHub Pages.
- Display name: `GAME_NAME` in `src/name.ts`. Save key `dawnshard.save.v1` (localStorage).

## Stack and commands
- TypeScript, Phaser 4, Vite, Vitest, tsx, Playwright (e2e). npm with exact versions. Node 24 in CI (`.nvmrc`).
- No image/audio files: art is drawn in code (`src/engine/pixel.ts` PixelCanvas; `src/art/*`), the pixel font is
  `src/engine/fontdata.ts`, music and sound are WebAudio (`src/game/audio.ts`, songs as note strings),
  PWA icons are rasterised at build (`scripts/lib/icon.ts`, `scripts/lib/webapp.ts` emits manifest, icons, sw.js).
- Pixel-perfect scaling: the game runs at a low logical resolution (~216 px wide on a phone) and is enlarged by
  a whole number of device pixels (`src/main.ts`). Everything is laid out in logical pixels.
- `npm test`, `npm run build`, `npm run e2e` (`e2e/play.ts --shots` saves screenshots to `e2e/shots/`).
  The e2e scripts use `/opt/pw-browsers/chromium` or `PW_CHROMIUM` when present.
- CI: `check.yml` runs types, tests and a short browser check on every pull request. `.github/workflows/pages.yml` tests, builds and deploys `dist/` to GitHub Pages on push to main.
- Look experiments: `experiments/<name>/` (own package, dependencies and build) is published at `/rpg-game/experiments/<name>/` by
  `scripts/experiments.ts` in the same workflow; one that fails is left out and never stops the game's deploy. The game's service worker
  ignores that path (not for `GAME_PAGES`, see "Two looks"). They share the game's web origin, so they use their own save keys, never `dawnshard.*`, and never delete `rpg-*` caches.
  Three looks that weren't picked (full 3D, painted 2D, paper-cut) are kept on the branch `keep/unpicked-looks`, as they were on 2026-12-23. Don't merge or delete it.

## Code map
- `src/data/`: classes, skills, items + shops, enemies + troops, maps (ASCII rows + NPCs/warps/chests/triggers).
- `src/world/legend.ts`: what each map character means per map kind (walls auto-pick top/face tiles).
- `src/game/state.ts` (save state, stats, equip, XP), `battle.ts` (pure battle rules -> events),
  `scripts.ts` (story/dialogue as async functions over a Ctx), `session.ts` (current game + settings).
- Opening screen: `PickScene` (after Boot) picks the first or the second game and shows each one's newest save. The top half starts `TitleScene` with `{ open: true }`; the bottom half goes to
  `experiments/long-noon/`. Both title menus have "Other game" to come back. Browser checks land on the first game's title instead (`window.__noPick`, set by `phone()` in `e2e/lib.ts`; `phone(true)` doesn't). Checked by `e2e/pick.ts`.
- Scenes: Boot (builds textures), Pick, Title, World (exploration, tap-to-walk A*, joystick, encounters),
  Battle (animates battle events), GameOver. UI: `src/ui/ui.ts` (windows, dialogue, menus), `fieldmenu.ts`, `shop.ts`.
- Party strip while exploring: `src/ui/partyhud.ts` (redraws when `hudKey` changes; layout/colours in `hudlayout.ts`,
  tested in `tests/partyhud.test.ts`, `e2e/partybar.ts`). Hidden behind the field menu and shops (`withoutHud`), off via
  Settings `partyBar`; `ui.topInset` keeps toasts below it.
- Small map in the corner (setting `minimap`, tap to enlarge): `src/ui/minimap.ts` in 2D, `experiments/hd2d/src/ui/minimap.ts` in HD-2D. What of a dungeon has been seen is shared (`src/world/seen.ts`, kept as `st.seen`).
  Campfires show a board's "!" while `talksOpen` has a talk (`campfiresOf` in bonds.ts, `fires` in both worlds). Checked by `tests/seen.test.ts`, `e2e/minimap.ts`.
- Quest log: field menu Quests (`src/game/quests.ts` `questLog`, pure, from flags; tested in `tests/quests.test.ts`, `e2e/quests.ts`).
  A new side quest needs an entry in `QUESTS` there (bounties are picked up from `BOUNTIES` automatically).
- The main story's next step: `mainStory(st)` (`src/game/mainstory.ts`, exported from quests.ts), one short line and a place per story flag. A new
  chapter adds its steps there. The quest log and bounty notices give clues, never the answer.
- `hasFlag` also reads `a+b` (both) and `!a` (not), for a person's `showIf`/`hideIf` in map data. Everything else on a map names one plain flag.
- Who is where: nobody may stand in two places with the same flags. People who go to Lastlight (chapter 9) or Brindle (chapter 10) are hidden at home and
  someone minds the house (`src/data/standins.ts`). What people say in the Long Night and the morning after is in `src/game/eras.ts`, in front of their own script
  (`busy` = they still have business). `src/game/later.ts`: chests left in a Brindle that is gone are handed back. Campfire talks can have late versions (`or` in bonds.ts).
  All checked by `tests/storykeeping.test.ts`, `e2e/storykeeping.ts`.
  A line said once comes from `once` there. `Project.dawn`/`thanks` (projects.ts): how a town project is asked for after the night, and what is said once it stands; who comes to see it is `VISITORS` (`src/data/built.ts`), `MapDef.steam` makes water steam.
  HD-2D: `Look.dawn` (townlook.ts) is a town's own light and weather once the night is over. `own` on a quest (quests.ts) keeps it out of the credits' count of people helped.
- What every chapter's scripts share is in `src/game/scriptkit.ts`: `has`, `flag`, `give`, `boss`, `hunt` (a bounty monster), `lever`/`pull`, `DUSK`. Use those rather than a copy.
- Unused names are type errors in both games and both looks (`noUnusedLocals`, `noUnusedParameters`); start a parameter that must stay with `_`.
- `SCRIPTS` lives in `src/game/scriptbook.ts` and is filled by scripts.ts. Chapter files import only types from scripts.ts (a loop there once left chapter 10 out of the HD-2D build),
  and a script name is used once in the whole game. `chapterDone(c, n)` (`chapterend.ts`) shows the end card of a chapter.
- Bounty boards are drawn big and lit with a "!" while there is a notice to take or a reward to claim (`buildBoards` in WorldScene; prop `bountyboard` in HD-2D,
  also on its corner map). A new board's script needs a line in `BOARD_SCRIPTS` (`src/data/bounties.ts`). The list's status words are coloured tags on the right
  (`notice` in `src/data/notice.ts`, a `Choice` for `c.choose`; the second game's boards use it too). A notice is read beside the list (`ChoiceOpts`: `info`, `action`, `start`; both looks' `storyMenu`) and taken with one more tap. Checked by `tests/boards.test.ts`, `e2e/boards.ts`.
- Saving (`state.ts`): three slots of the player's (`MANUAL_SLOTS`, keys `dawnshard.save.v1`, `save2.v1`, `save3.v1`; `st.slot` = the one a game belongs to) and one autosave (`dawnshard.autosave.v1`),
  written on every map change and, if anything is new (`autosaveNews`), after scenes, fights, chests, the menu and when the app is hidden; never while a script runs. `readSave` checks and repairs whatever is loaded.
  A won battle is saved at once, before its results (`won` of `c.battle` and of random fights). In a scene that had changed nothing yet, the save says so (`st.then`, `st.fought`; `resumable` in `src/game/resume.ts`, wrapped round every
  script by both worlds) and Continue plays the scene again silently up to that battle (`tests/resume.test.ts`). A save whose spot is solid by now is put on open ground (`footing` in `src/world/ground.ts`, both games).
  The menu asked for in the middle of a step opens once the step is done (`wantMenu` in all four worlds).
  Each game carries when it was first saved (`born`), which tells two games apart (`sameSave` in `saveslots.ts`, shared by both games). Before Continue, New Game or a load after a defeat replaces an autosave that no slot holds
  (`autoAlone`), it can have a slot (`guardAutosave` in `ui/savewindows.ts`): anything new that opens a save goes through `saveflow.ts` (first game, both looks) or `noon/savemenu.ts`. A save that can't be read is copied to `*.damaged-<slot>.v1` before it is written over.
  A scene started by `c.warp(..., then)` stays in the save (`st.then`) until it ends, so Continue plays it again. Save page: `ui/saves.ts` (one per look); copying a game between devices: `game/transfer.ts`, `ui/transfer.ts` (HTML, both looks).
- After a defeat, or an error in a script or battle (`trouble`), the party can try again from `remember()` (session.ts: the state before the scene or fight) or load a save (`waysBack`). In a script, `c.battle` lost without `loseOk` ends the game.
- The phone's Back button: `src/back.ts` (presses Escape while a game is played). A page that replaces itself calls `letGo` first. Play time counts through `tick`, never by the raw gap between frames.
  All of this is checked by `tests/saves.test.ts` and `e2e/saves.ts` (both looks). `window.__rpg.scripts` / `__hd.scripts` let a check add a script of its own.
- Menus of both looks share their rules, so they always agree: `src/game/gear.ts` (what a piece of gear changes, what matters to that hero first; who gains, and that a weapon or armor which costs a hero the number they live by, `lifeOf`, is never better; `tone`: green or red; `oldGear`: what nobody would wear, sold in one go; sell prices;
  amounts), `src/game/useitem.ts` (who needs an item or a healing spell, and why not; nothing is wasted), `src/game/keys.ts` (`menuKey`: WASD, any case; `CONTROLS`, the Controls page) and
  `settingRows()` in `session.ts` (volumes, text and battle speed, screen shake = `calm`, party bar). A new common setting is one row there. Tested in `tests/menus.test.ts` (also that names fit a phone's windows).
- The field menu goes by hero: the first page has the next story step (`mainStory`), a card per hero and a grid (Heal all, Map & travel, Items, Shards, Quests, Save, Settings, Help); a hero's page has Gear, Skills and Status tabs.
  What it knows is pure and shared (`src/game/menudata.ts`: better gear, what others wear, `wearBest`, heal cost, bag tabs, `mapStops`; `src/data/help.ts`: Help's icons and lessons, shown once met). It is drawn twice:
  2D in `src/ui/fieldmenu.ts` on `Pages` (`src/ui/pages.ts`), HD-2D in `experiments/hd2d/src/ui/fieldmenu.ts` on `Screen`. Every list of a page goes through the page's own `choose`/`list`/`tiles`, so that the close button and M can end them all.
  A new status icon or lesson needs an entry in `help.ts` (never how to beat a boss); a foe's icon (`FOE_ICONS`) is explained from the first time a battle shows it (`sawIcons`, flag `icon:<name>`).
  On a low, wide screen HD-2D puts things side by side (the `max-height: 560px` rules in its `style.css`, for both games); an arrow at the foot of a list says it goes on (`goesOn`). Checked by `tests/menudata.test.ts`, `e2e/menus.ts` (`--shots`, `--size=360x640`), HD-2D's `tools/sideshots.ts` (pictures; `W=360 H=640`).
- 2D lists (`UI.choose`): rows of 16 px or more (`TAP_ROW`), 18 to 20 where there is room. `COLORS.dim` is for details to read, `COLORS.off` for what can't be picked. Toasts show one at a time, at the foot of the
  screen while the field menu is open (`toastLow`). A row that can't be picked should say why (`choose`'s `refuse`); `plain` = it can't be picked, but isn't grey (a skill for battles only). `ask` keeps its question on the screen. In e2e use `tapRow(page, 'Equip')` (lib.ts), never row positions.
- Skill help: `desc` in `src/data/skills.ts` plus a details line from `src/data/skillinfo.ts` (`skillFacts`: target, ATK/MAG,
  element, Tide lean, Dawn Art partner). Battle skill/item lists and the field Skills list are tap-to-read, tap-again-to-use
  (`tapSelects`); checked by `tests/skillinfo.test.ts`, `e2e/skillhelp.ts`.
- Shops: Sell has a tab per kind of item (`choose`'s `tabs`, resolves as `TAB` + n) and lists stay where they were after a sale or purchase (`view`). HD-2D's `ui.ts`
  has the same two options, used by its shop and The Long Noon's. Checked by `e2e/shop.ts`, `tools/sell.ts` in `experiments/hd2d` and `experiments/long-noon`.
- Heal all in the menu (`src/game/quickheal.ts`): Purify on poisoned heroes first, then heals by HP per MP. Lyra's Teleport (L15, `fieldOnly`
  skill, never in battle): rules in `src/game/teleport.ts` (`TOWNS`, world map/town/town-interior only, not while sailing,
  visited towns from `visited:<town>` flags set on entering or older story flags; lands at the world warp's target), cast from
  Map & travel in the field menu, which returns a warp to WorldScene. Tested in `tests/teleport.test.ts`, `e2e/teleport.ts`.
- After a win one card tells it all (`winResults` in `src/game/results.ts` gives the XP, gold and finds and says what changed; drawn by `showResults` in `src/ui/results.ts` and HD-2D's `ui/results.ts`).
  Checked by `tests/results.test.ts`, `e2e/results.ts` (`--shots`, `--size=640x300`), HD-2D's `tools/sideshots.ts` (`won`).
- Giving orders in a battle is shared by both looks (`src/game/orders.ts`, pure): `Round` (whose turn it is to choose, Back, Dawn Art partners), `battleBag` (what is left of an item once
  others have picked it, and why a row is grey), `repeatOrders`, `autoOrders`. The battle screens (`BattleScene`, `experiments/hd2d/src/battle.ts`) only draw and ask. Why a skill can't be used: `skillBlock` (battle.ts),
  shown in red under its description. One foe left: no target to pick; else aiming starts at the last foe aimed at. Checked by `tests/orders.test.ts`, `e2e/orders.ts` (both looks).
- Battle Auto (attacks, with skills up to `AUTO_MP`; heals whoever is under 40%; stops by itself when a hero falls or two are under a third, or the only one standing is), All out (the hardest-hitting skills, whatever the MP; pure picker
  `src/game/allout.ts`, only attacks, never a Dawn Art, blind to stances and wind-ups on purpose; Auto uses it with a limit on MP and does look: no spell into a mirror, no blow into raised blades; `tests/allout.test.ts`) and Repeat (last round's actions, fixed up) buttons show at the start of a round (keys Q, E, R: `ROUND_KEYS`
  in keys.ts; `e2e/autobattle.ts`). Setting `keepAuto`: Auto goes on in the next random fight (`autoKept` in session.ts), never against a boss or where there is no way out (`c.battle`'s `noRun`).
- A foe's health is only shown by its look (`wounds` in battle.ts: under a half, under a quarter; droops, darkens, breathes faster, "(hurt)" beside its name when aimed at). No health bars.
- The 2D battle and title are drawn again when the screen changes shape (`redraw` in BattleScene with a `Carry`; only while orders are given, and the orders go along only then). New state of the field that the battle doesn't hold belongs in `Carry`.
  Everywhere else an open window can't be laid out again: the picture keeps its shape, made to fit, until the last window closes (`reshape` in main.ts, `UI.holdsShape`; a scene that draws itself again says so in `ui.redraws`). Checked by `e2e/menus.ts`.
- What is stolen is kept in `Battle.stolen` (`takeStolen(b)`). A wind-up that has begun lands even if a phase changes in between (`Unit.winding`). Nobody dodges more than half the time (`MOST_DODGE`). Gear and shard swaps never heal.
- How often to draw (`src/pace.ts`, both looks of both games): 60 a second (never 120) while something moves or a finger is down, 30 once nothing has for 0.6 s. "Moves" is a tween that ends or a camera
  effect in 2D (`stirs` in `src/engine/framepace.ts`; loops don't count; a scene can say more with `stirring`, less with `quiet`), a running `Anim` in HD-2D (`Stage.due`). So nothing may count frames: go by time.
  Music that is off isn't worked out, and with sound off too the AudioContext is suspended (`rouse` in audio.ts). Checked by `tests/pace.test.ts`, `e2e/battery.ts [2d|2d-ii|hd|hd-ii]`.
- Sound stops while the app is hidden (`pauseAudioWhenHidden` in audio.ts suspends the AudioContext on `visibilitychange`;
  `sfx` does nothing meanwhile). Checked by `e2e/background.ts`.
- Test hooks: `window.__rpg` = { game, world, battle, title, newHero }; `window.__noEnc = true` turns off encounters.
- Story so far: chapter 1 (Brindle, Mosslight Cave, flags `met_elder` > `beat_mossback` > `shard1` > `pass_open`),
  chapter 2 (Port Wyn, Windspire Tower: `met_odile` (Tobin joins) > `bridge_fixed` > `vex_joined` > `beat_stormwing` >
  `shard2` > `chapter2_done`; optional Gullcliff Grotto side quest from Fisher Nell: `grotto_quest` > `beat_tidemaw` > `corin_home` >
  `grotto_reward`), chapter 3 (`src/game/scripts3.ts`: Bram's ship `ship_ready` > Cinder Hamlet `cinder_met` >
  `met_marra` > Emberdeep `sluice_a`, `sluice_b` > `beat_pyreclaw` > `keeperseal` > `chapter3_done`; optional Glass Barrow side quest from the Cinder pilgrim: `barrow_quest` > `beat_warden` >
  Keeper's Lamp chest > `barrow_reward`; Duskhold road gated by
  `duskroad_open`), chapter 4 (`src/game/scripts4.ts`, maps in `src/data/maps4.ts`, monsters in `enemies4.ts`, the world
  is 76 columns with the Duskmoor east of x 46): Marra's `mine_key` > Hollow Mine `mine_entered` > levers `mine_lever_a/b/c`
  (gates) + `beat_rockworm` > `beat_grimmald` > `dusk_found` (shard3) > Greyfen `met_greyfen` > `met_reeve` > Morvane's gate
  (a `loseOk` story battle) `dusk_taken` > `chapter4_done` + `duskroad_open`, waking in greyfen_inn (`innWake`).
  Side content: Gullsnest Cove (`cove_quest` > `beat_merrow` > `vex_debt_paid`), Deep Hollow superboss (`beat_gloamheart`),
  Widow Maud's locket (`maud_told`), Greyfen bounty board. Chapter 5, The Long Night (`scripts5.ts`,
  `maps5.ts`, `enemies5.ts`, `items5.ts`, `bounties5.ts`, `src/game/night.ts`): `innWake` calls `ch5Begin` (`ch5_start` +
  `long_night`) > Brindle redirects to `brindle_siege` until `beat_sable` > `siege_a`, `siege_b` > `night_maren` > `sableStrike` (plays on stepping out of the Elder's house)
  takes every shard (`shards_taken`, `stolen:<id>`, SP kept in `shardSp`) > Thornveil Wood (a town-kind map with zones, so it
  has encounters) > Lanternrest `lantern_met` > Siegeworks `siege_winch` > `brazier_a`, `brazier_b` > Glass Gallery `gallery_a`, `gallery_b` > `beat_sentinel` > `beat_sable` >
  `chapter5_done` (Ysolde). Optional: Wick (`wick_quest`), prisoners (`freed_prisoners`), the Drowned Lighthouse
  (`lighthouse_quest` > `beat_drownedkeeper` > `lighthouse_lit` with the keeperlamp; world tile `+` off Port Wyn, warp shown at
  night), Moonwell Hollow (world cave west of Brindle, opens with `long_night`; `beat_hollowqueen` > `moonwell_pearl`), Lanternrest
  board, a night pedlar on the world road. Night music: `longnight` (world at night via `nightMusic`), `lanterns`, `siege`.
  While `long_night` is set, world troops f*/w* become night troops, random battles open at Dusk (`NIGHT_TIDE`) and outdoor
  maps get a blue wash. Boss balance is checked by simulated fights in `tests/battle.test.ts`,
  `tests/chapter2.test.ts`, `tests/chapter3.test.ts`, `tests/chapter4.test.ts`, `tests/chapter5.test.ts` to `tests/chapter9.test.ts` (helpers in `tests/sim.ts`).
- Chapter 6, Scattered (`scripts6.ts`, `maps6.ts`, `enemies6.ts`, `items6.ts`,
  `bounties6.ts`, `src/game/split.ts`): chapter 5's Ysolde ending calls `ch6Begin`, which splits
  the party (`st.away` holds the other pair and its spot; `allHeroes`, `shardsAtHand` in state.ts). Kael + Tobin: Frostmarch >
  Hearthwick `met_thane` > Rimeglass Vault `rime_a/b/c` > `beat_rimehorn` > `frost_found` (shard4). Lyra + Vex: Tidewell `met_pell`
  (archivekey) > Saltmere sea gate `archive_open` > Sunken Archive `arch_a/b/c` > `beat_murkmother` > `tide_found` (shard5).
  Campfires offer "Switch to ..." while split; finding a shard moves play to the other pair, the second one reunites at
  Lanternrest (`chapter6_done`). Optional: frozen chapel (`chapel_quest` > `beat_hoarwraith` > `censer_found`), Black Gull wreck
  (`wreck_quest` > `beat_gristle` > `gull_reward`), Hearthwick/Tidewell boards. Neither half links to the world map or the other;
  after `chapter6_done` the Lanternrest carter (`lampCarter`), Hearthwick's gate (`hwGate`) and Tidewell's dockhand ferry the party.
  Teleport is blocked while split (`teleportBlock`). At the reunion `catchUp` (split.ts) lifts the pair that waited to one level
  below the strongest hero. Frost/Tide resonance perks: rimeMind, stillness, shatter, undercurrent, wellspring (battle.ts).
  Bosses are pair fights of about 15 rounds with wind-ups and phases (`tests/chapter6.test.ts` sims at L22/24/25).
  Map themes `snow`, `ice`, `coast`, `sunken` (themed ground, trees and walls in legend.ts); battle bgs `snow`, `deep`.
- Chapter 7, The Dawnforge (`scripts7.ts`, `maps7.ts`, `enemies7.ts`, `items7.ts`, `bounties7.ts`,
  `src/art/monsters7.ts`): the reunion (or Ysolde, for saves past it) runs `ch7Begin` (`ch7_start`, `isle_shown`: the Kiln Isle's
  tiles are world `gates`, sea until then) > Cullet `cullet_met` > `met_ansa` > Slagdeep `slag_a/b/c` > `beat_slagfather` > First Hearth
  (key item firstflame) > Ansa `reforged` (the three stolen shards return with their SP) > Mount Kiln `bellows_a/b` > `beat_twins` >
  lens mirrors `mirror_a/b/c` > `lens_open` > `beat_glasswyrm` > `shards_tier2`, `chapter7_done`; talking to Ansa again starts chapter 8.
  Hero quests (`heart_<hero>`, sets `hero.heart`, each gives a weapon): Kael `oath_quest` (a duel alone), Lyra `spark_quest`, Tobin
  `quiet_quest`, Vex `cove7_quest` (sneak past lit tiles; `coveSeen`). Optional: Mirror Queen, Cullet bounties.
- Tier 2 shard boards (`TIER2`, `HEARTS`, `tier2For` in shards.ts; `raiseShards` in state.ts sets `hero.tier2` and caps SP at `TIER1_SP`):
  five more nodes per shard, node 3 per holder, the last one `replaces` the Shard Art; the hero's own node needs `tier2` and `heart`.
- Boss mechanics on EnemyDef besides phases/charge (battle.ts, `tests/bossrules.test.ts`): `summon`, `shell` (hits to break), `stance`
  (blades counter attacks / mirror reflects spells), `shift` (moving weak spot), `twin` (revives unless both fall), `flee`,
  `charge.cancel` (an element breaks the wind-up), status `doom`. Give each boss a different mix (`tests/chapter7.test.ts` checks it).
  `tests/sim7.ts` plays them with a player who reads the text; `sloppy` does not.
- `MapDef.wild`: an outdoor 'town' kind map that still allows campfire Rest. `Zone.battleBg`: backdrop per zone. Themes `kiln`, `slag`, `forge`, `mirror`.
- Chapter 8, Vesperholt (`scripts8.ts`, `maps8.ts`, `enemies8.ts`,
  `items8.ts`, `bounties8.ts`, `bonds8.ts`, `skills8.ts`, `songs8.ts`, `src/art/monsters8.ts`): after `chapter7_done` Ansa asks if the party is ready to
  leave the island (`ch8Ready`), then `ch8Begin` moves it (Sable's truce, a coach to the Vesper Vale).
  `ch8_start` > `vale_seen` > `candle_met` > `met_ansel` (ironkey) > `manor_open` > levers `garden_a/b` > `beat_wray` > `beat_duet` >
  four candles `candle_sun/moon/bell/rose` > `nursery_open` > `lyra_truth` > `beat_codex` > `read_journal` > `clock_set` (ten past four) >
  `plot_open` > `aldric_grave` > `sanct_a/b/c` > `beat_shadow` > `chapter8_done`. Optional: glasshouse (`glass_quest` > `beat_briarheart` >
  `rose_found` > `glass_reward`), Keepers' Rest (`keepers_quest` > `beat_firstkeeper` > `keepers_done`), Duchess the cat (`cat_quest` >
  `cat_found` > `cat_reward`), Candlemere board, the gold sink
  `RESTORE` (Mason Orla: `mason_quest` > `cm_lamps` > `cm_forge` > `cm_bell`, 100,000 gold in all; map `gates` change the village). The coach (`valeCoach`, `coachReturn` in Greyfen) links the vale to the world.
- Boss mechanics of chapter 8 (`src/game/bossmech.ts`, `EnemyDef.mech`), on top of chapter 7's: `ward` (servants guard it), `adapt`
  (resists what it was last hit by), `regrow` (an element stops it), `barrier` (break it before it goes off). Its lines are `long`
  messages; the element `adapt` has learned shows as a `learn` event (a glow in `ELEMENT_TINT`, the only clue: no icon and no element named in the text).
- Chapter 9, Duskhold (`scripts9.ts`, `maps9.ts`, `enemies9.ts`, `items9.ts`, `bounties9.ts`, `bonds9.ts`, `skills9.ts`, `songs9.ts`,
  `src/art/monsters9.ts`): needs `chapter8_done`; the black coach or the castle on the world map (40,27) leads to Lastlight, the camp. `ch9_start` >
  `gatehouse_key` (Sable) > causeway `gatehouse_open` > iron floor `iron_a/b` > `beat_chainwarden` > lamps `lamp_a..d` > `beat_lampeater` > mirrors
  `silver_a/b/c` (one of each three is true, `MIRRORS`) > `beat_silver` > `watch_open` > the looping corridor (dk4n: go on when nothing is odd, turn
  back when something is; `odd_1..8`, `night_1..3`, `nextOdd`) > `beat_stoppedhour` > `beat_morvane` > the player's choice `morvane_home` or
  `morvane_kept` > `chapter9_done`, then `SCRIPTS.ch10Begin` if there is one. Optional: `scouts_quest` (`scout_1..4`), `rider_quest` > `beat_rider`,
  `well_quest` > `beat_answerer` (superboss), Lastlight board, Ansa's `lastDawn` shop (28-30,000 gold each). Themes `camp`, `dusk`.
- Boss mechanics of chapter 9 (`bossmech.ts`): `bind` (chains a hero, status `bound`), `veil` (damage taken goes by the Tide), `rewind` (takes wounds
  back unless enough lands at once), `mark` (names its target a round ahead, status `marked`), `echo` (an extra turn with the party's last skill),
  `struggle` (loses a turn to itself). Sims: `tests/chapter9.test.ts` with `CH9_GEAR`/`CH9_LOW`/`CH9_HIGH` (sim7.ts).
- Chapter 10, Daybreak, the last one (`scripts10.ts`,
  `maps10.ts`, `enemies10.ts`, `items10.ts`, `skills10.ts`, `bounties10.ts`, `people10.ts` (the guests' lines, evening and morning, and `MORNING`: one new voice per town after the night), `bonds10.ts`, `songs10.ts`,
  `src/art/monsters10.ts`): chapter 9's ending (or Elder Maren or Sable at Lastlight, after `chapter9_done`) calls `ch10Begin`: `ch10_start` (every way into Brindle then
  leads to `brindle_vigil`, `brindleNow` in night.ts) > `vigil_seen` > `oldwell_open` > `ribs_a/b` > `beat_thousandeyed` > four dreams `woke_<hero>` >
  `all_awake` > `beat_kinddream` > the Lungs (gills swap `breath_out` / `breath_in`, exactly one is set; each opens its own gates) > `beat_wyrm` (two fights in a row, `onward: true` skips the first fanfare) > `long_night_over` (Brindle becomes
  `brindle_dawn`, night ends) > `chapter10_done`, `game_clear`. It reads chapter 9's `morvane_home` / `morvane_kept`. Optional: `vg_supper`
  (40,000 gold), `vg_oil` (60,000), Tam's sister (`pim_quest` > `beat_neighbour` > `pim_found` > `pim_reward`) in Old Brindle (Brindle's rows mirrored, `oldbrindle`),
  the First Four, three bounties on Brindle's board.
- People's looks: `LOOKS` in `src/art/chars.ts` (hairdo, beard, robe, cape, apron, shawl, glasses, staff, cane are drawn over the body by `dress`), with a build of the same name in `experiments/hd2d/src/art/chars.ts`.
  Anyone who matters to the story gets a look of their own, the same one on every map. Checked by `tests/art.test.ts`.
- Foes in 2D: `foeArt(e)` (`src/art/monsters.ts`) = a boss's own drawing (`BOSS_ART` in `src/art/bosses.ts`) or its family's `art`. A new boss should not borrow a common monster's drawing. `body.ts` still goes by the family.
- Battlegrounds in 2D: `backdropFor(bg, map)` (`src/game/battleground.ts`) picks one that fits the place (coast, crypt, drowned, grotto, icecave) from a map's `battleBg`; HD-2D has its own way (`placeFor`).
- Battle music: `battleSong` (`src/game/battlesong.ts`, both looks): `boss` up to chapter 4, `nightboss` after, `hunt` for bounties and optional bosses; a script that names a song of its own gets it. A new story boss needs a place in `LATE`.
- On a computer: the 2D battle's ground reaches the foot of the window, `UI.maxPanel` widens its panel from 480 logical pixels up, and Settings has "Full screen" (`src/game/fullscreen.ts`, only with a mouse).
- After the end: the lamp by Kael's door (tile `¤`, script `hookLamp`, `src/game/rematch.ts`) fights any beaten boss again at the party's level (`MEMORIES` in `src/data/memories.ts`, opts `memory` and `at` of `c.battle`; costs nothing, gives XP only) and
  lists what is left (`undone` in quests.ts). Seeds per chapter won, the Star Rod for all, Dawnbringer (`last_light`; perk `everlight` keeps the Tide out of Dusk) when every quest and bounty is done. A new boss needs a row in `MEMORIES`.
  Checked by `tests/rematch.test.ts`, `e2e/lamp.ts` (both looks).
- Pictures of the 2D game without a build: `npx tsx e2e/shot2d.ts <out dir> [--size=1440x900] map:<id> fight:<troop>` (more in its head).
- Level cap: `levelCap(st)` in state.ts, 40 until `ch10_start`, then 50 (`gainXp` takes it; a hero at the cap keeps at most one level's worth of XP). Chapter 10's bosses are tuned for the
  level each is met at, 42 to 46.
- Credits: `src/game/credits.ts` (pure, `creditLines` from the save) rolled by `scenes/CreditsScene.ts` (`c.ending()`), then play goes on.
- Boss mechanics of chapter 10 (bossmech.ts): `eyes` (blows shut them, open ones burn), `feast` (heals off sleepers), `borrow` (takes the heroes' Ward, Frost Ward and attack boosts for itself), `nightfall` (drags the Tide to
  Dusk, then strikes), `swallow` (a hero is `inside`, out of reach until it takes enough damage), and `Battle.lights` (towns light their lamps for
  the party, `townLights`: five always, more for side quests done). `EnemyDef.giant` draws a boss at double size. `MapDef.marks`: an arrow and
  name plate over a way in that isn't a warp (the well).
- Monsters standing on a map (`look: 'mon:<id>'`) fill the tiles their sprite covers (`src/world/body.ts` `mapBodies`): solid and tappable all over,
  except doors, triggers, arrival tiles and any tile that would cut the map in two. Checked by `tests/body.test.ts`, `e2e/bigmonsters.ts`.
- Tapped walks go round people who stroll about (`wander`): `findWalk` in `src/world/path.ts`, looked at again before each step (`wayClear`);
  someone shutting the only way steps aside, and someone tapped waits for the party. Checked by `tests/walk.test.ts`, `e2e/walkround.ts`.
- Campfires (`@` tile, `campfire` script) save and hold Bond talks (`src/data/bonds.ts`): flags `bond:<a>-<b>:<rank>`; rank 1
  teaches the pair's Dawn Art (skill with `pair` and `tide: 'dawn'`; the partner's turn becomes `{ kind: 'assist' }`, both pay MP).
  Later ranks strengthen that Art (`artAt` in bonds.ts: power, plus something of its own at rank 3), worked out from the flags so old saves count. Never read a
  Dawn Art straight from `SKILLS` where its numbers or details matter: `skillFor(st, id)` in menus, `battleSkill(b, id)` in a battle. Checked by `tests/bondarts.test.ts`, `e2e/bonds.ts`.
- Arrival scenes (a map's opening lines) go in `MapDef.arrive` (`arrivalScript` in maps.ts), played by WorldScene create on entering
  from any side, not as tile triggers you can walk around. `tests/arrivals.test.ts` fails if a trigger beside an entrance can be
  bypassed (unless an NPC on the map has the same talk script); `e2e/arrivals.ts` walks into Gullsnest Cove.
- `c.fadeOut` closes a black curtain under the windows (`fade` in WorldScene; `#ui.dark` in HD-2D's `ui.ts`, which The Long Noon shares), so lines said while the screen is black can be read. Checked by `e2e/curtain.ts`.
- A script's `c.warp` restarts WorldScene and ends the script: pass a `then` script name to carry on in the new map.
- `c.battle(troop, { loseOk: true })`: losing is part of the story (no game over; fallen heroes get 1 HP).
- Ship: `state.ship` {x,y} on the world map and `state.sailing`; WorldScene moves it on water tiles only, landing on
  any walkable shore. Bounties (`src/data/bounties.ts`): board script `bountyBoard`, monsters are map NPCs with
  `showIf: bounty:<id>`, `hideIf: bounty_slain:<id>`. Maps can use `theme: 'ash'` (ash ground, dead trees).
- Ways out of dungeons/rooms (`exitGroups` in `legend.ts`: 'X' gaps and open edges) get a daylight glow and bobbing arrow
  (WorldScene `markExit`); the floor is drawn on through the wall past an 'X'. Checked by `tests/exits.test.ts`, `e2e/exits.ts`.
- Ways from a town or outdoor map into the next area (`areaExits` in `legend.ts`: warps on edge tiles of 'town' kind maps) get the same
  glow and arrow plus a signpost and name plate, all derived from the warps: a new map gets them for free, but needs a tree beside the
  opening for the post. Not house doors, nor the plain road (`exit`) to the world map. Thornveil Wood has a world map spot (tile `$`,
  `thornveil_seen`) and a south path back out. Checked by `tests/areaexits.test.ts`, `e2e/areaexits.ts`.
- Doors into side rooms on dark dungeon floors (`sideDoors` in `legend.ts`: `arch` or `door` warps, once their gate is open) are lit through the gloom with an
  arrow and the room's name (`markSideDoors` in WorldScene; HD-2D lights the doorway, `lightDoors` in `diorama.ts`). Derived from the warps, so a new door gets it
  for free; stairs don't. Checked by `tests/sidedoors.test.ts`, `e2e/sidedoors.ts`.
- Boss phases and wind-ups (`EnemyDef.phases`, `EnemyDef.charge` in enemies.ts; battle.ts `nextPhase`, `enemyAction`): a phase
  starts when HP falls to `below` (new moves, weak/resist, power, Tide push, charge); a charge winds up a round ahead (shown text
  and a pulsing "!"), so Defend halves the blow. Sims defend when a foe is charging (`tests/sim.ts`). Phase/charge text must fit
  one phone line (`tests/bossphases.test.ts`, `e2e/bossphase.ts`). Bosses should use these instead of big HP pools.
- Boss moves (`movesNow` in battle.ts): a boss never picks the same move twice running, and favours one it hasn't used for two turns. So every
  `moves` list of a boss (base, phase, `shift` page) needs at least three; a `shift` step can bring its own `moves` until a phase replaces them
  (the Inkbound Codex: each page fights differently). Checked by `tests/bossrules.test.ts`.
- Boss messages in battle say what the boss just did, never how to beat it (the owner wants to work that out); hints go in the script's
  dialogue right before `c.battle`, and from Morvane's Shadow on (and in bounty notices from chapter 9) those are clues to what the foe does, never the answer. Lines about mechanics are `msg` events with `long: true`, which stay up longer (`src/game/readtime.ts`,
  a tap moves on). Checked by `tests/bosstext.test.ts` (no advice in battle lines, a hint before each fight, `CLUES_ONLY` for bosses whose hint must not give the answer), `e2e/bossphase.ts`.
  A foe whose weak spot moves must show it: `shift` steps take the colour in `WEAK_TINT` (skills.ts), a phase that changes `weak` needs a `tint` (`e2e/starcolour.ts`).
- Enemy-only skills target from the caster's side: `enemies` = the whole party.
- Ward (status `defUp`: Ward, Aegis Oath, Gale Hymn, Winter Mercy, Tailwind, Jetstream) takes `WARD_CUT` (25%) off every hit, blow or
  spell; it does not touch DEF. Frost Ward (status `frostUp`) takes `FROST_WARD_CUT` (40%); under both only the stronger counts. It multiplies with Defend, a resisted element (affinities), Stillness and the Tide (`guardMul` in battle.ts), so cuts
  never add up to zero. `Setup.ward` in `tests/sim7.ts` plays bosses with either always up, or neither. Checked by `tests/ward.test.ts`.
- Poison wears off a boss after `BOSS_POISON` (3) rounds (`Status.poisonLeft`) and can be put on again; on others it stays. `cut` on late armor (`CUTS` in gifts.ts) is a flat amount off every hit, after everything else.
- The Tide carries over between random fights on one map (`st.tide`; `openingTide`, `keepTide`, `restTide` in night.ts; `c.battle`/`Battle.roam` = the map's id), at most `CARRY_MOST` toward the Dawn, Kindle included (boss and story fights get all of Kindle); a new map or a rest settles it. Story and boss fights set their own.
- The first Dawn Art of a pair in a fight leaves the partner their turn (`artFree` in battle.ts, `lends` in orders.ts); later ones take it, as before. `Battle.plan` holds what others have promised this round.
- Shard Points: costs were spread out and `st.spScale` 2 marks a save on the new numbers (`newSp` maps old ones in shards.ts; never compare raw SP of an old save).
- Items with a rule (`src/data/gifts.ts`): `GIFTS` gives ~19 accessories and the seven dawn pieces a `Perk` each, and what the smiths of chapters 8 to 10 sell a small one (`SMALL`, about a tenth in one situation, played out in `src/game/smallrules.ts`) (same `Perk` type as the shards, read through `heroPerks`/`hasPerk`). Prefer a new rule to a small stat boost. The same rule twice does no more: `hasRule` (gear.ts) says so on the gear page, `wornRule` on a shard's card. Checked by `tests/gearrules.test.ts`. Seeds (`sunseed`, `emberseed`, `stoneseed`:
  `effect.grow`, `Hero.grown`) raise a hero for good and stand in chests where gear used to repeat the shops.
- Weak foes (`src/game/outclass.ts`): a random group met `OUTCLASS` (12) levels or more below the party's weakest hero falls at once for its XP and gold, with a toast. `MET_AT` = the level a troop is met at, by the letters its id starts with; a new area's troops need a line there.
- Gold projects of chapters 4 to 7 (`src/game/projects.ts` `PROJECTS`): paid for in one go from a townsperson, change the town by map `gates`, give a set of seeds or the Glassheart. `RESTORE` (chapter 8), `vg_supper` and `vg_oil` are older and stand apart.
- An ordinary foe's mirror throws back at most half of the caster's HP per spell (`MIRROR_MOST`); a boss's all of it. Poison and doom are not blows (`hurt`'s `blow`): Iron Heart ignores them, the Keeper's Band saves from doom.
- A fight the story means to be lost ends by itself (`ends` of `c.battle`: rounds and a last line), and its script gives back what was used (`duskGate`).
- From chapter 5 on every area has a group with a trick (a `shell`, or a `stance` with `first: true`, up from the first round), so that All out is not always the answer. Balance rules are checked by `tests/balance.test.ts`, `e2e/balance.ts` (both looks; `[2d|hd] [foes|<town>]`).
- Dawn Tide (battle.ts `TIDE`, `tidePhase`): a -100..100 meter; >=50 Dawn (heroes stronger, Shard Arts usable),
  <=-50 Dusk (enemies stronger, dark skills half cost). Enemies can push it with `tide` on EnemyDef; story battles
  can start leaning with `c.battle(troop, { tide })`.
- Shard Attunement (`src/data/shards.ts`): each shard has 6 nodes unlocked by Shard Points (`spForXp` = XP/10) on
  the attuned hero (`hero.attuned`); swapped in the field menu's Shards entry. Balance tests attune Kael with the SP
  a player would have (`tests/chapter2.test.ts`).
- Shard Resonance: a shard's skill (node 3) and capstone (node 6) depend on its holder (`resonance` per hero in
  `src/data/shards.ts`, read through `nodesFor(shard, hero)`); the story's `defaultHero` keeps the original nodes, so an
  unswapped game plays as before. Capstone perks are `Perk` in shards.ts, applied in battle.ts (`hasPerk`). The Shards
  card previews each hero's version under "Attune to...". Checked by `tests/resonance.test.ts` (each hero's version vs the
  shard as it was, in boss sims) and `e2e/resonance.ts`. A new shard needs a `resonance` entry for all four heroes.

- Two looks, one game (`src/look.ts`): 2D (`src/`, Phaser) and HD-2D (`experiments/hd2d/`, its own page). One choice for both games (`dawnshard.look.v1`; `SECOND_2D` says whether the second game has a 2D
  version), changed on the opening screen (`lookSwitch` in PickScene), in either title menu, or in Settings, which autosaves, replaces the page and carries on there (`#resume`; nothing happens if the
  save fails). Both read the same saves and settings: `experiments/hd2d/core/` only re-exports `src/` (never put code there), so a new item, map or flag is in both looks at once, but needs drawing in
  both. HD-2D's Chapters are visits: `setVisiting` keeps them out of the saves. HD-2D's own old saves (`ds-hd2d.*`), and what they once replaced (`dawnshard.before-hd2d.*`), are offered once and then listed under Bring in a game (`src/game/oldsave.ts`); they are never changed or deleted.
  Checked by `tests/look.test.ts`, `e2e/looks.ts`, `e2e/pick.ts`.
- HD-2D: whatever a map adds to the scene is taken out again with `discard` (`gfx/diorama.ts`), never `removeFromParent` alone, which leaves its shapes on the graphics card. Checked by `e2e/memory.ts` (both games).
- Battery saver (setting `saver`, HD-2D in both games): `Stage.saver` and `Stage.due` in `experiments/hd2d/src/gfx/stage.ts`: 30 frames a second, fewer pixels, no depth of field or cast shadows. Compare with `tools/saver.ts`.
- `experiments/hd2d` and `experiments/long-noon` are real parts of the site (`GAME_PAGES` in `scripts/lib/webapp.ts`): both must build or nothing is deployed, and both are stored for offline play.

## The second game: Dawnshard II, The Long Noon (`src/noon/`)
- The owner plays it without knowing the plot: keep story out of PR text, commit messages, screenshots and replies.
- It has two looks with the same saves (`src/look.ts`): HD-2D (the owner's pick, its default) and the original 2D (easier on the battery), below. A new map, person, foe, charm or rule has to be drawn in both.
- 2D: Phaser scenes in `src/noon/flat/`, on the main page, loaded only when opened (`openNoon` in `index.ts`, from PickScene and BootScene). `roam.ts` (walking, scene `noonroam`), `dial.ts` (a battle, `noondial`), `title.ts` (`noontitle`),
  `menus.ts`, `places.ts` (`dress`: a map's cells as drawn, `washOf`: the light, `FILL`), `tiles.ts` (`SKINS`: a skin's own tiles, by the first game's tile names), `scenery.ts` (the few big things), `backdrop.ts` (battlegrounds, baked to one picture), `tex.ts`.
  A change to `experiments/long-noon/src/{roam,dial,ui/menus}.ts` usually belongs in its namesake here too. Checks: `tests/noonflat.test.ts` (a tile for every cell, a letter for every word), `--2d` on any `e2e/noon*.ts` (hooks in `e2e/noonflat.ts`),
  `e2e/noonlook.ts` (switching), `e2e/flatshot.ts` (pictures of maps, fights and menus, no build needed).
- HD-2D: story, data and rules are in `src/noon/`; everything that draws is in `experiments/long-noon/`, which imports the renderer
  from `experiments/hd2d/src` (gfx, cast, art, fx, ui/ui.ts; never its world.ts, battle.ts, title.ts). A change there reaches the first game too, so make it optional and run the first game's checks.
- Its own page, `/rpg-game/experiments/long-noon/`, opened from the main page's opening screen (keep the path: old links use it). It is a real game, not an experiment: the deploy fails if it
  can't be built, and `scripts/experiments.ts` writes its files into the service worker (`withGamePages` in `scripts/lib/webapp.ts`), which keeps them in a cache of their own (`dawnshard2-*`) for offline play.
- `data/` (skills, callings, heroes, foes, items) and `rules/` (battle, auto, state) are pure. Keep drawing out of them.
- In `experiments/long-noon/src/`: `title.ts`, `roam.ts` (walking about), `dial.ts` (a battle), `places.ts` (a skin per region: ground, walls, trees; battlegrounds in `FIELDS`), `textures.ts`
  (`n:*` textures, trees, props), `moods.ts` (light by story progress), `cast.ts` (people's builds), `art/boss*.ts` (sculpted bosses, joined in `foes.ts`; other foes are the small
  sprites of `src/noon/art/foes*.ts`, lifted), `ui/` (menus, turn strip, HUD, `noon.css`). A new person needs a look in `src/noon/art/people.ts` and a build in `cast.ts`; a new boss a sculpture.
- Its tools (after `npx vite build` there): `tools/shot.ts` (pictures of maps, fights, menus), `tools/foes.ts` (sculptures, no browser), `tools/cost.ts` (draw calls and triangles; keep maps under about 350k).
- The Dial (`rules/battle.ts`): `current` = whose turn, `act` plays it and returns events, `forecast(b, n, action)` = the strip, also as a preview of a
  move: it is really played, on a copy with ordinary luck (`rehearsal`), so a new rule shows by itself; foes don't fall there, as the strip must not tell. `tests/noonrules.test.ts` compares preview and result. Shade belongs to turn numbers (`shadeAt`: 3 of every 8, `cover` overrides); acting there sets the unit's `lit` until it acts again.
- Maps: one file per chapter (`data/maps.ts`, `maps2.ts`, ...), joined in `data/world.ts` (`NOON_MAPS`); scripts in `story/chN.ts`, joined in `story/scripts.ts`; foe art in `art/foes.ts`, `foes2.ts` to `foes10.ts`. A map's `skin` (`LOOKS` in `places.ts`: gold, flats, orchard, under, garden, maze, dream, palace, shore, tide, moon, cloud, sky, court, west, dusk, works, edge, home) gives it ground and walls of its own. `sea` maps are decks on open water, `night` marks columns
  where it is always night, `bg` picks the battle backdrop, a foe's `flag`/`then` set a flag and run a script once it falls.
- No two towns or dungeon floors may share a plan (`tests/noonmaps.test.ts`, "floor plans"): draw a new one, don't turn an old one over. No roaming foe starts within three tiles of where the party lands. A battleground goes by `bg` (never `battleBg`), with an entry in `FIELDS` (places.ts) and in
  `flat/backdrop.ts`; nothing tall stands at (12, 5) of a field, where it looks like one more hero. The light outdoors goes by the story in `moods.ts` and `washOf` (`flat/places.ts`), which must agree.
- Puzzles that are more than a lever and a gate: `rules/puzzle.ts` (pure, both looks), named on the map (`puzzles`: `beam` mirrors that turn a light which bridges gaps, `order` bells, `lamps` that change their neighbours,
  `sum` buds that add up to a level; `panes`: a floor to walk over in one go; `rolls`: apples pushed into hollows, with a rope that puts them back). A `Lever` has `as` (what it looks like), a map `notes` (a post or stone to read: a clue, never the answer).
  They only set flags; what opens are ordinary `gates`. `settle` works the flags out again on entering, `afresh` begins a half-done room again when a game is loaded, and `setNoon` puts a save made before a map had its puzzle outside its door.
  `pieces` names what to draw (tiles in `flat/tiles.ts`, props in `experiments/long-noon/src/textures.ts`). `tests/noonsolve.ts` finds the answers, `tests/noonpuzzles.test.ts` and the chapter checks in `e2e/` use them. In `tests/noonwalk.ts` a room with one answer counts as solved once touched.
- `roam.ts` walks the maps (same characters as the first game's plus `foes`, `levers`, `shadows`): foes roam, chase on sight, are caught unawares from
  behind (`edge`), and fall without a battle once outclassed (`OUTCLASS`). Levers toggle a flag; `gates` + `shadows` are the shadow bridges (`span: 'light'` or `'leaf'` draws them as beams or leaves). Interactions must hold `busy` while text is up.
  A tapped walk goes round people, plans again when one steps in the way, follows one who was tapped and wandered off, and squeezes past only when there is no way round (`plan`, `again`, `swap`; `e2e/noonpeople.ts`).
- Story in `story/` (async scripts over `Ctx`, flags, `quests.ts` log).
- Saves (`save.ts`, keys `dawnshard2.*`): three slots and an autosave, as in the first game; `readSave` checks and repairs, `setNoon` (session.ts) puts a place or scene that is gone right (save.ts must not
  import maps: the opening screen loads it). The Save page, Continue's list and the list after a defeat are one file for both looks (`savemenu.ts`; each look brings its windows, `saveWindows`).
  Both `roam.ts` save through `keepGame` after chests, scripts, menus, fights, rides and when the app is hidden. `st.born` tells two games apart.
- Battle music: `noonBattleSong` (`src/noon/songs.ts`, both looks): `noonBoss`, or `noonGreat` for the biggest story boss of each chapter from 6 on (`GREAT`); a song named by the script wins. Checked by `e2e/noonmusic.ts`.
- `rules/floor.ts` (`Floor`, both looks): what stands where, where a tapped walk leads (`way`), how people stroll and foes prowl, doors, triggers, which battleground. The two `roam.ts` only draw what it decides.
  `story/kit.ts`: `board` (every notice board), `pay`, `night` (a bed). Checked by `tests/noonfloor.test.ts`.
- What walking about does in both looks alike is in `playing.ts`: `playScene`, `pay`, `takeChest`, `outclassed`. A battle won inside a scene is saved at once with `st.then` and `st.fought`; Continue plays the
  scene again without a word up to that battle, so nothing with a lasting effect may stand before a `c.battle` unless a flag or a check guards it. Checked by `tests/noonsaves.test.ts`, `e2e/noonsaves.ts`.
- Charms (`data/charms.ts`, the owner's pick): about 20 in the whole game, one per hero, each a rule and never a stat boost, from side quests and bosses, never shops; ranks cost sea glass
  from side content at campfires. Coded by id in battle.ts (`charm(u, id)`). No other accessories.
- Campfire talks (`story/talks.ts`): three per pair of heroes, each opened by a story flag (`from`), marked `talk:<pair>:<n>`, picked under Talk at any campfire. The first teaches the pair's duet (a skill with `pair` in `data/skills.ts`,
  id `maris-juno` and so on): usable when the other's turn is next on the strip (second talk: one turn may stand between), takes both turns and both pay MP, once a battle (third talk: twice). `partner`, `duetsNow` in battle.ts; `tests/noontalks.test.ts`, `e2e/noontalks.ts`.
- A foe's own Dial rules are fields on `Foe` (`data/foes.ts`: `guarded`, `tolls`, `interest`, `flips`, `glare`, `startles`, `basks`, `thieves`, `lofty`, `murky`, `sips`, `copies`, `backward`, `precedence`, `vain`, `fussy`, `lengthens`, `night`, `hangs`, `rouses`, `leaps`, `wanes`, `crows`, `ties`, `grudges`, `scarce`), coded in battle.ts; give each boss a different one.
  Anything that moves a turn must show in `forecast` too.
- Boss balance is judged by `low` (the party's HP share at its worst moment, about 0.5-0.65) and `falls` in `tests/noonsim.ts`, not by HP at the end, which healing hides.
  From chapter 3 on they were retuned when pushes on a boss were limited: they move more often and hit about a fifth less hard. No unannounced blow should take much more than the frailest hero's full HP.
- The cart between regions: `STOPS` in `story/ch4.ts`. Chapter 6's country has no stop of its own: its way in and out is a person in the orchard (`underDown`, `underUp`). Its tower's two floors (`nadir1`, `nadir2`)
  move each other's bridges (`tests/noonmaps.test.ts` walks both).
- Chapter 7 sends the party back to people of chapters 4 to 6: `invite(c, who)` (`story/invite.ts`) goes first in their scripts. The big house on its first map is built in `places.ts` (`palace`), not from tiles.
- Chapter 8 is reached by ship: Bram's list on the harbor dock (`bramDock3` > `sailRound`), and he waits by the ship to go back. Several levers may share one flag (`mn8`, the winches of `moon1` and `moon2`:
  each floor's bridges are half on the flag, half off it). The ship and the big thing on the beach are built in `places.ts` (`ship`, `aground`); their tiles (`&`) draw nothing. `lures` in a battle hang over turn numbers and show on the strip.
- Chapter 9 is reached by talking to the Moon aboard her (`riseUp` in `story/ch9.ts`). Skins `cloud`, `sky`, `court`. A map's `rides` are kites on posts: tapping one carries the party to `on` or `off` by its wind flag (`wn9a..d`, turned at vanes, which are
  levers), within the same map (`fly` in `roam.ts`, a jump in `tests/noonwalk.ts` and `e2e/noonplay.ts`); kites and vanes point the way the wind blows (`skinFor`). The palace's gongs (`ct9a..f`) move courtiers (`Q`) between doorways by `gates`.
- Chapter 10, the last (`story/ch10.ts`, `maps10.ts`, `foes10.ts`, `art/boss8.ts`): starts from Halcyon on `cloudroad` (`sunDown`), warps to `westway`, the hub of its country (`dimpsey` south, `works1..3` north, `edge` west > `sunhouse1..3`).
  The walk in the middle visits older maps (`stop1..4`, `STOPS`): people only there for it are NPCs with `showIf: stopN` in `maps2.ts` to `maps5.ts`, and it is left by `westway` and picked up again at its west sign. Skins `west`, `dusk`, `works`, `edge`, `home`; bridges `span: 'dye'`.
  Boss rules `putsoff`, `dozes`, `stretches`, `tidies`, `unseen`, `dawnIn`. After `ch10_done`: `ui/credits.ts` has rolled, campfires offer "Wait for..." (`waitHere`: `hr_noon`, `hr_evening`, `hr_night`, light in `moods.ts`), and `story/after.ts` gives people new lines
  (for good if they have no quest, else once, so no quest is blocked). `tests/noonch10.test.ts`, `e2e/noonch10.ts`.
- A scene started by `c.warp(..., then)` or by a beaten foe's `then` is kept in the save (`st.then`) until it is over, so closing the app in the middle plays it again on Continue (`playScene`, `e2e/noonresume.ts`).
- A boss that is set back gives half as much ground each time until it has had a turn (`Unit.shoved`), so none can be kept from moving. XP shrinks by 20% for each level a hero is above a foe beyond the first (`xpFor`), never under 10%.
  Auto (`rules/auto.ts`) follows the first game's: heals under 40%, skills up to a tenth of the hero's full MP (`autoMp`, at least 4), no duets, stops when things go wrong (`autoShouldStop`); setting `keepAuto`, `autoKept` in session.ts. An id used twice in skills, items or charms throws (`byId`).
- How turns work is taught in the first fights (`lessons.ts`: a line each, flags `taught:<id>`, at most two a battle), and told again under Help. Every icon a battle shows needs a line in Help (`tests/noonmenus.test.ts`). What the menu lets you use, and why not: `useitem.ts`. Foes hold still for the first second on a map (`headStart` in both `roam.ts`).
  The 2D battle is drawn again when the screen changes shape (`redraw` with a `Carry` in `flat/dial.ts`), as the first game's. Checked by `tests/noonrules.test.ts`, `e2e/noonfirst.ts`.
- A person's `showIf`/`hideIf` here also reads `a+b` (both), `!a` (not) and `a|b` (either) (`holds` in `rules/state.ts`); everything else on a map names one plain flag. Nobody may stand in two places with the same flags, and a bed or shop always has somebody.
- `story/after.ts`: `SINCE` is what everyone says after chapter 7 (`noon`), once the sun has begun to move (`MOVED`, by place), on the evening of the walk (`dusk`, or their town's `DUSK`) and after the ending (`end`), in front of their own script. `met` is the flag of a shopkeeper's first greeting, left out when the news comes first. Give a quest person `busy` (still has business, so their own script runs) and a
  shop, bed or cart `open: true` (new line once, then business). A new person needs an entry. Rewards that could be missed are handed out later: `pimCoffee` (ch1.ts), `aurelOwes` and `dropped` (ch7.ts), `chairThanks` (chair.ts). Third campfire talks can have `late` lines (`talkLines`).
  The ending is two scenes (`ending`, then `theNight` in `sunhouse3`). All checked by `tests/noonstory.test.ts`.
- Callings: main (stats + skills) and second (skills), CP per calling, learned skills stay. Each hero has one talent, coded by hero id in battle.ts.
- Its menus go by hero like the first game's, on the same pages (2D `Pages` in `src/ui/pages.ts`, HD-2D `Screen`; each takes a `Company`, which says whose heroes and gold those are). What they know is pure and shared by both looks:
  `src/noon/menudata.ts` (better gear, charms and who would lose one, callings, Heal all, bag tabs, shop texts), `story/quests.ts` (`nextStep`, `QUEST_TABS`). Drawn in `flat/menus.ts` and `experiments/long-noon/src/ui/menus.ts`.
  Map & travel: `STOPS` and `travelBlock` in `story/travel.ts` (a new town needs a stop; `DEEP` lists dungeon rooms that count as outdoors). Notice boards: `BOARDS` in `story/boards.ts` (a new board needs a line), for the "!" over them, on the corner map and on the map page.
- Orders in its battles (`src/noon/orders.ts`, pure, both looks): why a command or skill can't be given, where aiming starts, the icons over a head (four at most), `TURN_KEYS` (Q, E, R as in the first game, F = Duet). `pay` in `playing.ts` hands out a win and feeds the first game's results card.
  All of this is checked by `tests/noonmenus.test.ts`, `e2e/noonmenus.ts` (`--2d`, `--shots`, `--size=360x640`).
- Checks: `tests/noonmaps.test.ts` walks every map and lever state on paper (`tests/noonwalk.ts`): nothing out of reach, nobody stuck; `within` limits a walk to some maps, which keeps many levers quick. `tests/noonchN.test.ts` balance per chapter. `e2e/noonchN.ts` (helpers in `e2e/noonplay.ts`) plays
  a chapter from start to last line; from chapter 2 on `--from=<part>` picks up from the last run's save of that part. `tests/noon.test.ts` (sims in `tests/noonsim.ts`: `sharp` reads the strip, `plain` doesn't), `e2e/noon.ts`
  (opening screen, a new game's menu, two battles; all e2e after `npm run build` and `npx tsx scripts/experiments.ts`). `noonplay.ts` runs the page's clock twelve times as fast without drawing.

## Workflow
- Changes reach `main` through pull requests; keep `main` releasable (it deploys).
- Story flags are strings in `state.flags`; chests use `chest:<id>`. Don't rename a shipped flag, map id or
  item id (old saves use them).
