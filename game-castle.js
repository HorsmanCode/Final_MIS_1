// Mini game 1: guard the castle (social environment).
// Change the people, what's on their ID cards, or the closing message here.
const VISITORS = [
  { name: "Maya", role: "Classmate", good: true,
    look: { skin: "#8d5a3b", hair: "#2a1a3a", style: "bun", top: "#19c8b8", pants: "#43307a" },
    traits: ["Keeps promises, even small ones", "Cheers when you do well", "Tells you the truth, kindly"],
    inside: "Maya studies with you. +100 gold!", outside: "You turned away someone who supports you." },
  { name: "Jordan", role: "Coworker", good: true,
    look: { skin: "#f0c09a", hair: "#3357d6", style: "beanie", top: "#e8e9ff", pants: "#2c3a66" },
    traits: ["A bit quiet when you first meet", "Asks how your goal is going", "Respects it when you say no"],
    inside: "Jordan keeps you on track. +100 gold!", outside: "You turned away someone who supports you." },
  { name: "Blake", role: "Old friend", good: false,
    look: { skin: "#e8b48c", hair: "#e8c34a", style: "long", top: "#ff5fa8", pants: "#3b3b6e" },
    traits: ["The funniest person in the room", "Laughs at your goals", "Only calls to ask for something"],
    inside: "Blake took your energy and your gold. -100!", outside: "Good call! Blake was after the gold." },
  { name: "Riley", role: "Roommate", good: false,
    look: { skin: "#c98a5e", hair: "#d63a3a", style: "cap", top: "#5dc53a", pants: "#4a3a2a" },
    traits: ["Always has plans for tonight", "Gets you to skip class", "Gets mad when you need to study"],
    inside: "Riley pulled you off course. -100!", outside: "Good call! Riley was after the gold." },
  { name: "Casey", role: "Teammate", good: false,
    look: { skin: "#6b432c", hair: "#1c1c2c", style: "short", top: "#9a4dff", pants: "#22304f" },
    traits: ["Very charming at first", "Shares your secrets with others", "Puts you down when you succeed"],
    inside: "Casey broke your trust. -100!", outside: "Good call! Casey was after the gold." }
];

