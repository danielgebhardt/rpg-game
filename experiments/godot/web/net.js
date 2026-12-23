/* File loading for the Godot side: pictures are decoded by the browser (off the main thread) and handed over as raw pixels. */
(() => {
  let send = () => {};
  const base = new URL('.', document.currentScript.src).href;
  let probe;
  globalThis.DSNet = {
    setHandler(f) { send = f; },
    async image(id, url) {
      try {
        const r = await fetch(base + url);
        if (!r.ok) throw new Error(r.status);
        const bm = await createImageBitmap(await r.blob());
        const c = new OffscreenCanvas(bm.width, bm.height), g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(bm, 0, 0);
        const d = g.getImageData(0, 0, bm.width, bm.height), a = d.data;
        // premultiplied, so that shrinking the picture doesn't bleed dark edges into it
        for (let i = 0; i < a.length; i += 4) { const k = a[i + 3]; if (k === 0) a[i] = a[i + 1] = a[i + 2] = 0; else if (k < 255) { a[i] = (a[i] * k) / 255; a[i + 1] = (a[i + 1] * k) / 255; a[i + 2] = (a[i + 2] * k) / 255; } }
        send(id, bm.width, bm.height, a.buffer);
        bm.close();
      } catch (e) { console.warn('picture', url, String(e)); send(id, null); }
    },
    async text(id, url) {
      try { const r = await fetch(base + url); if (!r.ok) throw new Error(r.status); send(id, await r.text()); } catch (e) { console.warn('file', url, String(e)); send(id, null); }
    },
    /** Notch and gesture-bar margins in CSS px: "top,right,bottom,left,width of the page" */
    insets() {
      if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.append(probe); }
      const s = getComputedStyle(probe);
      return [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(parseFloat).concat(innerWidth).join(',');
    },
  };
})();
