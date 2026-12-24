/**
 * Who comes to see what the party's gold has built (src/game/projects.ts), once it stands: people at the table in Lanternrest and
 * round the spring in Hearthwick. scripts: `built:<id>`.
 */
import type { Dir } from './maps';

export interface Visitor {
  id: string;
  name: string;
  map: string;
  /** the project they are here for */
  flag: string;
  x: number;
  y: number;
  look: string;
  dir: Dir;
  /** in the Long Night, and after it */
  night: string;
  dawn: string;
}

export const VISITORS: Visitor[] = [
  { id: 'tablecook', name: 'Cook', map: 'lanternrest', flag: 'lr_kitchen', x: 17, y: 11, look: 'woman', dir: 'down', night: 'Turnip, barley, and a bone I\'m not going to explain. There\'s always enough. I don\'t know how. I just keep adding water and hoping.', dawn: 'I thought they\'d all go home once it was light. They\'ve come back for lunch.' },
  { id: 'fiddler', name: 'Fiddler', map: 'lanternrest', flag: 'lr_kitchen', x: 13, y: 11, look: 'man', dir: 'down', night: 'I know four songs. They\'ve asked me very kindly to know three.', dawn: 'I played the sun up. Well, I was playing, and it came up. I\'m not saying it was me. I\'m not saying it wasn\'t.' },
  { id: 'tablegran', name: 'Old traveller', map: 'lanternrest', flag: 'lr_kitchen', x: 14, y: 11, look: 'oldwoman', dir: 'down', night: 'Nine days I walked, and nobody asked me who I was. They just moved up and made room.', dawn: 'I\'ve a house to go back to, somewhere. I\'ll finish my soup first.' },
  { id: 'tableboy', name: 'Hungry boy', map: 'lanternrest', flag: 'lr_kitchen', x: 13, y: 13, look: 'boy', dir: 'up', night: 'This is my third bowl. Don\'t tell the cook. She knows. She gave it to me.', dawn: 'There\'s going to be PANCAKES. It\'s a morning food! We can have MORNING FOOD!' },
  { id: 'springboy', name: 'Boy with wet hair', map: 'hearthwick', flag: 'hw_spring', x: 13, y: 12, look: 'boy', dir: 'right', night: 'You have to get in all at once. If you do it slowly your knees talk you out of it.', dawn: 'It\'s warm in there and it\'s warm out HERE! I keep getting in and out to check!' },
  { id: 'springgirl', name: 'Girl with wet hair', map: 'hearthwick', flag: 'hw_spring', x: 17, y: 12, look: 'girl', dir: 'left', night: 'Mum says ten more minutes. She said that an hour ago. She\'s in there too.', dawn: 'I can see my toes at the bottom! I\'ve got ALL of them!' },
  { id: 'springman', name: 'Man in a hat', map: 'hearthwick', flag: 'hw_spring', x: 16, y: 10, look: 'oldman', dir: 'down', night: 'My feet are warm. I\'m sixty-eight years old, and my feet are warm. I just wanted to tell somebody.', dawn: 'I\'ve taken the hat off. First time since the wedding. It\'s that sort of day.' },
];
