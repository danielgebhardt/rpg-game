/** Textures of the 2D look, each drawn the first time that something asks for it: there are far too many to draw at the start. */
import type Phaser from 'phaser';
import { battleFrames, characterFrames } from '../../art/chars';
import { PixelCanvas } from '../../engine/pixel';
import { addSheet, addTexture } from '../../engine/textures';
import { FOE_ART } from '../art/foes';
import { bigApple, PEOPLE, rooster, sunNear } from '../art/people';
import { CALLINGS, type CallingId } from '../data/callings';
import { HEROES, type HeroId } from '../data/heroes';
import { noonTiles } from './tiles';

const once = (s: Phaser.Scene, key: string, make: () => void) => {
  if (!s.textures.exists(key)) make();
  return key;
};

/** What every scene of the game needs. */
export function common(s: Phaser.Scene) {
  once(s, 'noontiles', () => addTexture(s, 'noontiles', noonTiles()));
  once(s, 'st_slow', () => {
    const p = new PixelCanvas(9, 9);
    p.pattern(1, 1, ['xxxxxxx', '.xwwwx.', '..xwx..', '...x...', '..x.x..', '.x.w.x.', 'xxxxxxx'], { x: 0xd8b070, w: 0xfff0c0 });
    p.outline(0x101018, true);
    addTexture(s, 'st_slow', p);
  });
}

/** Somebody's walking sheet. */
export function person(s: Phaser.Scene, look: string): string {
  return once(s, `nn_${look}`, () => {
    const key = `nn_${look}`;
    if (look === 'nw_rooster') addSheet(s, key, rooster());
    else if (look === 'nw_apple') addTexture(s, key, bigApple());
    else if (look === 'nw_noon') addTexture(s, key, sunNear());
    else addSheet(s, key, characterFrames(PEOPLE[look] ?? HEROES[look as HeroId].look));
  });
}
/** A hero in a battle, holding what their calling holds. */
export function fighter(s: Phaser.Scene, id: HeroId, calling: CallingId): string {
  const { weapon } = CALLINGS[calling];
  return once(s, `nb_${id}_${weapon}`, () => addSheet(s, `nb_${id}_${weapon}`, battleFrames(HEROES[id].look, weapon)));
}
export const foe = (s: Phaser.Scene, id: string): string => once(s, `foe_${id}`, () => addTexture(s, `foe_${id}`, FOE_ART[id]()));
/** Any other picture. */
export const picture = (s: Phaser.Scene, key: string, draw: () => PixelCanvas): string => once(s, key, () => addTexture(s, key, draw()));
