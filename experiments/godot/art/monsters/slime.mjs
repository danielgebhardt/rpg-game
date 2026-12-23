// A jelly of stacked translucent-looking sheets with a leaf caught inside.
export default {
  id: 'slime', w: 190, h: 150, ground: 142,
  parts: (c) => [
    { name: 'body', z: 0, pivot: [95, 142], anim: 'squash', svg: `
      <path d="M12 138 C4 112 22 60 52 38 C72 22 82 10 96 10 C110 10 122 24 140 40 C170 64 186 112 178 138 C170 148 20 148 12 138Z" fill="${c.t(-0.42)}"/>
      <path d="M22 136 C16 110 34 66 60 46 C76 34 84 22 96 22 C108 22 116 34 132 48 C158 70 174 110 168 136 C156 144 34 144 22 136Z" fill="${c.t(-0.16)}"/>
      <path d="M34 134 C28 112 44 78 66 60 C80 50 86 40 96 40 C106 40 112 50 124 60 C146 78 162 112 156 134 C144 140 46 140 34 134Z" fill="${c.t(0.08)}"/>
      <path d="M52 70 C62 54 74 46 82 48 C80 58 66 66 58 84 C52 86 48 80 52 70Z" fill="${c.t(0.62)}"/>
      <path d="M46 92 C50 88 54 90 52 97 C50 103 44 101 46 92Z" fill="${c.t(0.62)}"/>` },
    { name: 'face', z: 0.05, pivot: [95, 104], anim: 'look', svg: `
      <g><ellipse cx="72" cy="98" rx="12" ry="15" fill="#fff8e8"/><ellipse cx="75" cy="100" rx="6.5" ry="9" fill="#231630"/><circle cx="77.5" cy="96" r="2.6" fill="#fff"/></g>
      <g><ellipse cx="118" cy="98" rx="12" ry="15" fill="#fff8e8"/><ellipse cx="115" cy="100" rx="6.5" ry="9" fill="#231630"/><circle cx="117.5" cy="96" r="2.6" fill="#fff"/></g>
      <path d="M82 119 C90 127 102 127 109 119 C106 133 86 133 82 119Z" fill="${c.t(-0.7)}"/>` },
    { name: 'sprig', z: 0.03, pivot: [98, 14], anim: 'sway', svg: `
      <g><path d="M97 18 C96 8 100 2 106 0 C108 8 104 14 99 18Z" fill="${c.mix('#6fae4a', c.tint, 0.25)}"/><path d="M98 17 L104 4" stroke="#2f4a22" stroke-width="1.2" fill="none"/></g>` },
  ],
};
