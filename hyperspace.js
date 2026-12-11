// The faint hyperspace jump behind the home page.
// startHyperspace() runs it until the home page is hidden.
// To make it fainter or brighter, change the opacity of #hyperspace in styles.css.
let hyperspaceRunning = false;

function startHyperspace() {
  const COUNT = 420;    // how many streaks
  const SPEED = 0.38;   // how fast you fly
  const LENGTH = 0.22;  // how far each streak stretches
  const COLORS = ["#ffffff", "#cfe6ff", "#8cc4ff", "#5c9dff"];

  const home = document.getElementById("home");
  const canvas = document.getElementById("hyperspace");
  const ctx = canvas.getContext("2d");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let w, h, scale, last;

  // z is distance: 1 is far away, 0 is right beside you.
  const streaks = Array.from({ length: COUNT }, (_, i) => {
    const angle = Math.random() * Math.PI * 2;
    const out = 0.06 + Math.sqrt(Math.random()) * 0.9; // leaves the very middle clear
    return { x: Math.cos(angle) * out, y: Math.sin(angle) * out, z: Math.random(), color: COLORS[i % COLORS.length] };
  });

  function fit() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (w === window.innerWidth && h === window.innerHeight) return;
    w = window.innerWidth;
    h = window.innerHeight;
    scale = Math.hypot(w, h) * 0.3;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineCap = "round";
  }

  function line(s, from, to, alpha, width) {
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(w / 2 + (s.x / from) * scale, h / 2 + (s.y / from) * scale);
    ctx.lineTo(w / 2 + (s.x / to) * scale, h / 2 + (s.y / to) * scale);
    ctx.stroke();
  }

  function paint(dt) {
    fit();
    ctx.clearRect(0, 0, w, h);
    // A soft blue glow at the point you're flying toward.
    const glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, scale);
    glow.addColorStop(0, "rgba(92, 157, 255, .55)");
    glow.addColorStop(1, "rgba(92, 157, 255, 0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    for (const s of streaks) {
      s.z -= SPEED * dt;
      if (s.z < 0.04) s.z = 1;
      const bright = Math.min(1, (1 - s.z) * 1.6); // fades in from far away
      const width = Math.min(2.6, 0.5 / s.z);
      ctx.strokeStyle = s.color;
      line(s, s.z + LENGTH, s.z, bright * 0.35, width * 0.6); // the long tail
      line(s, s.z + LENGTH * 0.4, s.z, bright, width);        // the bright front
    }
  }

  // People who have asked for less motion get a still picture.
  if (still) return paint(0);
  if (hyperspaceRunning) return;
  hyperspaceRunning = true;
  requestAnimationFrame(function loop(now) {
    if (home.hidden) {
      hyperspaceRunning = false;
      return;
    }
    paint(Math.min(0.05, (now - (last ?? now)) / 1000));
    last = now;
    requestAnimationFrame(loop);
  });
}
