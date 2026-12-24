/**
 * Everyone who comes to Brindle for the last evening, and what they say there and the morning after. Most are here
 * because the party helped them somewhere along the way (`showIf`), so the crowd is this player's own.
 */
import type { Dir } from './maps';

export interface Guest {
  id: string;
  name: string;
  x: number;
  y: number;
  look: string;
  dir?: Dir;
  /** the flag that brought them (default: everyone's story leads here) */
  showIf?: string;
  vigil: string;
  dawn: string;
  /** what they sell, after their line */
  shop?: string;
}

/** One more voice in each town once the night is over, from people who weren't there and saw it anyway. */
export const MORNING: { map: string; x: number; y: number; look: string; dir: Dir; name: string; text: string }[] = [
  { map: 'wyn', x: 12, y: 7, look: 'sailor', dir: 'down', name: 'Deckhand', text: 'The gulls woke me up. I\'d forgotten they DID that. I threw a boot at them, and then I had a bit of a cry.' },
  { map: 'cinder', x: 7, y: 13, look: 'man', dir: 'down', name: 'Miner', text: 'We all climbed the ridge to look at it. Then we stayed up there till noon. Nobody\'s dug a thing all day.' },
  { map: 'greyfen', x: 11, y: 6, look: 'woman', dir: 'down', name: 'Fen farmer', text: 'That big green thing over there is a HILL. It was there the WHOLE TIME.' },
  { map: 'lanternrest', x: 20, y: 10, look: 'lamplighter', dir: 'down', name: 'Lamplighter', text: 'Nobody\'s told me whether to put them out, so I\'ve left them all lit. They look ever so silly. I like it.' },
  { map: 'hearthwick', x: 16, y: 13, look: 'boy', dir: 'down', name: 'Small boy', text: 'Nan told me about puddles. I thought she\'d made them up! I\'ve been in four!' },
  { map: 'tidewell', x: 11, y: 8, look: 'oldwoman', dir: 'down', name: 'Cockle picker', text: 'The tide came in gold. All of it, right up the sand. I stood there with my bucket like a fool.' },
  { map: 'cullet', x: 10, y: 14, look: 'man', dir: 'down', name: 'Glassblower', text: 'The glass is different. Hold it up now and there\'s a colour in it that none of us put there.' },
  { map: 'candlemere', x: 14, y: 9, look: 'woman', dir: 'down', name: 'Villager', text: 'Somebody\'s got washing out. On a LINE. In the SUN. I\'ve walked round twice to look at it.' },
  { map: 'lastlight', x: 14, y: 13, look: 'guard', dir: 'down', name: 'Soldier', text: 'We\'re meant to be taking the tents down. Nobody wants to be the first to leave, so we keep finding one more peg.' },
];

