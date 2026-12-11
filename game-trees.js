// Mini game 3: the two trees (routine and consistency).
// For 12 days the player picks a small drink or the giant bucket, then a 3-day heat wave hits.
// Small drinks grow the roots, and a streak of them grows faster each day. The bucket makes
// the tree shoot up ("puff"), but that growth fades, it uses up 3 days of water, and it
// weakens the roots. So it looks like winning early on, and loses in the end.
// Tree sizes go from 0 (a sprout) to 1 (huge).
const WATER_DAYS = 12, LAST_DAY = 15;
const RIVAL_START = .2, RIVAL_GROWTH = .045;             // the rival: a steady bit each day
const DRINK_GROWTH = .035, STREAK_GROWTH = .007;         // a small drink, plus more per day in a row
const BUCKET_GROWTH = [.5, .42, .3, .2];                 // each bucket helps less than the last
const BUCKET_FADE = .8, BUCKET_ROOTS = .6, BUCKET_DAYS = 3;
const CHOOSE_SECONDS = 6;                                // time to water before the sun sets

const trees = {
  enter() {
    this.day = 1;
    this.clock = 0;          // 0 is sunrise, 1 is the next sunrise
    this.roots = .1;         // lasting growth
    this.puff = 0;           // bucket growth, which fades
    this.streak = 0;
    this.buckets = 0;
    this.missed = 0;
    this.dryUntil = 0;       // no water before this day
    this.thirst = 0;         // 0 is leafy, 1 is bare
    this.done = false;       // watered (or missed) today?
    this.you = .1;
    this.health = 1;
    this.other = RIVAL_START;
    this.heat = 0;
    this.pouring = 0;
    this.sipping = 0;
    this.over = false;
    this.last = null;
    const el = document.createElement("div");
    el.innerHTML = `
      <div class="g-race">
        <p><b id="g-day">Day 1</b> <span id="g-streak">Grow the biggest tree</span></p>
        <div class="g-track"><i id="g-fill"></i><span class="g-mark you" id="g-you">You</span><span class="g-mark rival" id="g-rival">Rival</span></div>
      </div>
      <div class="g-bottom g-water"><div class="g-row"><button class="g-btn" id="g-drink">Small drink</button><button class="g-btn g-blue" id="g-bucket">Giant bucket</button></div><p id="g-wait" role="status"></p></div>`;
    G.ui.append(el);
    this.drinkButton = document.getElementById("g-drink");
    this.bucketButton = document.getElementById("g-bucket");
    this.note = document.getElementById("g-wait");
    this.drinkButton.onclick = () => this.drink();
    this.bucketButton.onclick = () => this.useBucket();
    // Holding a key down shouldn't water day after day.
    el.onkeydown = (e) => { if (e.repeat) e.preventDefault(); };
    this.newDay();
  },

  canWater() { return !this.over && !this.done && this.day <= WATER_DAYS && this.day >= this.dryUntil; },
  rivalSize() { return RIVAL_START + RIVAL_GROWTH * Math.min(this.day, WATER_DAYS); },
  say(text) { this.note.textContent = text; },
  newDay() {
    this.done = false;
    document.getElementById("g-day").textContent = `Day ${this.day}`;
    if (this.day <= WATER_DAYS) this.drizzle = .8; // the rival waters every morning
    this.puff *= BUCKET_FADE;
    if (this.day > WATER_DAYS) {
      // Heat wave: only the roots hold on.
      this.puff *= .35;
      this.streak = 0;
      if (this.buckets) { this.roots = Math.max(.06, this.roots - .03); this.thirst = Math.min(.75, this.thirst + .25); }
      this.say(this.day > WATER_DAYS + 1 ? "Only deep roots survive the heat." : "Heat wave! No water until it ends.");
    } else if (this.day < this.dryUntil) {
      const wait = this.dryUntil - this.day;
      this.roots = Math.max(.06, this.roots - .02);
      this.thirst = Math.min(.6, this.thirst + .3);
      this.say(`The bucket used up your water. More in ${wait} ${wait === 1 ? "day" : "days"}.`);
    } else {
      this.say(this.buckets ? "Your water is back. How will you use it?" : this.day === 1 ? "How will you water your tree?" : "A new day. Water before the sun sets.");
    }
    this.showButtons();
  },
  showButtons() {
    const can = this.canWater();
    this.drinkButton.disabled = this.bucketButton.disabled = !can;
    if (can && this.last && document.activeElement === document.body) this.last.focus({ preventScroll: true });
    document.getElementById("g-streak").textContent = this.streak > 1 ? `${this.streak} days in a row` : "Grow the biggest tree";
  },
  spots() {
    return { you: G.w * (G.w < 700 ? .25 : .28), other: G.w * (G.w < 700 ? .72 : .7), ground: G.w < 700 ? 500 : G.w < 1100 ? 535 : 575 };
  },
  drink() {
    if (!this.canWater()) return;
    this.done = true;
    this.last = this.drinkButton;
    this.streak++;
    this.roots += DRINK_GROWTH + STREAK_GROWTH * this.streak;
    this.thirst = 0;
    this.sipping = .8;
    Sound.start();
    Sound.tone(420 + this.streak * 40, .14, "triangle", .15, 620 + this.streak * 40);
    this.say(this.streak > 2 ? "Your streak is making it grow faster." : "A little growth. Come back tomorrow.");
    this.showButtons();
  },
  useBucket() {
    if (!this.canWater()) return;
    this.done = true;
    this.last = this.bucketButton;
    const lost = this.roots * (1 - BUCKET_ROOTS);
    this.roots -= lost;
    this.puff += lost + BUCKET_GROWTH[Math.min(this.buckets, BUCKET_GROWTH.length - 1)];
    this.buckets++;
    this.streak = 0;
    this.thirst = 0;
    this.dryUntil = this.day + BUCKET_DAYS;
    this.pouring = 1.3;
    Sound.start();
    Sound.boom(.22, 1.2);
    G.shake = 8;
    this.say(this.buckets === 1 ? "WOW! Look at it go!" : "SPLASH! Another big jump!");
    this.showButtons();
  },
  miss() {
    this.done = true;
    this.missed++;
    this.streak = Math.max(0, this.streak - 3);
    this.roots = Math.max(.06, this.roots - .03);
    this.thirst = Math.min(.6, this.thirst + .25);
    this.say("You missed a day. Get back to it tomorrow.");
    this.showButtons();
  },

  update(dt) {
    const { you, other, ground } = this.spots();
    if (this.pouring > 0) {
      this.pouring -= dt;
      burst(you, ground - 330, 9, { kind: "drop", colors: ["#39b8ff", "#8fe0ff", "#1c86ff"], speed: 200, angle: Math.PI / 2, spread: 1, size: 13, gravity: 900, life: .9, wide: 130 });
    }
    for (const [key, x] of [["drizzle", other], ["sipping", you]]) {
      if (!(this[key] > 0)) continue;
      this[key] -= dt;
      if (Math.random() < .5) burst(x - 30, ground - 70, 1, { kind: "drop", colors: ["#8fe0ff"], speed: 60, angle: Math.PI / 2, size: 6, gravity: 500, life: .5, wide: 24 });
    }
    // Trees ease toward today's size.
    const k = 1 - Math.exp(-dt * 2.2);
    this.you = lerp(this.you, clamp(this.roots + this.puff), k);
    this.health = lerp(this.health, 1 - this.thirst, k);
    this.other = lerp(this.other, this.rivalSize(), k);
    this.heat = lerp(this.heat, this.day > WATER_DAYS && !this.over ? 1 : 0, k);
    document.getElementById("g-fill").style.width = `${Math.max(this.you, this.other) * 100}%`;
    document.getElementById("g-you").style.left = `${clamp(this.you) * 100}%`;
    document.getElementById("g-rival").style.left = `${this.other * 100}%`;
    if (this.over) return;

    // The day is slow while you choose and quick after. Day 1 waits for you.
    const before = this.clock, choosing = this.canWater();
    this.clock += dt * (choosing ? .55 / CHOOSE_SECONDS : 1 / 1.8);
    if (choosing && this.day === 1 && this.clock > .3) this.clock = Math.max(before, .3);
    if (choosing && this.clock >= .55) this.miss();
    if (this.clock < 1) return;
    if (this.day >= LAST_DAY) return this.finish();
    this.clock -= 1;
    this.day++;
    this.newDay();
  },
  finish() {
    this.over = true;
    this.clock = .3;
    this.drinkButton.closest(".g-bottom").remove();
    const { you, other } = this.spots();
    const won = this.roots + this.puff > this.rivalSize();
    if (won) {
      Sound.fanfare();
      G.shake = 8;
    } else Sound.tone(300, .7, "triangle", .15, 110);
    burst(won ? you : other, 150, won ? 90 : 40, { colors: ["#5dff6b", "#b6ff5d", "#ffe600"], speed: 600, life: 2, size: 12 });
    const times = `${this.buckets} ${this.buckets === 1 ? "time" : "times"}`;
    const why = this.buckets
      ? `<p>The giant bucket looked like winning, and you used it ${times}. But the growth faded and the roots stayed shallow. Your rival gave a little water <b>every single day</b>.</p>`
      : `<p>Your tree went dry on ${this.missed} of ${WATER_DAYS} days. Your rival gave a little water <b>every single day</b>.</p>`;
    G.after(2.4, () => {
      const card = G.card(won ? {
        cls: "g-green",
        kicker: "You won",
        title: "A little goes a long way",
        body: `<p>Your rival had a head start, but small drinks day after day grew deep roots and you passed them.</p>
          <p>Goals grow the same way. A small step you repeat daily beats a huge effort now and then. Pick a routine small enough to keep, even on a bad day.</p>`,
        button: "Back to the stairs",
        onClick: () => stairs.finishGame()
      } : {
        cls: "g-green",
        kicker: "Your rival won",
        title: this.buckets ? "Big bursts fade" : "Every day counts",
        body: `${why}<p>Goals grow the same way. Want to try a little each day?</p>`,
        button: "Try again",
        onClick: () => G.setScene(trees)
      });
      if (won) return;
      const skip = document.createElement("button");
      skip.className = "g-skip";
      skip.textContent = "Back to the stairs";
      skip.onclick = () => stairs.finishGame();
      card.append(skip);
    });
  },
  draw() {
    const c = G.ctx, { you, other, ground } = this.spots(), day = this.clock;
    // 0 to .6 is daytime, .6 to 1 is night
    const night = day < .52 ? clamp(1 - day / .06) : clamp((day - .52) / .1);
    const hot = (cool, warm) => mix(cool, warm, this.heat);
    sky(mix(hot("#1b78f5", "#f0501e"), "#0b0a3a", night), mix(hot("#62cbff", "#ff9a3c"), "#2a1d78", night), mix(hot("#ffe9b8", "#ffe08a"), "#5a3aa8", night));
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
    if (this.sipping > 0) this.can(you - 62, ground - 80, .8);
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
  can(x, y, s) { // a small watering can
    const c = G.ctx;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.rotate(.35);
    limb("#ff4fa3", 7, [[18, 0], [44, -14]]);
    rect("#ff4fa3", -22, -20, 42, 38, 8);
    c.restore();
  },
  bucket(x, y) { // the giant one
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
  about: "Grow a bigger tree than your rival. Each day, give it a small drink or dump on the giant bucket, which uses up three days of water. You choose.",
  scene: trees
});
