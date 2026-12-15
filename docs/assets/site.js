/* BlockSAT site script. Edit CONFIG, not the code below it. */
var CONFIG = {
  // Optional: the address of a hosted version with accounts and leaderboards
  // (for example "https://app.blocksat.app"). When set, "Play with an account" links appear.
  webAppUrl: "",
  repo: "EshunBurge/BlockSAT.app",
  instagram: "https://www.instagram.com/blocksat.app/"
};

(function () {
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var script = document.currentScript;
  var ROOT = (script && script.getAttribute("data-root")) || "./";

  if (CONFIG.webAppUrl) $$("[data-web-app]").forEach(function (el) { if (el.tagName === "A") el.setAttribute("href", CONFIG.webAppUrl); el.hidden = false; });
  $$("[data-instagram]").forEach(function (el) { el.setAttribute("href", CONFIG.instagram); });
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* Header state and scroll progress */
  var header = document.querySelector("header.top"), bar = document.getElementById("progress-bar");
  function onScroll() {
    var y = window.scrollY || 0;
    if (header) header.classList.toggle("scrolled", y > 8);
    if (bar) { var h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, y / h) : 0) + ")"; }
  }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* Reveal on scroll */
  var revealEls = $$(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else revealEls.forEach(function (el) { el.classList.add("in"); });

  /* Count-up numbers. data-count="15", or data-engine="generators|skills|passages" read from the live engine. */
  function engineNumber(k) {
    var B = window.BlockSAT; if (!B) return null;
    if (k === "generators") return B.GENERATORS.length;
    if (k === "skills") return B.MATH_SKILLS.length + B.READING_SKILLS.length;
    if (k === "passages") return B.READING_PASSAGE_COUNT;
    return null;
  }
  function runCount(el) {
    var to = el.dataset.engine ? engineNumber(el.dataset.engine) : Number(el.dataset.count);
    if (to == null || isNaN(to)) return;
    if (reduce) { el.textContent = to; return; }
    var t0 = performance.now(), dur = 1100;
    (function step(t) { var p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0);
  }
  var counters = $$("[data-count],[data-engine]");
  if ("IntersectionObserver" in window && counters.length) {
    var io2 = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { runCount(e.target); io2.unobserve(e.target); } }); }, { threshold: 0.6 });
    counters.forEach(function (c) { io2.observe(c); });
  } else counters.forEach(runCount);

  /* Rotating topic word */
  $$("[data-rotate]").forEach(function (el) {
    var words = el.dataset.rotate.split("|"), i = 0;
    if (reduce) { el.textContent = words[0]; return; }
    setInterval(function () {
      el.classList.add("out");
      setTimeout(function () { i = (i + 1) % words.length; el.textContent = words[i]; el.classList.remove("out"); }, 280);
    }, 2400);
  });

  /* Pointer effects: card tilt and magnetic buttons (fine pointers only) */
  if (!reduce && window.matchMedia && matchMedia("(pointer: fine)").matches) {
    $$(".tilt").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.transform = "perspective(1100px) rotateY(" + (x * 5) + "deg) rotateX(" + (-y * 4) + "deg)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
    $$(".btn-gold").forEach(function (b) {
      b.addEventListener("pointermove", function (e) { var r = b.getBoundingClientRect(); b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * .12) + "px," + ((e.clientY - r.top - r.height / 2) * .18) + "px)"; });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }

  /* Pipeline steps light up one after another */
  $$(".pipeline").forEach(function (p) {
    var steps = $$("li", p);
    function run() { steps.forEach(function (s, i) { setTimeout(function () { s.classList.add("lit"); }, reduce ? 0 : i * 650); }); }
    if ("IntersectionObserver" in window) { var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { run(); o.disconnect(); } }, { threshold: .3 }); o.observe(p); } else run();
  });

  /* Service worker, update notice and install prompt */
  var deferred = null, installBtns = $$("[data-install]");
  var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone;
  function showInstall(v) { installBtns.forEach(function (b) { b.hidden = !v || standalone; }); }
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; showInstall(true); });
  window.addEventListener("appinstalled", function () { deferred = null; showInstall(false); });
  installBtns.forEach(function (b) { b.addEventListener("click", function () { if (deferred) { deferred.prompt(); deferred.userChoice.finally(function () { deferred = null; showInstall(false); }); } }); });
  var isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  $$("[data-ios-hint]").forEach(function (el) { el.hidden = !(isIos && !standalone); });

  function toast(msg, action, fn) {
    var t = document.createElement("div"); t.className = "site-toast"; t.setAttribute("role", "status");
    var s = document.createElement("span"); s.textContent = msg; t.appendChild(s);
    if (action) { var b = document.createElement("button"); b.type = "button"; b.textContent = action; b.addEventListener("click", fn); t.appendChild(b); }
    document.body.appendChild(t); return t;
  }
  var wantReload = false;
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register(ROOT + "sw.js").then(function (reg) {
        function offer(worker) { toast("A new version is ready.", "Reload", function () { wantReload = true; worker.postMessage("SKIP_WAITING"); }); }
        if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
        reg.addEventListener("updatefound", function () {
          var w = reg.installing; if (!w) return;
          w.addEventListener("statechange", function () { if (w.state === "installed" && navigator.serviceWorker.controller) offer(w); });
        });
      }).catch(function () { /* offline support is optional */ });
      // Reload only after the person chose to update, never on the first visit or mid-game.
      navigator.serviceWorker.addEventListener("controllerchange", function () { if (wantReload) location.reload(); });
    });
  }
})();

