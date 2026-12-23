// Windows for the folded-card houses: shutters, a flower box, warm panes.
const box = `<path d="M8 84 L92 84 L87 99 L13 99Z" fill="#8a5636"/>`;
const blooms = [16, 27, 39, 50, 62, 74, 85].map((x, i) => `<circle cx="${x}" cy="${80 - (i % 2) * 4}" r="${6.5 - (i % 3)}" fill="${['#e06a6a', '#f2c45a', '#f3e6d8'][i % 3]}"/>`).join('');
export default [
  { id: 'win', w: 100, h: 104, ground: 100, parts: [
    { name: 'frame', z: 0, svg: `<path d="M22 6 H78 V84 H22Z" fill="#7a4c34"/><path d="M4 10 L21 6 V84 L4 82Z" fill="#5d8a78"/><path d="M96 10 L79 6 V84 L96 82Z" fill="#5d8a78"/>` },
    { name: 'panes', z: 0.01, glow: 0.9, svg: `<path d="M28 13 H47 V44 H28Z" fill="#ffd98a"/><path d="M53 13 H72 V44 H53Z" fill="#ffd27a"/><path d="M28 50 H47 V78 H28Z" fill="#ffcf74"/><path d="M53 50 H72 V78 H53Z" fill="#ffe09a"/>` },
    { name: 'box', z: 0.07, svg: `<g><path d="M14 84 C20 68 30 74 38 70 C48 66 56 74 66 70 C76 66 84 74 87 84Z" fill="#5f9a4e"/></g><g>${blooms}</g>${box}` } ] },
  { id: 'winTall', w: 100, h: 124, ground: 120, parts: [
    { name: 'frame', z: 0, svg: `<path d="M20 120 V40 C24 18 40 10 50 2 C60 10 76 18 80 40 V120Z" fill="#3a3450"/>` },
    { name: 'panes', z: 0.01, glow: 0.9, svg: `<path d="M27 112 V44 C30 28 40 20 47 14 V112Z" fill="#ffd27a"/><path d="M73 112 V44 C70 28 60 20 53 14 V112Z" fill="#f2b45a"/>` } ] },
];
