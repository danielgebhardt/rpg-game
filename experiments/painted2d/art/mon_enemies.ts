// writes the enemy list for mon_variants.py: npx tsx mon_enemies.ts > /tmp/enemies.json
import { ENEMIES } from '../../../src/data/enemies';
const out = Object.entries(ENEMIES).map(([id,e]:any)=>({id,art:e.art??id,tint:e.tint??0xffffff,boss:!!e.boss,name:e.name}));
console.log(JSON.stringify(out));