/* Practice round on the home page, powered by the real question engine. */
(function () {
  if (!document.getElementById("demo")) return;
  var COLS = 8, ROWS = 6;
  var SHAPES = [
    { name: "bar", cells: [[1, 1, 1]], color: "#f3cd97" },
    { name: "L", cells: [[1, 0], [1, 0], [1, 1]], color: "#e6b170" },
    { name: "square", cells: [[1, 1], [1, 1]], color: "#cf9a5c" }
  ];
  var FALLBACK = [
    { prompt: "Solve for x: 3(x + 2) − 4 = 17", choices: ["3", "5", "7", "9"], correctIndex: 1, explanation: "3(5 + 2) − 4 = 17.", skill: "ALGEBRA", level: 3 },
    { prompt: "A jacket costs $80 and is discounted 25%. What is the sale price?", choices: ["$20", "$55", "$60", "$75"], correctIndex: 2, explanation: "25% of $80 is $20, so the sale price is $60.", skill: "WORD_PROBLEMS", level: 2 }
  ];
  var LABELS = { ALGEBRA: "Algebra", GEOMETRY: "Geometry", ADVANCED_MATH: "Advanced math", FUNCTIONS: "Functions", DATA_ANALYSIS: "Data analysis", WORD_PROBLEMS: "Word problems", STATISTICS: "Statistics", MAIN_IDEA: "Main idea", AUTHORS_PURPOSE: "Author's purpose", VOCABULARY: "Vocabulary in context", INFERENCE: "Inference", EVIDENCE: "Evidence", COMMAND_OF_EVIDENCE: "Command of evidence" };

  var $ = function (id) { return document.getElementById(id); };
  var elPrompt = $("prompt"), elPassage = $("passage"), elChoices = $("choices"), elFeedback = $("feedback"), elMeta = $("demo-meta");
  var elTray = $("tray"), elBoard = $("board"), elNext = $("next"), elNote = $("board-note");
  var solved = false, grid, cells = [], pieceBtns = [], seed = Number((location.search.match(/[?&]seed=(\d+)/) || [])[1]) || Math.floor(Math.random() * 1e9), serial = 0, cur;
  var LOCK = '<svg class="lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

  function resetBoard() {
    grid = [];
    for (var r = 0; r < ROWS; r++) grid.push(new Array(COLS).fill(null));
    [0, 1, 5, 6, 7].forEach(function (c) { grid[ROWS - 1][c] = "#6f5a3d"; });
    [0, 7].forEach(function (c) { grid[ROWS - 2][c] = "#6f5a3d"; });
    draw();
  }
  function draw(newCells) {
    if (!cells.length) for (var i = 0; i < ROWS * COLS; i++) { var d = document.createElement("div"); d.className = "cell"; elBoard.appendChild(d); cells.push(d); }
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
      var el = cells[r * COLS + c], color = grid[r][c];
      el.className = "cell" + (color ? " f" : "");
      if (color) el.style.setProperty("--c", color);
      if (newCells && newCells.indexOf(r * COLS + c) > -1) el.classList.add("new");
    }
  }
  function fits(shape, r, c) {
    var h = shape.length, w = shape[0].length, supported = false;
    if (r + h > ROWS || c + w > COLS) return false;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      if (!shape[y][x]) continue;
      if (grid[r + y][c + x]) return false;
      if (r + y === ROWS - 1 || grid[r + y + 1][c + x]) supported = true;
    }
    return supported;
  }
  function place(piece) {
    var shape = piece.cells;
    for (var r = ROWS - shape.length; r >= 0; r--) for (var c = 0; c <= COLS - shape[0].length; c++) {
      if (!fits(shape, r, c)) continue;
      var touched = [];
      for (var y = 0; y < shape.length; y++) for (var x = 0; x < shape[0].length; x++) if (shape[y][x]) { grid[r + y][c + x] = piece.color; touched.push((r + y) * COLS + c + x); }
      draw(touched); clearRows(); return true;
    }
    return false;
  }
  function clearRows() {
    var full = [];
    for (var r = 0; r < ROWS; r++) if (grid[r].every(Boolean)) full.push(r);
    if (!full.length) { elNote.textContent = "Placed."; return; }
    full.forEach(function (r) { for (var c = 0; c < COLS; c++) cells[r * COLS + c].classList.add("flash"); });
    elNote.textContent = full.length === 1 ? "Row cleared." : full.length + " rows cleared.";
    setTimeout(function () { full.forEach(function (r) { grid.splice(r, 1); grid.unshift(new Array(COLS).fill(null)); }); draw(); }, 420);
  }
  function buildTray() {
    elTray.innerHTML = ""; pieceBtns = [];
    SHAPES.forEach(function (p) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "piece"; b.setAttribute("aria-disabled", "true"); b.setAttribute("aria-label", "Locked " + p.name + " piece");
      var shape = document.createElement("div");
      shape.className = "shape"; shape.style.gridTemplateColumns = "repeat(" + p.cells[0].length + ", 13px)"; shape.style.setProperty("--c", p.color);
      p.cells.forEach(function (row) { row.forEach(function (v) { var i = document.createElement("i"); if (!v) i.className = "off"; shape.appendChild(i); }); });
      b.appendChild(shape); b.insertAdjacentHTML("beforeend", LOCK);
      b.addEventListener("click", function () {
        if (!b.classList.contains("unlocked") || b.classList.contains("used")) return;
        if (!place(p)) { resetBoard(); elNote.textContent = "The board was full, so it was reset."; if (!place(p)) return; }
        b.classList.add("used"); b.setAttribute("aria-label", "Placed " + p.name + " piece");
      });
      elTray.appendChild(b); pieceBtns.push(b);
    });
  }
  function makeQuestion() {
    var B = window.BlockSAT;
    if (B) { try { return B.nextQuestion(B.newLearner(), { subject: "MIXED", seed: seed + serial * 7919 }).question; } catch (e) { /* fall through */ } }
    return FALLBACK[serial % FALLBACK.length];
  }
  function loadQuestion() {
    cur = makeQuestion(); solved = false; elNext.hidden = true;
    elMeta.textContent = (LABELS[cur.skill] || "Practice") + ", level " + cur.level;
    elPrompt.textContent = cur.prompt;
    if (cur.passage) { elPassage.textContent = cur.passage; elPassage.hidden = false; } else elPassage.hidden = true;
    elFeedback.className = "feedback"; elFeedback.textContent = "Pick an answer to unlock your pieces.";
    elChoices.innerHTML = "";
    cur.choices.forEach(function (text, i) {
      var b = document.createElement("button"); b.type = "button"; b.className = "choice"; b.textContent = text;
      b.addEventListener("click", function () { answer(i, b); });
      elChoices.appendChild(b);
    });
    buildTray();
  }
  function answer(i, btn) {
    if (solved) return;
    if (i !== cur.correctIndex) { btn.classList.add("wrong"); btn.disabled = true; elFeedback.className = "feedback"; elFeedback.textContent = "Not that one. Try another choice."; return; }
    solved = true; btn.classList.add("right");
    Array.prototype.forEach.call(elChoices.children, function (b) { b.disabled = true; });
    elFeedback.className = "feedback good"; elFeedback.textContent = "Correct. " + cur.explanation.split(" Common mistakes")[0] + " Three pieces unlocked.";
    pieceBtns.forEach(function (b, i2) { setTimeout(function () { b.classList.add("unlocked", "pop"); b.setAttribute("aria-disabled", "false"); b.setAttribute("aria-label", "Place " + SHAPES[i2].name + " piece"); }, 120 * i2); });
    elNext.hidden = false;
  }
  elNext.addEventListener("click", function () { serial++; loadQuestion(); });
  resetBoard(); loadQuestion();
  window.__demoQuestion = function () { return cur; };
})();

