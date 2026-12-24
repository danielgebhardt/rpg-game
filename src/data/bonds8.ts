/** Campfire talks of chapter 8: what the manor told them. (Ranks follow on from chapters 3 to 7.) */
import type { BondTalk } from './bonds';

export const TALKS8: BondTalk[] = [
  {
    pair: ['kael', 'lyra'],
    rank: 3,
    title: 'The Basket',
    after: 'lyra_truth',
    lines: [
      ['Lyra', 'Go on, then. Say it. I\'m a piece of rock.'],
      ['Kael', 'You\'re a piece of light. And you snore.'],
      ['Lyra', 'I do NOT... Kael, what if it needs me back? The Dawnshard. What if the only way to mend it is to put the spark back in?'],
      ['Kael', 'Then we find another way. My father walked across half of Aldmere with you under his arm so nobody could do that. I\'m not going to be the one who wastes the trip.'],
      ['Lyra', '...He must have been so tired. I was a very loud baby.'],
      ['Kael', 'You\'re a very loud everything.'],
      ['Lyra', 'Thank you. I needed somebody to be horrible to me.'],
    ],
    or: [
      {
        when: 'long_night_over',
        lines: [
          ['Lyra', 'Go on, then. Say it. I\'m a piece of rock.'],
          ['Kael', 'You\'re a piece of light. And you snore.'],
          ['Lyra', 'I do NOT... I was so sure it would need me back, you know. The Dawnshard. I thought the only way to mend it would be to put the spark back in.'],
          ['Kael', 'I know. You stopped finishing your puddings. My father walked across half of Aldmere with you under his arm so nobody could do that. I wasn\'t going to be the one who wasted the trip.'],
          ['Lyra', '...He must have been so tired. I was a very loud baby.'],
          ['Kael', 'You\'re a very loud everything.'],
          ['Lyra', 'Thank you. It\'s mended, and I\'m still here, and somebody is still being horrible to me.'],
        ],
      },
    ],
  },
  {
    pair: ['kael', 'vex'],
    rank: 3,
    title: 'What You\'d Do',
    after: 'aldric_grave',
    lines: [
      ['Vex', 'I keep waiting for you to shout. Or break something. I\'d have broken something.'],
      ['Kael', 'I thought I\'d hate him more. Morvane. I read that page three times, and I just kept thinking how frightened he sounded.'],
      ['Vex', 'You\'re allowed to hate him AND feel sorry for him. I\'ve done both to nearly everyone I\'ve met.'],
      ['Kael', 'If it was you, would you leave him alive?'],
      ['Vex', 'If it was me, I\'d ask you. And I\'d do what you said, and grumble. So don\'t ask me. Just decide, and I\'ll be behind you. Grumbling.'],
      ['Kael', 'Same heartbeat.'],
      ['Vex', 'Same heartbeat.'],
    ],
  },
];
