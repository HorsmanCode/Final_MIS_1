const $ = (id) => document.getElementById(id);

// ---------- Home page ----------
function showHome() {
  $("home").hidden = false;
  $("home-card").classList.remove("out");
  window.scrollTo(0, 0);
  $("start").focus({ preventScroll: true });
}

// The problem page comes first, every visit. Continue plays the opening on someone's
// first visit only, then the home page. If the browser blocks storage, the opening plays every time.
let seen = false;
try { seen = localStorage.getItem("seenIntro") === "yes"; } catch {}
$("go").focus({ preventScroll: true });
$("go").onclick = () => {
  $("problem").hidden = true;
  if (seen) {
    showHome();
  } else {
    playIntro(() => {
      seen = true;
      try { localStorage.setItem("seenIntro", "yes"); } catch {}
      showHome();
    });
  }
};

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
