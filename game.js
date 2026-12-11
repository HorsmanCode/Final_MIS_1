// The game: shared tools, the staircase, and the victory.
// The three mini games are in game-castle.js, game-focus.js and game-trees.js.
//
// Everything is drawn on one canvas in a space 720 units tall and G.w units wide,
// so it fits any screen. Buttons and messages are normal HTML on top (G.ui).
const STEPS_PER_CLIMB = 10; // stairs climbed before the first mini game, and after each one
const INK = "#17123a";      // the dark cartoon outline
const MINIGAMES = [];       // each mini game adds { name, about, scene } here

const G = {
  w: 1280, h: 720, t: 0,
  goal: "",
  parts: [],   // confetti, coins, water...
  shake: 0,
  scene: null,
  timers: [],
  running: false,
  calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,

  // ---------- Opening and closing ----------
  open(goal) {
    if (!G.root) G.build();
    G.goal = goal;
    G.root.hidden = false;
    document.body.style.overflow = "hidden";
    G.running = true;
    G.last = null;
    startScreen();
    requestAnimationFrame(G.loop);
  },
  close() {
    G.running = false;
    G.setScene(null);
    G.root.hidden = true;
    document.body.style.overflow = "";
    showHome();
  },
  build() {
    G.root = document.getElementById("game-root");
    G.root.innerHTML = `
      <div id="g-stage"><canvas id="g-canvas" aria-hidden="true"></canvas><div id="g-ui"></div></div>
      <div id="g-top">
        <button id="g-menu" aria-expanded="false" aria-controls="g-menu-list"><span aria-hidden="true">&#9776;</span> Menu</button>
        <div id="g-menu-list" hidden>
          <button id="g-home">Home</button>
          <button id="g-sound" aria-pressed="true">Sound: on</button>
          <button id="g-skip">Skip</button>
        </div>
      </div>`;
    G.stage = document.getElementById("g-stage");
    G.ui = document.getElementById("g-ui");
    G.canvas = document.getElementById("g-canvas");
    G.ctx = G.canvas.getContext("2d");
    G.buildMenu();
  },

  // ---------- The drop-down menu (Home, Sound, Skip) ----------
  // The game pauses while the menu is open.
  buildMenu() {
    const toggle = document.getElementById("g-menu"), list = document.getElementById("g-menu-list");
    const skip = document.getElementById("g-skip"), sound = document.getElementById("g-sound");
    G.menuOpen = (open) => {
      list.hidden = !open;
      toggle.setAttribute("aria-expanded", open);
      G.paused = open;
      if (!open) return;
      const what = skipWhat();
      skip.textContent = what ? what.label : "Skip";
      skip.disabled = !what;
      list.querySelector("button:not(:disabled)").focus({ preventScroll: true });
    };
    toggle.onclick = () => G.menuOpen(list.hidden);
    document.getElementById("g-home").onclick = () => { G.menuOpen(false); G.close(); };
    sound.onclick = () => {
      Sound.on = !Sound.on;
      sound.textContent = `Sound: ${Sound.on ? "on" : "off"}`;
      sound.setAttribute("aria-pressed", Sound.on);
    };
    skip.onclick = () => {
      const what = skipWhat();
      G.menuOpen(false);
      if (what) what.run();
    };
    // Close with Escape or a click anywhere else.
    G.root.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || list.hidden) return;
      G.menuOpen(false);
      toggle.focus({ preventScroll: true });
    });
    G.root.addEventListener("pointerdown", (e) => {
      if (!list.hidden && !e.target.closest("#g-top")) G.menuOpen(false);
    });
  },

  // ---------- Scenes ----------
  setScene(scene) {
    if (G.scene && G.scene.exit) G.scene.exit();
    G.timers = [];
    G.parts = [];
    G.shake = 0;
    if (G.ui) G.ui.innerHTML = "";
    G.scene = scene;
    if (scene && scene.enter) scene.enter();
  },
  // Like setTimeout, but it pauses with the game and is cancelled when the scene changes.
  after(seconds, fn) { G.timers.push({ left: seconds, fn }); },

  loop(now) {
    if (!G.running) return;
    const dt = G.paused ? 0 : Math.min(0.05, (now - (G.last ?? now)) / 1000);
    G.last = now;
    G.t += dt;
    G.dt = dt;
    for (const timer of [...G.timers]) {
      timer.left -= dt;
      if (timer.left <= 0 && G.timers.includes(timer)) {
        G.timers.splice(G.timers.indexOf(timer), 1);
        timer.fn();
      }
    }
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pw = window.innerWidth, ph = window.innerHeight;
    if (G.canvas.width !== Math.round(pw * ratio) || G.canvas.height !== Math.round(ph * ratio)) {
      G.canvas.width = Math.round(pw * ratio);
      G.canvas.height = Math.round(ph * ratio);
    }
    const scale = ph / G.h;
    G.w = pw / scale;
    G.ctx.setTransform(scale * ratio, 0, 0, scale * ratio, 0, 0);
    if (G.scene) {
      if (G.scene.update) G.scene.update(dt);
      if (G.scene) G.scene.draw();
    }
    drawParts(dt);
    G.shake = Math.max(0, G.shake - dt * 18);
    const s = G.calm ? 0 : G.shake;
    G.stage.style.transform = s > 0.2
      ? `translate(${(Math.random() - .5) * s * 2}px, ${(Math.random() - .5) * s * 2}px) rotate(${(Math.random() - .5) * s * 0.08}deg)` : "";
    requestAnimationFrame(G.loop);
  },

  // ---------- Messages ----------
  // A panel in the middle of the screen with one button.
  card({ kicker = "", title, body = "", button, onClick, cls = "" }) {
    const el = document.createElement("div");
    el.className = `g-card ${cls}`;
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", title);
    el.innerHTML = `${kicker ? `<p class="g-kicker">${kicker}</p>` : ""}<h2>${title}</h2>${body}<button class="g-btn">${button}</button>`;
    const b = el.querySelector("button.g-btn");
    b.onclick = () => { Sound.start(); Sound.tone(520, .12, "triangle", .15, 780); onClick(el); };
    // Someone still holding the climb key shouldn't press this by accident.
    b.onkeydown = (e) => { if (e.repeat) e.preventDefault(); };
    G.ui.append(el);
    b.focus({ preventScroll: true });
    return el;
  },
  toast(text, good) {
    G.ui.querySelectorAll(".g-toast").forEach((n) => n.remove());
    const el = document.createElement("p");
    el.className = `g-toast ${good ? "good" : "bad"}`;
    el.setAttribute("role", "status");
    el.textContent = text;
    G.ui.append(el);
    G.after(2, () => el.remove());
  }
};

