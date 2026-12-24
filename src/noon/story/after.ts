/** What people say once the sun has gone back up, on the evening it is walked down, and when the days go round again. SPOILERS. */
import { has, set, type NoonState } from '../rules/state';
import type { Script } from './ctx';

interface Since {
  /** as in their own script */
  who: string;
  /** from the end of chapter 7 until the ending */
  noon?: string;
  /** on the evening that the walk comes through their town; without one, a line that the town shares */
  dusk?: string;
  /** once the days go round again */
  end?: string;
  /** still has business of their own, such as a quest that isn't over: until then they say what they always did */
  busy?: (st: NoonState) => boolean;
  /** keeps a shop, a bed or a cart: the new line comes once, and the business right after it */
  open?: true;
  /** the flag of their first greeting, for those who have one: it is left out if the new line comes first */
  met?: string;
}
const until = (flag: string) => (st: NoonState) => !has(st, flag);
const star = (who: string) => (st: NoonState) => has(st, 'star_quest') && !has(st, `look_${who}`);

export const SINCE: Record<string, Since> = {
  // ------------------------------------------------------------------ Port Wyn
  mags: { who: 'Mags', noon: 'It dried before I\'d let go of the peg. I put the next one up and it was dry on the way.', end: 'I put the lamp out at bedtime. I blew on it and it went dark, and I stood there, and I thought, well, isn\'t that NICE.' },
  boy: { who: 'Pip', noon: 'They said that there\'s no school until there\'s a morning. I didn\'t even ASK this time.', end: 'I waited up for the dark! And then I missed it. I was asleep.' },
  nell: { who: 'Nell', busy: until('pinch_done'), noon: 'Straight up and down, like a nail. The fish have gone to the bottom and pulled the sea up over their heads.', end: 'The fish are up at dawn. I\'d forgotten that I have to be, too. ...I didn\'t say I minded.' },
  dockhand: { who: 'Dockhand', noon: 'No tide. It\'s halfway up the wall and it\'s staying there. It looks embarrassed.', end: 'Tide at six, tide at six-forty, tide at seven-twenty. It\'s all over the place. It\'s beautiful.' },
  farmer: { who: 'Hobb', busy: until('rooster_done'), noon: 'He\'s stopped again. He got up on the roof, had one look at it, and came down. I\'ve never seen a bird shrug.', end: 'Every morning. EVERY morning. Right under my window. I wouldn\'t change it for anything.' },
  watch: { who: 'Watch', noon: 'I go on at dusk. That\'s what it says on the paper. So I\'ve been about to go on for some time.', end: 'All\'s well. I said it at nine and I said it at ten, and it was a different thing each time.' },
  tobin: { who: 'Tobin', noon: 'It has got as far as us, then. I rang seven, and eight, and nine, and it was noon for all of them. I shall go on ringing. Somebody ought to be right.', end: 'I rang nine o\'clock last night, and one by one all the lamps went out. A whole town, going to bed. I sat on the chapel step and watched them do it. An old friend of mine would have made a joke. I made it for him.' },
  ringer: { who: 'Idony', busy: until('clapper_done'), noon: 'Tobin rings, and I ring after him, and people look up at the sun and then at us. I know which of us I\'d believe.', end: 'Evensong! We\'ve got an EVENSONG! It\'s only the two bells, but there\'s an evening behind it.' },
  store: { who: 'Dunn', open: true, met: 'saw_store', noon: 'Open all day! ...That wasn\'t meant to be a boast, either.', end: 'I shut last night. I turned the sign round. I\'d never seen the back of it. It says "SORRY".' },
  orrin: { who: 'Orrin', noon: 'No entry for today. No entry for yesterday. I\'ve ruled the lines for them, all the same.', end: 'Six forty-one, six forty-three, six forty-four. She\'s drawing in. That\'s autumn, that is. I had to go and find the other pen.' },
  guest: { who: 'Guest', end: 'I came for one night. And I\'ve HAD it! It was very good. I believe that I\'ll have another.' },
  // ------------------------------------------------------------------ the ship and the carts
  sailOut: { who: 'Bram', open: true, end: 'There\'s a tide at last, and I\'m not wasting it. Where to?' },
  bramDock2: { who: 'Bram', open: true, end: 'I\'d thought of a very good joke about this place. It was about the line. Now I\'ll have to start again.' },
  bramDock3: { who: 'Bram', open: true, end: 'I slept until the gulls woke me. Then I lay there and let them think that they hadn\'t.' },
  dunnCart: { who: 'Griff', open: true, noon: 'Half a day, wherever you want to go. It was nice while it lasted, having the other half.', dusk: 'The mule\'s stopped dead, and she\'s looking at it. So we\'re not late. We\'re watching.', end: 'It\'s half a day to the Flats. And then it\'s the other half. The mule\'s in shock.' },
  dunnBack: { who: 'Griff', open: true, noon: 'I\'ve put the hat back on the mule.', dusk: 'I\'ve taken the hat off the mule. We\'re both going to look at it properly.', end: 'We go home at night now, me and the mule. I don\'t have an opinion about it. The mule does. She likes it.' },
  hobbBack: { who: 'Lubbock', open: true, end: 'I slept the whole night, lying DOWN, and I drove the whole day with my eyes open. There\'s a lot of scenery. Did you know?' },
  // ------------------------------------------------------------------ Halfway and the Strand
  ines: { who: 'Ines', busy: until('letters_done'), noon: 'It\'s hotter on my side and it\'s colder on his. We hold hands over the line, and one of us gets a sunburn.', dusk: 'He\'s awake, and I\'m awake, and it\'s the same time. It\'s the same TIME!', end: 'I was up before him! And then the next day he was up before me. We\'re keeping a list.' },
  rafe: { who: 'Rafe', busy: until('letters_done'), noon: 'I\'m awake. I\'m staying awake. If that thing moves again I want to be there.', dusk: 'I\'m not even yawning. Look. This is my face.', end: 'You go to sleep, and it\'s on PURPOSE, and then you get up. I\'ve been doing it wrong for a year.' },
  gardener: { who: 'Gardener', noon: 'They\'ve all stood up straight again. It isn\'t good for a bean. You can see that they\'re only doing it for show.', end: 'Shade in the morning, sun after lunch. I\'ve had to move every single pot. I\'ve never been so happy.' },
  lamplighter: { who: 'Lamplighter', noon: 'It got brighter over there. So I\'ve turned mine up. I\'m not having that.', dusk: 'Did you see that go over? I\'ve got the WHOLE STREET to do! I haven\'t enough matches! I\'ve never been so happy!', end: 'I light them, and then somebody has to put them out. That\'s TWO jobs. I\'ve asked Benna for a hat.' },
  lineKid: { who: 'Wren', noon: 'I put one foot over and it went hot, and one foot over and it went cold. It didn\'t use to be so MUCH.', dusk: 'It went over my FEET! It tickled!', end: 'There\'s no line. I keep on jumping over it anyway. In case it\'s shy.' },
  odalys: { who: 'Odalys', noon: 'The breeze has dropped. I have eleven paperweights and nothing for them to do.', dusk: 'It is dark on my half. I have asked for it to be put in the minutes.', end: 'We have had to find something else to vote about. It has been suggested that we knock the wall down.' },
  benna: { who: 'Benna', noon: 'The line used to be soft, just lately. You could stand in it. Now you could cut yourself.', dusk: 'I can see that whole face, from here. I\'d forgotten the left side.', end: 'We mean the wall between our two desks.' },
  store2: { who: 'Storekeeper', open: true, met: 'saw_store2', noon: 'Sun hats on this side. The Night Store does the mittens. It\'s all one stock, we only carry it across.', end: 'I\'ve had to buy a lamp. I bought it from myself. I got a good price.' },
  nightInn: { who: 'Innkeeper', open: true, end: 'They come at night, and in the morning they LEAVE. I\'ve had to learn to make a bed.' },
  snorer: { who: '', end: 'He is awake, and sitting on the edge of the bed, looking at the wallpaper. "It\'s got DUCKS on," he says.' },
  vex: { who: 'Vex', busy: until('logs_done'), noon: 'Thirty new policies this week, and all of them against noon. I\'ve had to look up whether that\'s weather.', end: 'I went down to the jetty last night, to look at the stars. I used to steer by them, in the bad old days. That fat one over the point was always somebody\'s favorite. It\'s still there. It would be. It never did know when to go home.' },
  rower: { who: 'Rower', noon: 'Flat again. I\'ve put the soup back on. Just in case.', end: 'There\'s a current! I sat in the boat and it went somewhere without me doing anything. I felt quite spoiled.' },
  sleeper: { who: 'Sailor', noon: 'We\'ve all agreed to take turns at sitting down. Never everybody at once. Not again.', end: 'We\'re off with the morning tide. There\'s a morning, and it\'s got a TIDE in it.' },
  captain: { who: 'Captain', noon: 'No wind! Then we\'ll ROW! I\'ve slept quite enough for one voyage!', end: 'Home by Thursday! I\'ve been saying it for a year, and now there IS one!' },
  // ------------------------------------------------------------------ the Old Harbor
  halla: { who: 'Halla', open: true, noon: 'Back up it goes. It\'s hotter out there than it is in my chimney. It would be, if I had a chimney.', end: 'I sat out on the wall and watched the sun go down behind the city. It goes the exact color of iron when it\'s ready. I nearly hit it.' },
  forge: { who: 'Halla', open: true, noon: 'They\'re all down here again, out of the sun, sitting round my FIRE. They say it\'s cooler.', end: 'You can see what color the iron is, at night. I\'d been guessing for a year. I was good at it, mind.' },
  harbourFolk: { who: 'Eel Seller', noon: 'They\'ve all come back down, with their chairs. The whole of the city. I\'ve sold them eels, and I\'ve sold them somewhere to put the eels.', end: 'I overslept! Me! I was LATE for something!' },
  harbourBoy: { who: 'Nico', noon: 'I did wash. And then she went up in the air with her whole house. I don\'t think that it was because of me.', end: 'She came! The Empress! She\'s just a lady. She bought an eel. She didn\'t know what to do with it, so I showed her.' },
  ysoltHome: { who: 'Ysolt', noon: 'They say noon, all of them, and they\'re all right. I haven\'t been so annoyed for a year. Tell Teo to keep on winding.', end: 'They are none of them quite right, and none of them quite wrong, and I have a queue out of the door of people who want to know which. He\'s a watchmaker now. Don\'t tell him. ...No. Do tell him. Tell him that I said so.' },
  // ------------------------------------------------------------------ Solenne
  crier: { who: 'Crier', noon: 'Hear ye. It is noon. ...Again. I don\'t want to talk about it.', dusk: 'HEAR YE. ...I had it all written down, and I\'ve lost the bit of paper. It\'s getting DARK. That\'s it. That\'s the news.', end: 'EIGHT O\'CLOCK! ...And ALL\'S... It\'s eight o\'clock! It wasn\'t eight o\'clock an hour ago!' },
  fruitSeller: { who: 'Fruit Seller', noon: 'They\'ve gone hard again. You could build a wall with them. I had ONE good week!', dusk: 'They\'re half price. They\'re FREE. Have a peach. Everybody ought to have a peach, for this.', end: 'Peaches are over. OVER! There\'s going to be a thing called autumn, and I\'ve got nothing in for it!' },
  hatSeller: { who: 'Hat Seller', noon: 'I\'ve sold every hat in the shop, and I\'ve sold the boxes that they came in. I don\'t feel good about it.', dusk: 'I\'ve taken mine off. I wanted to feel it on my head, not being hot.', end: 'Nobody\'s buying a brim. It\'s all nightcaps. I sold sixty nightcaps before lunch.' },
  noble: { who: 'Lady', noon: 'One had just had the curtains brought down from the attic. One had chosen a nightgown.', dusk: 'One has carried one\'s own chair out. By oneself. One wouldn\'t have missed it.', end: 'One dines at eight now. By CANDLES. One\'s neighbors look so much better.' },
  sweeper: { who: 'Sweeper', noon: 'My leaf\'s gone all to dust. I\'ve swept it up. I put it in an envelope.', dusk: 'I\'ve leaned the broom on the wall. It can lean.', end: 'There was a leaf. On the ground, by itself. It had gone yellow. I left it where it was, for people to see.' },
  sleepless: { who: 'Old Man', busy: star('oldgent'), noon: 'I\'ve got the bucket out again. My wife said good night to it. She cried a bit. So did I, but nobody could tell.', dusk: 'My wife has fallen asleep on my shoulder. Out here, sitting up. I\'m not going to move until the morning. There\'s going to BE one.', end: 'I sleep like a stone, and I get up on purpose at three, only to look at her. That little one. She always comes out first. I told her good night by name.' },
  gateGuard: { who: 'Guard', noon: 'It\'s still stuck open. We\'ve agreed that it had better stay stuck.', dusk: 'We took a vote on whether to salute. We\'re saluting.', end: 'We shut it at night and we open it in the morning. It turns out that\'s what a gate is.' },
  store3: { who: 'Shopkeeper', open: true, met: 'saw_store3', noon: 'Welcome back to The Golden Hour! I\'d just had the sign changed. I\'ve had to have it changed back.', end: 'We\'ve had to change the name. There are twenty-four of them. It\'s The Golden Hours, now. The S was extra.' },
  lio: { who: 'Lio', busy: until('lio_done'), noon: 'It got pulled in so FAST. It\'s under my shoes. I\'m walking on tiptoe, so as not to hurt it.', end: 'At night it goes out, and I leave the window open, and in the morning it tells me where it\'s been. It\'s been to the SEA.' },
  lioMum: { who: 'Lio\'s Mother', busy: until('lio_done'), noon: 'I\'ve left the cupboard open for it, with a cushion. Anyone who wants to count can come and count.', end: 'Two children in at sunset. One of them comes in under the door. I have never been so happy to say "wipe your feet".' },
  guardhouse: { who: 'Guard', noon: 'She\'s gone, and the palace has gone, and nobody\'s sent us an order. We had a vote. We\'ve decided to help people carry things.', dusk: 'The whole guard\'s gone out to look, and I said I\'d mind the door. I\'m minding it from the outside.', end: 'There\'s a night shift! I put my name down for it. I sat on the wall with a sandwich and guarded the DARK.' },
  clerk: { who: 'Clerk', noon: 'I have written down "noon". It was already printed on the form. I had to cross out what I\'d put instead.', dusk: 'I have written "evening". There isn\'t a box for it. I have drawn a box.', end: 'We\'re open from nine until five. And then I go home. I hadn\'t declared a home. I\'ve had to ask for the form.' },
  // ------------------------------------------------------------------ the Flats and Sill
  raker: { who: 'Salt Raker', noon: 'No tide coming, then. So I went and raked right out to the middle. I didn\'t enjoy it as much as I\'d thought I would.', end: 'It comes in, and it goes out, and it leaves the salt behind it. I don\'t rake it. I only pick it up! I\'d forgotten that it was a PRESENT!' },
  oda: { who: 'Oda', noon: 'I\'d swept the steps. I\'d got the good cups out. And up it went again. A year ago I\'d have danced, and I stood there holding a broom, and I could have cried.', dusk: 'I told her to her face, and she told me to mine. There. It\'s done. We\'re neither of us as tall as I\'d thought.', end: 'It came in, and we all sat on the steps, and it went out again. There were boats on it by the morning. BOATS. Where had they been keeping boats?' },
  tamsin: { who: 'Tamsin', busy: until('tam_done'), noon: 'There was going to be an evening. I\'d thought that I might light it.', end: 'I lit it. He\'d have wanted it lit. There\'s a boat goes by, now, about nine, and whoever is on it always waves a lamp at the window.' },
  jory: { who: 'Jory', busy: star('jory'), noon: 'Nothing to ring. I polish it. I\'ve polished it so much that you can see yourself, and I\'m UPSIDE DOWN.', dusk: 'Two hours! It\'s only TWO HOURS! I\'ve got my hand on the rope. I\'m not holding it. I\'m just TOUCHING it.', end: 'I ring it! I\'m the one who rings it! Two hours before, then one hour, then like MAD.' },
  pip4: { who: 'Bee', noon: 'Granny said that I can put my boots away. She didn\'t sound very pleased.', dusk: 'He\'s got a FACE. He\'s got NOSTRILS.', end: 'The sea came right up to the bottom step, and it was only THIS high, and I shook hands with it.' },
  kilnman: { who: 'Kiln Hand', noon: 'We\'ve stopped building up the stairs. Nobody told us to. You just look at a window that looks down on nothing, and your heart\'s not in it.', end: 'You can see the kiln glow, now, from right across the Flats. It looks like somebody\'s in.' },
  packer: { who: 'Packer', noon: 'Straw, glass, straw... too hot for straw. It went up. Whoof. I\'m using hats.', end: 'It goes by SEA now! Straw, glass, straw, glass, boat!' },
  blower: { who: 'Glassblower', noon: 'It\'s done. It\'s up there. It\'s the best thing I\'ve ever made, and it\'s got nothing to say.', end: 'It rang, and it didn\'t break. They heard it in Solenne. They rang one BACK.' },
  store4: { who: 'Shopkeeper', open: true, met: 'saw_store4', noon: 'I did an order of storm lamps. Fifty. I\'m not sending them back. You never know.', end: 'I\'ve sold all of the storm lamps, and I\'ve put my bed upstairs. I can hear it, under the floor. It snores.' },
  // ------------------------------------------------------------------ the orchard and Eventide
  picker: { who: 'Apple Picker', noon: 'Not one since. They\'ve all got their heels dug in. I\'ve got the saw out again.', end: 'It rained apples all night. I lay there and listened. Thump. Thump. That\'s nine men\'s work, that is, and I never even got up.' },
  wenna: { who: 'Wenna', noon: 'She sat next to me at that dinner, and I felt her pulse under the tablecloth. Of course I did. You go and get her down from there. She\'s to have a week in bed, and I\'ll be the one to say when it\'s over.', dusk: 'They\'re not to get excited. I\'M excited. That\'s different. I\'m staff.', end: 'All of them slept through. All at the same time. I went and sat out here by myself, and had a biscuit.' },
  ilse: { who: 'Ilse', busy: until('colors_done'), noon: 'Noon. Look at it. I got as far as the pink, and it was GOOD, and he went and got up again. I\'ve told him. Eighty-eight, I said. I can wait. But don\'t you push it.', dusk: 'Ssh. I\'m looking.', end: 'I\'ve done nine since. This one\'s the bit just BEFORE it gets light. It hasn\'t got a name. Rowan says that it\'s gray. All these years, and he says it\'s gray.' },
  rowan: { who: 'Rowan', noon: 'She\'s cross with it. She sits there and shakes her brush at it. I haven\'t seen her look so well since Thursday.', dusk: 'I\'m holding the jar. If I put it down, it\'ll be real.', end: 'We say good night. That\'s all. And then in the morning one of us says, "You\'re still here, then", and the other one says, "So are you". It\'s a lovely thing to say every day.' },
  bedBoy: { who: 'Ezra', busy: star('bedboy'), noon: 'It was nearly THURSDAY. I was nearly ELEVEN. I saw it. It was right THERE.', end: 'I\'m ELEVEN! It was on a Thursday! There was a cake, and I went outside after tea and I ran all the way round the tree, and then I was sick! It was the best day of my LIFE!' },
  bedMan: { who: 'Old Man', noon: 'It\'s the cards that I mind about. I\'d just got her to agree to stop at bedtime. I was winning.', end: 'Lights out at nine, Wenna says. I said, you and whose sun? And out he went. I laughed until I had to have the drops.' },
  cook5: { who: 'Cook', noon: 'Apple something. Don\'t ask me what. I\'d planned a SUPPER.', end: 'Porridge. It\'s a MORNING thing. I\'d forgotten that there were morning things!' },
  reader: { who: 'Visitor', noon: 'We\'ve started a new one. I told them it had a hundred chapters, and nobody laughed. I wish that I hadn\'t said it.', end: 'We do a chapter every evening. The light goes, and I put it down, and they all SHOUT at me. They have to wait until tomorrow to find out. I\'ve never enjoyed a book so much.' },
  nurse: { who: 'Nurse', noon: 'I\'d just drawn the blinds up, so that they could see it go down. I\'ve let them down again. Nobody said a word.', end: 'I had a night off. I slept through the first half, and then I walked round the garden for the second half, because I could.' },
  store5: { who: 'Shopkeeper', open: true, met: 'saw_store5', noon: 'I\'d marked everything up for the autumn. I\'d drawn little leaves on the tickets.', end: 'The pears are smaller! You can lift one! I put a bowl of them on the counter. A BOWL!' },
  // ------------------------------------------------------------------ the Undershade and Ennelos
  underUp: { who: 'Penumbra', open: true, end: 'I do the stairs all day, dear, and at night I go as I am. I went as far as Port Wyn, last night, and there was a light on, and somebody baking. Such a round man. I\'d know him anywhere.' },
  fisher6: { who: 'Fisher', noon: 'I was up there when it happened. It\'s like having your chair pulled away. I\'m stopping down here for a bit. The fish are very understanding.', dusk: 'He\'s packed up his rod. He\'s just sitting. I\'ve gone right out over the water, as far as I\'ll go, and there\'s still more of me.', end: 'He caught one! He caught an actual fish! We were both so surprised that we dropped it.' },
  doorshade: { who: 'Doorkeeper', noon: 'I was just getting comfortable, and then I was under his boots. It wasn\'t his fault. He lifted them up, one at a time, to see if I was all right.', dusk: 'I\'m holding the door for them. They\'re all going up at once, and they WILL push.', end: 'I do the days up there, and he does the snoring. Then he goes to bed, and I come and look after this one. Nobody goes in. Nobody wants to! We\'re all OUT!' },
  tarry: { who: 'Tarry', busy: until('chair_thanks'), noon: 'Snatched in, dear. Like a rug. I\'d got one hand down as far as my hip, and up it went again. I came home the moment that I\'d got my breath.', dusk: 'I\'ll be along, dear. I\'ve only got the one hip out, so far.' },
  second: { who: 'Second', noon: 'We were halfway across the lawn, and I was in front. I was so far in FRONT. And then I was under his boots with all the rest. ...I want that back. I never thought that I\'d say so.', dusk: 'I\'m in front. Nobody\'s shouting. I\'m simply in front, and it\'s further than I\'ve ever been.', end: 'I do the evenings and the early mornings. In front on the way home, and behind on the way out. We\'ve agreed that it\'s the same as leading.' },
  umber: { who: 'Miss Umber', noon: 'All thirteen of them, in one tug, through the ceiling, in a heap on my register. Nobody was hurt. We are doing long division until they feel better.', dusk: 'Two at a time, and hold hands until you are past the roofs. ...I am not crying. I am taking the register.', end: 'School is in the daytime now, underneath the real one. At four the bell goes, and they\'re off over the rooftops. I shout "Home by sunrise!" I\'ve never had to shout it twice.' },
  crier6: { who: 'Crier\'s Shadow', noon: 'Hear ye, I\'m afraid. It\'s noon. He\'s taking it very badly. I\'d go up and sit with him, if there was any room.', dusk: 'Hear ye. No, don\'t. Just look. I\'ll do it tomorrow.', end: 'Hear ye. He shouts it, and I whisper it, and between us we get everybody.' },
  fruit6: { who: 'Fruit Seller\'s Shadow', noon: 'A week I\'d put into those peaches! A WEEK! And they\'d just started to blush!', dusk: 'I\'m out over the wall and halfway down the street. I\'ve gone the color of plums.', end: 'Plums. She\'s trying PLUMS. I go very still, and I think about purple.' },
  sweep6: { who: 'Sweeper\'s Shadow', noon: 'I\'d dropped a whole handful for her, up there. I had to leave them. I do hope that she doesn\'t sweep them up.', dusk: 'She put the broom down! I felt it! So I\'ve put mine down as well.', end: 'She sweeps them into heaps, and when it gets dark I go up and jump in them. We\'ve never discussed it.' },
  catShade: { who: 'Little Shadow', noon: 'The cat went to sleep! Up there! For a whole hour! And then it got light again, and now it\'s a REALLY cross cat.', dusk: 'I can reach the ROOF from here. I\'m only waving my tail, and it goes over three houses.', end: 'They\'re both asleep. The cat\'s on the wall, and the shadow\'s on the ground, and their tails are going at the same time.' },
  hidersHome: { who: 'Small Shadow', noon: 'We got pulled in like SOCKS! Can we do it again? Can we do the being trees bit first?', dusk: 'We\'re not even hiding! We\'re EVERYWHERE!', end: 'We play it up there now! In the REAL dark! Nobody has EVER found anybody! And then somebody says "come out", and we do!' },
  dwindle: { who: 'Dwindle', noon: 'I hadn\'t anybody to be pulled in by. I had the whole field to myself, and then it was too bright to be anywhere. It was good, though. I\'d do it again. I expect I shall.', dusk: 'I\'ve got my hill picked out. I\'m only waiting for him to get round behind it.', end: 'You wave at that hill in the west, about ten o\'clock. If something waves back, that\'s me. If it doesn\'t, that\'s the hill.' },
  player6: { who: 'Player', busy: (st) => !st.callings.includes('understudy'), noon: 'We\'d put "THIS EVENING" on the posters. All of the posters. We\'re doing it as a matinee.', dusk: 'Curtain in an hour! A real one! I keep looking out through the gap, to see if it\'s still going down.', end: 'We opened! At eight! There was a real eight for it to be at! They stood on their seats. One of them had brought his PERSON.' },
  lady6: { who: 'Lady\'s Shadow', noon: 'We had just got her into a comfortable chair. Up she got. I could have wept.', dusk: 'She stood up, to see it, and I went the whole length of the ballroom. I haven\'t done that since we were girls.', end: 'By candlelight there are three of me. She doesn\'t know which one to look at. I\'ve never felt so grand.' },
  store6: { who: 'Shopkeeper', open: true, met: 'saw_store6', noon: 'Everyone is back, and everyone\'s cross, and they\'re all buying something to cheer themselves up. I\'m ashamed to say what I\'ve taken this week.', dusk: 'I\'ve shut the till. I\'m nearly up to the bell already, and I\'ve not so much as stood on my toes.', end: 'I\'m open days. Evenings, I\'m a church tower. I\'ve always been told that I\'d the build for it.' },
  // ------------------------------------------------------------------ the palace, Below Stairs
  thimble: { who: 'Mrs. Thimble', busy: (st) => !has(st, 'dropped'), end: 'She comes down to the kitchen for her tea. She washes up the cup. I have to go out of the room.' },
  fenn: { who: 'Footman', end: 'Lunch is served. ...And then I went and sat down, and later on, dinner was served. You wouldn\'t believe the difference it makes, having a gap.' },
  laundry: { who: 'Laundress', end: 'Dry by four, and in by dusk, and it smells of outside. I put my whole face in it.' },
  lampboy: { who: 'Lamp Boy', end: 'There\'s nine hundred lamps in this place, and I\'ve lit them all, and I went and stood on the lawn. You should go and stand on the lawn.' },
  oldmaid: { who: 'Old Nurse', end: 'She came and sat with me, and I asked her. All of it, from the beginning. It took until bedtime. And then we both said, well, look at that, it\'s BEDTIME.' },
  dot: { who: 'Dot', end: 'I\'m learning breakfast. He left me the recipe. It says, "First, wait for the morning". He\'s underlined it.' },
  store7: { who: 'Stillroom Maid', open: true, met: 'saw_store7', end: 'I\'ve made up a new joke. It\'s about marmalade. It isn\'t any good, but it\'s NEW.' },
  matron: { who: 'Matron', busy: until('walk_done'), end: 'In at ten and up at seven, and every one of them with their eyes shut in between. I sit here and knit. It\'s the loudest quiet I ever heard.' },
  box7: { who: 'Box', end: 'I only cut the front. The back can do as it likes. There\'s a bird in it. I\'ve called her Gerald as well.' },
  // ------------------------------------------------------------------ the back of the world
  bram8: { who: 'Bram', open: true, end: 'I like it here. The kettle takes the same time to boil, but there\'s a sunrise to watch while it does.' },
  sorrel: { who: 'Sorrel', busy: until('lamp_done'), end: 'I went to put the clock by the lamp, and it was already light. I didn\'t have to decide! I went back to BED.' },
  osk: { who: 'Osk', busy: (st) => has(st, 'pair_done') && !has(st, 'osk_boot'), end: 'High water at seven, and there was a sunrise in it. I\'ve run out of wall.' },
  fern: { who: 'Fern', end: 'She wakes up with it. Every day, on the dot. We called her Morning, and we\'ve nobody to blame but ourselves.' },
  hale: { who: 'Professor Hale', end: 'There is a perfectly ordinary star in the way of all of my others, every single day, for hours. I\'ve taken up napping. It\'s a remarkable field.' },
  tansy: { who: 'Tansy', end: 'Did you SEE him? I\'d got the hat right!' },
  ebba: { who: 'Ebba', end: 'He comes up on the last verse, now. Every time. He waits round the corner for it. We\'ve been putting in extra verses, to see.' },
  store8: { who: 'Mrs. Quill', open: true, met: 'saw_store8', end: 'I sold the sunglasses! I\'ve ordered two more pairs. My sister says that I\'ve lost my head.' },
  bolster: { who: 'Bolster', open: true, end: 'There\'s a queue for the room on the east side. They all want to be woken up by it. WOKEN UP! In my inn!' },
  moon: { who: 'The Moon', open: true, end: 'He whistled on the stairs this morning, and I hummed the next bit. That\'s all. We were both late.' },
  // ------------------------------------------------------------------ the top of the sky
  fettle: { who: 'Fettle', end: 'The wind drops, at sunset. I never knew that. It just has a bit of a sit down.' },
  corrie: { who: 'Corrie', end: 'I put a lamp on it, and I flew it at night! And something up there waved!' },
  posy: { who: 'Posy', end: 'He winked at me again. He does it on purpose now.' },
  mrsOdd: { who: 'Mrs. Odd', busy: until('pair_done'), end: 'Somebody came up here for a sock. A particular sock! We looked for it all afternoon. It wasn\'t here. I\'ve never had such a nice day.' },
  zeph: { who: 'Zephyrine', open: true, end: 'They lie down at night, and they get up in the morning, and in between I stand on the landing with my arms full of blankets. I have never been so useful.' },
  // ------------------------------------------------------------------ the hills
  flitt: { who: 'Flitt', open: true, met: 'saw_flitt', end: 'SOLD OUT! Every tail coat! Every cape! Sir, I was dancing with a LAMP POST! ...I\'ve had to order more. Do come in.' },
};

