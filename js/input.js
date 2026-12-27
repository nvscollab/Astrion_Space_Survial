/* Keyboard, mouse and touch, merged into one input object for the simulation. */
(function (root) {
  "use strict";
  const settings = root.ASTRION_SAVE.data.settings;

  function create(handlers) {
    const keys = new Set();
    const touch = { left: false, right: false, thrust: false, fire: false };
    const mouse = { fire: false };
    let auto = false;
    const autoBtn = document.querySelector("[data-auto]");
    function setAuto(on) {
      auto = on;
      autoBtn.classList.toggle("on", on);
      autoBtn.setAttribute("aria-pressed", on);
      autoBtn.querySelector("span").textContent = on ? "AUTO ON" : "AUTO OFF";
    }
    autoBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); setAuto(!auto); });
    autoBtn.addEventListener("click", (e) => { if (e.detail === 0) setAuto(!auto); });
    autoBtn.addEventListener("contextmenu", (e) => e.preventDefault());

    function reset() {
      keys.clear();
      Object.assign(touch, { left: false, right: false, thrust: false, fire: false });
      setAuto(false);
      mouse.fire = false;
      document.querySelectorAll("#touch .on").forEach((b) => b.classList.remove("on"));
    }

    const GAME_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"];
    window.addEventListener("keydown", (e) => {
      if (handlers.playing()) {
        if (GAME_KEYS.includes(e.code)) e.preventDefault();
        keys.add(e.code);
        if (!e.repeat && (e.code === "ShiftLeft" || e.code === "ShiftRight")) handlers.hyperspace();
        if (!e.repeat && e.code === "KeyC") handlers.view();
      }
      if (!e.repeat && (e.code === "Escape" || e.code === "KeyP")) handlers.back();
      if (!e.repeat && e.code === "KeyF") handlers.fullscreen();
    });
    window.addEventListener("keyup", (e) => keys.delete(e.code));
    window.addEventListener("blur", reset);

    // Mouse: left button shoots. Pointer movement and other buttons are deliberately ignored.
    const scene = document.getElementById("scene");
    scene.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button === 0 && settings.mouse && handlers.playing()) mouse.fire = true;
    });
    window.addEventListener("pointerup", (e) => {
      if (e.pointerType === "mouse" && e.button === 0) mouse.fire = false;
    });
    scene.addEventListener("contextmenu", (e) => e.preventDefault());

    // Touch buttons (pointer events give real multi-touch)
    document.querySelectorAll("[data-hold]").forEach((btn) => {
      const key = btn.dataset.hold;
      const set = (on) => (e) => {
        e.preventDefault();
        btn.classList.toggle("on", on);
        if (key === "hyper") { if (on) handlers.hyperspace(); }
        else touch[key] = on;
      };
      btn.addEventListener("pointerdown", set(true));
      ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => btn.addEventListener(n, set(false)));
      btn.addEventListener("contextmenu", (e) => e.preventDefault());
    });
    /** Call once per frame. */
    function read() {
      const has = (...c) => c.some((k) => keys.has(k));
      const turn = (has("KeyD", "ArrowRight") || touch.right ? 1 : 0) - (has("KeyA", "ArrowLeft") || touch.left ? 1 : 0);
      const thrust = has("KeyW", "ArrowUp") || touch.thrust || auto;
      let fire = has("Space") || touch.fire || mouse.fire;
      if (settings.autoFire && document.body.classList.contains("touching")) fire = true;
      return { turn, thrust, fire };
    }
    return { read, reset };
  }
  root.ASTRION_INPUT = { create };
})(window);
