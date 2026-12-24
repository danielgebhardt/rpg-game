/**
 * The main story as one line: what to do next and where. Pure, read from story flags; the Quests screen shows it above
 * the side quests (`mainStory` is re-exported from quests.ts). It says where to go, never how to win a fight.
 */
import { hasFlag, type GameState } from './state';

export interface StoryStep {
  step: string;
  place: string;
}

/** Each step stands until its flag is set. In story order. */
type Step = [until: string, step: string, place: string];

const STEPS: Step[] = [
  // chapter 1
  ['met_elder', 'Elder Maren wants to see you.', 'the house with the blue roof, Brindle'],
  ['beat_mossback', 'Find the piece of the Dawnshard that fell nearby.', 'Mosslight Cave, north of Brindle'],
  ['shard1', 'Take the shard from its stone.', 'the bottom of Mosslight Cave'],
  ['pass_open', 'Show the Ember Shard to Elder Maren.', 'her house in Brindle'],
  // chapter 2
  ['met_odile', 'Find Sister Odile, who has studied the Dawnshard.', 'the chapel in Port Wyn, east through the pass'],
  ['bridge_fixed', 'The north bridge is down. Talk to Bram about it.', 'the harbour house, Port Wyn'],
  ['vex_joined', 'Climb Windspire Tower, where the second shard fell.', 'north of Port Wyn, over the bridge'],
  ['beat_stormwing', 'Go on up to the top of Windspire Tower.', 'the tower north of Port Wyn'],
  ['shard2', 'Take the shard from the old beacon stone.', 'the top of Windspire Tower'],
  ['chapter2_done', 'Show the Gale Shard to Sister Odile.', 'the chapel in Port Wyn'],
  // chapter 3
  ['ship_ready', 'The next shard is over the sea. Ask Bram for a ship.', 'the harbour house, Port Wyn'],
  ['cinder_met', 'Sail to the Ashlands and find somebody who saw the star fall.', 'Cinder Hamlet, south across the water'],
  ['met_marra', 'Talk to Headwoman Marra.', 'the long hall, Cinder Hamlet'],
  ['beat_pyreclaw', 'Find the shard, past the drake that woke with it.', 'Emberdeep, south-east of Cinder Hamlet'],
  ['keeperseal', 'Look at the ledge behind the drake\'s nest.', 'the heart of Emberdeep'],
  ['chapter3_done', 'Show Marra the seal from the nest.', 'the long hall, Cinder Hamlet'],
  // chapter 4
  ['mine_entered', 'Follow the shard under the ridge, through Hollow Mine.', 'the mine mouth, east of Cinder Hamlet'],
  ['beat_grimmald', 'Find the shard, and the way out on the far side.', 'Hollow Mine, up to the north shaft'],
  ['met_greyfen', 'Climb out of the north shaft and find out where you are.', 'Greyfen, north-east across the Duskmoor'],
  ['met_reeve', 'Talk to Reeve Alder.', 'the big house, Greyfen'],
  ['dusk_taken', 'Go to the gate of Duskhold and face the Keeper.', 'west of Greyfen, through the valley of fire'],
  ['ch5_start', 'Get your strength back, then step outside.', 'the inn in Greyfen'],
  // chapter 5
  ['siege_seen', 'The sun has not come up. Get home.', 'Brindle, far to the west'],
  ['night_maren', 'Get to the light in the Elder\'s house.', 'Brindle'],
  ['shards_taken', 'Get out of Brindle before you are seen.', 'the lane east of the square'],
  ['lantern_met', 'Find the people of Brindle, who fled to the lamplighters.', 'Lanternrest, east through Thornveil Wood'],
  ['ysolde_met', 'Talk to Warden Ysolde.', 'the Lamplighters\' Hall, Lanternrest'],
  ['siegeworks_seen', 'Free Brindle: find Sable in her Siegeworks.', 'north of Thornveil Wood'],
  ['beat_sentinel', 'Fight your way up through the Siegeworks.', 'past the portcullis, then the black fires'],
  ['beat_sable', 'Face Sable.', 'the top of the Siegeworks'],
  ['chapter5_done', 'Tell Warden Ysolde that Brindle is free.', 'the Lamplighters\' Hall, Lanternrest'],
  // chapter 6 (the two halves are in `half`)
  ['ch6_start', 'Two shards are left. Talk to Warden Ysolde.', 'the Lamplighters\' Hall, Lanternrest'],
  ['chapter6_done', 'Find the two shards before Morvane does.', 'the Frostmarch and the Sunken Archive'],
  // chapter 7
  ['ch7_start', 'Hear what Warden Ysolde has found in the old books.', 'the Lamplighters\' Hall, Lanternrest'],
  ['cullet_met', 'Sail to the island that came out of the mist.', 'the Kiln Isle, in the north-east'],
  ['met_ansa', 'Talk to Ansa, who keeps the forge.', 'the big hall, Cullet'],
  ['flame_taken', 'Bring back the First Flame from the bottom of Slagdeep.', 'the west of the Kiln Isle'],
  ['reforged', 'Take the First Flame to Ansa.', 'the big hall, Cullet'],
  ['beat_twins', 'Wake both bellows and open the way to the Dawnforge.', 'Mount Kiln, north of Cullet'],
  ['lens_open', 'Turn the mirrors to the lens. The statues know how.', 'the Lens Room, Mount Kiln'],
  ['beat_glasswyrm', 'Go through to the Dawnforge.', 'the top of Mount Kiln'],
  ['chapter7_done', 'Put the shards through the Dawnforge.', 'the anvil in Mount Kiln'],
  ['ch8_start', 'When you are ready to leave, tell Ansa.', 'the big hall, Cullet'],
  // chapter 8
  ['candle_met', 'Follow the road through the Vesper Vale.', 'Candlemere, to the east'],
  ['met_ansel', 'Talk to Ansel, who was steward at the manor.', 'the big house, Candlemere'],
  ['manor_open', 'Open the gate of Vesperholt with the Vesper Key.', 'the north of the Vesper Vale'],
  ['beat_wray', 'Get into the house through the hedge garden.', 'Vesperholt'],
  ['beat_duet', 'Go on through the manor.', 'the Long Gallery, Vesperholt'],
  ['nursery_open', 'Light four candles in the order the old rhyme gives.', 'the upper corridor, Vesperholt'],
  ['lyra_truth', 'Look inside the nursery.', 'upstairs in Vesperholt'],
  ['read_journal', 'Read what Morvane wrote.', 'the library, Vesperholt'],
  ['clock_set', 'Find "where the hour stopped for us".', 'the great hall, Vesperholt'],
  ['aldric_grave', 'Look for the white tree in the family plot.', 'the hedge garden, Vesperholt'],
  ['beat_shadow', 'Go down behind the grave.', 'the Hollow Sanctum, under Vesperholt'],
  ['chapter8_done', 'Hear what Sable has to say.', 'the Hollow Sanctum'],
  // chapter 9
  ['ch9_start', 'Meet Sable at the camp below Duskhold.', 'Lastlight, west of Greyfen, or by coach'],
  ['gatehouse_key', 'Ask Sable how to break into her house.', 'the big blue tent, Lastlight'],
  ['gatehouse_open', 'Go up to the gatehouse of Duskhold.', 'the Black Causeway, north of Lastlight'],
  ['beat_chainwarden', 'Climb Duskhold: the floor of iron.', 'the first floor'],
  ['beat_lampeater', 'Climb Duskhold: light the great lamps.', 'the second floor'],
  ['beat_silver', 'Climb Duskhold: find the mirrors that tell the truth.', 'the third floor'],
  ['beat_stoppedhour', 'Climb Duskhold: get through the corridor that never ends.', 'the fourth floor'],
  ['beat_morvane', 'Morvane is waiting.', 'the top of Duskhold'],
  ['chapter9_done', 'Go back down to the camp.', 'Lastlight'],
  // chapter 10
  ['ch10_start', 'Tell Sable you are ready to go home to Brindle.', 'the big blue tent, Lastlight'],
  ['oldwell_open', 'Talk to people, then find Elder Maren.', 'the old well, Brindle'],
  ['beat_thousandeyed', 'Climb down the well and go through the Ribs.', 'the Wyrm\'s Hollow, under Brindle'],
  ['all_awake', 'Go through the four doors of the Dreaming.', 'the Wyrm\'s Hollow'],
  ['beat_kinddream', 'Leave the Dreaming.', 'its north gate'],
  ['cradle_seen', 'Follow the breath down to the heartbeat.', 'the Lungs and the Heart Road'],
  ['long_night_over', 'End the Long Night.', 'the Cradle, at the end of the Heart Road'],
  ['chapter10_done', 'Say good morning, then sit down with Elder Maren.', 'the wall by the well, Brindle'],
];

