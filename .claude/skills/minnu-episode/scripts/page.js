// Runs inside a page of the app's address: draws moments of an episode side by side, and saves finished videos.
window.kit ??= {};
kit.start = async () => {
  if (kit.stage) return; const S = await import('/src/engine/stage.ts'); kit.X = await import('/src/engine/exporter.ts'); kit.stage = new S.Stage();
  for (const s of ['malayalam', 'latin']) { const r = await fetch(`/node_modules/@fontsource/baloo-chettan-2/files/baloo-chettan-2-${s}-700-normal.woff2`); if (r.ok) { const face = new FontFace('Baloo Chettan 2', await r.arrayBuffer(), { weight: '700', unicodeRange: s === 'latin' ? 'U+0000-00FF,U+2000-206F' : 'U+0D00-0D7F,U+200C-200D,U+25CC' }); await face.load(); document.fonts.add(face); } }
};
/** The episode as make.mjs last wrote it. */
window.load = async ep => JSON.parse(await (await fetch(`/thumbs/${ep}-proj.txt?${Date.now()}`)).text());
/** list: seconds. Saves <n>.jpg through pictures.mjs, at most 1800 dots wide. Mouths stay shut here: there is no sound. */
window.snap = async (n, p, list, w = 300, cols = 6) => {
  await kit.start(); await kit.X.picturesReady(p); const h = Math.round((w * p.height) / p.width), one = document.createElement('canvas'), big = document.createElement('canvas'); one.width = w; one.height = h; big.width = cols * w; big.height = Math.ceil(list.length / cols) * h; const o = one.getContext('2d'), c = big.getContext('2d');
  kit.stage.draw(o, p, list[0]); await new Promise(r => setTimeout(r, 60));
  list.forEach((t, i) => { kit.stage.draw(o, p, t); const x = (i % cols) * w, y = Math.floor(i / cols) * h; c.drawImage(one, x, y); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x, y, 44, 15); c.fillStyle = '#fff'; c.font = '11px sans-serif'; c.fillText(t.toFixed(2), x + 4, y + 11); });
  const k = document.createElement('canvas'), f = Math.min(1, 1800 / big.width); k.width = big.width * f; k.height = big.height * f; const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(big, 0, 0, k.width, k.height);
  if (kit.own) return k.toDataURL('image/jpeg', 0.88); // chrome.mjs takes it itself
  return (await fetch('http://127.0.0.1:5199/?n=' + n, { method: 'POST', body: k.toDataURL('image/jpeg', 0.88) })).text();
};
/** Saves projects as Full HD videos, one after the other. Do not wait for it: read window.prog and window.made. */
window.saveAll = async ids => {
  const S = await import('/src/engine/stage.ts'), X = await import('/src/engine/exporter.ts'), stage = new S.Stage(); window.made = {}; window.prog = 'begins';
  for (const id of ids) { const at = Date.now(); try { const p = await (await fetch('/api/projects/' + id)).json(); made[id] = await X.exportVideo(stage, p, 1080, (n, of) => { if (n % 20 === 0) window.prog = `${id} ${n}/${of} ${Math.round((Date.now() - at) / 1000)}s`; }, new AbortController().signal); } catch (e) { made[id] = 'failed ' + e; break; } }
  window.prog = 'all done';
};
/** Saves only the pictures from second a to second b of a project, without sound, so that two pages can share one film; parts.mjs puts them together. */
window.saveShare = async (id, a, b) => {
  const S = await import('/src/engine/stage.ts'), X = await import('/src/engine/exporter.ts'), A = await import('/src/engine/audio.ts'), stage = new S.Stage(), at = Date.now(); window.made = {}; window.prog = 'begins';
  try {
    const p = await (await fetch('/api/projects/' + id)).json(); await A.loadAll(p); const loud = A.loudness(p); await X.picturesReady(p);
    const part = { ...p, name: `${id} part ${a} to ${b}`, scenes: [{ ...p.scenes[0], duration: b - a }], cues: [], audio: [] }, from = Math.round(a * p.fps);
    const shifted = { renderer: stage.renderer, draw: (c, _, t) => stage.draw(c, p, (from + Math.round(t * p.fps)) / p.fps, loud) };
    made[id] = await X.exportVideo(shifted, part, 1080, (n, of) => { if (n % 20 === 0) window.prog = `${id} ${n}/${of} ${Math.round((Date.now() - at) / 1000)}s`; }, new AbortController().signal); window.prog = 'all done';
  } catch (e) { made[id] = 'failed ' + e; }
};
'ready';
