/* Jackson Diebold | early-2000s DVD menu */

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);


/* ==== Night Drive (canvas background) ====
   A small 3D road scene: every light is a point with x, y and depth (z).
   Moving fast stretches each point into a streak. */
const drive = (() => {
  const canvas = $("driveCanvas");
  const ctx = canvas.getContext("2d");
  const glow = document.createElement("canvas");
  const glowCtx = glow.getContext("2d");
  const FAR = 130, NEAR = 0.7, EYE = 1.25;
  const CYAN = [120, 205, 255], ICE = [225, 244, 255], VIOLET = [150, 115, 255], AMBER = [255, 178, 78], RED = [255, 48, 66], PINK = [255, 120, 205];

  let quality = 1, slow = 0;                       // slower computers get a lighter background
  let W = 0, H = 0, focal = 0, sky = null;
  let vx = 0.68, vy = 0.4;                        // vanishing point, eased toward the target
  let speed = 26, warp = 0, warpTarget = 0, level = 0, dark = 0, last = 0;
  let mood = { speed: 26, dark: 0 };
  let clock = 0, travel = 0, bend = 0;             // the road curves gently left and right
  const curve = (z) => bend * (z / 40) ** 2;

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const lights = [];
  const add = (x, y, z, color, size, extra) => lights.push(Object.assign({ x, y, z, color, size, pace: 1, len: 1, loop: FAR }, extra));

  for (let i = 0; i < 10; i++) {                  // street lamps
    add(-7.5, 7.2, i * 13, CYAN, 0.1, { len: 3.4 });
    add(7.5, 7.2, i * 13 + 6, AMBER, 0.1, { len: 3.4 });
  }
  for (let i = 0; i < 26; i++) {                  // guard rail reflectors
    add(-6.2, 0.75, i * 5, VIOLET, 0.03, { len: 1.4 });
    add(6.2, 0.75, i * 5, CYAN, 0.03, { len: 1.4 });
  }
  for (let i = 0; i < 13; i++) {                  // lane paint
    add(-1.9, 0, i * 10, ICE, 0.03, { len: 0.3, dash: 3.6, faint: 0.4 });
    add(1.9, 0, i * 10 + 5, ICE, 0.03, { len: 0.3, dash: 3.6, faint: 0.4 });
  }
  for (let i = 0; i < 130; i++) {                 // city neon
    const side = Math.random() < 0.5 ? -1 : 1;
    add(side * rand(9, 34), rand(1, 17), rand(1, FAR), pick([CYAN, CYAN, VIOLET, VIOLET, ICE, AMBER, PINK]), rand(0.015, 0.05), { faint: 0.8, len: 2.2 });
  }
  for (let i = 0; i < 9; i++) {                   // oncoming headlights
    const x = rand(-5.4, -3.2), z = rand(4, FAR);
    add(x, 0.62, z, ICE, 0.07, { pace: 2.3, len: 3 });
    add(x - 1.2, 0.62, z, ICE, 0.07, { pace: 2.3, len: 3 });
  }
  for (let i = 0; i < 6; i++) {                   // tail lights being overtaken
    const x = pick([3.1, 4.4, 0.2]), z = rand(8, FAR);
    add(x, 0.72, z, RED, 0.07, { pace: 0.42, len: 4 });
    add(x + 1.2, 0.72, z, RED, 0.07, { pace: 0.42, len: 4 });
  }
  /* Long-exposure trails: ribbons of light that never leave the road */
  const trails = [];
  [[-5.6, 0.62, ICE], [-4.9, 0.6, CYAN], [-4.3, 0.66, ICE], [-3.5, 0.62, AMBER], [-2.9, 0.55, CYAN],
   [2.7, 0.7, RED], [3.4, 0.76, RED], [4.1, 0.7, PINK], [4.9, 0.78, RED], [5.6, 0.72, AMBER], [-7.4, 4.6, VIOLET], [7.5, 5.2, CYAN], [8.6, 3.2, VIOLET]]
    .forEach(([x, y, color], i) => trails.push({ x, y, color, phase: i * 1.7, size: 0.018 + (i % 3) * 0.012 }));
  const stars = [];                               // lightspeed lines, only seen during a warp
  for (let i = 0; i < 170; i++) {
    const a = rand(0, Math.PI * 2), r = rand(1.2, 13);
    stars.push({ x: Math.cos(a) * r, y: EYE + Math.sin(a) * r, z: rand(1, FAR), color: pick([ICE, ICE, CYAN, VIOLET, PINK]), size: rand(0.02, 0.06), pace: 1, len: 1 });
  }
  const signs = [["声優", "VOICE ACTOR"], ["音声設定", "AUDIO SETUP"], ["特典映像", "BONUS DISC"], ["東京", "TOKYO"]];
  const sign = { z: 95, index: 0 };

  /* Sky, skyline and road are painted once per resize */
  function paintSky() {
    sky = document.createElement("canvas");
    sky.width = W * 2; sky.height = H * 2;        // twice the size, so the vanishing point can move
    const c = sky.getContext("2d"), cx = W, cy = H;
    let g = c.createLinearGradient(0, cy - H * 0.75, 0, cy);
    g.addColorStop(0, "#07061c"); g.addColorStop(0.45, "#1a1650"); g.addColorStop(0.8, "#3b3a9a"); g.addColorStop(1, "#4fb2ea");
    c.fillStyle = g; c.fillRect(0, 0, W * 2, cy);
    g = c.createRadialGradient(cx, cy, 0, cx, cy, H * 0.6);
    g.addColorStop(0, "rgba(215,242,255,.95)"); g.addColorStop(0.16, "rgba(110,190,250,.55)"); g.addColorStop(1, "rgba(80,60,200,0)");
    c.fillStyle = g; c.fillRect(0, 0, W * 2, cy);
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let row = 0; row < 3; row++) {
      let x = 0;
      while (x < W * 2) {
        const w = H * (0.02 + rnd() * 0.05), away = Math.min(1, Math.abs(x - cx) / (W * 0.6));
        const h = H * (0.03 + rnd() * 0.09 + away * (0.1 + rnd() * 0.22)) * (1 - row * 0.26);
        c.fillStyle = ["#2b2f86", "#1c1c5c", "#100e36"][row];
        c.fillRect(x, cy - h, w + 1, h);
        for (let i = 0; i < 14; i++) if (rnd() > 0.45) {
          c.fillStyle = ["rgba(169,220,255,.75)", "rgba(255,196,110,.75)", "rgba(170,140,255,.75)"][Math.floor(rnd() * 3)];
          c.fillRect(x + rnd() * w * 0.85, cy - rnd() * h * 0.94, Math.max(1, H * 0.0022), Math.max(1, H * 0.003));
        }
        x += w;
      }
    }
    const tx = cx - H * 0.36, th = H * 0.3;       // lattice tower on the skyline
    c.strokeStyle = "#ff6a4d"; c.lineWidth = Math.max(1, H * 0.0024);
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = i / 9, b = (i + 1) / 9, wa = H * 0.042 * (1 - a) ** 1.7 + 1, wb = H * 0.042 * (1 - b) ** 1.7 + 1;
      c.moveTo(tx - wa, cy - th * a); c.lineTo(tx - wb, cy - th * b); c.lineTo(tx + wa, cy - th * a);
      c.moveTo(tx + wa, cy - th * a); c.lineTo(tx + wb, cy - th * b); c.lineTo(tx - wa, cy - th * a);
    }
    c.stroke();
    g = c.createLinearGradient(0, cy, 0, cy + H * 0.8);
    g.addColorStop(0, "#3f6fc4"); g.addColorStop(0.06, "#232a72"); g.addColorStop(0.35, "#100e36"); g.addColorStop(1, "#070618");
    c.fillStyle = g; c.fillRect(0, cy, W * 2, H);
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5, 1920 / window.innerWidth) * quality;
    W = canvas.width = Math.round(window.innerWidth * ratio);
    H = canvas.height = Math.round(window.innerHeight * ratio);
    glow.width = Math.ceil(W / 6); glow.height = Math.ceil(H / 6);
    focal = Math.max(H, W * 0.6) * 0.82;
    paintSky();
    if (reducedMotion) draw(0);
  }

  /* One tapered streak, plus its reflection on the wet road */
  function streak(light, stretch, alpha) {
    const z1 = Math.max(NEAR, light.z), z2 = light.z + (light.dash || 0.25) + stretch * light.len;
    if (z2 <= NEAR) return;
    const px = vx * W, py = vy * H, fade = Math.min(1, (FAR - light.z) / 45) * alpha;
    if (fade <= 0.01) return;
    const x1 = px + (light.x + curve(z1)) / z1 * focal, x2 = px + (light.x + curve(z2)) / z2 * focal;
    const w1 = Math.min(light.size / z1 * focal, H * 0.007), w2 = Math.max(0.3, Math.min(w1, light.size / z2 * focal) * 0.5);
    const [r, g, b] = light.color;
    const shape = (y, a) => {
      const y1 = py - (y - EYE) / z1 * focal, y2 = py - (y - EYE) / z2 * focal;
      if ((x1 < -W * 0.3 && x2 < 0) || (x1 > W * 1.3 && x2 > W)) return;
      const dx = x1 - x2, dy = y1 - y2, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
      ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
      ctx.beginPath();
      ctx.moveTo(x1 + nx * w1, y1 + ny * w1); ctx.lineTo(x2 + nx * w2, y2 + ny * w2);
      ctx.lineTo(x2 - nx * w2, y2 - ny * w2); ctx.lineTo(x1 - nx * w1, y1 - ny * w1);
      ctx.quadraticCurveTo(x1 + dx / d * w1 * 5, y1 + dy / d * w1 * 5, x1 + nx * w1, y1 + ny * w1);
      ctx.fill();
      if (a > 0.5) {
        ctx.fillStyle = `rgba(255,255,255,${a * 0.8})`;
        ctx.beginPath();
        ctx.moveTo(x1 + nx * w1 * 0.4, y1 + ny * w1 * 0.4); ctx.lineTo(x2, y2); ctx.lineTo(x1 - nx * w1 * 0.4, y1 - ny * w1 * 0.4);
        ctx.fill();
      }
    };
    shape(light.y, fade);
    if (light.y > 0 && light.y < 9 && !light.noMirror) shape(-light.y, fade * 0.2);
  }

  function drawTrails() {
    const px = vx * W, py = vy * H, steps = 22;
    for (const t of trails) {
      const [r, g, b] = t.color;
      for (const mirror of [1, -1]) {
        if (mirror < 0 && t.y > 2) continue;
        let was = null;
        for (let i = 0; i <= steps; i++) {
          const z = NEAR + (FAR - NEAR) * (1 - i / steps) ** 2.6;
          const sx = px + (t.x + curve(z)) / z * focal, sy = py - (t.y * mirror - EYE) / z * focal;
          const w = Math.max(0.35, Math.min(t.size / z * focal, H * 0.0045));
          if (was && was.x > -W && was.x < W * 2) {
            const pulse = 0.5 + 0.5 * Math.sin((travel + z) * 0.13 + t.phase) * Math.sin((travel + z) * 0.047 + t.phase * 2);
            const a = (0.12 + 0.75 * pulse * pulse) * Math.min(1, 26 / z + 0.25) * (mirror < 0 ? 0.22 : 1) * (1 - dark * 0.7);
            ctx.fillStyle = `rgba(${r},${g},${b},${a.toFixed(3)})`;
            const dx = sx - was.x, dy = sy - was.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
            ctx.beginPath();
            ctx.moveTo(was.x + nx * was.w, was.y + ny * was.w); ctx.lineTo(sx + nx * w, sy + ny * w);
            ctx.lineTo(sx - nx * w, sy - ny * w); ctx.lineTo(was.x - nx * was.w, was.y - ny * was.w);
            ctx.fill();
          }
          was = { x: sx, y: sy, w };
        }
      }
    }
  }

  function drawSign() {
    const s = focal / sign.z, w = 5.4 * s, h = 2.1 * s, x = vx * W - 8.6 * s, y = vy * H - (8.4 - EYE) * s;
    const a = Math.min(1, (95 - sign.z) / 25);
    if (a <= 0 || w > W * 2) return;
    const [jp, en] = signs[sign.index];
    ctx.globalAlpha = a;
    ctx.fillStyle = "#1b1d4e"; ctx.fillRect(vx * W - 10 * s, y + h * 0.42, 17.5 * s, 0.22 * s);
    ctx.fillStyle = "#0b7a55"; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#eafff6"; ctx.lineWidth = Math.max(0.6, 0.06 * s); ctx.strokeRect(x + 0.12 * s, y + 0.12 * s, w - 0.24 * s, h - 0.24 * s);
    if (w > 26) {
      ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = `${0.78 * s}px "Dela Gothic One"`; ctx.fillText(jp, x + w / 2, y + h * 0.4);
      ctx.font = `600 ${0.42 * s}px Saira, sans-serif`; ctx.fillText(en, x + w / 2, y + h * 0.75);
    }
    ctx.globalAlpha = 1;
  }

  function draw(dt) {
    const style = getComputedStyle(document.documentElement);
    const ease = reducedMotion ? 1 : Math.min(1, dt * 5);
    vx += (parseFloat(style.getPropertyValue("--vanish-x")) / 100 - vx) * ease;
    vy += (parseFloat(style.getPropertyValue("--vanish-y")) / 100 - vy) * ease;
    warp += (warpTarget - warp) * Math.min(1, dt * (warpTarget > warp ? 9 : 4));
    speed += (mood.speed + level * 46 - speed) * Math.min(1, dt * 4);
    dark += (mood.dark - dark) * Math.min(1, dt * 3);
    const v = speed + warp * 210, move = v * dt, stretch = v * 0.13 + warp * 20;
    clock += dt; travel += move; bend = Math.sin(clock * 0.23) * 0.7 * (1 - warp);

    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(sky, vx * W - W, vy * H - H);
    if (dark > 0.01) { ctx.fillStyle = `rgba(12,6,40,${dark})`; ctx.fillRect(0, 0, W, H); }

    sign.z -= move;
    if (sign.z < 1.2) { sign.z = 95 + 150; sign.index = (sign.index + 1) % signs.length; }
    if (sign.z < 95 && mood.sign) drawSign();     // signs stay off the menu, where Jackson is

    ctx.globalCompositeOperation = "lighter";
    drawTrails();
    for (const light of lights) {
      light.z -= move * light.pace;
      if (light.z + stretch * light.len < NEAR) light.z += light.loop + stretch * light.len;
      streak(light, stretch, (light.faint || 1) * (1 - dark * 0.45));
    }
    for (const star of stars) {
      star.z -= move;
      if (star.z + stretch < NEAR) star.z += FAR + stretch;
      if (warp > 0.03) { star.noMirror = true; streak(star, stretch, warp); }
    }
    glowCtx.clearRect(0, 0, glow.width, glow.height);   // cheap bloom: shrink, then add back enlarged
    glowCtx.drawImage(canvas, 0, 0, glow.width, glow.height);
    ctx.globalAlpha = 0.34; ctx.drawImage(glow, 0, 0, W, H); ctx.globalAlpha = 1;
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (!document.hidden && !document.body.classList.contains("is-loading")) {
      draw(dt);
      slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 45 && quality > 0.45) { quality *= 0.75; slow = 0; resize(); }
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resize);
  resize();
  if (document.fonts) document.fonts.load('20px "Dela Gothic One"', "声優").catch(() => {});
  if (!reducedMotion) requestAnimationFrame(frame);

  return {
    warp(ms) { if (reducedMotion) return; warpTarget = 1; setTimeout(() => { warpTarget = 0; }, ms); },
    mood(next) { mood = next; if (reducedMotion) { dark = next.dark; draw(0); } },
    level(value) { level = value; },
  };
})();