// ---------- Sound (made in the browser, no audio files) ----------
const Sound = {
  on: true,
  start() {
    try {
      this.ac = this.ac || new (window.AudioContext || window.webkitAudioContext)();
      if (this.ac.state === "suspended") this.ac.resume();
    } catch {}
  },
  tone(freq, dur, type = "triangle", vol = .15, slideTo = freq, wait = 0) {
    if (!this.on || !this.ac) return;
    const at = this.ac.currentTime + wait;
    const osc = this.ac.createOscillator(), gain = this.ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    osc.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
    gain.gain.setValueAtTime(vol, at);
    gain.gain.exponentialRampToValueAtTime(.001, at + dur);
    osc.connect(gain).connect(this.ac.destination);
    osc.start(at);
    osc.stop(at + dur);
  },
  boom(vol = .35, dur = .9) {
    if (!this.on || !this.ac) return;
    const ac = this.ac, buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const src = ac.createBufferSource(), low = ac.createBiquadFilter(), gain = ac.createGain();
    src.buffer = buf;
    low.type = "lowpass";
    low.frequency.value = 700;
    gain.gain.value = vol;
    src.connect(low).connect(gain).connect(ac.destination);
    src.start();
  },
  // A phone buzzing on a desk.
  buzz(dur, vol) {
    if (!this.on || !this.ac) return;
    const ac = this.ac, at = ac.currentTime;
    const osc = ac.createOscillator(), low = ac.createBiquadFilter(), gain = ac.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = 145;
    low.type = "lowpass";
    low.frequency.value = 900;
    for (let x = 0; x < dur; x += .05) gain.gain.setValueAtTime(Math.round(x / .05) % 2 ? vol : vol * .55, at + x);
    gain.gain.setValueAtTime(0, at + dur);
    osc.connect(low).connect(gain).connect(ac.destination);
    osc.start(at);
    osc.stop(at + dur);
  },
  coin() { this.tone(990, .08, "square", .05); this.tone(1320, .2, "square", .05, 1320, .07); },
  fanfare() {
    [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) =>
      this.tone(f, i === 7 ? 1.4 : .22, "square", .07, f, [0, .15, .3, .45, .65, .9, 1.05, 1.25][i]));
    [262, 330, 392, 523].forEach((f) => this.tone(f, 1.8, "triangle", .06, f, 1.25));
  }
};

