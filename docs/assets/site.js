/* BlockSAT site script. Edit CONFIG, not the code below it. */
var CONFIG = {
  // Set this to the address of the live web app (for example "https://app.blocksat.app")
  // and "Play in your browser" buttons appear across the site. Leave it empty until then.
  webAppUrl: "",
  repo: "EshunBurge/BlockSAT.app",
  instagram: "https://www.instagram.com/blocksat.app/"
};

(function () {
  // Reveal web-app links only once the app has an address.
  if (CONFIG.webAppUrl) {
    Array.prototype.forEach.call(document.querySelectorAll("[data-web-app]"), function (el) {
      if (el.tagName === "A") el.setAttribute("href", CONFIG.webAppUrl);
      el.hidden = false;
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-instagram]"), function (el) { el.setAttribute("href", CONFIG.instagram); });
  Array.prototype.forEach.call(document.querySelectorAll("[data-year]"), function (el) { el.textContent = new Date().getFullYear(); });
})();

/* Practice round on the home page. */
(function () {
  if (!document.getElementById("demo")) return;
  var COLS = 8, ROWS = 6;
  var QUESTIONS = [
    { prompt: "Solve for x: 3(x + 2) − 4 = 17", choices: ["3", "5", "7", "9"], answer: "5",
      wrong: { "3": "x = 3 gives 3(5) − 4 = 11, not 17. Try again.", "7": "x = 7 gives 3(9) − 4 = 23, not 17. Try again.", "9": "x = 9 gives 3(11) − 4 = 29, not 17. Try again." },
      right: "Correct. 3(5 + 2) − 4 = 17." },
    { passage: "The committee’s response to the proposal was tepid: no one objected, but no one volunteered to help either.",
      prompt: "As used in the passage, “tepid” most nearly means", choices: ["Enthusiastic", "Lukewarm", "Hostile", "Confused"], answer: "Lukewarm",
      wrong: { "Enthusiastic": "Nobody volunteered, so the response was not enthusiastic. Try again.", "Hostile": "No one objected, so it was not hostile. Try again.", "Confused": "The sentence says nothing about confusion. Try again." },
      right: "Correct. No objections and no volunteers add up to a lukewarm response." },
    { prompt: "A jacket costs $80 and is discounted 25%. What is the sale price?", choices: ["$20", "$55", "$60", "$75"], answer: "$60",
      wrong: { "$20": "$20 is the amount of the discount, not the price after it. Try again.", "$55": "25% of $80 is $20, not $25. Try again.", "$75": "That subtracts 25% of 100. Take 25% of $80 instead. Try again." },
      right: "Correct. 25% of $80 is $20, so the sale price is $80 − $20 = $60." }
  ];
  var SHAPES = [
    { name: "bar", cells: [[1, 1, 1]], color: "#f3cd97" },
    { name: "L", cells: [[1, 0], [1, 0], [1, 1]], color: "#e6b170" },
    { name: "square", cells: [[1, 1], [1, 1]], color: "#cf9a5c" }
  ];

  var $ = function (id) { return document.getElementById(id); };
  var elPrompt = $("prompt"), elPassage = $("passage"), elChoices = $("choices"), elFeedback = $("feedback");
  var elTray = $("tray"), elBoard = $("board"), elNext = $("next"), elNote = $("board-note");
  var qIndex = 0, solved = false, grid, cells = [], pieceBtns = [];
  var LOCK = '<svg class="lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

  function resetBoard() {
    grid = [];
    for (var r = 0; r < ROWS; r++) { grid.push(new Array(COLS).fill(null)); }
    // Bottom row is nearly full with a three-wide gap, so a bar completes it.
    [0, 1, 5, 6, 7].forEach(function (c) { grid[ROWS - 1][c] = "#6f5a3d"; });
    [0, 7].forEach(function (c) { grid[ROWS - 2][c] = "#6f5a3d"; });
    draw();
  }

  function draw(newCells) {
    if (!cells.length) {
      for (var i = 0; i < ROWS * COLS; i++) { var d = document.createElement("div"); d.className = "cell"; elBoard.appendChild(d); cells.push(d); }
    }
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
      for (var y = 0; y < shape.length; y++) for (var x = 0; x < shape[0].length; x++) {
        if (shape[y][x]) { grid[r + y][c + x] = piece.color; touched.push((r + y) * COLS + c + x); }
      }
      draw(touched);
      clearRows();
      return true;
    }
    return false;
  }

  function clearRows() {
    var full = [];
    for (var r = 0; r < ROWS; r++) if (grid[r].every(Boolean)) full.push(r);
    if (!full.length) { elNote.textContent = "Placed."; return; }
    full.forEach(function (r) { for (var c = 0; c < COLS; c++) cells[r * COLS + c].classList.add("flash"); });
    elNote.textContent = full.length === 1 ? "Row cleared." : full.length + " rows cleared.";
    setTimeout(function () {
      full.forEach(function (r) { grid.splice(r, 1); grid.unshift(new Array(COLS).fill(null)); });
      draw();
    }, 420);
  }

  function buildTray() {
    elTray.innerHTML = ""; pieceBtns = [];
    SHAPES.forEach(function (p) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "piece"; b.setAttribute("aria-disabled", "true");
      b.setAttribute("aria-label", "Locked " + p.name + " piece");
      var shape = document.createElement("div");
      shape.className = "shape"; shape.style.gridTemplateColumns = "repeat(" + p.cells[0].length + ", 13px)";
      shape.style.setProperty("--c", p.color);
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

  function loadQuestion() {
    var q = QUESTIONS[qIndex % QUESTIONS.length];
    solved = false; elNext.hidden = true;
    elPrompt.textContent = q.prompt;
    if (q.passage) { elPassage.textContent = q.passage; elPassage.hidden = false; } else { elPassage.hidden = true; }
    elFeedback.className = "feedback"; elFeedback.textContent = "Pick an answer to unlock your pieces.";
    elChoices.innerHTML = "";
    q.choices.forEach(function (text) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "choice"; b.textContent = text;
      b.addEventListener("click", function () { answer(q, text, b); });
      elChoices.appendChild(b);
    });
    buildTray();
  }

  function answer(q, text, btn) {
    if (solved) return;
    if (text !== q.answer) {
      btn.classList.add("wrong"); btn.disabled = true;
      elFeedback.className = "feedback"; elFeedback.textContent = q.wrong[text] || "Not quite. Try again.";
      return;
    }
    solved = true; btn.classList.add("right");
    Array.prototype.forEach.call(elChoices.children, function (b) { b.disabled = true; });
    elFeedback.className = "feedback good"; elFeedback.textContent = q.right + " Three pieces unlocked.";
    pieceBtns.forEach(function (b, i) {
      setTimeout(function () {
        b.classList.add("unlocked", "pop"); b.setAttribute("aria-disabled", "false");
        b.setAttribute("aria-label", "Place " + SHAPES[i].name + " piece");
      }, 120 * i);
    });
    elNext.hidden = false;
  }

  elNext.addEventListener("click", function () { qIndex++; loadQuestion(); });
  resetBoard(); loadQuestion();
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
