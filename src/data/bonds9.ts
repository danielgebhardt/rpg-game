/** Campfire talks of chapter 9: the last night before, and the nights on the way up. (Ranks follow on from the earlier chapters.) */
import type { BondTalk } from './bonds';

export const TALKS9: BondTalk[] = [
  {
    pair: ['kael', 'tobin'],
    rank: 3,
    title: 'The Letter',
    after: 'ch9_start',
    lines: [
      ['Tobin', 'Half the camp is writing letters. I offered to hold them. I have forty-one.'],
      ['Kael', 'Did you write one?'],
      ['Tobin', 'To Sister Odile. It says the food is good. It says I have made friends. I left out nearly everything else.'],
      ['Kael', 'Mine was going to be to my father. Then I remembered.'],
      ['Tobin', 'Write it anyway. I bury people, Kael. I have never once seen a letter go to waste.'],
      ['Kael', '...Forty-two, then.'],
    ],
    or: [
      {
        when: 'long_night_over',
        lines: [
          ['Tobin', 'The night before Duskhold, half the camp was writing letters. I offered to hold them. I had forty-one.'],
          ['Kael', 'Did you write one?'],
          ['Tobin', 'To Sister Odile. It said the food was good. It said I had made friends. I left out nearly everything else.'],
          ['Kael', 'Mine was going to be to my father. Then I remembered. So I never wrote it.'],
          ['Tobin', 'Write it now. I bury people, Kael. I have never once seen a letter go to waste.'],
          ['Kael', '...Forty-two, then.'],
        ],
      },
    ],
  },
  {
    pair: ['lyra', 'vex'],
    rank: 3,
    title: 'Odds',
    after: 'beat_chainwarden',
    lines: [
      ['Lyra', 'What are the odds? On us. You always know the odds.'],
      ['Vex', 'You don\'t want them.'],
      ['Lyra', 'That bad?'],
      ['Vex', 'There\'s a man in camp taking bets. Granny Wren put her whole egg money on you. Not on us. On YOU.'],
      ['Lyra', 'She thinks I\'m too thin to win anything!'],
      ['Vex', 'She said, "That one doesn\'t know how to stop." So I put mine down next to hers.'],
      ['Lyra', '...How much?'],
      ['Vex', 'All of it, sparkler. So do keep going.'],
    ],
    or: [
      {
        when: 'long_night_over',
        lines: [
          ['Lyra', 'What were the odds? On us, at Duskhold. You always know the odds. You can tell me now.'],
          ['Vex', 'You don\'t want them.'],
          ['Lyra', 'That bad?'],
          ['Vex', 'There was a man in camp taking bets. Granny Wren put her whole egg money on you. Not on us. On YOU.'],
          ['Lyra', 'She thought I was too thin to win anything!'],
          ['Vex', 'She said, "That one doesn\'t know how to stop." So I put mine down next to hers.'],
          ['Lyra', '...How much?'],
          ['Vex', 'All of it, sparkler. You kept going. I never doubted it for more than an hour at a time.'],
        ],
      },
    ],
  },
  {
    pair: ['tobin', 'vex'],
    rank: 3,
    title: 'Something Stolen',
    after: 'beat_silver',
    lines: [
      ['Vex', 'I took something. From my own reflection, before it broke. Old habit.'],
      ['Tobin', 'What was in its pockets?'],
      ['Vex', 'Nothing. Not a coin, not a pin. It had my face and my hands and it had never wanted anything in its life.'],
      ['Tobin', 'Mine did not pray. It only moved its lips.'],
      ['Vex', 'So that\'s what we are, then. You\'re the praying, I\'m the wanting.'],
      ['Tobin', 'I have been called worse. I think you have been called much worse.'],
      ['Vex', 'Tobin! Was that a joke? Do it again.'],
    ],
  },
  {
    pair: ['lyra', 'tobin'],
    rank: 3,
    title: 'Light Enough',
    after: 'beat_stoppedhour',
    lines: [
      ['Lyra', 'Tobin? If he\'s been awake for fifteen years holding a door shut... does that count? Against everything else?'],
      ['Tobin', 'I do not keep the scales. I only sit with people while they are weighed.'],
      ['Lyra', 'That\'s not an answer.'],
      ['Tobin', 'No. Here is one, then. I think he was kind, and he was alone, and one of those wore out.'],
      ['Lyra', 'I\'m a bit of the sun and I can\'t light a whole castle on my own either.'],
      ['Tobin', 'Nobody asked you to do it on your own. That is the entire point of us.'],
    ],
  },
];
