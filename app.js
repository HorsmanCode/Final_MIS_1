const $ = (id) => document.getElementById(id);
const questions = CATEGORIES.flatMap((c) => c.questions.map((q) => ({ ...q, category: c.name })));
const ANSWER_MS = 800; // bounce or shiver
const OUT_MS = 400;    // fade out
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let answers = questions.map(() => null); // true = yes, false = no, null = not answered
let current = 0;
let goal = "";
let busy = false; // true while a question is animating, so extra clicks are ignored

// Visitors type their goal, so escape it before putting it in HTML.
function escapeHtml(s) {
  const el = document.createElement("div");
  el.textContent = s;
  return el.innerHTML;
}

const scoreOf = (name) => questions.filter((q, i) => q.category === name && answers[i]).length;
const total = () => answers.filter(Boolean).length;

function verdict(score) {
  const share = score / questions.length;
  if (share >= 0.8) return "Your environment is pushing you toward your goals.";
  if (share >= 0.5) return "Your environment helps in some ways and gets in the way in others.";
  return "Your environment is making your goals harder to reach.";
}

// Play a reaction ("bounce", "shiver" or none), fade to black, then run `after`.
function leave(el, reaction, after) {
  if (busy) return;
  busy = true;
  el.classList.remove("fade");
  if (reaction) el.classList.add(reaction);
  setTimeout(() => {
    if (reaction) el.classList.remove(reaction);
    el.classList.add("out");
    setTimeout(() => {
      el.classList.remove("out");
      busy = false;
      after();
    }, OUT_MS);
  }, reaction && !reduceMotion.matches ? ANSWER_MS : 0);
}

