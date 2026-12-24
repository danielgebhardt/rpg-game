/** The people of the world of The Long Noon. Keys start with `nw_` so they never meet the first game's. */
import type { Look } from '../../art/chars';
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
  nw_harbourboy: { hair: 0x2a1c1c, clothes: 0xd07038, pants: 0x3a4a5a, skin: 0x8a5a40 },
  nw_snorer: { hair: 0xa87850, clothes: 0x5a6aa8, pants: 0x3a3a5a, skin: 0xe0a888 },
  nw_nell: { hair: 0xc8c0c0, clothes: 0x3a7a8a, pants: 0x2a4a5a },
  nw_sailor: { hair: 0x2a2a2a, clothes: 0xf0f0f0, pants: 0x2a3a6a, hat: 'bandana', hatColor: 0x3a5aa0, skin: 0x7a5038 },
  nw_farmer: { hair: 0x7a5a30, clothes: 0x8a9a4a, pants: 0x5a4a30 },
  nw_guard: { hair: 0x4a3020, clothes: 0x5a6a8a, pants: 0x3a3a4a, hat: 'helm', hatColor: 0xa0a8b8 },
  nw_orrin: { hair: 0xf0f0f0, clothes: 0x4a4a58, pants: 0x2a2a30, accent: 0xffd860, skin: 0xa87850 },
  // Solenne and its old harbor
  nw_teo: { hair: 0xe8e0d0, clothes: 0x3a8a7a, pants: 0x3a3a4a, accent: 0xf0d050, skin: 0xe8b890 },
  nw_juno: { hair: 0x2a1c1c, clothes: 0xf0b838, pants: 0x8a3a2a, skin: 0x8a5a3c, accent: 0xffffff, hat: 'helm', hatColor: 0xf6dc80 },
  nw_sunguard: { hair: 0x5a3a2a, clothes: 0xf0c048, pants: 0x9a4a34, skin: 0xd8a078, accent: 0xffffff, hat: 'helm', hatColor: 0xf6dc80 },
  nw_halla: { hair: 0xb04a2a, clothes: 0x6a4a3a, pants: 0x3a3030, skin: 0xb07850, accent: 0xe8a040 },
  nw_dockwoman: { hair: 0x3a3040, clothes: 0x5a8a9a, pants: 0x3a4a5a, skin: 0x9a6a48 },
  nw_ysolt: { hair: 0xe8e8f0, clothes: 0x6a3a5a, pants: 0x3a2a3a, skin: 0xc89070, accent: 0xf0d050 },
  nw_crier: { hair: 0x8a5a2a, clothes: 0xffffff, pants: 0xd89a30, skin: 0xe0b090, accent: 0xc83a3a },
  nw_market: { hair: 0x4a2a20, clothes: 0xf08a4a, pants: 0x7a4a2a, skin: 0x8a5a40 },
  nw_hats: { hair: 0xd8b060, clothes: 0xe8d8f0, pants: 0x8a6aa0, skin: 0xe8b890 },
  nw_noble: { hair: 0x6a3a20, clothes: 0xfff4d8, pants: 0xe0b850, skin: 0xb88060, accent: 0xe8c048 },
  nw_liomum: { hair: 0x3a2418, clothes: 0x9a4a78, pants: 0x6a2c54, skin: 0xb88060, accent: 0xf0d890 },
  nw_oldgent: { hair: 0xe8e4e0, clothes: 0x8a3a3a, pants: 0xd8c8a0, skin: 0x9a6a48, accent: 0xe8c048 },
  nw_sweeper: { hair: 0x9a9a90, clothes: 0xb8b0a0, pants: 0x6a6458, skin: 0xa87850 },
  nw_keeper3: { hair: 0x1c1c28, clothes: 0xe8c048, pants: 0x5a4020, skin: 0xd8a078, accent: 0xffffff },
  nw_lio: { hair: 0x3a2418, clothes: 0xf4f0ff, pants: 0xe0b850, skin: 0xb88060 },
  nw_lioshade: { hair: 0x3a2a5a, clothes: 0x4a3870, pants: 0x2a2040, boots: 0x1a1430, skin: 0x7a68b0, accent: 0xc8b8ff },
  nw_clerk: { hair: 0x7a7a80, clothes: 0xe8e8e0, pants: 0x5a5a68, skin: 0xe0b898, accent: 0x3a3a8a },
  // the Tall Orchard
  nw_picker: { hair: 0x8a4a28, clothes: 0xc84a3a, pants: 0x5a6a34, skin: 0xb07850, hat: 'bandana', hatColor: 0xe8c860 },
  nw_wenna: { hair: 0x5a3828, clothes: 0xf8f4e8, pants: 0x6a8a9a, skin: 0x7a5038, accent: 0xd84a4a },
  nw_ilse: { hair: 0xf8f8ff, clothes: 0xe88a5a, pants: 0x7a4a6a, skin: 0xe8c0a8, accent: 0xf8d860 },
  nw_rowan: { hair: 0xd0d0d0, clothes: 0x6a7a4a, pants: 0x4a4034, skin: 0xb88060 },
  nw_bedboy: { hair: 0x2a1c18, clothes: 0xa8c8e8, pants: 0xa8c8e8, skin: 0x9a6a48 },
  nw_bedman: { hair: 0xc8c8c0, clothes: 0xc8d8b8, pants: 0xc8d8b8, skin: 0xb07850 },
  nw_cook5: { hair: 0xb8a088, clothes: 0xffffff, pants: 0xb04a3a, skin: 0xe0b090, accent: 0xe05030 },
  nw_reader: { hair: 0x3a2a3a, clothes: 0x7a5a9a, pants: 0x3a3048, skin: 0xe0b090, accent: 0xf0e8d0 },
  nw_nurse: { hair: 0xc87838, clothes: 0xe8f0f0, pants: 0x7a9aa0, skin: 0xe8b890, accent: 0xd84a4a },
  nw_keeper6: { hair: 0x6a4a28, clothes: 0x9ab04a, pants: 0x5a4a28, skin: 0xd8a078, accent: 0xf8e8a0 },
  // the Glass Flats
  nw_dunn: { hair: 0x8a7a6a, clothes: 0xb0a088, pants: 0x5a5048, skin: 0xb07850, hat: 'bandana', hatColor: 0xe8e4d8 },
  nw_raker: { hair: 0xd8d8d0, clothes: 0x7a9aa0, pants: 0x4a5a60, skin: 0x9a6a48 },
  nw_oda: { hair: 0xd0d0d8, clothes: 0xc8603a, pants: 0x4a3a38, skin: 0x8a5a40, accent: 0x90e0d8 },
  nw_tamsin: { hair: 0xe8e0d8, clothes: 0x4a5a7a, pants: 0x2a344a, skin: 0xe0b090 },
  nw_jory: { hair: 0xc87838, clothes: 0x68c0b8, pants: 0x6a4a34, skin: 0xe0b090 },
  nw_pip: { hair: 0x3a2418, clothes: 0xf0c048, pants: 0xb04a3a, skin: 0x8a5a40, boots: 0xb04a3a },
  nw_kilnman: { hair: 0x2a2020, clothes: 0x8a5a38, pants: 0x3a2a24, skin: 0x7a5038, accent: 0xf0a040 },
  nw_packer: { hair: 0xe8c860, clothes: 0xd8c890, pants: 0x7a6a48, skin: 0xe8b890 },
  nw_blower: { hair: 0x5a3a2a, clothes: 0xe8e8e0, pants: 0x6a4a3a, skin: 0xb07850, accent: 0x68c0b8 },
  nw_keeper4: { hair: 0x7a3a5a, clothes: 0x5aa0a0, pants: 0x3a4a4a, skin: 0x9a6a48, accent: 0xfff0b0 },
  // Halfway
  nw_odalys: { hair: 0xd8a040, clothes: 0xf4e8b8, pants: 0xc08030, skin: 0x9a6a48, accent: 0xf0b030 },
  nw_benna: { hair: 0x20243a, clothes: 0x34407a, pants: 0x20284a, skin: 0xe0b898, accent: 0xc8d0ff },
  nw_vex: { hair: 0x8a8a98, clothes: 0x2f6f6f, pants: 0x2a3038, hat: 'bandana', hatColor: 0xc83a3a, accent: 0xe8c048 },
  nw_storeday: { hair: 0x9a4a28, clothes: 0xe0a848, pants: 0x6a4a30, accent: 0xffffff },
  nw_innkeep: { hair: 0x5a5a78, clothes: 0x5a4a8a, pants: 0x2a2a48, accent: 0xe8e0ff },
  nw_ines: { hair: 0xc86a30, clothes: 0xf0d868, pants: 0xd08a40, skin: 0xe8b890 },
  nw_rafe: { hair: 0x2a2030, clothes: 0x4a5a9a, pants: 0x2a3050, skin: 0x8a5a40 },
  nw_farmer2: { hair: 0xa07840, clothes: 0x7ab05a, pants: 0x6a5030, skin: 0xb07850 },
  nw_lamplighter: { hair: 0x4a4a5a, clothes: 0x38385a, pants: 0x24243a, accent: 0xffd860, hat: 'hood', hatColor: 0x2a2a48 },
  nw_girl: { hair: 0xe8c860, clothes: 0xd86a8a, pants: 0x7a4a6a },
  nw_sailor2: { hair: 0x8a5a30, clothes: 0x6a8ab0, pants: 0x3a3a4a, skin: 0xd8a078 },
  nw_captain: { hair: 0xb0b0b0, clothes: 0x2a3a6a, pants: 0xe0e0e0, accent: 0xe8c048, hat: 'bandana', hatColor: 0x1a2448 },
  // Ennelos: everybody's shadow, each with a little of the color of whoever they belong to
  nw_tarry: { hair: 0x4a3a78, clothes: 0x4a4088, pants: 0x2a2250, boots: 0x1a1430, skin: 0x8a7ab8, accent: 0xe8c860 },
  nw_second: { hair: 0x2e2650, clothes: 0x5a5478, pants: 0x34305a, boots: 0x1a1430, skin: 0x7a6cac, accent: 0xc8b070, hat: 'helm', hatColor: 0x6a6490 },
  nw_umber: { hair: 0x4a3050, clothes: 0x6a4060, pants: 0x34204a, boots: 0x1a1430, skin: 0x8472b0, accent: 0xd8b0c0 },
  nw_dwindle: { hair: 0x9a94c8, clothes: 0x5a5a90, pants: 0x3c3a6a, boots: 0x2a2650, skin: 0xa49cd0 },
  nw_doorshade: { hair: 0x3a2e60, clothes: 0x4e4a80, pants: 0x2c2852, boots: 0x1a1430, skin: 0x7466a8, hat: 'helm', hatColor: 0x5e5a94 },
  nw_crier6: { hair: 0x503c5c, clothes: 0x7a74a8, pants: 0x4c4074, boots: 0x1a1430, skin: 0x8272b4, accent: 0x9a4a78 },
  nw_fruit6: { hair: 0x34264a, clothes: 0x7a4a6a, pants: 0x3e2a4e, boots: 0x1a1430, skin: 0x6c5c9c, accent: 0xd88a8a },
  nw_sweep6: { hair: 0x6a6690, clothes: 0x5c5a80, pants: 0x38365c, boots: 0x1a1430, skin: 0x7a6cac },
  nw_kid6: { hair: 0x3a2a5a, clothes: 0x3e5a88, pants: 0x2a2850, boots: 0x1a1430, skin: 0x8272b4 },
  nw_hider1: { hair: 0x4e3460, clothes: 0x4a6a90, pants: 0x2a2850, boots: 0x1a1430, skin: 0x8272b4, accent: 0xa8e0f0 },
  nw_hider2: { hair: 0x2c2448, clothes: 0x7a4a80, pants: 0x34285a, boots: 0x1a1430, skin: 0x7466a8, accent: 0xf0b0d8 },
  nw_hider3: { hair: 0x5a4a7a, clothes: 0x4a7a78, pants: 0x2a3a50, boots: 0x1a1430, skin: 0x9082c0, accent: 0xb0f0d0 },
  nw_fisher6: { hair: 0x4a4670, clothes: 0x3a5a7a, pants: 0x2a3050, boots: 0x1a1430, skin: 0x7a6cac, hat: 'bandana', hatColor: 0x5a6a9a },
  nw_lady6: { hair: 0x46304e, clothes: 0x8a7ab0, pants: 0x4a3c74, boots: 0x1a1430, skin: 0x8272b4, accent: 0xc8b070 },
  nw_player6: { hair: 0x54305c, clothes: 0x8a3a6a, pants: 0x3a2450, boots: 0x1a1430, skin: 0x8a7ab8, accent: 0xe8c860 },
  nw_keeper7: { hair: 0x2e2650, clothes: 0x6a5a9a, pants: 0x342c5a, boots: 0x1a1430, skin: 0x7466a8, accent: 0xa8e0d8 },
  // the palace, and the people who keep it
  nw_halcyon: { hair: 0xf0dca0, clothes: 0xfff8e8, pants: 0xe8c860, skin: 0xe0b088, accent: 0xf0b030 },
  nw_little: { hair: 0xf0dca0, clothes: 0xe8eef8, pants: 0xc8d4e8, skin: 0xe0b088, accent: 0x88a0d0 },
  nw_hobb: { hair: 0x8a5a38, clothes: 0xf4f0e4, pants: 0x3a4a7a, skin: 0xd8a078, accent: 0xe0b040, hat: 'bandana', hatColor: 0xe0b040 },
  nw_aurel7: { hair: 0xc8a050, clothes: 0xf0c848, pants: 0x9a3a30, skin: 0xe0b088, accent: 0xffffff },
  nw_box: { hair: 0x6a7a58, clothes: 0x4a8a4a, pants: 0x5a4a38, skin: 0x9a6a48, hat: 'bandana', hatColor: 0xe0c880 },
  nw_thimble: { hair: 0xb8b0b0, clothes: 0x34466e, pants: 0x22304e, skin: 0xb87c58, accent: 0xf8f8f0 },
  nw_fenn: { hair: 0x3a2a24, clothes: 0xf0e8d0, pants: 0x3a4a7a, skin: 0xe8b890, accent: 0xe0b040 },
  nw_laundry: { hair: 0xa84a30, clothes: 0x7ab0c8, pants: 0x4a6a88, skin: 0xe8b890, accent: 0xf8f8f0 },
  nw_lampboy: { hair: 0xe0a848, clothes: 0xc85a3a, pants: 0x4a4038, skin: 0xd8a078 },
  nw_oldmaid: { hair: 0xe8e4e0, clothes: 0x8a6a98, pants: 0x5a4868, skin: 0xd8a888, accent: 0xf0e8f8 },
  nw_dot: { hair: 0x2c2024, clothes: 0xe89aa0, pants: 0x8a5060, skin: 0x7a4e38, accent: 0xf8f8f0 },
  nw_keeper8: { hair: 0x5a3828, clothes: 0xb84860, pants: 0x6a3040, skin: 0xe0b088, accent: 0xf8f0d8 },
  nw_matron: { hair: 0x3a3438, clothes: 0xf4f4f0, pants: 0x7a98a8, skin: 0x8a5a40, accent: 0x5a88a0 },
  nw_sleepA: { hair: 0x6a4a34, clothes: 0xe8ecf4, pants: 0xe8ecf4, skin: 0xe8b890, accent: 0x90a8c8 },
  nw_sleepB: { hair: 0xc88a48, clothes: 0xf4e4e8, pants: 0xf4e4e8, skin: 0xc08a60, accent: 0xd898a8 },
  nw_sleepC: { hair: 0xc0c0c8, clothes: 0xe4f0e4, pants: 0xe4f0e4, skin: 0xd8a078, accent: 0x90b898 },
  // Owlight: a town that has not seen the sun for a year, wrapped up warm in what colors it has
  nw_ebba: { hair: 0xd8d4dc, clothes: 0x8a3a5a, pants: 0x4a2440, skin: 0xd8b098, accent: 0xe8c860 },
  nw_tansy: { hair: 0xd87838, clothes: 0xf0b838, pants: 0x4a5a8a, skin: 0xf0d0b8, accent: 0xffffff },
  nw_sorrel: { hair: 0x6a3a28, clothes: 0x3a6a5a, pants: 0x3a3448, skin: 0xe8c8b0, accent: 0xf8c050, hat: 'bandana', hatColor: 0xc85a3a },
  nw_osk: { hair: 0xa8a8b0, clothes: 0x3a5488, pants: 0x2c3450, skin: 0xd8b098, accent: 0xe0d8c0, hat: 'bandana', hatColor: 0xb84038 },
  nw_bolster: { hair: 0x3a2c30, clothes: 0x7a5a9a, pants: 0x3c3050, skin: 0x8a5e48, accent: 0xf4f0e8 },
  nw_quill: { hair: 0x28202c, clothes: 0x3f8a90, pants: 0x28485a, skin: 0xb08468, accent: 0xf4e8c8 },
  nw_fern: { hair: 0xa8602c, clothes: 0x7aa860, pants: 0x4a6040, skin: 0xf0d0b8, accent: 0xf8f0e0 },
  nw_hale: { hair: 0xe8e8f0, clothes: 0x2a3068, pants: 0x20244a, skin: 0xe0c0a8, accent: 0xe8d070 },
  nw_moondark: { hair: 0x34345a, clothes: 0x1c1c38, pants: 0x14142a, skin: 0x50508a, accent: 0x9aa4e8 },
  nw_moon: { hair: 0xf4f6ff, clothes: 0xb8c4f0, pants: 0x98a4d8, skin: 0xe4e4f4, accent: 0xffffff },
  // Loft, where everything that blew away has landed, and everybody is wearing some of it
  nw_fettle: { hair: 0xb0a8a0, clothes: 0x4a8a78, pants: 0x7a5a3a, skin: 0xc89068, accent: 0xf0d060, hat: 'bandana', hatColor: 0xd05848 },
  nw_corrie: { hair: 0xb8602c, clothes: 0xe8b038, pants: 0x4a6a98, skin: 0xe8b890, accent: 0xd04840 },
  nw_posy: { hair: 0xc87038, clothes: 0xe86a78, pants: 0x9a4860, skin: 0xe8b890, accent: 0xffffff },
  nw_odd: { hair: 0xd8d0d8, clothes: 0x7a5a98, pants: 0x3a6a70, skin: 0x8a5a40, accent: 0xf0c850 },
  nw_zeph: { hair: 0x3a2a30, clothes: 0xa8d0e8, pants: 0x7098c0, skin: 0x7a4e38, accent: 0xffffff },
  nw_likeness: { hair: 0xf8d060, clothes: 0xf8c840, pants: 0xe0a830, skin: 0xffe49a, accent: 0xfff0b0 },
  // Dimpsey: people who work evenings
  nw_madder: { hair: 0xd8c0c8, clothes: 0x7a4a7a, pants: 0x4a2a4a, skin: 0xc88868, accent: 0xe05038 },
  nw_taper: { hair: 0x6a4a38, clothes: 0x3a3a68, pants: 0x28284a, skin: 0x9a6a48, accent: 0xffd070 },
  nw_tibb: { hair: 0x2a3a20, clothes: 0x24243a, pants: 0x3a5a30, skin: 0x8ab060, accent: 0xffffff },
  nw_cricket: { hair: 0x3a5a28, clothes: 0x34344e, pants: 0x4a6a34, skin: 0x9ac070, accent: 0xf4f0e0 },
  nw_twill: { hair: 0xfffce0, clothes: 0xe8ecff, pants: 0xb8c4f0, skin: 0xfff0d0, accent: 0xfff8a0 },
  nw_flitt: { hair: 0x2a2030, clothes: 0x3a2440, pants: 0x201828, skin: 0xb8a0b8, accent: 0xe04858 },
  nw_nod: { hair: 0xc8c0d8, clothes: 0x8a90c8, pants: 0x5a5e90, skin: 0xd8a888, accent: 0xffffff },
  nw_wimple: { hair: 0xb86a38, clothes: 0xd8e4f4, pants: 0xd8e4f4, skin: 0xe8b890, accent: 0x6a8ac8 },
  nw_hark: { hair: 0x4a2a20, clothes: 0xc85a48, pants: 0x7a3a38, skin: 0x8a5a40, accent: 0xf4ecd8 },
  nw_eave: { hair: 0x6a6a90, clothes: 0x44506e, pants: 0x262c44, boots: 0x1a1430, skin: 0x8c86bc, accent: 0xa0c0d8 },
  nw_penumbra: { hair: 0x5a4a78, clothes: 0x3a3058, pants: 0x241c3c, boots: 0x1a1430, skin: 0x8a7ab8, accent: 0xb0a0e0 },
};

