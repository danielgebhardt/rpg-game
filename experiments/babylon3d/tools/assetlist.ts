/** Which models go into the game, from which pack (paths under the folder the packs were cloned into). */
import { readdirSync, existsSync } from 'node:fs';

export interface Asset {
  name: string;
  src: string;
  /** keep these animation clips (static props have none and are merged into one mesh per material) */
  anims?: string[];
  /** keep this share of the triangles */
  simplify?: number;
  error?: number;
  tex?: number;
  drop?: RegExp;
  noNormalMap?: boolean;
}

const SRC = process.env.SRC ?? '/home/user/a';
const ADV = 'adv/addons/kaykit_character_pack_adventures/Characters/gltf/';
const SKEL = 'KayKit-Character-Pack-Skeletons-1.0/addons/kaykit_character_pack_skeletons/Characters/gltf/';
const UM = 'x_creator-worlds/games/sunset-shrine/assets/open/um/';
const MEGA = 'x_rust-mobile-survival.-/assets/quaternius/stylized-nature-megakit/';
const Q = 'quaternius-showcase/public/glb/';
const HEX = 'KayKit-Medieval-Hexagon-Pack-1.0/addons/kaykit_medieval_hexagon_pack/Assets/gltf/';
const DUN = 'KayKit-Dungeon-Remastered-1.0/addons/kaykit_dungeon_remastered/Assets/gltf/';
const HAL = 'KayKit-Halloween-Bits-1.0/addons/kaykit_halloween_bits/Assets/gltf/';
const FUR = 'KayKit-Furniture-Bits-1.0/addons/kaykit_furniture_bits/Assets/gltf/';

/** Every model of a folder that matches, as `<prefix><file name>`. */
function all(dir: string, prefix: string, match: RegExp, o: Partial<Asset> = {}): Asset[] {
  if (!existsSync(`${SRC}/${dir}`)) return [];
  return readdirSync(`${SRC}/${dir}`)
    .filter((f) => /\.(glb|gltf)$/.test(f) && match.test(f.replace(/(\.gltf)?\.(glb|gltf)$/, '')))
    .map((f) => ({ name: prefix + f.replace(/(\.gltf)?\.(glb|gltf)$/, ''), src: dir + f, ...o }));
}

const HERO_ANIMS = [
  'Idle', 'Walking_A', 'Walking_C', 'Running_A', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Chop',
  '1H_Melee_Attack_Stab', '2H_Melee_Attack_Spin', '2H_Melee_Attack_Chop', 'Dualwield_Melee_Attack_Slice', 'Spellcast_Long', 'Spellcast_Raise',
  'Spellcast_Shoot', 'Spellcasting', 'Block', 'Blocking', 'Block_Hit', 'Hit_A', 'Hit_B', 'Death_A', 'Death_A_Pose', 'Cheer', 'Interact', 'PickUp',
  'Use_Item', 'Throw', 'Lie_Idle', 'Lie_StandUp', 'Sit_Floor_Idle', 'Sit_Chair_Idle', 'Dodge_Backward', 'Unarmed_Idle', '2H_Melee_Idle',
];

export const LIST: Asset[] = [
  // people (KayKit), monsters (Quaternius)
  ...all(ADV, 'ch_', /./, { anims: HERO_ANIMS }),
  ...all(SKEL, 'ch_', /./, { anims: HERO_ANIMS }),
  ...all(UM, 'mo_', /./, { anims: ['Idle', 'Flying_Idle', 'Fast_Flying', 'Walk', 'Run', 'Punch', 'Weapon', 'Headbutt', 'Bite_Front', 'HitReact', 'HitRecieve', 'Death', 'Jump', 'Wave', 'Yes', 'No', 'Dance'] }),
  ...all(Q + 'easy_enemies_pack/', 'an_', /^(Frog|Rat|Snake|Snake_angry|Spider|Wasp)$/, { anims: ['Frog_Attack', 'Frog_Death', 'Frog_Idle', 'Frog_Jump', 'Rat_Attack', 'Rat_Death', 'Rat_Idle', 'Rat_Run', 'Snake_Attack', 'Snake_Idle', 'Snake_Walk', 'Spider_Attack', 'Spider_Death', 'Spider_Idle', 'Spider_Walk', 'Wasp_Attack', 'Wasp_Death', 'Wasp_Flying'] }),
  ...all(Q + 'animals_pack/', 'an_', /^(Wolf|Stag|Horse|Bull|Fox|Husky|Cow)$/, { anims: ['Attack', 'Attack_Headbutt', 'Attack_Kick', 'Death', 'Gallop', 'Idle', 'Idle_2', 'Idle_HitReact_Left', 'Walk', 'Eating'] }),
  // nature
  ...all(MEGA, 'mg_', /^(CommonTree|Pine)_/, { simplify: 0.5, tex: 512, noNormalMap: true, error: 0.02 }),
  ...all(MEGA, 'mg_', /^(TwistedTree|DeadTree)_/, { simplify: 0.35, tex: 512, noNormalMap: true, error: 0.02 }),
  ...all(MEGA, 'mg_', /^(Bush|Clover|Fern|Flower|Grass|Mushroom|Plant|Pebble|RockPath|Rock)_/, { tex: 512, noNormalMap: true }),
  ...all(Q + 'nature_pack/', 'np_', /^(PalmTree_|BirchTree_[1-3]$|BirchTree_Autumn_[1-3]|PineTree_Snow_|CommonTree_Snow_[1-3]|CommonTree_Autumn_[1-3]|Bush_Snow|Rock_Snow|Rock_Moss|WoodLog|TreeStump|Lilypad|Wheat|Willow_[1-2]$|Cactus_[1-3]$|Corn_1|BushBerries)/),
  // places
  ...all(HEX + 'buildings/blue/', 'hx_', /^building_(home_A|home_B|church|tavern|blacksmith|market|castle|tower_A|tower_B|tower_base|mine|well|windmill|watermill)_/),
  ...all(HEX + 'buildings/red/', 'hx_', /^building_(home_A|home_B|church|tavern|blacksmith|market|castle|tower_A|tower_B|windmill)_/),
  ...all(HEX + 'buildings/neutral/', 'hx_', /^building_(destroyed|bridge|grain)/),
  ...all(HEX + 'decoration/nature/', 'hx_', /^(mountain|hill|tree|trees|rock|cloud|water)/),
  ...all(HEX + 'decoration/props/', 'hx_', /./),
  ...all(DUN, 'dg_', /^(banner_(blue|red|green|yellow|white)$|banner_shield|banner_patternA|barrel|bed|box|candle|chair|chest|column|crates|floor_dirt_large_rocky|keg|key$|pillar|rubble|shel|stairs$|stairs_wide|stool|sword_shield|table|torch|trunk|wall_gated|wall_archedwindow_gated|bottle|coin_stack|barrier$)/),
  ...all(HAL, 'hw_', /./),
  ...all(FUR, 'fu_', /./),
  ...all(Q + 'medieval_village_pack/', 'mv_', /./),
  ...all(Q + 'rpg_items_pack/', 'rp_', /^(Crystal|Potion[1-3]_Filled|Skull|Bone|Book[1-4]_|Mineral|Scroll|Sword|Crown|Chalice|Star|Heart)/),
  ...all(Q + 'ships_pack/', 'sh_', /^(Boat|BoatWSail|Sail_ship|Viking_boat)$/),
];
