/** The quest log, worked out from flags. SPOILERS, like the rest of this folder. */
import { has, type NoonState } from '../rules/state';

export interface QuestLine {
  title: string;
  text: string;
  done: boolean;
  side: boolean;
  /** from a notice board */
  wanted: boolean;
  /** the work is done: somebody is waiting to say thank you */
  reward: boolean;
}

/** Steps in order: the first whose `until` flag isn't set is what to do now. */
interface Quest { title: string; from: string; side?: boolean; /** its last step is work like the others, not a thank-you */ plain?: boolean; steps: { until: string; text: string }[] }

const QUESTS: Quest[] = [
  {
    title: 'Late Mornings', from: 'started',
    steps: [
      { until: 'met_tobin', text: 'Show the almanac to Tobin in the chapel, up the hill in Port Wyn.' },
      { until: 'light_locked', text: 'Check on Orrin at the lighthouse, north along the headland road.' },
      { until: 'smudge', text: 'The door is barred. Find Orrin\'s back way in: a cave on the west beach of the headland.' },
      { until: 'saw_lever', text: 'Cross the pool in the cave\'s west hall and climb into the lighthouse.' },
      { until: 'beat_wickmoth', text: 'Climb to the lamp. Levers move the shutters, and the shadows with them.' },
      { until: 'ch1_done', text: 'Talk to Orrin beside the lamp.' },
    ],
  },
  {
    title: 'The Crossing', from: 'ch1_done',
    steps: [
      { until: 'ch2_start', text: 'Talk to Bram on the south jetty in Port Wyn when you are ready to sail.' },
      { until: 'storm', text: 'Go to the ship\'s bow and measure the height of the sun.' },
      { until: 'landed', text: 'Clear the deck!' },
      { until: 'met_halfway', text: 'Find out who is in charge of Halfway. The town hall is on the night side, by the board.' },
      { until: 'saw_becalm', text: 'Take the boat from the west beach of the Strand, north of Halfway.' },
      { until: 'saw_doldrum', text: 'Cross the Becalmed to the flagship. Levers swing the sails, and the shadows with them.' },
      { until: 'beat_doldrum', text: 'Drive the Doldrum off the flagship.' },
      { until: 'wind_back', text: 'Tell the Halfmasters in Halfway that the wind is back.' },
      { until: 'ch2_done', text: 'Bram is waiting at Halfway\'s jetty.' },
    ],
  },
  {
    title: 'The City of Noon', from: 'ch2_done',
    steps: [
      { until: 'ch3_start', text: 'Somebody has come aboard the Second Helping. Bram, on any jetty, will take you to the ship.' },
      { until: 'teo_joined', text: 'Find out what is ticking, near the arch in the Old Harbor.' },
      { until: 'saw_shop', text: 'Go through the cisterns, by the arch in the Old Harbor, to the clock shop in the city. Each big tank has a sluice.' },
      { until: 'juno_city', text: 'Find Juno in the square, by the statue.' },
      { until: 'beat_aurel', text: 'Go up to the door of Meridian House, at the north end of the square.' },
      { until: 'beat_engine', text: 'Climb Meridian House. Levers swing the shutters, and the shadows with them.' },
      { until: 'ch3_done', text: 'Talk to Master Ysolt at the top of Meridian House.' },
    ],
  },
  {
    title: 'The Glass Flats', from: 'ch3_done',
    steps: [
      { until: 'saw_flats', text: 'Griff\'s salt cart, by the Old Harbor\'s north gate, goes out to the Glass Flats.' },
      { until: 'met_sill', text: 'Talk to Oda in Sill, the village in the west of the Flats.' },
      { until: 'saw_ftower', text: 'Show the smoked glass to the tower\'s door, north over the ford.' },
      { until: 'beat_glass', text: 'Climb the Tower of Lenses. Levers turn the mirrors, and the beams with them.' },
      { until: 'ch4_done', text: 'Talk to Oda at the top of the tower.' },
    ],
  },
  {
    title: 'The Tall Orchard', from: 'ch4_done',
    steps: [
      { until: 'saw_orchard', text: 'Griff\'s cart will take you to the Tall Orchard.' },
      { until: 'met_eventide', text: 'Talk to Wenna in Eventide, west of the orchard road.' },
      { until: 'beat_queen', text: 'Fetch the dark honey from the middle of the Great Hive, in the east of the orchard.' },
      { until: 'honey_given', text: 'Take the honey to Wenna in Eventide.' },
      { until: 'beat_ever', text: 'Climb the Grandfather, in the north of the orchard. Levers turn the leaves from one place to another.' },
      { until: 'ch5_done', text: 'Talk to Ilse and Rowan in the crown of the tree.' },
    ],
  },
  {
    title: 'The Undershade', from: 'ch5_done',
    steps: [
      { until: 'saw_under', text: 'Somebody is waiting at the south end of the orchard, by the cart, where the longest shadow stops.' },
      { until: 'met_ennelos', text: 'Talk to whoever is sitting in the middle of Ennelos, the town in the west of the Undershade.' },
      { until: 'nadir_open', text: 'Win three white stones: from Second, by Ennelos\'s east gate, from Miss Umber, by the school, and from old Dwindle, on the island in the Still Water. Then go back to Tarry.' },
      { until: 'beat_sunshade', text: 'Climb down the Nadir, in the north of the Undershade. A lever on one floor moves the shadows on the other.' },
      { until: 'ch6_done', text: 'Talk to Tarry at the bottom of the Nadir.' },
    ],
  },
  {
    title: 'A Seat at the Table', from: 'ch6_done',
    steps: [
      { until: 'saw_avenue', text: 'A white carriage is waiting on the orchard road.' },
      { until: 'met_thimble', text: 'Find Mrs. Thimble, the housekeeper, Below Stairs: west of the Long Avenue.' },
      { until: 'maze_open', text: 'Take the three invitations: to Oda, on the Glass Flats, to Wenna, in Eventide, and to Tarry, in Ennelos. Lubbock and Griff both drive. Then go back to Mrs. Thimble.' },
      { until: 'beat_major', text: 'The Majordomo has taken the seating plan into the Green Maze, east of the avenue. Its levers bring the bridges.' },
      { until: 'dinner_open', text: 'Take the list to Mrs. Thimble, Below Stairs.' },
      { until: 'dinner_done', text: 'Dinner is ready, in the palace, at the north end of the avenue. Sit down with Halcyon.' },
      { until: 'beat_firstnight', text: 'Go up the stairs from the dining room, into the house at night. Each lamp lights one way and darkens another.' },
      { until: 'ch7_done', text: 'Talk to the small girl in the nursery.' },
    ],
  },
  {
    title: 'The Back of the World', from: 'ch7_done',
    steps: [
      { until: 'saw_coast', text: 'Ask Bram, on the dock of the Old Harbor, to sail around the back of the world. Griff\'s cart stops there.' },
      { until: 'met_ebba', text: 'There are lamps to the west of the beach. Find out who lives there.' },
      { until: 'saw_song', text: 'Go down to the beach with Ebba. She is in the Morning Hall, at the north end of Owlight.' },
      { until: 'beat_lure', text: 'Something has moved into the Drowned Stair, in the cliffs north of the beach. Its bells move the water from one passage to another.' },
      { until: 'met_moon', text: 'There is dry sand all the way out to the Moon, in the north-east.' },
      { until: 'beat_dark', text: 'Wind the Moon up. The key is right at the back, up two floors. Any of the winches turns the whole of her.' },
      { until: 'ch8_done', text: 'The Moon would like to be asked. Talk to Ebba, in Owlight.' },
    ],
  },
  {
    title: 'The Top of the Sky', from: 'ch8_done',
    steps: [
      { until: 'saw_sky', text: 'Talk to the Moon. The rope ladder on the Dark Coast goes up to her.' },
      { until: 'saw_loft', text: 'There are chimneys to the west, on the clouds. Find out who lives there.' },
      { until: 'met_fettle', text: 'Talk to Fettle, by the campfire in Loft.' },
      { until: 'beat_cock', text: 'The wind is kept on the highest roof of the Hanging Gardens, in the east. Kites go where it blows, and vanes turn it.' },
      { until: 'saw_noon', text: 'The wind has turned, and there is a road to the palace doors, in the north.' },
      { until: 'met_hal9', text: 'Halcyon is at the table, just inside the palace. Talk to her.' },
      { until: 'beat_like', text: 'Something sits in the throne room, two floors up. Each gong makes some of the courtiers change places.' },
      { until: 'ch9_done', text: 'Talk to the Noon.' },
    ],
  },
  {
    title: 'The Way Down', from: 'ch9_done',
    steps: [
      { until: 'ch10_start', text: 'When you are ready for the last walk, talk to Halcyon, on the front step at the Top of the Sky.' },
      { until: 'saw_dimpsey', text: 'He has stopped, and he won\'t go on without his colors. There is a village south of his road.' },
      { until: 'met_madder', text: 'Talk to Old Madder, in the middle of Dimpsey.' },
      { until: 'colors_on', text: 'Something is sitting on the main valve of the Color Works, north of his road, two floors up. Dye sets hard where it runs.' },
      { until: 'stop1', text: 'The colors are up. Talk to the Noon, at the west end of his road.' },
      { until: 'saw_edge', text: 'Walk him down. Talk to the Noon when you are ready to go on.' },
      { until: 'beat_tidy', text: 'Go through his house, at the end of the jetty, and look under everything. A lamp makes one room light and another one darker.' },
      { until: 'beat_night', text: 'Something is in the bedroom, at the top of the stairs.' },
      { until: 'ch10_done', text: 'Stay up until the morning.' },
    ],
  },
  { title: 'Forty Crickets', from: 'cricket_quest', side: true, steps: [{ until: 'crickets_done', text: 'Find three crickets: one by the water in the hills, one up in the Color Works, and one around the back in Dimpsey. Then tell Maestro Tibb.' }] },
  { title: 'The First Star', from: 'star_quest', side: true, steps: [{ until: 'star_done', text: 'Ask three people to look up tonight: Jory, in Sill; Ezra, on the ward lawn in Eventide; and the old man in the south of Solenne. Then tell Twill, in Dimpsey.' }] },
  { title: 'Wanted: The Overslept Owl', from: 'b_owl', side: true, steps: [{ until: 'beat_owl', text: 'It is asleep at the west end of the hills, south of his road.' }, { until: 'paid_owl', text: 'Collect the bounty at the board in Dimpsey.' }] },
  { title: 'Wanted: The Long Dog', from: 'b_dog', side: true, steps: [{ until: 'beat_dog', text: 'It is lying across the hillside in the south-east.' }, { until: 'paid_dog', text: 'Collect the bounty at the board in Dimpsey.' }] },
  { title: 'One of a Pair', from: 'pair_quest', side: true, steps: [{ until: 'pair_done', text: 'Find a boot, a mitten and a glove: two are in the Hanging Gardens and one is in the palace. Then take them to Mrs. Odd, in the Lost and Found in Loft.' }] },
  { title: 'Wanted: The Kite', from: 'b_kite', side: true, steps: [{ until: 'beat_kite', text: 'It flies over the clouds in the south-east of the Top of the Sky.' }, { until: 'paid_kite', text: 'Collect the bounty at the board in Loft.' }] },
  { title: 'Wanted: The Thunderhead', from: 'b_thunder', side: true, steps: [{ until: 'beat_thunder', text: 'It is brooding on the clouds in the south-west of the Top of the Sky.' }, { until: 'paid_thunder', text: 'Collect the bounty at the board in Loft.' }] },
  { title: 'Three in a Row', from: 'lamp_quest', side: true, steps: [{ until: 'lamp_done', text: 'Light three dead shore lamps on the Dark Coast: in the south-west scrub, under the north cliffs and on the east sand. Then tell Sorrel, in Owlight.' }] },
  { title: 'Wanted: The Wrecklight', from: 'b_wreck', side: true, steps: [{ until: 'beat_wreck', text: 'It stands on the sands of the Dark Coast, south of the beach road.' }, { until: 'paid_wreck', text: 'Collect the bounty at the board in Owlight.' }] },
  { title: 'Wanted: The Hare', from: 'b_hare', side: true, steps: [{ until: 'beat_hare', text: 'She is aboard the Moon, in the south-east of the Quiet Side.' }, { until: 'paid_hare', text: 'Collect the bounty at the board in Owlight.' }] },
  { title: 'Sleepwalkers', from: 'walk_quest', side: true, steps: [{ until: 'walk_done', text: 'Turn three sleepwalkers round: one on the avenue, two in the Green Maze. Then tell the matron, in the dormitory Below Stairs.' }] },
  { title: 'Wanted: The Imperial Peacock', from: 'b_peacock', side: true, steps: [{ until: 'beat_peacock', text: 'It is on the lawn in the north-east of the Long Avenue\'s gardens.' }, { until: 'paid_peacock', text: 'Collect the bounty at the board Below Stairs.' }] },
  { title: 'Wanted: The Hedge Lion', from: 'b_lion', side: true, steps: [{ until: 'beat_lion', text: 'It is in the south-west garden of the Long Avenue.' }, { until: 'paid_lion', text: 'Collect the bounty at the board Below Stairs.' }] },
  { title: 'Lamps on the North Road', from: 'second_quest', side: true, steps: [{ until: 'beat_snuffer', text: 'Something is putting out the lamps in the north-east corner of the Undershade.' }, { until: 'vote_a', text: 'Tell Second, by the east gate of Ennelos.' }] },
  { title: 'Come Out, Come Out', from: 'hide_quest', side: true, steps: [{ until: 'vote_b', text: 'Find three small shadows hiding in the Undershade: one likes rocks, one goes as far as there is to go, and one can\'t resist an island. Then talk to Miss Umber.' }] },
  { title: 'A Chair for Tarry', from: 'chair_quest', side: true, steps: [{ until: 'chair_made', text: 'Ask Halla, in the Old Harbor, for a bronze chair. She will need her forge.' }, { until: 'chair_done', text: 'Put the chair behind the statue in Solenne\'s square.' }, { until: 'chair_thanks', text: 'Go back to Tarry, in Ennelos.' }] },
  { title: 'Wanted: The Understudy', from: 'b_play', side: true, steps: [{ until: 'beat_play', text: 'It is on the stage of the Playhouse, at the north end of Ennelos.' }, { until: 'paid_play', text: 'Collect the bounty at the board in Ennelos. The Player in the Playhouse would like a word, too.' }] },
  { title: 'Wanted: The Inkwell', from: 'b_ink', side: true, steps: [{ until: 'beat_ink', text: 'It is in the east hall of the Still Water, east of the road.' }, { until: 'paid_ink', text: 'Collect the bounty at the board in Ennelos.' }] },
  { title: 'The Cooling Hall', from: 'saw_cool', side: true, plain: true, steps: [{ until: 'chest:n_coo4', text: 'Reach the far end of the Cooling Hall, in the east of the Glass Flats. Every pane of a floor has to be walked on once.' }] },
  { title: 'The Apple Cellar', from: 'saw_cellar', side: true, plain: true, steps: [{ until: 'chest:n_cel2', text: 'Reach the far end of the Apple Cellar, in the east of the orchard. Roll the apples into the holes.' }] },
  { title: 'How to Make an Evening', from: 'colors_quest', side: true, steps: [{ until: 'colors_done', text: 'Bring Ilse marigold (wild, in the orchard\'s south-west), saffron (in the hive) and rosehips (inside the Grandfather).' }] },
  { title: 'Wanted: The Magpie', from: 'b_magpie', side: true, steps: [{ until: 'beat_magpie', text: 'It nests in the south-west corner of the orchard.' }, { until: 'paid_magpie', text: 'Collect the bounty at the board in Eventide.' }] },
  { title: 'Wanted: The Lantern Fly', from: 'b_fly', side: true, steps: [{ until: 'beat_fly', text: 'It circles over the north-east corner of the orchard.' }, { until: 'paid_fly', text: 'Collect the bounty at the board in Eventide.' }] },
  { title: 'Two Steps More', from: 'tam_quest', side: true, steps: [{ until: 'beat_undertow', text: 'Look for Tamsin\'s son in the cave under the glass, over the ford and east.' }, { until: 'tam_found', text: 'Look into the glass at the far end of the cave.' }, { until: 'tam_done', text: 'Take the lantern to Tamsin, in the south-east of Sill.' }] },
  { title: 'Wanted: The Dust Devil', from: 'b_devil', side: true, steps: [{ until: 'beat_devil', text: 'It spins on the spot in the south-west of the Flats.' }, { until: 'paid_devil', text: 'Collect the bounty at the board in Sill.' }] },
  { title: 'Wanted: Old Thornglass', from: 'b_thorn', side: true, steps: [{ until: 'beat_thorn', text: 'It lies north of the ford, in the far west of the Flats.' }, { until: 'paid_thorn', text: 'Collect the bounty at the board in Sill.' }] },
  { title: 'A Roof Over It', from: 'teo_joined', side: true, plain: true, steps: [{ until: 'hb_kitchen', text: 'Pay for repairs to the kitchen, at the board in the Old Harbor.' }, { until: 'hb_forge', text: 'Halla, in the Old Harbor, needs a roof for her forge.' }, { until: 'hb_clock', text: 'Pay for a clock in the Old Harbor\'s tower, at the board.' }] },
  { title: 'The Small Shadow', from: 'lio_quest', side: true, steps: [{ until: 'lio_found', text: 'Lio\'s shadow went down the drain, into the first cistern. It likes dark corners.' }, { until: 'lio_done', text: 'Take the small shadow home to Lio, in the south-west of the city.' }] },
  { title: 'Wanted: The Drain', from: 'b_drain', side: true, steps: [{ until: 'beat_drain', text: 'It sits in the far tank of the second cistern.' }, { until: 'paid_drain', text: 'Collect the bounty at the board in the Old Harbor.' }] },
  { title: 'Wanted: The Collector', from: 'b_taxman', side: true, steps: [{ until: 'beat_taxman', text: 'It stands in the yard at the south-east of the city.' }, { until: 'paid_taxman', text: 'Collect the bounty at the board in the Old Harbor.' }] },
  { title: 'Ships\' Logs', from: 'logs_quest', side: true, steps: [{ until: 'logs_done', text: 'Find three ships\' logs on the Becalmed for Vex, in Halfway.' }] },
  { title: 'A Letter Across the Line', from: 'letters_quest', side: true, steps: [{ until: 'rafe_asleep', text: 'Take Ines\'s letter to Rafe, in Halfway, by the inn.' }, { until: 'letter_back', text: 'Rafe won\'t wake up. Ask Pim, wherever the ship\'s cook is cooking now, for strong coffee, and take it to him.' }, { until: 'letters_done', text: 'Take Rafe\'s answer to Ines on the day side.' }] },
  { title: 'Where Shadows Go', from: 'pen_met', side: true, steps: [{ until: 'beat_longsleep', text: 'Something heavy is lying in the north-west of the Cold Side\'s lower cave.' }, { until: 'pen_done', text: 'Go back to the shadows in the Cold Side\'s lower cave.' }] },
  { title: 'Wanted: The Bosun', from: 'b_bosun', side: true, steps: [{ until: 'beat_bosun', text: 'It stands on the north beach of the Strand, on the day side.' }, { until: 'paid_bosun', text: 'Collect the bounty at the board in Halfway.' }] },
  { title: 'Wanted: The Moon-Eel', from: 'b_eel', side: true, steps: [{ until: 'beat_mooneel', text: 'It lies in the first cave of the Cold Side, to the west.' }, { until: 'paid_eel', text: 'Collect the bounty at the board in Halfway.' }] },
  { title: 'The Admiral', from: 'rooster_quest', side: true, steps: [{ until: 'got_rooster', text: 'Hobb\'s rooster has walked out. He was last seen heading for the headland.' }, { until: 'rooster_done', text: 'Take Admiral home to Hobb in Port Wyn.' }] },
  { title: 'Old Pinch', from: 'pinch_quest', side: true, steps: [{ until: 'beat_oldpinch', text: 'Drive the giant crab off the headland\'s east beach.' }, { until: 'pinch_done', text: 'Tell Nell, on the west jetty in Port Wyn.' }] },
  { title: 'The Storm Bell', from: 'clapper_quest', side: true, steps: [{ until: 'chest:clapper', text: 'The storm bell\'s clapper was lost somewhere under the headland.' }, { until: 'clapper_done', text: 'Bring the clapper to Idony in the chapel.' }] },
];

export function questLog(st: NoonState): QuestLine[] {
  return QUESTS.filter((q) => has(st, q.from) || q.steps.some((s) => has(st, s.until))).map((q) => {
    // a later step already done means the ones before it are moot
    const last = q.steps.map((s) => has(st, s.until)).lastIndexOf(true);
    const next = q.steps[last + 1];
    return { title: q.title, text: next?.text ?? 'Done.', done: !next, side: !!q.side, wanted: q.title.startsWith('Wanted:'), reward: !!q.side && !q.plain && !!next && q.steps.length > 1 && next === q.steps[q.steps.length - 1] };
  }).sort((a, b) => Number(a.done) - Number(b.done) || Number(a.side) - Number(b.side));
}

/** What to do next in the main story, for the top of the menu. */
export const nextStep = (st: NoonState): QuestLine | undefined => questLog(st).find((q) => !q.side && !q.done);
/** The tabs of the quest log. */
export const QUEST_TABS: { name: string; has: (q: QuestLine) => boolean }[] = [
  { name: 'Quests', has: (q) => !q.done && !q.wanted },
  { name: 'Wanted', has: (q) => !q.done && q.wanted },
  { name: 'Done', has: (q) => q.done },
];