export const PEOPLE10: Guest[] = [
  { id: 'maren', name: 'Elder Maren', x: 18, y: 15, look: 'elder', dir: 'left', vigil: 'The well is where it always was. Rest first, eat something, say what you need to say. It has waited three hundred years. It can wait for supper.', dawn: 'Sit with me on the wall a while. When you are ready to call it finished, say so, and I will ring the bell.' },
  { id: 'sable', name: 'Sable', x: 9, y: 13, look: 'sable9', dir: 'down', vigil: 'I burned half this village. A woman over there gave me soup. I do not know what to do about the soup.', dawn: 'They have asked me to mend the fence I broke. I have never mended anything. I am told you start at one end.' },
  { id: 'morvane', name: 'Morvane Vesper', x: 10, y: 9, look: 'morvane9', dir: 'down', showIf: 'morvane_home', vigil: 'It is very quiet in my head. I keep turning round to see who has stopped talking. Kael... thank you for the door.', dawn: 'I had forgotten that it comes up on that side. Aldric used to say I would sleep through my own sunrise.' },
  { id: 'ysolde', name: 'Warden Ysolde', x: 15, y: 9, look: 'ysolde', dir: 'down', vigil: 'Every lamplighter on every road has the same order tonight. When they see the light turn, they light theirs. All of them.', dawn: 'I put out the great lantern this morning. First time in my life. I stood there and had a little cry.' },
  { id: 'odile', name: 'Sister Odile', x: 11, y: 8, look: 'odile', dir: 'right', vigil: 'Tobin, you went to the fish market and you came back with THIS lot. I could not be prouder. Tuck your scarf in.', dawn: 'I have a chapel full of people singing, and not one of them in tune. It is the best noise I ever heard.' },
  { id: 'bram', name: 'Harbourmaster Bram', x: 24, y: 13, look: 'bram', dir: 'left', vigil: 'The harbour lamps are trimmed. You bring the morning, I\'ll have it met at the dock.', dawn: 'Ships are moving already. You can see them from the hill, all lit up gold.' },
  { id: 'marra', name: 'Headwoman Marra', x: 8, y: 16, look: 'marra9', dir: 'up', vigil: 'Cinder Hamlet has been warm all its life and never once thought to share. Well. Tonight we have a fire on the hill you could read by.', dawn: 'My knees say it will be a fine day. My knees have been wrong for months. They are very pleased with themselves.' },
  { id: 'reeve', name: 'Reeve Alder', x: 21, y: 15, look: 'alder', dir: 'left', vigil: 'Greyfen has one lamp left with oil in it. We drew lots for who would light it. Everyone cheated, so everyone is lighting it.', dawn: 'The fog lifted off the moor. We have a VIEW. Nobody in Greyfen knew we had a view.' },
  { id: 'ansa', name: 'Ansa', x: 11, y: 13, look: 'ansa', dir: 'down', vigil: 'Five shards. I can hear them from here, like glasses in a cupboard when a cart goes by. They want to be one thing again.', dawn: 'It will never be a shard again, or a lock, or a weapon. It is a lamp. It\'s the best thing I ever helped to make.' },
  { id: 'thane', name: 'Thane Brynja', x: 5, y: 7, look: 'brynja', dir: 'right', vigil: 'Hearthwick lights its great hearth for weddings, births and wars. We argued about which this is. We lit it.', dawn: 'The snow is MELTING. I have three hundred people who have never seen a flower. This will be chaos.' },
  { id: 'pell', name: 'Archivist Pell', x: 17, y: 8, look: 'pell', dir: 'left', vigil: 'I looked for how it ends. There is no page for that. I brought a blank one.', dawn: 'I filled the page. Then I had to go and find another. That is what I like about mornings.' },
  { id: 'nell', name: 'Fisher Nell', x: 4, y: 19, look: 'nell', dir: 'up', showIf: 'grotto_reward', vigil: 'Corin wanted to come and fight. I told him he could come and carry the lantern. He\'s been holding it up since noon.', dawn: 'He\'s asleep. He held that lantern up all night, and he\'s asleep in a wheelbarrow.' },
  { id: 'ravel', name: 'Ravel', x: 25, y: 7, look: 'ravel', dir: 'left', showIf: 'heart_vex', vigil: 'The crew\'s on the road with torches, all the way to the coast. Honest work. They keep complaining about it.', dawn: 'Your ship\'s down at the beach whenever you want it, Captain Vex. We painted out the old name. You\'ll have to think of one.' },
  { id: 'hesper', name: 'Hesper', x: 19, y: 18, look: 'hesper', dir: 'up', showIf: 'glass_reward', vigil: 'I came to see the baby. Look at you! You\'ve still got soot on your nose.', dawn: 'Sun goes down and moon comes up... and then the other way about. I never knew there was a second verse.' },
  { id: 'orla', name: 'Mason Orla', x: 13, y: 17, look: 'orla', dir: 'right', showIf: 'cm_bell', vigil: 'You can hear Candlemere\'s bell from the top of the pass. I stopped the cart and listened. Good pour, that.', dawn: 'I\'ve had a look at that burnt barn of yours. Give me a week, and somebody to hold the ladder.' },
  { id: 'freed', name: 'Miller Oakes', x: 8, y: 9, look: 'man', dir: 'right', showIf: 'freed_prisoners', vigil: 'You opened a cage once and didn\'t wait to be thanked. So: thank you. There are nineteen of us here. Tell us where to stand.', dawn: 'I\'m going home. I walked out here and then I thought, I can just go HOME. It\'s that way!' },
  { id: 'wick', name: 'Wick', x: 14, y: 11, look: 'boy', dir: 'up', showIf: 'wick_reward', vigil: 'I get to light Lanternrest\'s last lamp! From HERE! There\'s a string! It\'s a really long string!', dawn: 'The string worked! It worked! Did you see it? Were you busy?' },
  { id: 'tam', name: 'Tam', x: 20, y: 16, look: 'boy', dir: 'up', vigil: 'My sister says there\'s a monster in the well. I said there\'s ALWAYS been a monster in the well. Nobody listens to me.', dawn: 'I TOLD them there was a monster in the well.' },
  { id: 'pim', name: 'Pim', x: 19, y: 17, look: 'girl', dir: 'up', showIf: 'pim_reward', vigil: 'I\'m putting lanterns all round the edge, so you can find the way back up. I got lost because nobody had. I\'m FIXING it.', dawn: 'I wasn\'t scared. Tam was scared. I was asleep, that\'s completely different.' },
  // Brindle's own, whom all of this is for
  { id: 'garrick', name: 'Smith Garrick', x: 13, y: 12, look: 'garrick', dir: 'down', shop: 'vigilSmith', vigil: 'Best steel in Aldmere, all on one counter. Smiths came from everywhere with it under their arms, and not one of them brought me my hammer. Take what you need.', dawn: 'Hens laying, cows out, the weaver asleep under her own banner. And me, open for business. You won\'t need any of it now. Look anyway, it shines lovely in this light.' },
  { id: 'hilde', name: 'Smith Hilde', x: 12, y: 12, look: 'hilde', dir: 'down', showIf: 'game_clear', vigil: 'I\'m only here to give him his hammer.', dawn: 'I gave him the hammer. He shouted for a quarter of an hour, and then he made me an egg. It\'s good to be home.' },
  { id: 'pip', name: 'Pip', x: 12, y: 16, look: 'girl', dir: 'up', vigil: 'I\'m allowed to stay up! ALL of us are! Mum said nobody\'s going to bed until you come back, so don\'t hurry.', dawn: 'I saw it! I saw the WHOLE sunrise! I\'ve never been up that early in my life. It wasn\'t even early. It was just WHEN it was.' },
  { id: 'nan', name: 'Old Nan', x: 10, y: 16, look: 'oldwoman', dir: 'up', vigil: 'My grandmother told me this story by a fire, dear, just like this one. She always stopped before the end, and said that somebody would have to go and see.', dawn: 'So that\'s how it ends. I shall tell it properly now. I\'ll put in the part about the soup.' },
];