// ---------- Drawing tools ----------
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const ease = (k) => 1 - (1 - k) ** 3;
function mix(a, b, k) { // blend two "#rrggbb" colors
  const p = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(lerp(p(a, i), p(b, i), clamp(k))).toString(16).padStart(2, "0")).join("");
}
// Same number every time for the same input, so scenery doesn't flicker.
const rnd = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

function shape(fill, path, line = 4) {
  const c = G.ctx;
  c.beginPath();
  path(c);
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = INK;
    c.lineJoin = c.lineCap = "round";
    c.stroke();
  }
}
const poly = (fill, pts, line) => shape(fill, (c) => { pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); }, line);
const rect = (fill, x, y, w, h, r = 6, line) => shape(fill, (c) => c.roundRect(x, y, w, h, r), line);
const circle = (fill, x, y, r, line) => shape(fill, (c) => c.arc(x, y, r, 0, Math.PI * 2), line);
const oval = (fill, x, y, rx, ry, line) => shape(fill, (c) => c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2), line);
function limb(color, width, pts, line = 4) {
  const c = G.ctx;
  c.lineJoin = c.lineCap = "round";
  for (const [w, col] of line ? [[width + line * 2, INK], [width, color]] : [[width, color]]) {
    c.beginPath();
    pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  }
}
function sky(...colors) {
  const g = G.ctx.createLinearGradient(0, 0, 0, G.h);
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
  G.ctx.fillStyle = g;
  G.ctx.fillRect(-60, -60, G.w + 120, G.h + 120);
}
function cloud(x, y, s, color = "#ffffff", shade = "#cfe4ff") {
  const c = G.ctx;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const puffs = [[-58, 6, 30], [-22, -14, 42], [24, -8, 38], [60, 8, 28]];
  for (const [col, dy] of [[shade, 9], [color, 0]])
    shape(col, (k) => puffs.forEach(([px, py, r]) => { k.moveTo(px + r, py + dy); k.arc(px, py + dy, r, 0, Math.PI * 2); }), 0);
  c.restore();
}
function rays(x, y, color, count = 14) {
  const c = G.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(G.calm ? 0 : G.t * .12);
  c.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2, b = a + Math.PI / count;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.cos(a) * 1800, Math.sin(a) * 1800);
    c.lineTo(Math.cos(b) * 1800, Math.sin(b) * 1800);
    c.fill();
  }
  c.restore();
}

