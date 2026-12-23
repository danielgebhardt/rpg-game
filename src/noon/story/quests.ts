/** The quest log, worked out from flags. SPOILERS, like the rest of this folder. */
import { has, type NoonState } from '../rules/state';

export interface QuestLine { title: string; text: string; done: boolean; side: boolean }

/** Steps in order: the first whose `until` flag isn't set is what to do now. */
interface Quest { title: string; from: string; side?: boolean; steps: { until: string; text: string }[] }

const QUESTS: Quest[] = [
  {
    title: 'Late Mornings', from: 'started',
    steps: [
      { until: 'met_tobin', text: 'Show the almanac to Tobin in the chapel, up the hill in Port Wyn.' },
      { until: 'light_locked', text: 'Look in on Orrin at the lighthouse, north along the headland road.' },
      { until: 'smudge', text: 'The door is barred. Find Orrin\'s back stair: a cave on the west beach of the headland.' },
      { until: 'saw_lever', text: 'Cross the pool in the cave\'s west hall and climb into the lighthouse.' },
      { until: 'beat_wickmoth', text: 'Climb to the lamp. Levers move the shutters, and the shadows with them.' },
      { until: 'ch1_done', text: 'Talk to Orrin beside the lamp.' },
    ],
  },
  { title: 'The Admiral', from: 'rooster_quest', side: true, steps: [{ until: 'got_rooster', text: 'Hobb\'s rooster has walked out. He was last seen heading for the headland.' }, { until: 'rooster_done', text: 'Take Admiral home to Hobb in Port Wyn.' }] },
  { title: 'Old Pinch', from: 'pinch_quest', side: true, steps: [{ until: 'beat_oldpinch', text: 'Shift the giant crab from the headland\'s east beach.' }, { until: 'pinch_done', text: 'Tell Nell, on the west jetty in Port Wyn.' }] },
  { title: 'The Storm Bell', from: 'clapper_quest', side: true, steps: [{ until: 'chest:clapper', text: 'The storm bell\'s clapper was lost somewhere under the headland.' }, { until: 'clapper_done', text: 'Bring the clapper to Idony in the chapel.' }] },
];

export function questLog(st: NoonState): QuestLine[] {
  return QUESTS.filter((q) => has(st, q.from) || q.steps.some((s) => has(st, s.until))).map((q) => {
    // a later step already done means the ones before it are moot
    const last = q.steps.map((s) => has(st, s.until)).lastIndexOf(true);
    const next = q.steps[last + 1];
    return { title: q.title, text: next?.text ?? 'Done.', done: !next, side: !!q.side };
  }).sort((a, b) => Number(a.done) - Number(b.done) || Number(a.side) - Number(b.side));
}
