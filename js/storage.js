/* Player progress and settings, saved in the browser. */
(function (root) {
  "use strict";
  const KEY = "astrion.save.v1";
  const defaults = () => ({
    coins: 0, owned: ["pioneer"], selected: "pioneer", adProgress: {},
    upgrades: {},                    // per ship: { weapon, durability }
    unlockedLevel: 1, cleared: [], bestScore: 0, bestTime: 0, coinAdAt: 0,
    settings: {
      sound: true, music: 0.5, sfx: 0.7, quality: matchMedia("(pointer: coarse)").matches ? "medium" : "high", shake: true, fps: false,
      camera: 0, zoom: 1, mouse: true, swap: false,
      touchSize: 1, touchOpacity: 0.8, autoFire: false,
    },
  });
  let data = defaults();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved) data = Object.assign(data, saved, { settings: Object.assign(data.settings, saved.settings) });
  } catch (e) { /* storage blocked: play without saving */ }

  // Left and Right views were removed: move old saved view numbers to the new list (once).
  if (!data.settings.threeViews) {
    data.settings.camera = [0, 1, 0, 0, 2][data.settings.camera] || 0;
    data.settings.threeViews = true;
  }

  root.ASTRION_SAVE = {
    data,
    save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} },
    upgradesFor(id) { return data.upgrades[id] || (data.upgrades[id] = { weapon: 0, durability: 0 }); },
  };
})(window);
