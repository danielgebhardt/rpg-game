import type Phaser from 'phaser';

/** Safe-area insets (notches, rounded corners) in logical game pixels. */
export function safeInsets(scene: Phaser.Scene) {
  const probe = document.getElementById('safe-probe');
  const k = (scene.registry.get('pxPerCss') as number) || 1;
  if (!probe) return { top: 0, right: 0, bottom: 0, left: 0 };
  const s = getComputedStyle(probe);
  const v = (x: string) => Math.ceil((parseFloat(x) || 0) * k);
  return { top: v(s.paddingTop), right: v(s.paddingRight), bottom: v(s.paddingBottom), left: v(s.paddingLeft) };
}