/** Admiral the rooster, as a walking sheet: he only ever stands. */
export function rooster(): PixelCanvas[] {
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

/** An apple from the Tall Orchard: up to a grown person's chest, and heavier than it looks. */
export function bigApple(): PixelCanvas {
  const p = new PixelCanvas(18, 20);
  p.ellipse(8.5, 11.5, 7.6, 7.4, (nx, ny) => { const d = Math.hypot(nx + 0.35, ny + 0.4); return d < 0.35 ? 0xffb090 : d < 0.85 ? 0xe85838 : d < 1.2 ? 0xc83c2c : 0x942424; });
  p.ellipse(8.5, 5, 3, 1.2, 0x7a2420);
  p.rect(8, 1, 2, 5, 0x6a4424);
  p.poly([[10, 3], [14, 0], [16, 2], [12, 4]], 0x7ca838);
  p.outline(0x3a1010);
  return p;
}

/** The sun, come down for a walk: about as tall as a tall person, gold, and a little worried. */
export function sunNear(): PixelCanvas {
  const p = new PixelCanvas(80, 84);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const far = i % 2 ? 34 : 39;
    const at = (t: number, r: number): [number, number] => [40 + Math.cos(t) * r, 42 + Math.sin(t) * r];
    p.poly([at(a - 0.17, 27), at(a, far), at(a + 0.17, 27)], i % 2 ? 0xf0a030 : 0xf8c040);
  }
  p.ellipse(40, 42, 29, 29, (nx, ny) => { const d = Math.hypot(nx + 0.3, ny + 0.35); return d < 0.4 ? 0xfff4b8 : d < 0.85 ? 0xffe070 : d < 1.2 ? 0xf8c040 : 0xe89a30; });
  for (const s of [-1, 1]) {
    p.ellipse(40 + s * 10, 39, 4.6, 6, 0xffffff);
    p.ellipse(40 + s * 10, 40, 2.8, 4, 0x6a3418);
    p.px(39 + s * 10, 38, 0xffffff);
    // both brows go up in the middle: he isn't at all sure about this
    p.line(40 + s * 6, 28, 40 + s * 15, 32, 0xb86820, 2);
    p.ellipse(40 + s * 18, 48, 4.4, 2.8, 0xf08850);
  }
  p.ellipse(40, 53, 5, 2.6, 0x8a3c20);
  p.ellipse(40, 55, 5, 1.6, 0xf8c040);
  p.outline(0x8a4a18);
  return p;
}
