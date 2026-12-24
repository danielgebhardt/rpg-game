/**
 * What people say once the night has fallen, and after it is over. Each entry stands in front of the person's own script:
 * in the Long Night or the morning after it they say this instead. `busy` hands over to their own script while they still
 * have something to give, ask or tell; `then` goes on with what they are for (a shop, a bed); `own` runs their own script
 * after the line. A person whose own lines still make sense needs no entry (tests/storykeeping.test.ts reads the old ones).
 */
import type { Ctx } from './scripts';
import { isNight } from './night';
import { chapelRest, quietRest } from './rest';
import { hasFlag as f, setFlag, type GameState } from './state';

type Script = (c: Ctx) => Promise<void>;
type Line = string | ((st: GameState) => string);

interface Era {
  who: string;
  night?: Line;
  dawn?: Line;
  /** a big moment of the night: said the first time once `from` is set, instead of `night` */
  once?: { from: string; flag: string; line: string };
  busy?: (st: GameState) => boolean;
  then?: Script;
  own?: boolean;
}

const shop = (id: string, who: string): Script => (c) => c.shop(id, who);

/** Elder Maren keeps up with the story: one line for each chapter of the night. */
const elderNight = (st: GameState) => {
  if (f(st, 'chapter8_done')) return 'Duskhold next, then. Go with your eyes open, and come back to be scolded for it. There is a lamp in my window with your names on.';
  if (f(st, 'chapter7_done')) return 'Five shards. I felt them wake from here, all in one breath. Something else felt it too. The well has been muttering ever since.';
  if (f(st, 'chapter6_done')) return 'The old books say the Dawnshard was made on an island nobody can find. I always thought that was a polite way of saying it was lost.';
  if (f(st, 'ch6_start')) return 'North and south at once? My knees ache at the thought. Look after each other. That is not advice, it is an order.';
  return 'You did it. Brindle is ours again. Dark, but ours. We have put a lamp in every window, so that you can find it.';
};