// A cartoon person standing at (x, y).
// look: skin, hair, style, top, pants, pack. pose: walk (radians), arms ("up"), side (-1 to 1), flip, sack.
const HERO = { skin: "#e0a377", hair: "#4b2a1a", style: "spike", top: "#ff8a1f", pants: "#2f4fd0", pack: "#8b3dff" };
function person(x, y, s, look, pose = {}) {
  const c = G.ctx, dark = (col) => mix(col, "#1a1040", .28);
  const walk = pose.walk || 0, swing = pose.walk === undefined ? 0 : Math.sin(walk), side = pose.side ?? 0;
  c.save();
  c.translate(x, y);
  c.globalAlpha *= .25;
  oval("#000000", 0, 2, 34 * s, 8 * s, 0);
  c.globalAlpha /= .25;
  c.scale(pose.flip ? -s : s, s);
  c.translate(0, -Math.abs(swing) * 4);
  if (pose.tilt) c.rotate(pose.tilt);
  if (look.style === "long") rect(look.hair, -31, -140, 62, 78, 24);
  if (look.pack) rect(look.pack, -38, -88, 26, 44, 9);
  for (const d of [-1, 1]) { // legs and shoes
    const foot = d * 12 + d * swing * 12, lift = Math.max(0, d * swing) * 9;
    limb(look.pants, 13, [[d * 11, -38], [foot, -12 - lift]]);
    rect("#f5f6ff", foot - 11 + side * 3, -12 - lift, 25, 12, 6);
  }
  const arms = { up: [[-42, -128], [42, -128]], wave: [[-32, -48], [44, -126]], dance: [[-40 - 8 * Math.sin(G.t * 9), -88 + 40 * Math.sin(G.t * 9)], [40 - 8 * Math.sin(G.t * 9), -88 - 40 * Math.sin(G.t * 9)]] };
  const hands = arms[pose.arms] || [[-30 + swing * 10, -46], [30 + swing * 10, -46]];
  hands.forEach((h, i) => {
    const d = i ? 1 : -1;
    limb(dark(look.top), 13, [[d * 18, -80], h]);
    circle(look.skin, h[0], h[1], 8);
  });
  poly(look.top, [[-25, -36], [25, -36], [22, -88], [-22, -88]]);
  poly(dark(look.top), [[8, -38], [23, -38], [20, -86], [8, -86]], 0);
  rect(dark(look.pants), -26, -44, 52, 11, 4);
  rect("#ffd23e", -7, -45, 14, 13, 3, 3);
  rect(look.skin, -27, -136, 54, 52, 20);
  rect(mix(look.skin, "#5a1a4a", .22), 14, -128, 10, 38, 8, 0);
  const f = side * 8;
  for (const d of [-1, 1]) {
    oval("#ffffff", d * 10 + f, -112, 6.5, 8, 2.5);
    circle(INK, d * 10 + f + side * 2, -111, 3.6, 0);
  }
  if (pose.mask) { rect(INK, -28, -121, 56, 17, 4, 0); for (const d of [-1, 1]) oval("#ffffff", d * 10 + f, -112, 5, 4, 0); }
  shape("#8c2340", (k) => { k.arc(f, -98, 7, 0.1, Math.PI - .1); k.closePath(); }, 2.5);
  if (look.style === "spike") poly(look.hair, [[-30, -118], [-36, -142], [-20, -138], [-14, -156], [0, -142], [14, -158], [20, -140], [36, -144], [30, -118], [16, -128], [-14, -126]]);
  else if (look.style === "cap") { rect(look.hair, -29, -146, 58, 26, [24, 24, 4, 4]); rect(look.hair, side >= 0 ? 0 : -44, -126, 44, 9, 4); }
  else if (look.style === "beanie") { rect(look.hair, -30, -146, 60, 26, [26, 26, 2, 2]); rect(mix(look.hair, "#ffffff", .3), -32, -128, 64, 12, 5); circle("#ffffff", 0, -149, 8); }
  else if (look.style === "bun") { circle(look.hair, 0, -148, 15); rect(look.hair, -29, -142, 58, 23, [24, 24, 8, 8]); }
  else rect(look.hair, -30, -142, 60, 24, [24, 24, 10, 10]);
  if (pose.sack) { circle("#b5793a", -34, -66, 27); poly("#b5793a", [[-40, -90], [-26, -90], [-20, -104], [-46, -104]]); }
  c.restore();
}

