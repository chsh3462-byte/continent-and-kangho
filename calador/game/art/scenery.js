// Shared by field scenes, hunter previews and the battle renderer.
(function (global) {
  'use strict';
  const folder = new URL('./zones/', document.currentScript.src);
  const cache = new Map();
  const ids = new Set(global.CaladorWorldData.ZoneEncounterDB.map(zone => zone.id));
  function url(id) {
    return ids.has(id) ? new URL(id + '.webp', folder).href : '';
  }
  function load(id) {
    if (!ids.has(id)) return Promise.resolve(null);
    if (cache.has(id)) return cache.get(id);
    const request = new Promise(resolve => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => { cache.delete(id); resolve(null); };
      image.src = url(id);
    });
    cache.set(id, request);
    return request;
  }
  global.CaladorScenery = Object.freeze({url, load});
})(globalThis);