/** Chapter 6: each pair has its own road. */
const NORTH: Step[] = [
  ['met_thane', 'Ask about the Rimeglass Vault.', 'the longhouse in Hearthwick, to the east'],
  ['beat_rimehorn', 'Find the shard in the Rimeglass Vault.', 'up the north path of the Frostmarch'],
  ['frost_found', 'Open the shrine of ice.', 'the bottom of the Rimeglass Vault'],
];
const SOUTH: Step[] = [
  ['met_pell', 'Ask the Archivist about the Sunken Archive.', 'the big house, Tidewell'],
  ['archive_open', 'Open the sea gate with the Archivist\'s key.', 'the north of the Saltmere, east of Tidewell'],
  ['beat_murkmother', 'Find the shard in the Sunken Archive.', 'under the sea gate, north of the Saltmere'],
  ['tide_found', 'Open the bronze shrine.', 'the Drowned Vault'],
];

/** The step after the last one done, so a flag an old save never got can't hold the line back. */
function after(st: GameState, steps: Step[]) {
  let i = 0;
  steps.forEach(([f], n) => hasFlag(st, f) && (i = n + 1));
  return steps[i] as Step | undefined;
}

/** Old Mossback is beaten and the Ember Shard still lies on its stone: older saves could finish chapter 1 like that. (The thief of chapter 5 takes that one too.) */
export const shardLeft = (st: GameState) => hasFlag(st, 'beat_mossback') && !hasFlag(st, 'shard1') && !(st.inv.shard1 > 0) && !hasFlag(st, 'shards_taken');

/** The pair at hand has its shard, and the other one is still looking. */
const OTHERS: Step = ['chapter6_done', 'Your shard is safe. Switch to the others and find theirs.', 'any campfire'];

export function mainStory(st: GameState): StoryStep {
  let now = after(st, STEPS);
  if (shardLeft(st)) now = STEPS.find(([f]) => f === 'shard1');
  else if (now?.[0] === 'chapter6_done' && st.away) now = after(st, st.party.some((h) => h.id === 'kael') ? NORTH : SOUTH) ?? OTHERS;
  // the lamp by the door has something to say, once
  if (!now) return hasFlag(st, 'lamp_seen') ? { step: 'The story is told, and the morning is yours.', place: 'anywhere you like' } : { step: 'The story is told. Something hums by Kael\'s door.', place: 'Kael\'s house, Brindle' };
  return { step: now[1], place: now[2] };
}

/** Every step in order: what the checks of who is where go by (`tests/storykeeping.test.ts`). */
export const storySteps = () => [...STEPS, ...NORTH, ...SOUTH];