// ---------- Particles ----------
function burst(x, y, n, o = {}) {
  for (let i = 0; i < (G.calm ? n / 3 : n); i++) {
    const a = o.angle !== undefined ? o.angle + (Math.random() - .5) * (o.spread ?? 1) : Math.random() * Math.PI * 2;
    const v = (o.speed ?? 400) * (.3 + Math.random() * .7);
    const colors = o.colors || ["#ffd23e"];
    G.parts.push({ x: x + (Math.random() - .5) * (o.wide ?? 0), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.gravity ?? 700,
      life: (o.life ?? 1.4) * (.6 + Math.random() * .4), size: (o.size ?? 8) * (.6 + Math.random() * .7), color: colors[i % colors.length], kind: o.kind || "bit", spin: Math.random() * 6 });
  }
}
const CONFETTI = ["#ffe600", "#19e0ff", "#ff4fa3", "#8b3dff", "#5dff6b", "#ffffff"];
function drawParts(dt) {
  const c = G.ctx;
  for (const p of G.parts) {
    p.life -= dt;
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    c.save();
    c.globalAlpha = clamp(p.life * 3);
    c.translate(p.x, p.y);
    if (p.kind === "coin") coin(0, 0, p.size, Math.cos(G.t * 9 + p.spin));
    else if (p.kind === "drop") oval(p.color, 0, 0, p.size * .6, p.size, 0);
    else {
      c.rotate(p.spin + G.t * 5);
      rect(p.color, -p.size / 2, -p.size / 2, p.size, p.size * .7, 1, 0);
    }
    c.restore();
  }
  G.parts = G.parts.filter((p) => p.life > 0 && p.y < G.h + 200);
}
function coin(x, y, r, turn = 1) {
  oval("#ffcf1a", x, y, Math.max(2, r * Math.abs(turn)), r, 3);
  oval("#fff08a", x, y, Math.max(1, r * .5 * Math.abs(turn)), r * .55, 0);
}

// ---------- Start screen ----------
function startScreen() {
  stairs.reset();
  G.setScene(stairs);
  const el = G.card({
    cls: "g-start",
    title: "Climb to your goal",
    body: `<p>Your goal is at the top of the staircase to heaven. Win your way up through three mini games.</p>
      <label for="g-goal">Name your goal <span>(optional)</span></label>
      <input id="g-goal" maxlength="60" autocomplete="off" placeholder="Pass my statistics class">`,
    button: "Play",
    onClick: (card) => {
      G.goal = document.getElementById("g-goal").value.trim();
      card.remove();
      stairs.top = STEPS_PER_CLIMB; // climb to the first mini game
      stairs.showButton();
    }
  });
  const input = el.querySelector("input");
  input.value = G.goal;
  input.onkeydown = (e) => { if (e.key === "Enter") el.querySelector(".g-btn").click(); };
}

// What the menu's Skip button does right now, or null when there's nothing to skip.
function skipWhat() {
  if (G.scene === stairs) {
    if (stairs.won || stairs.top === 0) return null;
    if (stairs.step < stairs.top) return { label: "Skip the climb", run: () => stairs.skipClimb() };
    if (stairs.step / STEPS_PER_CLIMB - 1 < MINIGAMES.length) return { label: "Skip this game", run: () => stairs.finishGame() };
    return null;
  }
  if (MINIGAMES.some((g) => g.scene === G.scene)) return { label: "Skip this game", run: () => stairs.finishGame() };
  return null;
}

