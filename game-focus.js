// Mini game 2: the typewriter and the phone (focus).
const PASSAGE = "Focus is choosing one thing and staying with it. When my phone is out of reach, my mind has room to think. Every interruption costs me time, because I have to find my place again. I do not need more hours in the day. I need fewer things pulling at the hours I have. I will protect my attention and finish what I start.";
const BUZZES = 6;      // how many times the phone buzzes
const BUZZ_PAUSE = 3;  // seconds of quiet between buzzes
const TUNNEL_SECONDS = 8;
const PULLS = ["just 5 minutes", "one more video", "keep scrolling", "who texted?", "refresh", "one more", "you up?", "watch next"];

const focusGame = {
  enter() {
    this.level = 0;      // how many buzzes so far
    this.buzzing = 0;    // seconds left in this buzz
    this.started = null;
    this.mode = "type";  // type, ring, tunnel, done
    this.tap = 0;
    this.roll = 0;
    const words = PASSAGE.split(" ").map((w, i, all) =>
      `<span class="w">${[...w].map((ch) => `<i>${ch}</i>`).join("")}</span>${i < all.length - 1 ? "<i> </i>" : ""}`).join("");
    const el = document.createElement("div");
    el.className = "g-type";
    el.innerHTML = `
      <p class="g-hud"><span>Speed</span> <b id="g-wpm">0</b> wpm <span>Accuracy</span> <b id="g-acc">100</b>%</p>
      <label class="g-paper"><span class="g-sr">Type this message: ${PASSAGE}</span>
        <div class="g-words" aria-hidden="true">${words}</div>
        <textarea maxlength="${PASSAGE.length}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea>
      </label>
      <p class="g-tip" role="status">Start typing the message. Don't let anything distract you.</p>
      <button class="g-phone" aria-label="Phone" disabled><span class="g-screen"><b></b><span></span></span></button>`;
    G.ui.append(el);
    this.el = el;
    this.chars = [...el.querySelectorAll(".g-words i")];
    this.input = el.querySelector("textarea");
    this.phone = el.querySelector(".g-phone");
    this.input.oninput = () => this.typed();
    this.input.onpaste = this.input.ondrop = (e) => e.preventDefault();
    this.input.onfocus = this.input.onclick = () => this.input.setSelectionRange(9999, 9999);
    this.phone.onclick = () => this.pickUp();
    this.phone.querySelector("b").textContent = "0";
    this.paint();
    this.input.focus({ preventScroll: true });
  },

  typed() {
    if (this.mode !== "type") return;
    Sound.start();
    if (!this.started) {
      this.started = G.t;
      this.el.querySelector(".g-tip").textContent = "";
      G.after(3.5, () => this.buzz());
    }
    this.tap = 1;
    this.tapKey = Math.floor(Math.random() * 30);
    Sound.tone(1500 + Math.random() * 500, .04, "square", .035, 700);
    this.input.setSelectionRange(9999, 9999);
    this.paint();
    if (this.input.value.length >= PASSAGE.length) { // a very fast typist: the phone gives it everything
      this.level = BUZZES - 1;
      this.buzz();
    }
  },
  paint() {
    const v = this.input.value;
    let good = 0;
    this.chars.forEach((ch, i) => {
      const ok = v[i] === PASSAGE[i];
      if (i < v.length && ok) good++;
      ch.className = i < v.length ? (ok ? "ok" : "no") : i === v.length ? "at" : "";
    });
    const minutes = this.started ? Math.max(.03, (G.t - this.started) / 60) : 1;
    document.getElementById("g-wpm").textContent = Math.round(good / 5 / minutes);
    document.getElementById("g-acc").textContent = v.length ? Math.round((good / v.length) * 100) : 100;
    // Keep the line being typed in view.
    const at = this.chars[Math.min(v.length, this.chars.length - 1)], box = this.el.querySelector(".g-words");
    box.scrollTop = Math.max(0, at.offsetTop - box.clientHeight * .4);
  },

  buzz() {
    if (this.mode !== "type" || this.buzzing > 0 && this.level < BUZZES - 1) return;
    this.level++;
    const power = this.level / BUZZES;
    this.buzzing = .9 + power * 1.8;
    this.phone.querySelector("b").textContent = ["1", "4", "12", "38", "76", "99+"][this.level - 1];
    this.phone.style.setProperty("--grow", 1 + power * .35);
    this.phone.classList.add("lit");
    Sound.buzz(this.buzzing, .04 + power * .3);
    try { navigator.vibrate(this.buzzing * 1000); } catch {}
    if (this.level >= BUZZES) this.ring();
    else G.after(this.buzzing + BUZZ_PAUSE, () => this.buzz());
  },
  // Full power. The only way out is to pick up the phone.
  ring() {
    this.mode = "ring";
    this.input.blur();
    this.input.disabled = true;
    this.phone.disabled = false;
    this.phone.classList.add("ring");
    this.phone.setAttribute("aria-label", "Pick up the phone");
    this.phone.querySelector(".g-screen > span").textContent = "Pick me up!";
    this.el.querySelector(".g-tip").textContent = "It won't stop! Pick up the phone.";
    const again = () => {
      if (this.mode !== "ring") return;
      this.buzzing = 2.2;
      Sound.buzz(2, .34);
      try { navigator.vibrate(2000); } catch {}
      G.after(2.1, again);
    };
    G.after(this.buzzing, again);
  },
  pickUp() {
    if (this.mode !== "ring") return;
    this.mode = "tunnel";
    this.tunnelStart = G.t;
    this.buzzing = 0;
    G.shake = 0;
    G.ui.innerHTML = "";
    Sound.tone(90, TUNNEL_SECONDS, "sine", .2, 170);
    Sound.tone(93, TUNNEL_SECONDS, "sine", .2, 180);
    try { navigator.vibrate(0); } catch {}
    G.after(TUNNEL_SECONDS, () => {
      this.mode = "done";
      const total = PASSAGE.length, wrote = this.input.value.length;
      G.card({
        cls: "g-purple",
        kicker: `You wrote ${Math.min(100, Math.round((wrote / total) * 100))}% of your message`,
        title: "Protect your focus",
        body: `<p>One buzz was easy to ignore. But each one took a little more of your attention, until the phone had all of it.</p>
          <p>You don't need more willpower. You need <b>fewer distractions</b>. Before you start work, silence your phone and put it in another room.</p>`,
        button: "Back to the stairs",
        onClick: () => stairs.finishGame()
      });
    });
  },

  update(dt) {
    this.tap = Math.max(0, this.tap - dt * 8);
    if (this.mode === "tunnel" || this.mode === "done") return;
    const was = this.buzzing;
    this.buzzing = Math.max(0, this.buzzing - dt);
    const power = this.level / BUZZES;
    if (this.buzzing > 0) {
      G.shake = 1 + power * power * 13;
      this.phone.classList.add("buzzing");
      this.roll -= dt;
      if (this.roll <= 0 && !G.calm) { // letters roll around
        this.roll = .11;
        const far = power * power * 46, turn = power * power * 260;
        for (const ch of this.chars) ch.style.transform = `translate(${(Math.random() - .5) * far}px, ${(Math.random() - .5) * far}px) rotate(${(Math.random() - .5) * turn}deg)`;
      }
    } else if (was > 0) {
      this.phone.classList.remove("buzzing");
      for (const ch of this.chars) ch.style.transform = "";
    }
  },

  draw() {
    if (this.mode === "tunnel" || this.mode === "done") return this.drawTunnel();
    const c = G.ctx, x = G.w / 2, s = clamp(G.w / 720, .55, 1), desk = 560;
    sky("#26196b", "#4a2fb8", "#8a4be0");
    rays(x, 300, "rgba(255,255,255,.04)");
    // Window
    if (G.w > 900) for (const wx of [G.w * .09, G.w * .91]) {
      rect("#17104d", wx - 60, 110, 120, 180, 8);
      rect("#3f8cff", wx - 50, 120, 46, 160, 4, 0);
      rect("#3f8cff", wx + 4, 120, 46, 160, 4, 0);
    }
    poly("#8a4b22", [[-60, desk], [G.w + 60, desk], [G.w + 60, G.h + 60], [-60, G.h + 60]]);
    poly("#b9672f", [[-60, desk], [G.w + 60, desk], [G.w + 60, desk + 34], [-60, desk + 34]]);
    for (let i = 0; i < 12; i++) rect("#7a411c", rnd(i) * G.w, desk + 50 + rnd(i + 30) * 100, 90 + rnd(i + 60) * 120, 5, 3, 0);

    // Typewriter: the carriage slides as you type
    const slide = 34 - ((this.input.value.length % 40) / 40) * 68;
    c.save();
    c.translate(x, desk + 100);
    c.scale(s, s);
    rect("#ffffff", -120 + slide, -300, 240, 130, 4);
    for (let i = 0; i < 4; i++) rect("#c7cbe6", -96 + slide, -282 + i * 22, i === 3 ? 90 : 190, 7, 3, 0);
    rect("#2c2c48", -178 + slide, -202, 356, 40, 18);
    circle("#ffc928", -184 + slide, -182, 22);
    circle("#ffc928", 184 + slide, -182, 22);
    poly("#19b5d8", [[-160, -172], [160, -172], [206, 30], [-206, 30]]);
    poly("#4fdcf5", [[-156, -168], [156, -168], [166, -126], [-166, -126]], 0);
    rect(INK, -70, -160, 140, 26, 12, 0);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) {
      const down = this.tap > 0 && this.tapKey === r * 10 + i ? 7 : 0;
      circle(down ? "#ffe600" : "#f5f6ff", (i - 4.5) * (29 + r * 3), -92 + r * 35 + down, 12, 3);
    }
    rect("#f5f6ff", -90, 4, 180, 16, 8, 3);
    c.restore();
  },

  drawTunnel() {
    const c = G.ctx, age = G.t - this.tunnelStart, turn = G.calm ? 0 : age * 1.1;
    const reach = Math.hypot(G.w, G.h) / 2 + 80, ARMS = 12;
    c.fillStyle = "#1a0b52";
    c.fillRect(-60, -60, G.w + 120, G.h + 120);
    c.save();
    c.translate(G.w / 2, G.h / 2);
    for (let a = 0; a < ARMS; a++) {
      c.fillStyle = ["#7a2bff", "#19b8ff", "#ff4fa3"][a % 3];
      c.beginPath();
      for (const edge of [0, 1]) for (let i = 0; i <= 40; i++) {
        const k = (edge ? 40 - i : i) / 40, r = 6 * Math.exp(k * Math.log(reach / 6));
        const ang = (a / ARMS) * Math.PI * 2 + (edge * Math.PI) / ARMS + Math.log(r) * 1.5 - turn;
        c.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      c.fill();
    }
    for (let i = 0; i < 9; i++) { // rings rushing toward you
      const k = ((i / 9 + (G.calm ? 0 : age * .16)) % 1), r = 8 * Math.exp(k * Math.log(reach / 8));
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.lineWidth = r * .16;
      c.strokeStyle = `rgba(18, 6, 60, ${.5 * k})`;
      c.stroke();
    }
    const hole = c.createRadialGradient(0, 0, 0, 0, 0, 150);
    hole.addColorStop(0, "#0a0428");
    hole.addColorStop(1, "rgba(10,4,40,0)");
    c.fillStyle = hole;
    c.fillRect(-150, -150, 300, 300);
    if (this.mode === "tunnel") PULLS.forEach((text, i) => { // the things that pull you in
      const k = (age - i * .85) / 2.4;
      if (k < 0 || k > 1) return;
      const a = i * 2.4, r = k * k * Math.min(G.w, G.h) * .5;
      c.save();
      c.globalAlpha = Math.sin(k * Math.PI);
      c.translate(Math.cos(a) * r * .7, Math.sin(a) * r);
      c.font = `italic 900 ${16 + k * Math.min(40, G.w * .06)}px Impact, "Arial Black", sans-serif`;
      c.textAlign = "center";
      c.lineWidth = 8;
      c.lineJoin = "round";
      c.strokeStyle = INK;
      c.strokeText(text.toUpperCase(), 0, 0);
      c.fillStyle = "#fff";
      c.fillText(text.toUpperCase(), 0, 0);
      c.restore();
    });
    c.restore();
    c.fillStyle = `rgba(10,4,40,${clamp(1 - age * 1.5)})`;
    c.fillRect(-60, -60, G.w + 120, G.h + 120);
  }
};

MINIGAMES.push({
  name: "Stay focused",
  about: "You have one job: type the message on your typewriter. Just ignore the phone.",
  scene: focusGame
});
