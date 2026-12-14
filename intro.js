// The grand opening: "A tree falls the way it leans." Two saplings lean opposite ways through the
// game's three themes (social, focus, consistency). Then the theme names merge into the word "environment"
// and the rest of the title rolls in around it. The scenes are timed in styles.css.
// playIntro(done) runs it and calls done() once, when it ends or is skipped.
function playIntro(done) {
  const MERGE_MS = 13600;             // when the themes start to merge (after the scenes in styles.css)
  const FLIGHT_MS = 3000;             // how long the merge takes
  const FORMED_MS = MERGE_MS + 2700;  // when "environment" appears
  const TITLE_MS = FORMED_MS + 1100;  // when the rest of the title rolls in
  const END_MS = TITLE_MS + 5000;     // when the opening ends
  const FADE_MS = 1000;               // matches .intro.leaving in styles.css
  const PARTICLES = 8000;

  const intro = document.getElementById("intro");
  const canvas = document.getElementById("particles");
  const word = document.getElementById("environment");
  const skip = document.getElementById("skip");
  const ctx = canvas.getContext("2d");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const timers = [];
  let particles = [], mergeStart, frame, w, h, ended = false;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  // Pick random points that lie on the letters of a piece of text, where it sits on screen.
  function pointsOn(el, count) {
    const box = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    // A margin around the text, so slanted letters that lean past its box aren't cut off.
    const pad = Math.ceil(parseFloat(style.fontSize) * 0.4);
    const off = document.createElement("canvas");
    off.width = Math.max(1, Math.ceil(box.width) + pad * 2);
    off.height = Math.max(1, Math.ceil(box.height) + pad * 2);
    const o = off.getContext("2d");
    o.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const text = style.textTransform === "uppercase" ? el.textContent.toUpperCase() : el.textContent;
    const m = o.measureText(text);
    const rise = m.fontBoundingBoxAscent, drop = m.fontBoundingBoxDescent;
    o.fillText(text, pad + (box.width - m.width) / 2, pad + (box.height - rise - drop) / 2 + rise);
    const data = o.getImageData(0, 0, off.width, off.height).data;
    const inked = [];
    for (let i = 3; i < data.length; i += 4) if (data[i] > 128) inked.push((i - 3) / 4);
    if (!inked.length) return [];
    return Array.from({ length: count }, () => {
      const p = inked[Math.floor(Math.random() * inked.length)];
      return [box.left - pad + (p % off.width), box.top - pad + Math.floor(p / off.width)];
    });
  }

  function merge() {
    intro.classList.add("merging"); // hides the real text as the particles take over
    const names = [...intro.querySelectorAll(".name")];
    const each = Math.floor(PARTICLES / names.length);
    const goals = pointsOn(word, each * names.length);
    particles = names.flatMap((el, n) =>
      pointsOn(el, each).map(([x, y], i) => {
        const [gx, gy] = goals[n * each + i] ?? [w / 2, h / 2];
        const angle = Math.random() * Math.PI * 2;
        const reach = Math.sqrt(Math.random()) * Math.min(w, h) * 0.45;
        return {
          x, y, gx, gy,
          // Everyone swings through a cloud in the middle on the way.
          mx: w / 2 + Math.cos(angle) * reach,
          my: h / 2 + Math.sin(angle) * reach,
          wait: Math.random() * 0.3,
          color: el.style.color
        };
      })
    );
    frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    mergeStart = mergeStart ?? now;
    const p = (now - mergeStart) / FLIGHT_MS;
    ctx.clearRect(0, 0, w, h);
    // Fade out once the real word has taken over.
    ctx.globalAlpha = Math.max(0, Math.min(1, (1.2 - p) / 0.2));
    for (const d of particles) {
      const u = Math.max(0, Math.min(1, (p - d.wait) / 0.7));
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      const a = (1 - e) * (1 - e), b = 2 * e * (1 - e), c = e * e;
      ctx.fillStyle = d.color;
      ctx.fillRect(a * d.x + b * d.mx + c * d.gx, a * d.y + b * d.my + c * d.gy, 3.4, 3.4);
    }
    if (p < 1.2) frame = requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, w, h);
  }

  const onKey = (e) => { if (e.key === "Escape") end(); };
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));

  function end() {
    if (ended) return;
    ended = true;
    timers.forEach(clearTimeout);
    window.removeEventListener("keydown", onKey);
    intro.classList.add("leaving");
    setTimeout(() => {
      cancelAnimationFrame(frame);
      ctx.clearRect(0, 0, w, h);
      window.removeEventListener("resize", resize);
      intro.hidden = true;
      intro.className = "intro";
      done();
    }, FADE_MS);
  }

  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("keydown", onKey);
  skip.onclick = end;
  // Restart the CSS scenes from the beginning (for Replay opening).
  intro.className = "intro";
  void intro.offsetWidth;
  intro.hidden = false;
  if (still) {
    // For people who have asked for less motion: no flying, just fades.
    at(MERGE_MS, () => intro.classList.add("merging", "formed", "arrived"));
    at(MERGE_MS + 4500, end);
  } else {
    at(MERGE_MS, merge);
    at(FORMED_MS, () => intro.classList.add("formed"));
    at(TITLE_MS, () => intro.classList.add("arrived"));
    at(END_MS, end);
  }
}
