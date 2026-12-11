// Mini game 3: the two trees (routine and consistency).
// Tree sizes for each day, from 0 (a sprout) to 1 (huge). Your tree jumps on watering
// days (3, 6, 9) and shrinks in between. The other one grows a little every day.
const YOUR_TREE  = [.18, .17, .16, .40, .35, .29, .42, .35, .27, .36, .27, .2, .18, .18, .18, .18];
const YOUR_HEALTH = [1, .85, .62, 1, .78, .5, .85, .55, .3, .6, .28, .1, 0, 0, 0, 0];
const OTHER_TREE = [.10, .13, .17, .21, .26, .31, .37, .43, .5, .57, .64, .71, .79, .86, .93, 1];
const LAST_DAY = 15, DAY_SECONDS = 2.6;

const trees = {
  enter() {
    this.day = 1;
    this.clock = 0;          // 0 is sunrise, 1 is the next sunrise
    this.you = YOUR_TREE[0];
    this.health = YOUR_HEALTH[0];
    this.other = OTHER_TREE[0];
    this.watered = false;    // watered today?
    this.pouring = 0;
    this.over = false;
    const el = document.createElement("div");
    el.innerHTML = `
      <div class="g-race">
        <p><b id="g-day">Day 1</b> <span>Grow the biggest tree</span></p>
        <div class="g-track"><i id="g-fill"></i><span class="g-mark you" id="g-you">You</span><span class="g-mark rival" id="g-rival">Rival</span></div>
      </div>
      <div class="g-bottom"><button class="g-btn g-big" id="g-water" disabled>Water</button><p id="g-wait" role="status"></p></div>`;
    G.ui.append(el);
    this.button = document.getElementById("g-water");
    this.note = document.getElementById("g-wait");
    this.button.onclick = () => this.water();
    this.newDay();
  },

  yourTurn() { return this.day % 3 === 0 && this.day <= 12 && !this.watered && !this.over; },
  newDay() {
    this.watered = false;
    document.getElementById("g-day").textContent = `Day ${this.day}`;
    const dead = this.day >= 12, can = this.yourTurn();
    this.button.disabled = !can;
    const wait = 3 - (this.day % 3);
    this.note.textContent = dead && !can ? "Your tree dried out." : can
      ? (dead ? "Quick, try to save it!" : "It's watering day! Pour it all on.")
      : `You can water again in ${wait} ${wait === 1 ? "day" : "days"}`;
    if (can) this.button.focus({ preventScroll: true });
    this.drizzle = .8; // the rival gets a little water every morning
  },
  spots() {
    return { you: G.w * (G.w < 700 ? .25 : .28), other: G.w * (G.w < 700 ? .72 : .7), ground: G.w < 700 ? 500 : 575 };
  },
  water() {
    if (!this.yourTurn()) return;
    this.watered = true;
    this.pouring = 1.3;
    this.button.disabled = true;
    Sound.start();
    Sound.boom(.22, 1.2);
    G.shake = 8;
    this.note.textContent = this.day >= 12 ? "Too late. It was dry for too long." : "SPLASH! That's a huge drink of water.";
  },

  update(dt) {
    const { you, other, ground } = this.spots();
    if (this.pouring > 0) {
      this.pouring -= dt;
      burst(you, ground - 330, 9, { kind: "drop", colors: ["#39b8ff", "#8fe0ff", "#1c86ff"], speed: 200, angle: Math.PI / 2, spread: 1, size: 13, gravity: 900, life: .9, wide: 130 });
    }
    if (this.drizzle > 0) {
      this.drizzle -= dt;
      if (Math.random() < .5) burst(other - 30, ground - 70, 1, { kind: "drop", colors: ["#8fe0ff"], speed: 60, angle: Math.PI / 2, size: 6, gravity: 500, life: .5, wide: 24 });
    }
    // Trees ease toward today's size. Watering counts right away.
    const soaked = this.day % 3 !== 0 || this.watered;
    const i = soaked ? this.day : this.day - 1;
    const k = 1 - Math.exp(-dt * 2.2);
    const grown = this.over ? LAST_DAY : this.day;
    this.you = lerp(this.you, YOUR_TREE[i], k);
    this.health = lerp(this.health, YOUR_HEALTH[i], k);
    this.other = lerp(this.other, OTHER_TREE[grown], k);
    document.getElementById("g-fill").style.width = `${this.other * 100}%`;
    document.getElementById("g-you").style.left = `${clamp(this.health < .05 ? 0 : this.you) * 100}%`;
    document.getElementById("g-rival").style.left = `${this.other * 100}%`;
    if (this.over) return;

    // On your watering days, time waits at noon for you.
    const before = this.clock;
    this.clock += dt / (this.day > 12 ? DAY_SECONDS * .6 : DAY_SECONDS);
    if (this.yourTurn() && this.clock > .3) this.clock = Math.max(before, .3);
    if (this.clock < 1) return;
    if (this.day >= LAST_DAY) return this.finish();
    this.clock -= 1;
    this.day++;
    this.newDay();
    if (this.day === 12) burst(you, ground - 130, 24, { colors: ["#a8702c", "#c98f3a", "#7a5320"], speed: 120, gravity: 160, life: 2, size: 11, wide: 110 });
  },
  finish() {
    this.over = true;
    this.clock = .3;
    this.button.parentElement.remove();
    const { other } = this.spots();
    Sound.fanfare();
    G.shake = 8;
    burst(other, 150, 90, { colors: ["#5dff6b", "#b6ff5d", "#ffe600"], speed: 600, life: 2, size: 12 });
    G.after(2.4, () => G.card({
      cls: "g-green",
      kicker: "The other tree won",
      title: "A little goes a long way",
      body: `<p>You gave your tree a flood of water every three days. The other tree got only a little, but it got it <b>every single day</b>.</p>
        <p>Goals grow the same way. A small step you repeat daily beats a huge effort now and then. Pick a routine small enough to keep, even on a bad day.</p>`,
      button: "Back to the stairs",
      onClick: () => stairs.finishGame()
    }));
  },

  draw() {
    const c = G.ctx, { you, other, ground } = this.spots(), day = this.clock;
    // 0 to .6 is daytime, .6 to 1 is night
    const night = day < .52 ? clamp(1 - day / .06) : clamp((day - .52) / .1);
    sky(mix("#1b78f5", "#0b0a3a", night), mix("#62cbff", "#2a1d78", night), mix("#ffe9b8", "#5a3aa8", night));
    if (night > 0) for (let i = 0; i < 70; i++) {
      c.globalAlpha = night * (.4 + .6 * Math.abs(Math.sin(G.t * 1.2 + i)));
      stairs.star(rnd(i) * G.w, rnd(i + 99) * 430, 2 + rnd(i + 50) * 4, "#ffffff");
    }
    c.globalAlpha = 1;
    const arc = (k) => [lerp(-80, G.w + 80, k), 440 - Math.sin(k * Math.PI) * 230];
    const [sx, sy] = arc(day / .6);
    if (day < .62) { rays(sx, sy, "rgba(255,246,190,.16)"); circle("#ffe600", sx, sy, 46); circle("#fff7a0", sx - 8, sy - 8, 28, 0); }
    if (day > .56) {
      const [mx, my] = arc((day - .56) / .44);
      circle("#eef0ff", mx, my, 38);
      circle("#c9cdf2", mx + 10, my - 8, 9, 0);
      circle("#c9cdf2", mx - 12, my + 10, 6, 0);
    }
    c.globalAlpha = 1 - night * .7;
    for (let i = 0; i < 4; i++) cloud(((rnd(i) * 1500 + G.t * 14) % (G.w + 400)) - 200, 160 + rnd(i + 4) * 130, .5 + rnd(i + 8) * .4);
    c.globalAlpha = 1;
    const dim = (col) => mix(col, "#191250", night * .55);
    for (let i = -1; i < G.w / 260 + 1; i++) oval(dim(i % 2 ? "#2fae66" : "#259a5c"), i * 260 + 100, ground + 20, 250, 110 + rnd(i + 2) * 50, 0);
    poly(dim("#62d74a"), [[-60, ground - 6], [G.w + 60, ground - 6], [G.w + 60, G.h + 60], [-60, G.h + 60]], 0);
    poly(dim("#8bea5a"), [[-60, ground - 6], [G.w + 60, ground - 6], [G.w + 60, ground + 8], [-60, ground + 8]], 0);

    const fit = clamp(G.w / 900, .5, 1);
    oval(dim("#7a4a24"), you, ground + 12, 80 * fit, 16, 0);
    oval(dim("#7a4a24"), other, ground + 12, 80 * fit, 16, 0);
    this.drawTree(other, ground + 14, this.other, 1, fit, dim, 3);
    this.drawTree(you, ground + 14, this.you, this.health, fit, dim, 1);
    if (this.drizzle > 0 && !this.over) this.can(other - 62, ground - 80, .8);
    if (this.pouring > 0) this.bucket(you - 10, ground - 360);

    c.font = 'italic 900 24px Impact, "Arial Black", sans-serif';
    c.textAlign = "center";
    for (const [x, text, col] of [[you, "YOUR TREE", "#ffe600"], [other, "RIVAL", "#7df0ff"]]) {
      c.lineWidth = 7;
      c.strokeStyle = INK;
      c.strokeText(text, x, ground + 56);
      c.fillStyle = col;
      c.fillText(text, x, ground + 56);
    }
  },

  // size 0 to 1. health 1 is leafy green, 0 is a bare dead tree.
  drawTree(x, y, size, health, fit, dim, seed) {
    const c = G.ctx, tall = 60 + size * 330, s = tall / 220, wide = G.w < 700 ? .62 : 1;
    const bark = dim(mix("#6b5a4a", "#9a5a2a", health));
    const leaf = health > .5 ? mix("#d9c13a", "#3fc24a", (health - .5) * 2) : mix("#8a6330", "#d9c13a", health * 2);
    const droop = (1 - health) * 26;
    c.save();
    c.translate(x, y);
    c.scale(s * wide, s);
    if (!G.calm) c.rotate(Math.sin(G.t * 1.3 + seed) * .012);
    const tips = [[-52, -128], [50, -136], [-28, -172], [26, -176], [0, -196]];
    for (const [tx, ty] of tips) limb(bark, 8, [[0, -80], [tx * .5, (ty - 80) / 2], [tx, ty + droop * .6]]);
    poly(bark, [[-21, 0], [21, 0], [11, -100], [-11, -100]]);
    poly(mix(bark, "#1a1040", .3), [[5, 0], [18, 0], [9, -98], [3, -98]], 0);
    const full = clamp(health * 1.5);
    if (full > .08) {
      const blobs = [...tips, [-60, -152], [58, -158], [0, -150]];
      for (const [bx, by] of blobs) circle(dim(mix(leaf, "#0c3a3a", .3)), bx * .95, by + droop, 40 * full + 4, 4);
      for (const [bx, by] of blobs) circle(dim(leaf), bx * .9, by + droop - 3, 37 * full, 0);
      for (const [bx, by] of blobs.slice(2)) circle(dim(mix(leaf, "#ffffff", .3)), bx * .8 - 8, by + droop - 13, 14 * full, 0);
    }
    c.restore();
  },
  can(x, y, s) { // the rival's small watering can
    const c = G.ctx;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.rotate(.35);
    limb("#ff4fa3", 7, [[18, 0], [44, -14]]);
    rect("#ff4fa3", -22, -20, 42, 38, 8);
    c.restore();
  },
  bucket(x, y) { // your giant one
    const c = G.ctx;
    c.save();
    c.translate(x, y);
    c.rotate(2.5);
    poly("#1c86ff", [[-70, -50], [70, -50], [50, 70], [-50, 70]], 6);
    poly("#62b6ff", [[-62, -46], [-30, -46], [-22, 66], [-46, 66]], 0);
    oval("#8fe0ff", 0, -50, 70, 18, 6);
    c.restore();
  }
};

MINIGAMES.push({
  name: "Beat the other tree",
  about: "Grow a bigger tree than your rival. You get a huge bucket of water every 3 days. Your rival only gets a small can each day. Easy, right?",
  scene: trees
});