export const ERAS: Record<string, Era> = {
  // ------------------------------------------------------------ Brindle
  mom: {
    who: 'Mother',
    once: { from: 'aldric_grave', flag: 'mom_told', line: 'You found him. No, don\'t tell me yet. Sit by me a minute first. ...A white tree? Yes. He\'d like that.' },
    night: (st) => (f(st, 'aldric_grave') ? 'I\'ve been telling your father about you, while I do the bread. He was always a good listener. Sit down, all of you, the kettle\'s on.' : 'They used my good pan as a helmet. A HELMET. Never mind. Sit down, all of you. The kettle still works.'),
    dawn: 'I took the lamp in this morning. Fifteen years it has stood in that window. Then I didn\'t know what to do with my hands, so I made you all breakfast.',
    then: async (c) => {
      await quietRest(c);
      await c.say(f(c.st, 'long_night_over') ? 'There. Go on out, it\'s a lovely day. I\'ve been waiting a long time to say that.' : 'There. Now go, and come home in one piece. All of you.', 'Mother');
    },
  },
  elder: {
    who: 'Elder Maren',
    busy: (st) => f(st, 'chapter9_done') && !f(st, 'ch10_start'),
    once: { from: 'chapter8_done', flag: 'maren_told', line: 'So you found him. Aldric. I keep turning it over: a knight watering his horse in my yard one night, and a basket on my step in the morning. I ought to have wondered out loud.' },
    night: elderNight,
    then: async (c) => {
      if (!f(c.st, 'beat_hollowqueen')) await c.say('One more thing. When the night fell, a cave opened in the western mountains, past the village. The old tales call it the Moonwell. If there\'s any light left in the world, it might be there.', 'Elder Maren');
    },
  },
  guard: { who: 'Guard', night: 'Brindle\'s ours again. I count the lanterns every hour, and I walk round twice. Nobody asked me to.' },
  smith: { who: 'Smith Garrick', night: 'They had my anvil shoeing horses for a month. Hilde took the hammer and ran, bless her. Everything you see, I made with a mallet.', then: shop('brindleSmith', 'Smith Garrick') },
  grocer: { who: 'Grocer', night: 'The soldiers paid for nothing and labelled nothing. I\'m still finding turnips in the boot drawer. What can I get you?', then: shop('brindleItems', 'Grocer') },
  farmer: { who: 'Farmer', night: 'Somebody DID milk the cows. All month. One of those soldiers left a note: "The brown one kicks." I don\'t know what to think.' },
  weaver: { who: 'Weaver', night: 'My loom\'s still here. They\'d hung their socks on it. I burned the socks. I\'m weaving a banner now, a yellow one.' },
  pip: { who: 'Pip', night: 'I slept in Lanternrest and now I\'m home and it\'s STILL bedtime. It\'s been bedtime for AGES.' },
  tam: { who: 'Tam', night: 'I hear things down the old well at night. My sister says it\'s frogs. It\'s always night now, so I hear it all the time.' },
  nan: { who: 'Old Nan', night: 'Just as my grandmother told it: cold, and quiet, and no end to it. But she was telling it to me by a fire, dear, wasn\'t she? So somebody ended it.' },
  gardener: { who: 'Gardener', night: 'They closed up the first night and they haven\'t opened since. I water them anyway. You have to let them know somebody\'s expecting them.' },

  // ------------------------------------------------------------ Port Wyn
  wynGuard: { who: 'Guard', night: 'First a storm that won\'t stop, now a night that won\'t. I\'d like a word with whoever is in charge of the sky.', dawn: 'I\'ve been stood here since sunrise. My shift ended hours ago. I just like SEEING things.' },
  wynSmith: { who: 'Smith Ilse', night: 'I work by the forge light now. It\'s not so bad. You see the colour of the steel better.', dawn: 'Look at that edge in the sun! I\'d forgotten they glittered. I\'ve put everything in the window.', then: shop('wynSmith', 'Smith Ilse') },
  wynGrocer: { who: 'Jessamy', night: 'Lamp oil went the first day. Tonics I still have. Don\'t walk the harbour wall without a light, will you?', dawn: 'I\'ve sold every straw hat in the shop. In one morning! I only had them for the festival.', then: shop('wynItems', 'Jessamy') },
  bard: { who: 'Bard', night: 'Nobody wants the storm ballad now. They want something with a sunrise in it. I\'m having to do it from memory.', dawn: 'I\'ve finished it! It\'s about four people and a well. It rhymes "daybreak" with "headache", but nobody has minded so far.' },
  fisher: { who: 'Fisher Nell', busy: (st) => !f(st, 'grotto_reward'), night: 'The fish don\'t know when to sleep, so they don\'t. We\'re pulling them in by lantern. Corin holds the lantern. From the DOCK.', dawn: 'I took the boat out at first light, with Corin at the tiller, and we didn\'t even put the nets down.' },
  corinHome: { who: 'Corin', night: 'Mum lets me hold the lantern. It\'s the same as fishing, only you have to stand still.', dawn: 'You can see right down to the bottom of the harbour! There\'s my other boot!' },
  oldsalt: { who: 'Old Salt', night: 'The stars are wrong. I\'ve steered by them for forty years, and I tell you, they\'ve been leaning.', dawn: 'Every star was back where I left it last night. I said good evening to them one at a time.' },
  tess: { who: 'Tess', night: 'Sister Odile lets us sleep in the chapel because of the candles. I looked in the big book again. There\'s a page with nothing on it but black.', dawn: 'I\'m drawing the last page of the big book. She said I could! It\'s going to be mostly yellow.' },
  rowan: { who: 'Rowan', night: 'I\'m not scared of the dark. I\'m just standing under this lamp because it\'s a really good lamp.', dawn: 'I went all the way out on the far dock. By myself. It hardly wobbles at all.' },
  netter: { who: 'Netmender', night: 'Wolves on the road and worse than wolves in the woods. My brother-in-law has moved in with us. I\'m not sure which is hairier.', dawn: 'My brother-in-law\'s gone home! I mean, isn\'t the sunshine wonderful.' },
  gran: { who: 'Granny Wyn', night: 'I hear young Tobin walks into the dark first these days, and holds the lamp for the others. Well! And him afraid of spiders.', dawn: 'Tell Tobin I saw a spider in the chapel this morning, sitting in the sun. I left it there. Tell him it was a small one.' },
  homeSailor: { who: 'Sailor', night: 'I only just got home, and now I can\'t see it. I\'m starting to think I bring this on places.', dawn: 'I\'m off to sea again. You can see the horizon! I want to go and look at the back of it.' },
  odile: {
    who: 'Sister Odile',
    night: (st) => (f(st, 'heart_tobin') ? 'He wrote to me from an island. He said he shook the whole time and kept walking. I read that letter to everybody who comes in.' : 'We keep every candle lit, and the doors open. People come in for the light and stay for the soup. Tobin, are you sleeping?'),
    then: (c) => chapelRest(c),
  },
  bram: { who: 'Harbourmaster Bram', night: 'Black water, black sky, and no line between them. I hang two lanterns on the end of the pier for you. If you see two, you\'re home.' },

  // ------------------------------------------------------------ Cinder Hamlet and Greyfen
  corran: { who: 'Watchman Corran', night: 'I got the sky back for a week. ONE week. If you find whoever took it, tell him there\'s a man in Cinder who\'d like a word.', dawn: 'Blue. I remember now. It\'s blue. I\'ve told everybody who\'s come through the gate.' },
  marra: { who: 'Headwoman Marra', night: 'We\'ve lived under ash. We can live under a bit of dark. But the children have stopped asking when it will be over, and I don\'t like that at all.' },
  ashwife: { who: 'Ashwife Dena', night: 'The washing\'s still white. I hold it up to the lamp to check. It\'s something, isn\'t it?', dawn: 'I hung the sheets out and I had to shut my eyes, they were so bright. I\'ve hung them all out again. They were already dry.' },
  miner: { who: 'Old Miner Bek', night: 'You get used to the dark, down a mine. But you always knew it stopped at the top.', dawn: 'Forty years I came up out of the ground at the end of a shift, and THIS was here, every time, for nothing. I never once said thank you.' },
  cinderGirl: { who: 'Nessa', night: 'Mama said the dragon was gone so there was nothing to be scared of any more. Mama is wrong about LOTS of things.', dawn: 'I\'ve got a shadow! It does everything I do! I\'m calling her Nessa Two.' },
  oldhal: { who: 'Old Hal', busy: (st) => !f(st, 'hal_told') || (f(st, 'aldric_grave') && !f(st, 'hal_end')), dawn: 'I sat out by the road all morning. Not waiting for anybody. Just sitting.' },
  pilgrim: { who: 'Pilgrim', busy: (st) => !f(st, 'barrow_reward'), night: 'The old Keepers have gone quiet in their barrow. They aren\'t restless any more, I think. They are holding their breath. Keep that lamp lit.', dawn: 'I went down to the barrow to tell them. I felt a little foolish, saying good morning to a row of stones. I said it to every one.' },
  cinderSmith: { who: 'Smith Oren', night: 'I keep the forge door open, so there\'s one light on this street. People come and stand in it. Some of them even buy something.', dawn: 'I can\'t judge the heat of the steel with all this sun coming in. I\'ve burned two blades since breakfast. Best morning\'s work I ever did.', then: shop('cinderSmith', 'Smith Oren') },
  cinderGrocer: { who: 'Storekeeper', night: 'Frost draughts, tonics, plumes. No candles. Don\'t ask me for candles, everybody asks me for candles.', dawn: 'I\'ve three crates of candles just in, and nobody wants one. Typical. What will it be?', then: shop('cinderItems', 'Storekeeper') },
  fenwatch: { who: 'Fenwatch Rusk', dawn: 'I can see the towers from here again, and there\'s nothing in them. It\'s just a big old house on a hill. It wants a new roof.' },
  peatcutter: { who: 'Peat-cutter Wil', dawn: 'The bog\'s steaming. Actually steaming, in the sun. It smells terrible. It\'s beautiful.' },
  greyfenSmith: { who: 'Smith Hobb', busy: (st) => !f(st, 'deep_rumour') && !f(st, 'beat_gloamheart'), dawn: 'I took a piece of mithril outside and held it up. It\'s BLUE. Three generations we\'ve worked it, and nobody ever knew.', then: shop('greyfenSmith', 'Smith Hobb') },
  greyfenGrocer: { who: 'Storekeeper', dawn: 'I had a whole shelf of sun flasks, and then the sun came up. So now they\'re a nightlight. Two for children, one for grown men.', then: shop('greyfenItems', 'Storekeeper') },
  fenchild: { who: 'Robin', dawn: 'Mum says now I can see where I\'m going, there\'s no excuse for my knees. I went to the mine to look for ponies. I found ONE bone.' },
  drover: { who: 'Drover', dawn: 'The herd saw the sun and ran. All of them, round and round, like calves. We\'re off down to Cinder in the morning. In the MORNING, listen to me.' },
  maud: { who: 'Widow Maud', busy: (st) => !f(st, 'maud_told') || (f(st, 'aldric_grave') && !f(st, 'maud_end')), dawn: 'The cat found the one patch of sun on the floor and she hasn\'t moved in six hours. I\'ve been stepping over her.' },

  // ------------------------------------------------------------ Lanternrest
  lampGuard: { who: 'Lamp Guard', dawn: 'Keep your lamps... no. Never mind. Put them out! Leave them on! Do what you like!' },
  lamplighter: { who: 'Lamplighter', dawn: 'It worked. Three hundred years of trimming wicks for a thing that might never happen, and I was ON SHIFT.' },
  wickMother: { who: 'Wick\'s Mother', busy: (st) => !f(st, 'wick_reward'), dawn: 'I said he was grounded until the sun came back. He was out of that door before I\'d finished drawing the curtains.' },
  wickHome: { who: 'Wick', dawn: 'I\'m not grounded any more! You did that! I\'m going to go and tell Grandad.' },
  lanternGrocer: { who: 'Old Betony', dawn: 'Lamplight in a bottle, half price. Well, look at it out there. I can\'t compete with that.', then: shop('lanternItems', 'Old Betony') },
  lanternSmith: { who: 'Smith Hilde', night: (st) => (f(st, 'beat_sable') ? 'Garrick wants his hammer back. I\'ve told him he can have it when it\'s light enough to find me.' : 'Brindle steel, forged by lamplight. My brother Garrick kept the anvil. I kept the hammer.'), dawn: 'I\'m taking the hammer home. Garrick will want to shout at me, and I\'ve missed it. One more day of business first.', then: shop('lanternSmith', 'Smith Hilde') },
  keeperFen: { who: 'Keeper Fen', busy: (st) => !f(st, 'lighthouse_reward'), dawn: 'I rowed out and turned her down at sunrise, the way you\'re meant to. Forty years I hated that job. I\'ll light her again tonight. An ordinary night!' },

  // ------------------------------------------------------------ Hearthwick and Tidewell
  hwGate: { who: 'Gate Warden', dawn: 'It\'s DRIPPING. The gate, the roofs, my hat. I\'ve stood here nineteen winters and I never knew that hat was green.', own: true },
  hwTrapper: { who: 'Trapper', dawn: 'Goats are all on the south slope with their faces turned up. Didn\'t come when I called. Didn\'t blame them.' },
  hwChild: { who: 'Hearthwick Child', dawn: 'It IS a colour! It\'s blue in the bits where nobody\'s walked and gold everywhere else! I told everybody!' },
  hwHunter: { who: 'Hunter', dawn: 'The ice golems have gone soft at the edges. Saw one sit down in a stream. It looked quite pleased about it.' },
  hwWoman: { who: 'Villager', dawn: 'My husband walked up to the Vault again. He says it isn\'t breathing any more. It\'s running down the hill, singing to itself.' },
  hearthSmith: { who: 'Smith Eirik', dawn: 'I\'ve quenched in snowmelt all my life, and now it\'s running past the door by itself. I just hold the blade out and wait.', then: shop('hearthSmith', 'Smith Eirik') },
  hearthGrocer: { who: 'Grocer Ulf', dawn: 'Tonics and fire, I always say. Today somebody asked me for something COLD. I didn\'t know where to look.', then: shop('hearthItems', 'Grocer Ulf') },
  sigrun: { who: 'Old Sigrun', busy: (st) => !f(st, 'censer_found'), dawn: 'The chapel windows have thawed. There\'s a picture in them I had never seen: a girl with a lamp, walking uphill.' },
  twDockhand: { who: 'Dockhand', dawn: 'The tide\'s gone out! All the way out, on time, like a tide! I stood and clapped.', own: true },
  twKid: { who: 'Tidewell Kid', dawn: 'The old library\'s sticking out of the sea! You can see the ROOF! There are seagulls reading it!' },
  twFisher: { who: 'Fisher', dawn: 'The crabs have calmed down. Still big. But calm.' },
  twNetter: { who: 'Net Mender', dawn: 'I said I missed being bored in the sunshine. I\'ve been bored since breakfast. It\'s every bit as good as I remembered.' },
  twOldSalt: { who: 'Old Cuttle', dawn: 'Little Vex, up there with the sun on that ridiculous hat. Your captains are all gone, you know. Nobody\'s got a book with your name in it now.' },
  marrow: { who: 'Quill', busy: (st) => !f(st, 'gull_reward'), dawn: 'The old wreck broke up on the morning tide. Nice and gentle. I had a drink to him. I had one to you as well, so that\'s two you owe me.' },
  tideSmith: { who: 'Smith Coralie', dawn: 'You can see the reef from my window. It\'s PINK. All right, so now you know where I get the coral. Keep it to yourselves.', then: shop('tideSmith', 'Smith Coralie') },
  tideGrocer: { who: 'Grandma Wrack', dawn: 'Everything for the shallows, and now you can SEE the shallows. That helps a great deal.', then: shop('tideItems', 'Grandma Wrack') },

  // ------------------------------------------------------------ Cullet
  cuGate: { who: 'Gatekeeper', dawn: 'You could see it come over the sea from here. The whole island went off like a box of fireworks. It\'s the glass. We should have thought of the glass.' },
  cuBoy: { who: 'Glassblower\'s Boy', busy: (st) => !f(st, 'heart_lyra'), dawn: 'There was a new star last night! Right over the crater! It winked. I waved. You should tell Lyra to wave.' },
  cuBlower: { who: 'Glassblower', busy: (st) => !f(st, 'queen_rumour'), dawn: 'I made a yellow one. Just yellow, all the way through. It\'s the best thing I\'ve ever done and I can\'t tell you how.' },
  cuWoman: { who: 'Villager', busy: (st) => !f(st, 'heart_tobin'), dawn: 'My father walked to the beach and back. He complained about the sand the entire way. I\'ve never been so happy.' },
  cuPatient: { who: 'Patient', busy: (st) => !f(st, 'heart_tobin'), dawn: 'They\'ve moved my bed under the window. I keep nodding off in the warm. It\'s a different sort of sleep altogether.' },
  brannoc: { who: 'Healer Brannoc', busy: (st) => !f(st, 'heart_tobin'), dawn: 'Not one patient today. I tidied the shelves. Then I sat on the step in the sun, and somebody brought ME a cup of tea.' },
  culletSmith: { who: 'Smith Ingrith', busy: (st) => !f(st, 'heart_kael'), dawn: 'Clearglass in full sun. I\'ve had to turn the whole rack to the wall, it was setting fire to the curtains. Mother would have been so proud.', then: shop('culletSmith', 'Smith Ingrith') },
  culletGrocer: { who: 'Grocer Oda', dawn: 'Antidotes, tonics, and sun hats. We\'ve never needed sun hats. I made them out of lampshades.', then: shop('culletItems', 'Grocer Oda') },

  // ------------------------------------------------------------ Candlemere
  cmGuard: { who: 'Watchman', dawn: 'The straw men have all climbed back up on their poles. Nobody told them to. We\'ve given them new hats.' },
  cmFarmer: { who: 'Farmer', dawn: 'It gave me my hat back! Walked right up, hung it on the fence, and got back on its pole. I said thank you. Well, you would.' },
  cmGirl: { who: 'Candlemere Girl', dawn: '"Sun comes up and moon goes down, bell for bread and rose in crown!" I made that one up. It\'s the morning one.' },
  cmWidow: { who: 'Old Widow', dawn: (st) => (f(st, 'morvane_home') ? 'They say he\'s alive, young Morvane, peeling onions in a tent. He never could peel an onion. I\'ve sent him a scarf.' : 'I put a candle in the window for young Morvane last night. Not to light the way. Just to be friendly.') },
  cmPedlar: { who: 'Pedlar', dawn: 'All the clocks at the manor have started, and every one of them is wrong. Fifteen years of winding to catch up on! I\'m a rich man.' },
  cmCook: { who: 'Cook', busy: (st) => !f(st, 'cat_reward'), dawn: 'Duchess has moved out of the flour and on to the windowsill. She looks at the sun as if she\'d arranged it.' },
  candleGrocer: { who: 'Chandler Moll', dawn: 'Everybody blew their candles out at once and came to tell me. I thought I\'d be ruined. They\'ve all bought a new one for tonight.', then: shop('candleItems', 'Chandler Moll') },
  candleSmith: { who: 'Smith Penrose', dawn: 'I worked with the door open all morning. I burned two gauntlets, looking out of it.', then: (c) => c.shop(f(c.st, 'cm_forge') ? 'candleForge' : 'candleSmith', 'Smith Penrose') },
  ansel: { who: 'Steward Ansel', busy: (st) => !f(st, 'keepers_done') || !f(st, 'well_done'), dawn: 'I have opened every curtain in the manor. It took me until noon. She would have wanted the rooms aired.' },

  // ------------------------------------------------------------ Lastlight
  llGuard: { who: 'Greyfen guard', dawn: 'We never did let the fires go out. I know you don\'t need them to find your way back now. We\'ll do one more night. For luck.' },
  llSailor: { who: 'Bram\'s sailor', dawn: 'No boats needed. I\'d already packed. I\'d packed everybody\'s things. They\'re quite cross with me.' },
  llLamplighter: { who: 'Lamplighter', dawn: 'Eleven lamps on the road, and you came home by daylight. I\'ve left them there. Somebody will be out late one day.' },
  llBoy: { who: 'Boy', dawn: 'You can have the barrel now. I looked inside. It\'s APPLES. I guarded apples.' },
  llScout1: { who: 'Scout Dunn', dawn: 'I\'m walking home by the straight road, in broad daylight, whistling. Try and stop me.' },
  llScout2: { who: 'Scout Ivy', dawn: 'I let the campfire go out. On purpose. Then I sat there and felt warm anyway.' },
  llScout3: { who: 'Scout Hob', dawn: 'My shadow and I have agreed that he\'s the shadow. We shook on it.' },
  llScout4: { who: 'Scout Tansy', dawn: 'One sunrise. I counted it twice, to be sure.' },
  llWren: { who: 'Granny Wren', dawn: 'Sit in the sun, all of you, you\'re the colour of candles. There\'s stew. There\'s always stew.', then: (c) => c.inn(100, 'Granny Wren') },
  llArms: { who: 'Quartermaster', dawn: 'Everything must go! It all has to be carried home otherwise, and I\'ve done my back.', then: shop('lastArms', 'Quartermaster') },
};

/** Puts each person's night and morning lines in front of their own script. */
export function withEras(scripts: Record<string, Script>): Record<string, Script> {
  const out = { ...scripts };
  for (const [id, e] of Object.entries(ERAS)) {
    const own = scripts[id];
    if (!own) continue; // tests/storykeeping.test.ts fails on a name that isn't a script
    out[id] = async (c) => {
      const night = isNight(c.st);
      const line = f(c.st, 'long_night_over') ? e.dawn : night ? e.night : undefined;
      if (!line || e.busy?.(c.st)) return own(c);
      if (night && e.once && f(c.st, e.once.from) && !f(c.st, e.once.flag)) {
        setFlag(c.st, e.once.flag);
        await c.say(e.once.line, e.who);
      } else await c.say(typeof line === 'string' ? line : line(c.st), e.who);
      if (e.own) return own(c);
      await e.then?.(c);
    };
  }
  return out;
}
