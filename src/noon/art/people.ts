/** The people of the world of The Long Noon. Keys start with `nw_` so they never meet the first game's. */
import { characterFrames, type Look } from '../../art/chars';
import { PixelCanvas } from '../../engine/pixel';

export const PEOPLE: Record<string, Look> = {
  nw_bram: { hair: 0xe8e4dc, clothes: 0x2a4a7a, pants: 0x4a3a2a, skin: 0xb8845c, accent: 0xe07a3a },
  nw_tobin: { hair: 0x8a7a68, clothes: 0xe6e2d4, pants: 0x4a7a4a, hat: 'hood', hatColor: 0x2f7a4a, accent: 0xf0d050 },
  nw_ringer: { hair: 0x4a4a5a, clothes: 0x7a5aa0, pants: 0x3a3048, skin: 0x9a6a4a, accent: 0xe8c048 },
  nw_merchant: { hair: 0x3a2418, clothes: 0x3a8a5a, pants: 0x4a3a2a, accent: 0xf0f0e0 },
  nw_baker: { hair: 0xb06030, clothes: 0xf4f0e4, pants: 0x8a4a3a, accent: 0xe8a8a0, skin: 0xe8b088 },
  nw_oldman: { hair: 0xd0d0d0, clothes: 0x6a5a48, pants: 0x3a3a3a },
  nw_woman: { hair: 0x5a3018, clothes: 0xc05a6a, pants: 0x8a3a4a, skin: 0xd8a078 },
  nw_boy: { hair: 0xe0b050, clothes: 0x4a90c0, pants: 0x5a4a3a },
  nw_nell: { hair: 0xc8c0c0, clothes: 0x3a7a8a, pants: 0x2a4a5a },
  nw_sailor: { hair: 0x2a2a2a, clothes: 0xf0f0f0, pants: 0x2a3a6a, hat: 'bandana', hatColor: 0x3a5aa0, skin: 0x7a5038 },
  nw_farmer: { hair: 0x7a5a30, clothes: 0x8a9a4a, pants: 0x5a4a30 },
  nw_guard: { hair: 0x4a3020, clothes: 0x5a6a8a, pants: 0x3a3a4a, hat: 'helm', hatColor: 0xa0a8b8 },
  nw_orrin: { hair: 0xf0f0f0, clothes: 0x4a4a58, pants: 0x2a2a30, accent: 0xffd860, skin: 0xa87850 },
};

/** Admiral the rooster, as a walking sheet: he only ever stands. */
function rooster(): PixelCanvas[] {
  const one = () => {
    const p = new PixelCanvas(16, 20);
    p.poly([[2, 5], [6, 7], [8, 13], [3, 12]], 0x2a5a4a);
    p.ellipse(8, 13, 4.5, 3.6, 0xb0582c);
    p.poly([[9, 6], [13, 6], [12, 13], [8, 12]], 0xe0a040);
    p.ellipse(11, 6, 2.2, 2.2, 0xe8b050);
    p.rect(10, 2, 4, 2, 0xd83030);
    p.rect(12, 8, 2, 2, 0xd83030);
    p.rect(14, 6, 2, 1, 0xf8d850);
    p.px(12, 5, 0x181020);
    p.rect(7, 16, 1, 3, 0xe0a030);
    p.rect(10, 16, 1, 3, 0xe0a030);
    p.outline(0x18121f);
    return p;
  };
  return Array.from({ length: 9 }, one);
}

export function peopleSheets(): Record<string, PixelCanvas[]> {
  return { ...Object.fromEntries(Object.entries(PEOPLE).map(([k, l]) => [k, characterFrames(l)])), nw_rooster: rooster() };
}
