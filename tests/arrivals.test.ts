import { describe, expect, it } from 'vitest';
import { MAPS, arrivalScript, type MapDef } from '../src/data/maps';
import { SCRIPTS } from '../src/game/scripts';
import { cellAt } from '../src/world/legend';

const none = new Set<string>();
type P = { x: number; y: number };

/** every tile a map is entered on through a warp */
const arrivals: Record<string, P[]> = {};
for (const m of Object.values(MAPS)) for (const w of m.warps) (arrivals[w.to] ??= []).push({ x: w.tx, y: w.ty });

function flood(m: MapDef, from: P, block: Set<string>): Set<string> {
  const seen = new Set([`${from.x},${from.y}`]);
  const q = [from];
  while (q.length) {
    const p = q.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = p.x + dx, y = p.y + dy, k = `${x},${y}`;
      if (y < 0 || y >= m.rows.length || x < 0 || x >= m.rows[0].length || seen.has(k) || block.has(k)) continue;
      if (cellAt(m, x, y, none).solid) continue;
      seen.add(k);
      q.push({ x, y });
    }
  }
  return seen;
}

describe('arrival scenes', () => {
  it('play on entering Gullsnest Cove, once', () => {
    expect(arrivalScript(MAPS.cove1, [])).toBe('coveEnter');
    expect(arrivalScript(MAPS.cove1, ['cove_entered'])).toBeNull();
    expect(MAPS.cove1.triggers.some((t) => t.script === 'coveEnter')).toBe(false);
  });

  it('every arrival scene is a real script', () => {
    for (const m of Object.values(MAPS)) for (const a of m.arrive ?? []) expect(SCRIPTS[a.script], `${m.id} ${a.script}`).toBeTypeOf('function');
  });

  it('no story trigger beside an entrance can be walked around (unless it is also an NPC you can talk to)', () => {
    let leaks: string[] = [];
    for (const m of Object.values(MAPS)) {
      const groups = new Map<string, Set<string>>();
      for (const t of m.triggers) {
        if (!groups.has(t.script)) groups.set(t.script, new Set());
        groups.get(t.script)!.add(`${t.x},${t.y}`);
      }
      for (const [script, tiles] of groups) {
        if (m.npcs.some((n) => n.talk === script)) continue; // a boss or squad standing in plain view
        for (const a of arrivals[m.id] ?? []) {
          const near = [...tiles].some((k) => {
            const [x, y] = k.split(',').map(Number);
            return Math.abs(x - a.x) + Math.abs(y - a.y) <= 3;
          });
          if (!near) continue;
          const all = flood(m, a, new Set());
          const touched = [...tiles].filter((k) => all.has(k)).length;
          if (touched === 0) continue;
          const sealed = all.size - flood(m, a, tiles).size - touched;
          if (sealed <= 0) leaks.push(`${m.id} ${script} (entering at ${a.x},${a.y})`);
        }
      }
    }
    // nobody has to walk in over the siege's east lane trigger: it stops the party from walking out
    leaks = leaks.filter((l) => !l.startsWith('brindle_siege siegeEast'));
    // the inn's dawn trigger only matters for old saves that woke there; it spans the doorway
    expect(leaks.filter((l) => !l.startsWith('greyfen_inn '))).toEqual([]);
  });
});