/* Download page: finds the latest published desktop release on GitHub. */
(function () {
  var root = document.getElementById("downloads");
  if (!root) return;
  var meta = document.getElementById("release-meta");
  var releasesUrl = "https://github.com/" + CONFIG.repo + "/releases/latest";

  function detectOs() {
    var platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "";
    var ua = navigator.userAgent || "";
    if (/iPhone|iPad|Android/i.test(ua)) return "mobile";
    if (/mac/i.test(platform) || /Mac OS X/.test(ua)) return "mac";
    if (/win/i.test(platform)) return "win";
    if (/linux|x11/i.test(platform) || /Linux/.test(ua)) return "linux";
    return "";
  }

  var os = detectOs();
  var card = os && root.querySelector('[data-os="' + os + '"]');
  if (card) {
    card.classList.add("recommended");
    var tag = card.querySelector(".tag");
    if (tag) tag.textContent = "Recommended for your computer";
  } else if (os === "mobile") {
    meta.textContent = "The desktop app is for Mac, Windows, and Linux computers.";
  }

  var matchers = {
    "mac-arm64": /-mac-arm64\.dmg$/i,
    "mac-x64": /-mac-x64\.dmg$/i,
    "win-x64": /-win-x64\.exe$/i,
    "linux-appimage": /-linux-.*\.AppImage$/i,
    "linux-deb": /-linux-.*\.deb$/i
  };

  function setStatus(text) {
    Array.prototype.forEach.call(root.querySelectorAll(".status"), function (el) { el.textContent = text; });
  }

  function useRelease(release) {
    var found = 0;
    (release.assets || []).forEach(function (asset) {
      Object.keys(matchers).forEach(function (key) {
        if (!matchers[key].test(asset.name)) return;
        var url = asset.browser_download_url || "";
        var link = root.querySelector('[data-asset="' + key + '"]');
        if (!link || url.indexOf("https://github.com/") !== 0) return;
        link.href = url;
        link.hidden = false;
        found++;
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll(".platform"), function (platform) {
      var status = platform.querySelector(".status");
      var hasLink = platform.querySelector('a[data-asset]:not([hidden])');
      if (status) status.hidden = Boolean(hasLink);
      if (status && !hasLink) status.textContent = "Not available in this release.";
    });
    if (found) {
      var when = release.published_at ? new Date(release.published_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "";
      meta.textContent = "Latest version " + (release.tag_name || "") + (when ? ", released " + when : "") + ".";
    } else {
      meta.textContent = "The latest release has no installers yet.";
    }
  }

  fetch("https://api.github.com/repos/" + CONFIG.repo + "/releases/latest", { headers: { Accept: "application/vnd.github+json" } })
    .then(function (response) {
      if (response.status === 404) return null;
      if (!response.ok) throw new Error("status " + response.status);
      return response.json();
    })
    .then(function (release) {
      if (release) {
        useRelease(release);
      } else {
        setStatus("Not released yet.");
        meta.textContent = "The first desktop release hasn't been published yet. Follow BlockSAT on Instagram to hear when it is.";
      }
    })
    .catch(function () {
      setStatus("Couldn't check the latest version.");
      meta.innerHTML = 'We couldn’t reach GitHub. <a href="' + releasesUrl + '">Open the releases page</a> to download.';
    });
})();