// ---------- The staircase ----------
const STAIR_X = 78, STAIR_Y = 48;
const stairs = {
  step: 0,   // the stair you're on
  top: 0,    // the stair you may climb to for now
  hop: 0,    // 0 to 1 while hopping to the next stair
  won: false,
  walk: 0,   // 0 to 1 while walking into the gate
  holding: false,

  reset() { this.step = this.top = this.hop = this.walk = 0; this.won = false; },

  enter() {
    this.holding = false;
    this.won = false;
    this.down = (e) => {
      if (e.code !== "Space" && e.code !== "ArrowUp") return;
      if (e.target.closest("input, #g-top, .g-card")) return;
      e.preventDefault();
      this.holding = true;
    };
    this.up = () => { this.holding = false; };
    window.addEventListener("keydown", this.down);
    window.addEventListener("keyup", this.up);
    window.addEventListener("pointerup", this.up);
    window.addEventListener("pointercancel", this.up);
    if (this.step < this.top) this.showButton();
  },
  exit() {
    window.removeEventListener("keydown", this.down);
    window.removeEventListener("keyup", this.up);
    window.removeEventListener("pointerup", this.up);
    window.removeEventListener("pointercancel", this.up);
  },

  showButton() {
    const el = document.createElement("div");
    el.className = "g-bottom";
    el.innerHTML = `<button class="g-btn g-big" id="g-climb">Climb</button><p>Hold the button or the space bar</p>`;
    G.ui.append(el);
    const b = el.querySelector("button");
    b.onpointerdown = () => { this.holding = true; };
    b.oncontextmenu = (e) => e.preventDefault();
    b.onclick = (e) => { if (e.detail === 0) this.hopUp(); }; // keyboard and screen readers
  },
  hopUp() {
    if (this.hop > 0 || this.step >= this.top) return;
    this.hop = 0.001;
    Sound.start();
    Sound.tone(330 + this.step * 18, .14, "triangle", .16, 480 + this.step * 22);
  },

  // From the menu: jump straight to the next landing.
  skipClimb() {
    this.step = this.top;
    this.hop = 0;
    this.holding = false;
    G.timers = [];
    G.ui.innerHTML = "";
    this.arrive();
  },
  // Called by a mini game when it's over.
  finishGame() {
    this.top += STEPS_PER_CLIMB;
    G.setScene(this);
  },
  // Reached the next landing: start the next mini game, or win.
  arrive() {
    const n = this.step / STEPS_PER_CLIMB - 1;
    if (n >= MINIGAMES.length) return this.win();
    const g = MINIGAMES[n];
    G.card({
      kicker: `Mini game ${n + 1} of ${MINIGAMES.length}`,
      title: g.name,
      body: `<p>${g.about}</p>`,
      button: "Play",
      onClick: () => G.setScene(g.scene)
    });
  },
  win() {
    this.won = true;
    Sound.fanfare();
    const pop = () => {
      burst(Math.random() * G.w, -10, 46, { colors: CONFETTI, speed: 260, gravity: 240, life: 4, size: 13, wide: G.w });
      if (this.won) G.after(.9, pop);
    };
    burst(G.w * .4, G.h * .55, 130, { colors: CONFETTI, speed: 900, life: 2.4, size: 13 });
    pop();
    const el = document.createElement("div");
    el.className = "g-win";
    el.setAttribute("role", "status");
    el.innerHTML = `<h2><span>Goal</span> <span>reached!</span></h2><div class="g-end"><p class="g-goal"></p>
      <p>Good people, real focus and small daily habits got you here.</p>
      <div class="g-row"><button class="g-btn" id="g-again">Play again</button><button class="g-btn g-blue" id="g-done">Home</button></div></div>`;
    el.querySelector(".g-goal").textContent = G.goal;
    G.ui.append(el);
    el.querySelector("#g-again").onclick = startScreen;
    el.querySelector("#g-done").onclick = G.close;
  },

  update(dt) {
    if (this.holding) this.hopUp();
    if (this.hop > 0) {
      this.hop += dt / .26;
      if (this.hop >= 1) {
        this.hop = 0;
        this.step++;
        if (this.step >= this.top) {
          this.holding = false;
          G.ui.innerHTML = "";
          G.after(.5, () => this.arrive());
        }
      }
    }
  },

  draw() {
    const c = G.ctx, last = (MINIGAMES.length + 1) * STEPS_PER_CLIMB;
    const at = this.step + ease(this.hop), high = at / last;
    // From a stormy purple dusk, through blue sky and a pink sunrise, to golden heaven.
    const tone = (...set) => { const k = clamp(high) * (set.length - 1), n = Math.min(set.length - 2, Math.floor(k)); return mix(set[n], set[n + 1], k - n); };
    sky(tone("#2b1a6e", "#1672f2", "#ff7fb5", "#ffb938"), tone("#6a35d9", "#3fb4ff", "#ffb3c4", "#ffdf7e"), tone("#ff6fb1", "#b9ecff", "#fff0d0", "#fff6d8"));
    if (this.won) this.walk = Math.min(1, this.walk + G.dt / 1.4); // into the golden gate
    const gate = 70 * this.walk;
    const cam = { x: at * STAIR_X + gate - G.w * lerp(.36, .5, ease(this.walk)), y: -at * STAIR_Y - G.h * lerp(.62, .7, ease(this.walk)) };
    const px = (i) => i * STAIR_X - cam.x, py = (i) => -i * STAIR_Y - cam.y;

    // The light at the top gets closer as you climb.
    rays(lerp(G.w * .95, px(last) + 70, high ** 2), lerp(-60, py(last) - 130, high ** 2), `rgba(255,244,190,${.1 + high * .18})`);
    for (let i = 0; i < 26; i++) {
      const depth = .25 + rnd(i) * .5, span = G.w + 500;
      const x = ((rnd(i + 40) * span - at * 40 * depth - G.t * 6 * depth) % span + span) % span - 250;
      const y = ((rnd(i + 80) * 1100 + at * 60 * depth) % 1100) - 150;
      c.globalAlpha = .35 + depth * .6;
      cloud(x, y, .45 + depth, tone("#b892ff", "#ffffff", "#ffffff"), tone("#7a52d6", "#cfe4ff", "#ffe3a0"));
    }
    c.globalAlpha = 1;

    // The goal: a golden gate on a cloud.
    const gx = px(last), gy = py(last);
    if (gx < G.w + 400) {
      cloud(gx + 70, gy + 34, 2.4, "#ffffff", "#ffe9b0");
      const glow = c.createRadialGradient(gx + 70, gy - 100, 10, gx + 70, gy - 100, 260);
      glow.addColorStop(0, "rgba(255,255,255,.95)");
      glow.addColorStop(1, "rgba(255,240,170,0)");
      c.fillStyle = glow;
      c.fillRect(gx - 220, gy - 380, 580, 560);
      shape("#fffbe6", (k) => { k.moveTo(gx + 10, gy); k.lineTo(gx + 10, gy - 130); k.arc(gx + 70, gy - 130, 60, Math.PI, 0); k.lineTo(gx + 130, gy); k.closePath(); }, 0);
      shape("rgba(0,0,0,0)", (k) => { k.moveTo(gx + 6, gy); k.lineTo(gx + 6, gy - 130); k.arc(gx + 70, gy - 130, 64, Math.PI, 0); k.lineTo(gx + 134, gy); }, 26);
      c.lineWidth = 17;
      c.strokeStyle = "#ffc928";
      c.stroke();
      circle("#ffe600", gx + 70, gy - 200, 24);
      this.star(gx + 70, gy - 200, 17, "#ffffff");
    }

    for (let i = last; i >= 0; i--) { // stairs
      const x = px(i), y = py(i);
      if (x < -160 || x > G.w + 160) continue;
      const landing = i % STEPS_PER_CLIMB === 0;
      const face = landing ? "#ffc928" : i <= this.top ? "#8fd0ff" : "#b7b9e8";
      const bob = i > this.top ? 14 + Math.sin(G.t * 2 + i) * 4 : 0; // stairs you haven't earned yet hang loose
      c.globalAlpha = i > this.top ? .5 : 1;
      const a = x - 46, b = x + (landing ? 56 : 46), yy = y + bob;
      poly(mix(face, "#ffffff", .6), [[a, yy], [b, yy], [b + 22, yy - 16], [a + 22, yy - 16]]);
      poly(face, [[a, yy], [b, yy], [b, yy + 24], [a, yy + 24]]);
      poly(mix(face, "#3a2c9a", .4), [[b, yy], [b + 22, yy - 16], [b + 22, yy + 8], [b, yy + 24]]);
    }
    c.globalAlpha = 1;

    const jump = Math.sin(this.hop * Math.PI) * 46;
    const dance = this.won && !G.calm;
    const hx = px(at) + 4 + gate, hy = py(at) - 6 - jump - (dance ? Math.abs(Math.sin(G.t * 6)) * 26 : 0);
    person(hx, hy, 1, HERO, this.won
      ? { arms: dance ? "dance" : "up", tilt: dance ? Math.sin(G.t * 6) * .12 : 0 }
      : { side: 1, arms: this.hop ? "up" : "", walk: this.hop ? this.hop * Math.PI : undefined });

    // Clouds drifting past in front.
    for (let i = 0; i < 4; i++) {
      const span = G.w + 700;
      c.globalAlpha = .55;
      cloud(((rnd(i + 7) * span - at * 110) % span + span) % span - 350, G.h - 10 + rnd(i) * 50, 1.6, "#ffffff", tone("#9a78ff", "#cfe4ff", "#ffe9b0"));
    }
    c.globalAlpha = 1;
  },

  star(x, y, r, fill) {
    poly(fill, Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * .45 : r;
      return [x + Math.cos(a) * d, y + Math.sin(a) * d];
    }), 0);
  }
};
