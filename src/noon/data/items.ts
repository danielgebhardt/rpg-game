/** Things to carry. Gear comes with chapter 1. */
export interface Item {
  id: string;
  name: string;
  desc: string;
  target: 'ally' | 'deadAlly';
  hp?: number;
  mp?: number;
  cure?: boolean;
  revive?: number;
}
export const ITEMS: Record<string, Item> = {
  tonic: { id: 'tonic', name: 'Tonic', desc: 'Restores 80 HP to one ally.', target: 'ally', hp: 80 },
  coolwater: { id: 'coolwater', name: 'Cool Water', desc: 'Restores 25 MP to one ally.', target: 'ally', mp: 25 },
  bitterleaf: { id: 'bitterleaf', name: 'Bitterleaf', desc: 'Cures poison, sleep and slowness.', target: 'ally', cure: true },
  smelling: { id: 'smelling', name: 'Smelling Salts', desc: 'Brings a fallen ally back with half their HP.', target: 'deadAlly', revive: 0.5 },
};
