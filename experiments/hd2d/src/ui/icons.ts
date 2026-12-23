/** Small line icons for menus, and the status icons of battle, as inline SVG. */

const line = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

export const ICONS = {
  attack: line('<path d="M19.5 4.5 9 15M19.5 4.5l-4 .6L6.8 14M19.5 4.5l-.6 4L10 17M5 12.5l6.5 6.5M7.5 16.5 4 20"/>'),
  skill: line('<path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z"/><path d="M19 16v4M17 18h4"/>'),
  item: line('<path d="M9 3h6M10 3v5l-4.3 7.5A3.6 3.6 0 0 0 8.8 21h6.4a3.6 3.6 0 0 0 3.1-5.5L14 8V3"/><path d="M7.5 14.5h9"/>'),
  defend: line('<path d="M12 3l7.5 2.5v6c0 4.5-3.2 7.8-7.5 9.5-4.3-1.7-7.5-5-7.5-9.5v-6z"/><path d="M12 7v9.5"/>'),
  run: line('<path d="M4 7h7M3 12h6M4 17h7M13 6l6 6-6 6"/>'),
  heal: line('<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/><path d="M12 10v5M9.5 12.5h5"/>'),
  equip: line('<path d="M8 4l4 2 4-2 4.5 3.5-2.5 4-2-1V20H8v-9.5l-2 1-2.5-4z"/>'),
  shards: line('<path d="M12 2.5l5.5 7L12 21.5 6.5 9.5z"/><path d="M6.5 9.5h11M12 2.5l-2 7 2 12 2-12z"/>'),
  status: line('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4.3 3.8-6.5 7.5-6.5s6.7 2.2 7.5 6.5"/>'),
  quests: line('<path d="M6 4h10.5A2.5 2.5 0 0 1 19 6.5V20H8.5A2.5 2.5 0 0 1 6 17.5z"/><path d="M9.5 9H15M9.5 13H15"/>'),
  save: line('<path d="M20 4C12 4 7 9 5 20"/><path d="M20 4c.5 7-3 12-12.5 12M9 13l5-4"/>'),
  settings: line('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  map: line('<path d="M3.5 6.5 9 4l6 2.5L20.500 4v13.500L15 20l-6-2.500L3.500 20zM9 4v13.500M15 6.500V20"/>'),
  help: line('<circle cx="12" cy="12" r="8.500"/><path d="M9.600 9.600a2.400 2.400 0 1 1 3.600 2.100c-.8.5-1.200 1-1.200 1.900M12 16.600v.1"/>'),
  close: line('<path d="M6 6l12 12M18 6L6 18"/>'),
  back: line('<path d="M14.5 5l-7 7 7 7"/>'),
  menu: line('<path d="M5 7.5h14M5 12h14M5 16.5h14"/>'),
  weapon: line('<path d="M19.5 4.5 9 15M19.5 4.5l-4 .6L6.8 14M19.5 4.5l-.6 4L10 17M5 12.5l6.5 6.5M7.5 16.5 4 20"/>'),
  armor: line('<path d="M8 4l4 2 4-2 4.5 3.5-2.5 4-2-1V20H8v-9.5l-2 1-2.5-4z"/>'),
  accessory: line('<circle cx="12" cy="14.5" r="5.5"/><path d="M9.5 9.5 8 5l4-2 4 2-1.5 4.5"/>'),
  key: line('<circle cx="8" cy="15.5" r="4"/><path d="M11 12.5 19.5 4M16 7.5l2.5 2.5"/>'),
  auto: line('<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 3.5v4h-4"/>'),
  allout: line('<path d="M12 3c.5 4 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.5 1.3-3.8 2.5-5 .3 1.8 1 2.7 2 3 .8-2.5-.5-5.5 1-9z"/>'),
  repeat: line('<path d="M5 9h11.5a3 3 0 0 1 3 3M8 5.5 4.5 9 8 12.5M19 15H7.5a3 3 0 0 1-3-3M16 11.5l3.5 3.5-3.5 3.5"/>'),
} as const;
export type IconName = keyof typeof ICONS;

const badge = (bg: string, art: string) => `<svg viewBox="0 0 24 24"><rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="${bg}" stroke="#0c0a14" stroke-width="2.5"/><rect x="2.9" y="2.9" width="18.2" height="18.2" rx="4.8" fill="none" stroke="#fff" stroke-opacity=".35"/><g fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${art}</g></svg>`;

export const STATUS_ICONS: Record<string, string> = {
  charge: badge('#c8321e', '<path d="M12 6v7.5"/><path d="M12 17.5v.1" stroke-width="3"/>'),
  shell: badge('#3d8fb8', '<path d="M12 5.5 18 12l-6 6.5L6 12z"/><path d="M6 12h12"/>'),
  barrier: badge('#7a52c8', '<path d="M6 17.5a6.5 6.5 0 1 1 12 0"/><path d="M9.5 17.5a3 3 0 1 1 5 0"/>'),
  blades: badge('#a03a4a', '<path d="M7 7l10 10M17 7 7 17"/>'),
  mirror: badge('#4a86a8', '<path d="M12 5.5c3 0 4.5 2.8 4.5 6s-1.5 6.5-4.5 6.5-4.5-3.3-4.5-6.5 1.5-6 4.5-6z"/><path d="M10 11l3-3"/>'),
  rewind: badge('#6a5a9a', '<path d="M12 7 7 12l5 5M17 7l-5 5 5 5"/>'),
  echo: badge('#5a6aa8', '<path d="M7.5 9.5v5M11 7.5v9M14.5 9.5v5M17.5 11v2"/>'),
  eyes: badge('#8a2c50', '<path d="M4.5 12c2-3.6 4.6-5.2 7.5-5.2s5.5 1.6 7.500 5.200c-2 3.600-4.600 5.200-7.500 5.200s-5.500-1.600-7.500-5.200z"/><circle cx="12" cy="12" r="1.600"/>'),
  swallow: badge('#4a1c60', '<path d="M5 7.500c4 2.500 10 2.500 14 0M5 16.500c4-2.500 10-2.500 14 0M8 8.800l1 2.400 1.300-2M13.700 9.200l1.300 2 1-2.400M9.500 14.800l1-2 1.200 1.800M12.800 14.600l1.200-1.800 1 2"/>'),
  inside: badge('#4a1c60', '<circle cx="12" cy="9" r="2.500"/><path d="M7.500 17.500c.5-3 2-4.500 4.500-4.500s4 1.500 4.500 4.500"/>'),
  bound: badge('#5c5a68', '<rect x="5.5" y="9.5" width="7" height="5" rx="2.5"/><rect x="11.5" y="9.5" width="7" height="5" rx="2.5"/>'),
  marked: badge('#b83a2a', '<circle cx="12" cy="12" r="4.5"/><path d="M12 5.5v3M12 15.5v3M5.5 12h3M15.5 12h3"/>'),
  doom: badge('#3a2348', '<path d="M7 11.5a5 5 0 0 1 10 0c0 2-1 3-2 3.5v2.5H9V15c-1-.5-2-1.5-2-3.5z"/><path d="M10 11.5v.1M14 11.5v.1" stroke-width="2.8"/>'),
  poison: badge('#7a3aa0', '<path d="M12 5.5c2.5 3.5 4.3 5.5 4.3 8a4.3 4.3 0 0 1-8.6 0c0-2.5 1.8-4.5 4.3-8z"/>'),
  sleep: badge('#4a5cb0', '<path d="M7.5 7.5h8l-8 9h8.5"/>'),
  atkUp: badge('#c86a20', '<path d="M12 18V7M7 11.5l5-5 5 5"/>'),
  frostUp: badge('#3aa0c8', '<path d="M12 6v12M6.8 9l10.4 6M17.2 9 6.8 15"/>'),
  defUp: badge('#3a78a8', '<path d="M12 6l5 1.7v4c0 3-2.2 5.2-5 6.3-2.8-1.1-5-3.3-5-6.3v-4z"/>'),
};