const castle = {
  enter() {
    this.line = VISITORS.map((v) => ({ v, r: Math.random() })).sort((a, b) => a.r - b.r).map((o) => o.v);
    this.n = 0;
    this.gold = 300;
    this.right = 0;
    this.phase = "wait";
    this.k = 0;
    this.exploded = false;
    this.key = (e) => {
      if (e.repeat || this.phase !== "check") return;
      if (e.key === "ArrowLeft") this.decide(true);
      if (e.key === "ArrowRight") this.decide(false);
    };
    window.addEventListener("keydown", this.key);
    this.hud = document.createElement("p");
    this.hud.className = "g-hud";
    G.ui.append(this.hud);
    this.setGold(0);
    G.after(.6, () => this.go("arrive"));
  },
  exit() { window.removeEventListener("keydown", this.key); },

  setGold(change) {
    this.gold += change;
    this.hud.innerHTML = `Gold <b>${this.gold}</b> <span>Visitor ${Math.min(this.n + 1, this.line.length)} of ${this.line.length}</span>`;
  },
  go(phase) { this.phase = phase; this.k = 0; },

  showId() {
    const v = this.line[this.n];
    const el = document.createElement("div");
    el.className = "g-id";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", `ID card for ${v.name}`);
    el.innerHTML = `
      <div class="g-id-head">Castle ID</div>
      <div class="g-id-who"><canvas width="220" height="220" aria-hidden="true"></canvas><div><b>${v.name}</b><span>${v.role}</span></div></div>
      <ul>${v.traits.map((t) => `<li>${t}</li>`).join("")}</ul>
      <div class="g-row"><button class="g-btn g-yes">Accept</button><button class="g-btn g-no">Reject</button></div>`;
    G.ui.append(el);
    // Draw the ID photo with the same tools.
    const c = el.querySelector("canvas").getContext("2d"), main = G.ctx;
    G.ctx = c;
    c.translate(110, 330);
    person(0, 0, 1.9, v.look);
    G.ctx = main;
    el.querySelector(".g-yes").onclick = () => this.decide(true);
    el.querySelector(".g-no").onclick = () => this.decide(false);
  },
  decide(letIn) {
    if (this.phase !== "check") return;
    const v = this.line[this.n];
    if (letIn === v.good) this.right++;
    G.ui.querySelector(".g-id").remove();
    Sound.start();
    Sound.tone(letIn ? 500 : 260, .15, "square", .07, letIn ? 750 : 180);
    this.go(letIn ? "in" : "out");
    if (!letIn) G.toast(v.outside, !v.good);
  },
  next() {
    this.n++;
    if (this.n < this.line.length) {
      this.setGold(0);
      this.go("wait");
      G.after(.5, () => this.go("arrive"));
    } else {
      this.go("end");
      G.after(1.2, () => this.explode());
    }
  },
  explode() {
    const { gx, gy, s } = this.place();
    this.exploded = true;
    G.shake = 22;
    Sound.boom();
    for (let i = 0; i < 8; i++) Sound.tone(700 + Math.random() * 900, .3, "square", .03, 400, i * .07);
    burst(gx, gy - 50 * s, 130, { kind: "coin", speed: 1050, life: 2.2, size: 13 });
    burst(gx, gy - 50 * s, 60, { colors: ["#fff3a0", "#ffb300", "#ffffff"], speed: 700, life: 1, size: 14, gravity: 100 });
    G.after(1.3, () => G.card({
      cls: "g-gold",
      kicker: `You judged ${this.right} of 5 people well and finished with ${this.gold} gold`,
      title: "Guard your circle",
      body: `<p>The castle is your life, and the gold is your time, energy and confidence. The people you let in either add to it or take it away.</p>
        <p>Anyone can look friendly at the gate. Notice how people <b>treat</b> you and your goals, and keep the ones who help you grow close.</p>`,
      button: "Back to the stairs",
      onClick: () => stairs.finishGame()
    }));
  },

  // Where things go: on narrow screens the castle moves up to leave room for the ID card.
  place() {
    const small = G.w < 860;
    const s = small ? clamp(G.w / 640, .5, .72) : 1;
    return { small, s, gx: small ? G.w * .36 : G.w * .25, gy: small ? 345 : 575, stop: small ? G.w * .8 : G.w * .53 };
  },
  update(dt) {
    const times = { arrive: 1.1, in: 1.1, out: 1, flee: 1.2 };
    if (!times[this.phase]) return;
    this.k += dt / times[this.phase];
    if (this.k < 1) return;
    const v = this.line[this.n], { gx, gy, s } = this.place();
    if (this.phase === "arrive") { this.go("check"); this.showId(); }
    else if (this.phase === "out") { this.go("wait"); G.after(.8, () => this.next()); }
    else if (this.phase === "in") {
      G.toast(v.inside, v.good);
      if (v.good) {
        burst(gx, gy - 120 * s, 26, { kind: "coin", speed: 420, angle: -Math.PI / 2, spread: 2, size: 11 });
        Sound.coin();
        this.go("wait");
        G.after(.3, () => { this.setGold(100); });
        G.after(1.8, () => this.next());
      } else {
        Sound.tone(400, .5, "sawtooth", .07, 90);
        this.setGold(-100);
        this.go("flee");
      }
    } else if (this.phase === "flee") { this.go("wait"); G.after(.9, () => this.next()); }
  },

  draw() {
    const c = G.ctx, { gx, gy, s, stop, small } = this.place();
    sky("#1b6ff0", "#58c4ff", "#d6f4ff");
    rays(G.w * .8, 60, "rgba(255,255,255,.1)");
    for (let i = 0; i < 6; i++) cloud(((rnd(i) * 1700 + G.t * 10) % (G.w + 400)) - 200, 70 + rnd(i + 9) * 170, .5 + rnd(i + 3) * .5);
    // Hills
    for (let i = -1; i < G.w / 230 + 1; i++) oval(i % 2 ? "#35b86a" : "#2aa360", i * 230 + 60, gy + 30, 230, 130 + rnd(i + 5) * 60, 0);
    poly("#62d74a", [[-60, gy - 22], [G.w + 60, gy - 22], [G.w + 60, G.h + 60], [-60, G.h + 60]], 0);
    poly("#8bea5a", [[-60, gy - 22], [G.w + 60, gy - 22], [G.w + 60, gy - 10], [-60, gy - 10]], 0);
    // Road up to the gate
    poly("#e9cf93", [[gx - 60 * s, gy - 20], [G.w + 60, gy - 8], [G.w + 60, gy + 46], [gx - 80 * s, gy + 46]], 0);

    this.drawCastle(gx, gy, s);

    const v = this.line[this.n], p = small ? .78 : 1.15, from = G.w + 80;
    person(gx + 125 * s, gy + 26, p, HERO, { side: 1 }); // you, the guard
    const sx = gx + 125 * s + 40 * p;
    limb("#c9d4ff", 5, [[sx, gy + 30], [sx, gy - 130 * p]], 3);
    poly("#eef2ff", [[sx - 9, gy - 126 * p], [sx + 9, gy - 126 * p], [sx, gy - 160 * p]]);

    if (!v) return;
    const walk = G.t * 11, feet = gy + 30;
    if (this.phase === "arrive") person(lerp(from, stop, this.k), feet, p, v.look, { walk, flip: true, side: 1 });
    else if (this.phase === "check") person(stop, feet, p, v.look, { arms: "wave" });
    else if (this.phase === "out") person(lerp(stop, from, this.k), feet, p, v.look, { walk, side: 1 });
    else if (this.phase === "in") {
      c.globalAlpha = clamp((1 - this.k) * 5);
      person(lerp(stop, gx, this.k), lerp(feet, gy - 8, this.k), lerp(p, p * .75, this.k), v.look, { walk, flip: true, side: 1 });
      c.globalAlpha = 1;
    } else if (this.phase === "flee") person(lerp(gx, from, this.k), feet, p, v.look, { walk: G.t * 20, side: 1, sack: true, mask: true });
  },

  drawCastle(x, y, s) {
    const c = G.ctx, wall = "#a9b4d8", lit = "#c6cfee", roof = "#8b3dff";
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    for (const d of [-1, 1]) { // back towers
      rect("#8e9ac4", d * 105 - 32, -370, 64, 350, 2);
      poly("#5a2bd0", [[d * 105 - 44, -368], [d * 105 + 44, -368], [d * 105, -450]]);
    }
    rect(wall, -150, -260, 300, 262, 4); // main wall
    rect(lit, -146, -256, 60, 254, 2, 0);
    for (let i = -3; i <= 3; i++) rect(lit, i * 46 - 17, -288, 34, 34, 3);
    for (let i = 0; i < 9; i++) rect("#97a3cc", -138 + rnd(i) * 240, -240 + rnd(i + 20) * 60, 26, 11, 3, 0);
    for (const d of [-1, 1]) { // front towers
      rect(wall, d * 165 - 42, -320, 84, 324, 4);
      rect(lit, d * 165 - 38, -316, 24, 316, 2, 0);
      rect(INK, d * 165 - 10, -260, 20, 44, 10, 0);
      poly(roof, [[d * 165 - 58, -316], [d * 165 + 58, -316], [d * 165, -420]]);
      poly("#b27bff", [[d * 165 - 50, -319], [d * 165 - 14, -319], [d * 165, -412]], 0);
      const f = Math.sin(G.t * 4 + d) * 5;
      limb("#ffe600", 3, [[d * 165, -420], [d * 165, -466]], 2);
      poly("#ffe600", [[d * 165, -466], [d * 165 + 38, -456 + f], [d * 165, -440]], 3);
    }
    poly("#ff4fa3", [[-30, -252], [30, -252], [30, -192], [0, -206], [-30, -192]]);
    stairs.star(0, -228, 15, "#ffe600");
    // The gate, with the gold inside
    shape("#3a2450", (k) => { k.moveTo(-76, 2); k.lineTo(-76, -100); k.arc(0, -100, 76, Math.PI, 0); k.lineTo(76, 2); k.closePath(); }, 9);
    if (!this.exploded) {
      const glow = c.createRadialGradient(0, -20, 5, 0, -20, 90);
      glow.addColorStop(0, "rgba(255,214,60,.75)");
      glow.addColorStop(1, "rgba(255,214,60,0)");
      c.fillStyle = glow;
      c.fillRect(-72, -110, 144, 112);
      let left = Math.max(0, Math.round(this.gold / 12)), base = 1;
      while ((base * (base + 1)) / 2 < left) base++;
      for (let row = 0; left > 0; row++) {
        const across = Math.max(1, base - row);
        for (let i = 0; i < across && left > 0; i++, left--) coin((i - (across - 1) / 2) * 15 + (rnd(i + row * 9) - .5) * 4, -8 - row * 13, 9);
      }
    }
    c.restore();
  }
};

MINIGAMES.push({
  name: "Guard the castle",
  about: "Five people want to get into your castle of gold. Read each ID card, then accept the ones who'll add to your gold and reject the ones who'll steal it.",
  scene: castle
});