/* ==== Music (prompt + toggle) ==== */
const music = (() => {
  const MUSIC_KEY = "jacksonNightDrive"; // "on" | "off"
  const audio = $("musicAudio"), toggle = $("musicToggle"), prompt = $("musicSection");
  const label = toggle.querySelector(".music-toggle-label");
  const VOLUME = 0.32;
  let wanted = false, held = false, fade = null, onClose = null;

  const storage = {
    get() { try { return window.localStorage.getItem(MUSIC_KEY); } catch (error) { return null; } },
    set(value) { try { window.localStorage.setItem(MUSIC_KEY, value); } catch (error) { /* storage blocked */ } },
  };

  function show() {
    toggle.classList.toggle("is-playing", wanted && !held);
    toggle.setAttribute("aria-pressed", String(wanted));
    label.textContent = wanted ? "Music: On" : "Music: Off";
  }
  function fadeTo(target, done) {
    clearInterval(fade);
    fade = setInterval(() => {
      const next = audio.volume + Math.sign(target - audio.volume) * 0.02;
      if (Math.abs(target - audio.volume) <= 0.021) { audio.volume = target; clearInterval(fade); if (done) done(); }
      else audio.volume = Math.max(0, Math.min(1, next));
    }, 25);
  }
  function sync() {
    if (wanted && !held && !document.hidden) {
      if (audio.paused) audio.volume = 0;
      const attempt = audio.play();
      if (attempt) attempt.catch(() => { wanted = false; show(); });
      fadeTo(VOLUME);
    } else if (!audio.paused) {
      fadeTo(0, () => audio.pause());
    }
    show();
  }
  function choose(value) { wanted = value === "on"; storage.set(value); sync(); }

  function closePrompt(value) {
    prompt.hidden = true;
    document.body.classList.remove("is-prompting");
    choose(value);
    if (onClose) onClose();
  }

  toggle.addEventListener("click", () => choose(wanted ? "off" : "on"));
  prompt.querySelectorAll("[data-music]").forEach((button) => button.addEventListener("click", () => closePrompt(button.dataset.music)));
  prompt.addEventListener("keydown", (event) => {
    const buttons = [...prompt.querySelectorAll("button")];
    const at = buttons.indexOf(document.activeElement);
    if (event.key === "Escape") closePrompt("off");
    if (["Tab", "ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(event.key)) { event.preventDefault(); buttons[(at + 1) % buttons.length].focus(); }
  });
  document.addEventListener("visibilitychange", sync);
  audio.addEventListener("error", () => { toggle.hidden = true; });
  show();

  return {
    hold(value) { held = value; sync(); },          // quiet while a voice sample plays
    stop() { wanted = false; sync(); },
    begin(replay, done) {                           // first visit asks, later visits remember
      const saved = storage.get();
      if (saved && !replay) { wanted = saved === "on"; sync(); done(); return; }
      onClose = done;
      document.body.classList.add("is-prompting");
      prompt.hidden = false;
      prompt.querySelector("button").focus({ preventScroll: true });
    },
  };
})();


/* ==== Screens (menu <-> info, with the warp between them) ==== */
const screens = (() => {
  const moods = {
    menu: { speed: 26, dark: 0 }, feature: { speed: 14, dark: 0.3, sign: true }, audio: { speed: 10, dark: 0.35, sign: true },
    scenes: { speed: 20, dark: 0.3, sign: true }, bonus: { speed: 7, dark: 0.62, sign: true }, crew: { speed: 32, dark: 0.35, sign: true }, contact: { speed: 16, dark: 0.35, sign: true },
  };
  const root = document.documentElement;
  const flash = $("warpFlash");
  const links = [...document.querySelectorAll(".menu-link")];
  const steps = ["is-passing", "is-arriving", "is-receding", "is-returning"];
  let current = "menu", busy = false, queued = null;

  const section = (name) => $(name + "Section");
  const nameOf = (hash) => { const name = (hash || "").replace("#", "").replace("Section", ""); return moods[name] ? name : "menu"; };

  function aim(name) {
    const small = window.innerWidth <= 820;
    if (small) { root.style.removeProperty("--vanish-x"); root.style.removeProperty("--vanish-y"); return; }
    root.style.setProperty("--vanish-x", name === "menu" ? "68%" : "50%");
  }

  function go(name, keepHistory) {
    if (name === current && !busy) return;
    if (busy) { queued = name; return; }
    const from = section(current), to = section(name), back = name === "menu", was = current;
    const outTime = reducedMotion ? 0 : back ? 430 : 480, inTime = reducedMotion ? 0 : 1700;
    busy = true;
    document.querySelectorAll("#audioSection audio").forEach((audio) => audio.pause());
    drive.warp(back ? 380 : 620);
    from.classList.remove(...steps);
    from.classList.add(back ? "is-receding" : "is-passing");
    if (!reducedMotion) { flash.classList.remove("is-on"); void flash.offsetWidth; flash.classList.add("is-on"); }

    setTimeout(() => {
      from.hidden = true;
      from.classList.remove(...steps);
      current = name;
      document.body.dataset.view = name;
      aim(name);
      drive.mood(moods[name]);
      to.hidden = false;
      to.scrollTop = 0;
      to.classList.add(back ? "is-returning" : "is-arriving");
      setTimeout(() => to.classList.remove("is-arriving", "is-returning"), inTime);
      mark();
      if (!keepHistory) history.pushState(null, "", back ? "#menuSection" : `#${name}Section`);
      const target = back ? links.find((link) => nameOf(link.hash) === was) || links[0] : to.querySelector(".view-back");
      if (back) select(links.indexOf(target));
      target.focus({ preventScroll: true });
      document.dispatchEvent(new CustomEvent("screenchange", { detail: name }));
      busy = false;
      if (queued !== null) { const next = queued; queued = null; go(next); }
    }, outTime);
  }

  function mark() {
    document.querySelectorAll(".deck-nav a").forEach((link) => {
      if (nameOf(link.hash) === current) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
    });
  }

  /* The highlighted option, like a remote control */
  function select(index) { links.forEach((link, i) => link.classList.toggle("is-current", i === index)); }
  links.forEach((link, i) => {
    link.addEventListener("focus", () => select(i));
    link.addEventListener("mouseenter", () => { select(i); link.focus({ preventScroll: true }); });
  });

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (link) { event.preventDefault(); go(nameOf(link.hash)); }
    if (event.target.closest(".view-back")) go("menu");
  });
  document.addEventListener("keydown", (event) => {
    if (document.body.matches(".is-loading, .is-prompting")) return;
    const typing = event.target.matches("input, textarea");
    if (current !== "menu" && (event.key === "Escape" || (event.key === "Backspace" && !typing))) { event.preventDefault(); go("menu"); return; }
    if (current === "menu" && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      const at = links.findIndex((link) => link.classList.contains("is-current"));
      links[(at + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length].focus({ preventScroll: true });
    }
  });
  window.addEventListener("popstate", () => go(nameOf(location.hash), true));
  window.addEventListener("resize", () => aim(current));
  aim("menu"); mark(); select(0);

  return {
    open() {                                        // called once the intro and music prompt are done
      const menu = section(current);
      menu.classList.add("is-arriving");
      setTimeout(() => menu.classList.remove("is-arriving"), 700);
      const target = current === "menu" ? links.find((link) => link.classList.contains("is-current")) : menu.querySelector(".view-back");
      target.focus({ preventScroll: true });
    },
    go,
  };
})();


/* ==== Preloader (bouncing badge) ==== */
(() => {
  const body = document.body, root = document.documentElement;
  const loader = $("loaderSection"), badge = $("loaderBadge");
  /* Badge colour + the soft background it fades to. Both change on every bounce. */
  const palette = [
    ["#a9dcff", "#1d3f66"], ["#ffffff", "#2f7fb5"], ["#c9b8ff", "#322a66"], ["#ffcf85", "#24508a"], ["#8ff0f2", "#1c5a78"], ["#e8f6ff", "#5145a8"],
  ];
  let color = 0, x = 0, y = 0, dx = 1, dy = 1, running = false, last = 0, still = null, replaying = false;

  function nextColor() {
    color = (color + 1) % palette.length;
    root.style.setProperty("--badge-color", palette[color][0]);
    root.style.setProperty("--loader-color", palette[color][1]);
  }
  const place = () => { badge.style.transform = `translate(${x}px, ${y}px)`; };

  function step(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const maxX = loader.clientWidth - badge.offsetWidth, maxY = loader.clientHeight - badge.offsetHeight;
    const pace = Math.max(150, Math.min(230, loader.clientWidth * 0.17));
    x += dx * pace * dt; y += dy * pace * 0.8 * dt;
    let hit = false;
    if (x <= 0 || x >= maxX) { x = Math.max(0, Math.min(maxX, x)); dx = x <= 0 ? 1 : -1; hit = true; }
    if (y <= 0 || y >= maxY) { y = Math.max(0, Math.min(maxY, y)); dy = y <= 0 ? 1 : -1; hit = true; }
    if (hit) {
      nextColor();
      const corner = Math.min(x, maxX - x) < 7 && Math.min(y, maxY - y) < 7;
      if (corner) { loader.classList.remove("is-corner"); void loader.offsetWidth; loader.classList.add("is-corner"); }
    }
    place();
    requestAnimationFrame(step);
  }

  function start() {
    body.classList.add("is-loading");
    loader.hidden = false;
    loader.classList.remove("is-leaving");
    x = (loader.clientWidth - badge.offsetWidth) * 0.3;
    y = (loader.clientHeight - badge.offsetHeight) * 0.3;
    place();
    if (reducedMotion) still = setInterval(nextColor, 3000);
    else { running = true; last = performance.now(); requestAnimationFrame(step); }
    loader.focus({ preventScroll: true });
  }

  function enter() {
    if (!body.classList.contains("is-loading") || loader.classList.contains("is-leaving")) return;
    running = false;
    clearInterval(still);
    body.classList.remove("is-loading");
    body.classList.add("is-prompting");             // keeps the menu hidden until the music choice
    loader.classList.add("is-leaving");
    drive.warp(900);
    const cx = (loader.clientWidth - badge.offsetWidth) / 2, cy = (loader.clientHeight - badge.offsetHeight) / 2;
    if (!reducedMotion) badge.style.transform = `translate(${cx}px, ${cy}px) scale(9)`;
    setTimeout(() => {
      loader.hidden = true;
      body.classList.remove("is-prompting");
      music.begin(replaying, screens.open);
      replaying = false;
    }, reducedMotion ? 0 : 900);
  }

  document.addEventListener("keydown", (event) => {
    if (!body.classList.contains("is-loading")) return;
    if (event.metaKey || event.ctrlKey || event.altKey || ["Tab", "Shift"].includes(event.key)) return;
    event.preventDefault();
    enter();
  });
  loader.addEventListener("click", enter);
  $("deckReplay").addEventListener("click", () => { replaying = true; music.stop(); document.querySelectorAll("#audioSection audio").forEach((audio) => audio.pause()); start(); });

  start();
})();


/* ==== Audio Setup (samples + rev gauge) ====
   PEAKS is how loud each sample is, 30 readings a second (0 to 99).
   If a sample file is swapped, its waveform here should be regenerated. */
(() => {
  const PEAKS = {"sample-1":[0,0,0,0,0,3,13,13,11,13,12,17,59,65,76,86,93,87,88,82,72,64,60,51,42,32,19,12,12,12,12,13,44,55,83,99,84,62,53,63,73,81,84,36,14,18,21,30,48,52,52,32,15,14,17,42,68,66,74,65,64,62,68,66,72,64,77,70,39,55,56,15,15,40,38,27,26,34,47,60,60,60,57,37,32,18,41,36,28,22,24,23,39,40,38,24,15,14,12,11,11,11,10,10,10,11,12,11,10,10,9,8,8,7,8,11,14,16,28,34,41,30,86,88,81,93,78,58,48,53,61,60,48,24,34,41,44,46,42,16,11,27,45,45,34,36,61,75,73,62,52,58,61,62,62,66,65,58,32,11,16,21,22,17,13,11,11,12,13,13,12,12,10,22,45,61,70,80,76,56,45,53,45,49,49,44,15,14,36,45,43,45,56,78,73,70,54,32,39,61,44,22,21,17,16,15,12,8,8,11,10,9,10,9,8,8,7,10,9,7,8,9,17,26,75,84,83,91,95,75,45,25,22,22,26,61,82,88,81,66,40,45,76,63,25,13,13,41,46,51,54,48,27,18,51,51,26,8,27,29,27,63,88,85,75,49,44,47,33,29,21,25,33,42,40,43,52,73,76,85,99,86,79,54,38,25,24,27,23,17,22,27,31,49,93,99,79,47,30,24,24,22,24,22,15,14,15,14,12,13,14,16,16,15,17,17,17,16,14,15,15,14,15,26,37,40,18,27,62,89,99,83,58,37,31,81,98,77,93,79,38,36,55,67,72,59,51,34,22,22,44,95,98,84,50,47,61,72,39,26,59,99,97,63,30,28,22,42,73,69,58,51,41,27,26,30,27,42,69,80,90,74,62,62,63,63,48,45,54,44,32,25,23,20,20,27,28,20,16,18,36,36,34,70,77,82,94,99,81,65,50,41,30,36,54,44,43,34,25,25,25,23,23,21,22,19,20,24,21,18,19,20,23,24,22,23,28,25,39,83,95,87,85,68,79,93,88,71,19,19,37,30,38,46,41,39,40,35,63,96,77,60,50,29,34,36,43,35,39,44,30,28,25,46,65,55,50,43,31,24,29,28,21,15,16,19,22,21,22,22,19,25,25,24,26,25,23,24,19,20,22,20,23,22,21,23,23,23,22,20,21,23,23,21,20,14,13,15,12,17,20,21,19,29,46,51,45,43,38,44,42,41,45,51,65,73,80,93,90,96,91,99,70,61,48,30,24,20,16,16,14,14,16,20,16,14,16,18,15,12,11,15,15,15,18,18,20,19,19,18,18,16,18,18,19,20,24,41,63,79,77,71,77,76,84,89,90,85,77,66,58,47,32,19,17,17,13,44,59,54,64,44,39,44,42,42,40,34,16,58,99,86,85,84,80,66,46,29,35,35,26,23,25,21,25,27,21,20,20,20,23,25,28,23,23,26,24,26,23,23,23,21,20,18,21,20,34,51,61,57,49,46,44,36,39,40,48,39,33,30,56,60,50,22,33,39,49,55,48,45,49,52,63,66,66,75,39,29,39,70,83,69,52,49,30,32,28,26,28,30,29,30,28,29,29,29,24,21,20,19,17,14,15,11,10,7,4],"sample-2":[20,14,12,14,16,13,12,9,10,15,21,21,20,43,67,78,64,40,40,44,20,18,35,65,88,93,77,77,61,55,53,57,64,70,63,59,54,43,52,67,80,73,71,57,41,29,27,30,29,32,29,20,15,50,49,49,58,72,58,44,27,57,79,72,65,33,17,33,34,35,40,51,45,45,44,46,49,53,57,63,75,76,65,56,37,28,25,25,24,23,39,48,54,71,95,72,42,43,44,46,49,45,40,39,29,19,14,14,16,16,12,13,16,21,18,18,14,13,14,17,20,20,18,16,13,17,18,15,15,14,14,14,18,20,18,19,16,15,21,24,20,24,33,36,45,20,20,38,44,42,39,39,30,31,23,20,14,13,17,17,20,14,14,16,17,20,19,15,16,15,14,17,18,15,18,14,14,17,18,20,21,16,17,18,18,18,20,16,14,13,17,16,17,14,12,15,32,73,91,65,23,11,14,36,43,77,86,84,79,72,78,92,88,84,69,58,43,34,29,35,37,37,26,21,19,16,14,11,14,18,17,54,99,99,38,48,49,95,89,23,23,24,40,63,63,59,62,67,50,53,56,95,83,72,65,76,82,96,81,60,38,36,26,20,54,81,94,89,84,85,72,32,19,20,27,27,19,15,16,13,21,21,21,23,15,14,21,24,24,25,57,73,57,99,89,74,88,86,55,83,76,82,51,19,37,56,40,84,99,63,19,17,21,24,58,77,90,92,79,67,50,44,25,27,25,25,30,70,89,98,89,75,45,36,33,28,40,42,43,32,22,21,17,18,23,22,22,21,18,16,18,18,19,19,16,14,19,21,20,18,19,19,18,19,19,19,15,16,15],"sample-3":[0,0,0,0,0,0,0,9,9,10,11,13,14,18,42,74,74,42,28,21,22,35,45,63,61,59,46,38,52,61,58,50,29,33,29,29,16,20,27,46,51,53,53,53,45,33,20,17,18,17,14,14,15,18,40,51,14,15,38,32,28,79,92,99,76,58,52,36,25,22,33,55,55,38,27,15,29,49,43,44,57,65,50,26,17,20,21,38,42,42,32,18,28,41,44,45,42,32,16,12,12,11,12,11,11,10,10,10,13,11,11,12,10,10,10,10,10,10,8,8,9,9,10,10,10,10,9,16,20,29,55,73,49,56,63,60,64,71,39,11,31,63,55,55,51,56,56,56,54,54,57,58,30,38,73,51,52,50,65,70,77,45,18,30,24,45,88,83,69,73,82,71,60,54,41,26,30,30,33,36,30,29,20,15,15,14,12,11,12,12,14,13,13,14,13,14,14,16,16,16,16,17,17,15,14,18,27,58,85,49,53,62,64,66,68,54,24,46,44,47,58,56,38,54,60,56,54,50,48,49,44,45,48,67,81,49,61,52,62,62,66,57,55,37,21,34,65,70,64,56,49,46,38,36,24,15,12,13,13,11,11,10,13,14,12,12,10,10,19,21,19,17,20,14,15,15,19,17,19,17,15,15,15,17,17,14,17,15,15,14,15,15,12,13,12,15,37,59,80,89,82,71,55,41,37,30,27,20,20,19,18,15,17,14,14,13,15,13,13,14,14,13,26,58,62,47,46,53,54,48,58,61,39,25,19,23,70,99,98,97,75,58,32,38,58,42,43,42,34,26,36,67,62,43,49,49,40,25,18,16,17,17,16,14,17,15,19,15,25,23,28,30,29,33,52,49,47,44,36,34,34,44,28,31,26,23,27,27,20,16,16,21,19,17,17,16,14,17,34,42,58,80,78,71,58,50,40,35,33,27,25,24,26,23,25,36,34,34,18,13,13,15,12,12,14,14,14,13,16,16,18,16,16,15,16,14,11,13,13,12,13,13,14,16,15,13,12,17,45,66,72,66,69,76,72,58,56,44,45,56,52,41,49,68,64,43,17,14,22,48,99,76,83,82,76,83,74,57,41,36,40,71,61,40,19,16,32,40,47,88,91,77,95,65,31,16,25,27,47,68,59,66,77,78,66,72,91,99,99,99,81,70,69,66,56,30,29,32,32,31,31,36,67,94,91,96,91,85,88,86,70,64,57,32,32,36,38,34,29,31,34,44,41,23,16,15,14,14,16,16,16,15,15,16,15,16,16,18,17,17,17,18,19,16,16,15,17]};
  const RATE = 30, SVG = "http://www.w3.org/2000/svg";
  const tracks = [...document.querySelectorAll(".audio-track")];
  const gauge = $("audioGauge");
  const time = (s) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

  /* Gauge face: 0 to 9 over 260 degrees, red from 7.5 */
  const angle = (n) => -130 + (n / 9) * 260;
  const polar = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return [200 + Math.cos(a) * r, 200 + Math.sin(a) * r].map((v) => v.toFixed(1)); };
  let face = `<defs><linearGradient id="rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".46" stop-color="#8fcdf5"/><stop offset=".52" stop-color="#23306f"/><stop offset="1" stop-color="#d8efff"/></linearGradient>
    <radialGradient id="dial"><stop offset="0" stop-color="#2a2668"/><stop offset="1" stop-color="#0a0820"/></radialGradient></defs>
    <circle cx="200" cy="200" r="194" fill="url(#rim)"/><circle cx="200" cy="200" r="182" fill="url(#dial)"/>
    <path d="M${polar(angle(7.5), 166)} A166 166 0 0 1 ${polar(angle(9), 166)}" fill="none" stroke="#ff3a52" stroke-width="12"/>`;
  for (let n = 0; n <= 9; n += 0.5) {
    const whole = n % 1 === 0, a = polar(angle(n), 172), b = polar(angle(n), whole ? 148 : 158);
    face += `<path d="M${a} L${b}" stroke="${n >= 7.5 ? "#ff8a96" : "#e6f5ff"}" stroke-width="${whole ? 4 : 2}"/>`;
    if (whole) { const p = polar(angle(n), 126); face += `<text x="${p[0]}" y="${p[1]}" fill="#f2f8ff" font-family="Saira" font-weight="700" font-style="italic" font-size="28" text-anchor="middle" dominant-baseline="central">${n}</text>`; }
  }
  face += `<text x="200" y="272" fill="#ffb648" font-family="Dela Gothic One" font-size="22" text-anchor="middle">声</text>
    <text id="gaugeTime" x="200" y="318" fill="#f2f8ff" font-family="Saira" font-weight="600" font-size="32" text-anchor="middle">0:00</text>
    <g id="gaugeNeedle"><path d="M194 224 L198.4 52 L201.6 52 L206 224 Z" fill="#ffb648"/></g><circle cx="200" cy="200" r="21" fill="url(#rim)"/><circle cx="200" cy="200" r="13" fill="#14133f"/>`;
  gauge.innerHTML = face;
  const needle = $("gaugeNeedle"), clock = $("gaugeTime");
  let needleAt = 0, needleSpeed = 0, playing = null, sweepFrom = 0, looping = false;
  const setNeedle = () => needle.setAttribute("transform", `rotate(${angle(needleAt).toFixed(2)} 200 200)`);
  setNeedle();

  function loop(now) {
    let target = 0;
    const sweep = (now - sweepFrom) / 1000;
    if (playing) target = 0.6 + (PEAKS[playing.dataset.track][Math.floor(playing.audio.currentTime * RATE)] || 0) / 99 * 8;
    else if (sweep < 0.75) target = 9;              // start-up sweep, like turning the key
    needleSpeed = (needleSpeed + (target - needleAt) * 0.13) * 0.66;
    needleAt = Math.max(0, Math.min(9.2, needleAt + needleSpeed));
    setNeedle();
    drive.level(playing ? needleAt / 9 : 0);
    if (playing) playing.paint();
    if (playing || sweep < 3 || needleAt > 0.02) requestAnimationFrame(loop); else looping = false;
  }
  const wake = () => { if (!looping) { looping = true; requestAnimationFrame(loop); } };

  tracks.forEach((track) => {
    const audio = track.audio = track.querySelector("audio");
    const button = track.querySelector(".audio-play"), wave = track.querySelector(".audio-wave"), stamp = track.querySelector(".audio-time");
    const number = track.dataset.track.slice(-1), peaks = PEAKS[track.dataset.track];
    const total = () => (isFinite(audio.duration) ? audio.duration : peaks.length / RATE);

    const bars = 90;
    let d = "";
    for (let i = 0; i < bars; i++) {
      const slice = peaks.slice(Math.floor(i / bars * peaks.length), Math.floor((i + 1) / bars * peaks.length) + 1);
      const h = Math.max(1.5, Math.max(...slice) / 99 * 18);
      d += `M${i * 4 + 2} ${20 - h}V${20 + h}`;
    }
    wave.innerHTML = `<svg viewBox="0 0 ${bars * 4} 40" preserveAspectRatio="none" xmlns="${SVG}"><path d="${d}"/><path class="audio-wave-done" d="${d}"/></svg>`;
    const done = wave.querySelector(".audio-wave-done");

    track.paint = () => {
      const part = audio.currentTime / total();
      done.style.clipPath = `inset(0 ${(100 - part * 100).toFixed(2)}% 0 0)`;
      wave.setAttribute("aria-valuenow", Math.round(part * 100));
      wave.setAttribute("aria-valuetext", `${time(audio.currentTime)} of ${time(total())}`);
      stamp.textContent = `${time(audio.currentTime)} / ${time(total())}`;
      clock.textContent = time(audio.currentTime);
    };
    track.paint();
    audio.addEventListener("loadedmetadata", track.paint);
    audio.addEventListener("seeked", track.paint);
    audio.addEventListener("error", () => { stamp.textContent = "Coming soon"; button.disabled = true; });

    audio.addEventListener("play", () => {
      tracks.forEach((other) => { if (other !== track) other.audio.pause(); });
      playing = track;
      track.classList.add("is-playing");
      button.setAttribute("aria-label", `Pause track ${number}`);
      music.hold(true);
      wake();
    });
    audio.addEventListener("pause", () => {
      track.classList.remove("is-playing");
      button.setAttribute("aria-label", `Play track ${number}`);
      if (playing === track) { playing = null; music.hold(false); }
      if (audio.ended) audio.currentTime = 0;
    });
    button.addEventListener("click", () => { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); });

    const seek = (event) => { const box = wave.getBoundingClientRect(); audio.currentTime = Math.max(0, Math.min(0.999, (event.clientX - box.left) / box.width)) * total(); };
    wave.addEventListener("pointerdown", (event) => { wave.setPointerCapture(event.pointerId); seek(event); });
    wave.addEventListener("pointermove", (event) => { if (event.buttons) seek(event); });
    wave.addEventListener("keydown", (event) => {
      const move = { ArrowRight: 2, ArrowUp: 2, ArrowLeft: -2, ArrowDown: -2 }[event.key];
      if (move) { event.preventDefault(); audio.currentTime = Math.max(0, Math.min(total() - 0.1, audio.currentTime + move)); }
    });
  });

  document.addEventListener("screenchange", (event) => {
    if (event.detail === "audio" && !reducedMotion) { sweepFrom = performance.now() + 250; wake(); }
  });
})();


/* ==== Play Feature (running clock) ==== */
(() => {
  const clock = $("featureClock");
  let since = 0, timer = null;
  document.addEventListener("screenchange", (event) => {
    clearInterval(timer);
    if (event.detail !== "feature") return;
    since = Date.now();
    const tick = () => { clock.textContent = new Date(Date.now() - since).toISOString().slice(11, 19); };
    tick();
    timer = setInterval(tick, 500);
  });
})();


/* ==== Contact (opens the visitor's email app) ==== */
(() => {
  const form = $("contactForm"), note = $("contactNote");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const { name, email, message } = form.elements;
    const subject = encodeURIComponent(`Voice over inquiry from ${name.value.trim()}`);
    const text = encodeURIComponent(`${message.value.trim()}\n\n${name.value.trim()}\n${email.value.trim()}`);
    window.location.href = `mailto:${form.dataset.to}?subject=${subject}&body=${text}`;
    note.textContent = "Your email app should open with the message filled in.";
  });
})();