// ---------- Home page ----------
function showHome() {
  for (const id of ["start", "question", "results"]) $(id).hidden = true;
  $("game-note").textContent = "";
  $("home").hidden = false;
  startHyperspace();
  window.scrollTo(0, 0);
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

$("quiz").onclick = () =>
  leave($("home"), "", () => {
    $("home").hidden = true;
    $("goal-form").classList.add("fade");
    $("start").hidden = false;
  });

// The game has no content yet. Replace this when it does.
$("game").onclick = () => {
  $("game-note").textContent = "The game is coming soon.";
};

// ---------- Quiz start ----------
$("to-home").onclick = () => leave($("goal-form"), "", showHome);

$("goal-form").addEventListener("submit", (e) => {
  e.preventDefault();
  goal = $("goal").value.trim();
  leave($("goal-form"), "", () => {
    $("start").hidden = true;
    answers = questions.map(() => null);
    showQuestion(0);
  });
});

// ---------- Questions ----------
function showQuestion(i) {
  current = i;
  const q = questions[i];
  const was = answers[i] === null ? "" : `<p class="note">You answered ${answers[i] ? "yes" : "no"}.</p>`;
  $("results").hidden = true;
  $("question").hidden = false;
  $("question").innerHTML = `
    <div class="fade" id="card">
      <p class="step">${i + 1} of ${questions.length}</p>
      <h2>${q.text}</h2>${was}
      <div class="buttons">
        <button class="choice" id="yes">Yes</button>
        <button class="choice" id="no">No</button>
      </div>
      ${i > 0 ? '<button class="link" id="back">Previous question</button>' : ""}
    </div>`;
  const answer = (value) => {
    if (busy) return;
    answers[i] = value;
    leave($("card"), value ? "bounce" : "shiver", next);
  };
  $("yes").onclick = () => answer(true);
  $("no").onclick = () => answer(false);
  if (i > 0) $("back").onclick = () => leave($("card"), "", () => showQuestion(i - 1));
  $("question").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

// Go to the next unanswered question, or the results when none are left.
function next() {
  let i = answers.findIndex((a, n) => a === null && n > current);
  if (i === -1) i = answers.indexOf(null);
  if (i === -1) showResults();
  else showQuestion(i);
}

// ---------- Results ----------
function showResults() {
  const bars = CATEGORIES.map((c) => {
    const n = scoreOf(c.name);
    const of = c.questions.length;
    return `<div class="bar"><span>${c.name}</span><div class="track"><i style="width:${(n / of) * 100}%"></i></div><span>${n}/${of}</span></div>`;
  }).join("");
  // Weakest category first, so the first tip is the best place to start.
  const todo = questions.filter((q, i) => answers[i] === false)
    .sort((a, b) => scoreOf(a.category) - scoreOf(b.category));
  const tips = todo.length
    ? `<h3>What to change, starting with your weakest area</h3>
       <p>Start with just the first one this week.</p>
       <ol class="todo">${todo.map((q) => `<li>${q.tip}
         <details><summary>Why this works (${q.category})</summary>
           <p><strong>What research found:</strong> ${q.evidence}</p>
           <p><strong>Keep in mind:</strong> ${q.limits}</p>
           <p>Source: <a href="${q.url}" target="_blank" rel="noopener">${q.source}</a></p>
         </details></li>`).join("")}</ol>`
    : "<p>You said yes to everything. Check again when your goal or surroundings change.</p>";
  $("panel").innerHTML = `
    ${goal ? `<p class="step">Your goal: ${escapeHtml(goal)}</p>` : ""}
    <p class="score">${total()} <small>out of ${questions.length}</small></p>
    <h2>${verdict(total())}</h2>
    ${bars}
    ${tips}
    <p class="note">This score is a way to reflect. It hasn't been scientifically tested, and it doesn't measure you as a person.</p>
    <div class="buttons">
      <button class="primary" id="copy">Copy my results</button>
      <button id="print">Print</button>
      <button id="again">Start over</button>
      <button id="finish">Home</button>
    </div>`;
  drawTree();
  $("question").hidden = true;
  $("results").classList.add("fade");
  $("results").hidden = false;
  $("results").focus({ preventScroll: true });
  window.scrollTo(0, 0);

  $("copy").onclick = async () => {
    const text = [
      `Environment score: ${total()}/${questions.length}`,
      ...CATEGORIES.map((c) => `${c.name}: ${scoreOf(c.name)}/${c.questions.length}`),
      "",
      ...questions.map((q, i) => `${answers[i] ? "Yes" : "No"}: ${q.text}`)
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      $("copy").textContent = "Copied";
    } catch {
      $("copy").textContent = "Couldn't copy, try Print";
    }
  };
  $("print").onclick = () => window.print();
  $("finish").onclick = () => leave($("results"), "", showHome);
  $("again").onclick = () =>
    leave($("results"), "", () => {
      answers = questions.map(() => null);
      showQuestion(0);
    });
}

// ---------- Tree ----------
function drawTree() {
  const ROW = 34, GAP = 16, X = { root: 12, cat: 150, q: 300 };
  const paths = [], nodes = [];
  const curve = (x1, y1, x2, y2, cls) =>
    paths.push(`<path class="${cls}" d="M${x1} ${y1} C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}"/>`);
  let y = 24, n = 0;
  const height = questions.length * ROW + (CATEGORIES.length - 1) * GAP + 16;
  const rootY = height / 2;

  CATEGORIES.forEach((c) => {
    const catY = y + ((c.questions.length - 1) * ROW) / 2;
    curve(X.root + 62, rootY, X.cat, catY, "");
    c.questions.forEach((q) => {
      const cls = answers[n] ? "yes" : "no";
      curve(X.cat + 88, catY, X.q - 10, y, cls);
      nodes.push(`<circle class="${cls}" cx="${X.q}" cy="${y}" r="10"/>
        <text class="mark" x="${X.q}" y="${y + 4.5}" text-anchor="middle" font-size="12">${answers[n] ? "✓" : "✕"}</text>
        <text x="${X.q + 18}" y="${y + 5}" font-size="15">${q.short}</text>`);
      y += ROW;
      n++;
    });
    nodes.push(`<text x="${X.cat + 6}" y="${catY + 5}" font-size="16" font-weight="600">${c.name}</text>`);
    y += GAP;
  });
  nodes.push(`<text x="${X.root}" y="${rootY - 3}" font-size="17" font-weight="700">Your</text>
    <text x="${X.root}" y="${rootY + 16}" font-size="17" font-weight="700">goal</text>`);
  const said = questions.map((q, i) => `${q.short}: ${answers[i] ? "yes" : "no"}`).join(", ");
  $("tree").innerHTML = `<svg viewBox="0 0 470 ${height}" role="img" aria-label="Tree of your answers. ${said}">${paths.join("")}${nodes.join("")}</svg>`;
}