/** Between the hour when the sun first moves and the evening of their own town: it isn't noon any more, and nobody is sure what to call it. */
const MOVED: { maps: RegExp; lines: string[] }[] = [
  { maps: /^(under|ennelos|en_)/, lines: ['Something\'s got hold of my feet, and it\'s PULLING. It isn\'t unpleasant. It\'s like a good stretch.', 'He\'s leaning, up there. You can feel it. We\'ve all got our hats on already.', 'I\'ve grown. I\'ve been measured against the door. Since this MORNING, I would say, if there had been one.', 'Nobody\'s to go up yet. We\'ve all agreed. We\'re only standing near the stairs.', 'It\'s after noon. Somebody came down and told us, and then went up again to make sure.'] },
  { maps: /./, lines: ['It\'s moved. The sun. I put a mark on the wall, and it\'s a whole hand past the mark.', 'They\'re saying that he\'s coming down. WALKING. I\'ve put my good shoes on, in case.', 'Do you feel that? It isn\'t cooler. It\'s only stopped being HOTTER.', 'It\'s AFTER noon. I\'ve said it out loud three times. After. Noon.', 'Nobody has said the word yet. The one that begins with an E. We don\'t want to frighten it.', 'I looked up, and he\'d gone along a bit. I thought that it was me.', 'There\'s a shadow on the ground, and it\'s longer than the thing that it belongs to. I\'ve been showing it to people.'] },
];
/** The evening itself, as anybody might say it: a few lines per town, shared out among the people without one of their own. `all`: also for those who said nothing new at noon. */
const DUSK: { stop: string; maps: RegExp; lines: string[]; all?: true }[] = [
  { stop: 'stop1', maps: /^(sill|flats)/, lines: ['He went right by me. He said GOOD EVENING, and I said it back, and then I had to sit down.', 'Look at the color of it. It\'s all the way across the Flats. You could spread it on something.', 'We\'re all going up on the steps in a bit. There\'s going to be soup.'] },
  { stop: 'stop2', maps: /^(orchard|eventide|ev_)/, lines: ['We\'re all out on the grass. Nobody\'s playing cards. We\'re only looking.', 'It\'s got a smell. I\'d forgotten that. An evening has a SMELL.', 'He asked me what my name was. I told him, and he said it was a good one.'] },
  { stop: 'stop3', maps: /^(solenne|sol_|meridian)/, lines: ['Good evening. ...I just wanted to say it.', 'I\'ve got mine back. Look. He\'s so TALL. Has he always had that chin?', 'Nobody\'s going in. We\'ve all brought our chairs out. Would you like half a peach?'] },
  { stop: 'stop3', maps: /^(ennelos|en_)/, lines: ['I\'m only just off. I couldn\'t find my hat. You\'ll see me up there. I\'ll be the long one.', 'They\'ve nearly all gone up. I\'m just seeing to the lamps.'] },
  { stop: 'stop4', maps: /^(halfway|hw_|strand)/, lines: ['It went over my feet! I didn\'t feel a thing! I felt EVERYTHING!', 'There isn\'t a side. I went out to look for it. We\'ve only got the one town.', 'It\'s going to go dark, and then it\'s going to go light. They\'ve put it to the vote, and everybody said yes.'] },
  { stop: 'stop4', maps: /^(portwyn|pw_|headland)/, lines: ['We were the first to lose it, and we\'re the last to see it go down. I call that manners.', 'It\'s only an evening. We used to have one every day. I don\'t know why I can\'t stop looking at it.', 'I\'ve told everybody to go indoors and light a lamp, and nobody has. We\'re all out on the wall.', 'It\'s going down in the right PLACE. I\'d forgotten where the place was.', 'Ssh. You can hear the sea getting ready.'] },
  { stop: 'stop4', maps: /^(oldharbour|hb_)/, lines: ['We\'ve had the shade all this time. And now everybody\'s got it, and they\'ve all come down here to say so.', 'It\'s come right in under the sea wall. Red as anything. It has never once been in here before.', 'I\'ve let the stove go out. I want to see how dark it gets.', 'The gulls have all sat down. They know. Nobody had to tell a GULL.', 'You can see the first lamp from here. Somebody in the city has lit a lamp because they NEEDED one.'] },
  { stop: 'stop4', maps: /^(avenue|downstairs|dn_|maze7)/, all: true, lines: ['We\'ve all come up from downstairs, to look. All of us at once. Nobody has rung for anything.', 'It\'s in at the west windows. I\'ve dusted those rooms for a year, and I never knew that they were PINK.', 'I\'ve a tray in my hands, and I don\'t know who it was for.', 'She used to have us draw the curtains, at this time. I went to do it. And I couldn\'t.', 'There\'s supper, after this. And then there\'s BED. In that order.', 'I went and stood on the front lawn. On the GRASS. Nobody said a word.'] },
];
/** What somebody says while the sun is on its way down: their town's evening once it has come there, and until then that it has moved. */
function goingDown(st: NoonState, id: string, s: Since): string | undefined {
  if (!has(st, 'ch10_start')) return undefined;
  const d = DUSK.find((x) => x.maps.test(st.map) && has(st, x.stop));
  const at = Object.keys(SINCE).indexOf(id);
  if (!s.noon && !DUSK.find((x) => x.maps.test(st.map))?.all) return undefined;
  if (d) return s.dusk ?? d.lines[at % d.lines.length];
  const m = MOVED.find((x) => x.maps.test(st.map))!;
  return m.lines[at % m.lines.length];
}

/** Puts the new words in front of the old scripts. */
export function afterwards(all: Record<string, Script>): Record<string, Script> {
  const out = { ...all };
  for (const [id, s] of Object.entries(SINCE)) {
    const before = all[id];
    if (!before) throw new Error(`nobody says ${id}`);
    out[id] = async (c) => {
      const { st } = c;
      const over = has(st, 'ch10_done');
      const evening = over ? undefined : goingDown(st, id, s);
      const here = evening && DUSK.some((x) => x.maps.test(st.map) && has(st, x.stop));
      const text = over ? s.end : evening ?? (has(st, 'ch7_done') ? s.noon : undefined);
      const said = `${over ? 'now' : here ? 'eve' : evening ? 'moved' : 'noon'}:${id}`;
      if (!text || s.busy?.(st) || (s.open && has(st, said))) return before(c);
      set(st, said);
      await c.say(text, s.who || undefined);
      // whoever has just had news doesn't go on to their first greeting
      if (s.open && s.met) set(st, s.met);
      if (s.open) await before(c);
    };
  }
  return out;
}
