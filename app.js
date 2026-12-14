const $ = (id) => document.getElementById(id);

// The order: the teacher's sample card (name and problem) → the opening (first visit only)
// → the Fortnite home page → the game.

// ---------- Home page ----------
// game.js calls showHome() when someone leaves the game.
function showHome() {
  $("home").hidden = false;
  $("home-card").classList.remove("out");
  window.scrollTo(0, 0);
  $("start").focus({ preventScroll: true });
}

// ---------- First page: the sample card ----------
// The solution card plays the opening on someone's first visit, then shows the home page.
// After that it goes straight to the home page. If the browser blocks storage, the opening plays every time.
let seen = false;
try { seen = localStorage.getItem("seenIntro") === "yes"; } catch {}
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

// The presentation's solution card links to #play: skip straight to the home page and its Start button.
if (location.hash === "#play") {
  $("problem").hidden = true;
  showHome();
} else {
  $("go").focus({ preventScroll: true });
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
