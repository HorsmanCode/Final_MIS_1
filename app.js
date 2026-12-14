const $ = (id) => document.getElementById(id);

// ---------- Home page ----------
function showHome() {
  $("home").hidden = false;
  $("home-card").classList.remove("out");
  startHyperspace();
  window.scrollTo(0, 0);
  $("start").focus({ preventScroll: true });
}

// Play the opening on someone's first visit only. If the browser blocks storage, play it every time.
let seen = false;
try { seen = localStorage.getItem("seenIntro") === "yes"; } catch {}
if (seen) {
  showHome();
} else {
  playIntro(() => {
    try { localStorage.setItem("seenIntro", "yes"); } catch {}
    showHome();
  });
}

$("replay").onclick = () => {
  $("home").hidden = true;
  playIntro(showHome);
};

// Fade the home page out, then open the game.
let starting = false;
$("start").onclick = () => {
  if (starting) return;
  starting = true;
  $("home-card").classList.remove("fade");
  $("home-card").classList.add("out");
  setTimeout(() => {
    starting = false;
    $("home").hidden = true;
    $("home-card").classList.replace("out", "fade");
    G.open("");
  }, 400); // matches .out in styles.css
};
