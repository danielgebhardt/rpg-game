import { describe, expect, it } from 'vitest';
import { MAPS, type MapDef } from '../src/data/maps';
import { SKILLS } from '../src/data/skills';
import { canUseSkill, type Battle, type Unit } from '../src/game/battle';
import { mapStops } from '../src/game/menudata';
import { heroSkills, newGame, newHero, setFlag, type GameState } from '../src/game/state';
import { nightRedirect } from '../src/game/night';
import { TOWNS, arrival, markVisited, teleportBlock, townOf } from '../src/game/teleport';

function lateGame(): GameState {
  const st = newGame();
  st.party = ['kael', 'tobin', 'lyra', 'vex'].map((id) => newHero(id, 19));
  return st;
}

describe('Teleport', () => {
  it('Lyra learns it at level 15, and saves past 15 already have it', () => {
    expect(heroSkills(newHero('lyra', 14))).not.toContain('teleport');
    expect(heroSkills(newHero('lyra', 15))).toContain('teleport');
    expect(heroSkills({ ...newHero('lyra', 19), level: 19 })).toContain('teleport');
    expect(SKILLS.teleport.field).toBe(true);
  });

  it('is never usable in battle', () => {
    const u = { mp: 99 } as Unit;
    expect(canUseSkill({ tide: 0 } as Battle, u, SKILLS.teleport)).toBe(false);
  });

  it('works on the world map, in towns and their houses, but not in dungeons or at sea', () => {
    const st = lateGame();
    expect(teleportBlock(st, MAPS.world)).toBe('');
    for (const id of ['brindle', 'wyn', 'cinder', 'greyfen', 'lanternrest', 'brindle_siege']) expect(teleportBlock(st, MAPS[id]), id).toBe('');
    for (const id of ['greyfen_inn', 'lantern_inn']) expect(teleportBlock(st, MAPS[id]), id).toBe('');
    for (const id of ['cave1', 'tower1', 'barrow1', 'mine1', 'thornveil', 'moon1', 'lighthouse1']) expect(teleportBlock(st, MAPS[id]), id).not.toBe('');
    st.sailing = true;
    expect(teleportBlock(st, MAPS.world)).toBe('Land the ship first.');
  });

  it('every map is either a town, a town building, the world or blocked', () => {
    for (const m of Object.values(MAPS)) {
      if (m.kind === 'cave' || m.kind === 'tower' || m.kind === 'keep') expect(townOf(m), m.id).toBe('');
    }
  });

  it('offers only towns the party has been to, not the one it is in', () => {
    const offered = (s: GameState, map: MapDef) => mapStops(s, map).filter((t) => !t.here).map((t) => t.town.id);
    const st = newGame();
    expect(offered(st, MAPS.world)).toEqual(['brindle']);
    expect(offered(st, MAPS.brindle)).toEqual([]);
    markVisited(st, MAPS.wyn);
    expect(offered(st, MAPS.brindle)).toEqual(['wyn']);
    // an older save that never recorded visits still knows the towns from its story flags
    const old = lateGame();
    for (const f of ['met_odile', 'cinder_met', 'met_greyfen']) setFlag(old, f);
    expect(offered(old, MAPS.greyfen_inn)).toEqual(['brindle', 'wyn', 'cinder']);
  });

  it('lands each town at the world map entrance into it', () => {
    for (const t of TOWNS) {
      const a = arrival(t);
      const m = MAPS[a.to];
      expect(m.kind, t.id).toBe('town');
      expect(m.rows[a.y]?.[a.x], t.id).toBeDefined();
    }
    expect(arrival(TOWNS[0])).toEqual({ to: 'brindle', x: 15, y: 19, dir: 'up' });
  });

  it('Brindle during the siege goes to the besieged town like walking in does', () => {
    const st = lateGame();
    setFlag(st, 'ch5_start');
    expect(nightRedirect(st, arrival(TOWNS[0]).to)).toBe('brindle_siege');
  });
});
