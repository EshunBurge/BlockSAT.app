/* BlockSAT web game. Uses window.BlockSAT (assets/engine.js, built from lib/). */
(function () {
  "use strict";
  var B = window.BlockSAT;
  var $ = function (id) { return document.getElementById(id); };
  if (!B) { document.body.insertAdjacentHTML("afterbegin", '<p style="padding:2rem;text-align:center">The game engine did not load. Check your connection and reload.</p>'); return; }

  var N = 8;
  var LABELS = {
    ALGEBRA: "Algebra", GEOMETRY: "Geometry", ADVANCED_MATH: "Advanced math", FUNCTIONS: "Functions", DATA_ANALYSIS: "Data analysis",
    WORD_PROBLEMS: "Word problems", STATISTICS: "Statistics", MAIN_IDEA: "Main idea", AUTHORS_PURPOSE: "Author's purpose",
    VOCABULARY: "Vocabulary in context", INFERENCE: "Inference", EVIDENCE: "Evidence", COMMAND_OF_EVIDENCE: "Command of evidence"
  };
  var WHY = { review: "Retry: you missed this type", stretch: "Stretch question", weakest: "Building a weaker skill", balanced: "", "new": "New skill" };
  var THEMES = [["gold", "Gold", 1], ["midnight", "Midnight", 2], ["sunset", "Sunset", 5], ["forest", "Forest", 8], ["aurora", "Aurora", 15], ["galaxy", "Galaxy", 25]];
  var SKINS = [["classic", "Classic", 1], ["neon", "Neon", 3], ["crystal", "Crystal", 7], ["gold", "Gold", 12], ["diamond", "Diamond", 20]];
  var ACHIEVEMENTS = [
    ["first-game", "First game", "Finish a game."],
    ["streak-5", "Hot streak", "Answer 5 in a row correctly."],
    ["streak-15", "Unstoppable", "Answer 15 in a row correctly."],
    ["combo-3", "Chain reaction", "Chain a combo of 3 line clears."],
    ["combo-5", "Combo king", "Chain a combo of 5 line clears."],
    ["triple", "Triple clear", "Clear 3 or more lines with one piece."],
    ["daily", "Daily driver", "Finish a daily challenge."],
    ["daily-perfect", "Flawless day", "Get all 10 right in a daily challenge."],
    ["level-5", "Rising star", "Reach level 5."],
    ["century", "Century", "Answer 100 questions."],
    ["rounded", "Well rounded", "Answer at least one question in every skill."],
    ["mistakes", "Learning from mistakes", "Correct 5 questions from your review list."]
  ];

  /* ---------- storage ---------- */
  var KEY = "blocksat.web.v1";
  function defaults() {
    return { v: 1, learner: B.newLearner(), xp: 0, best: 0, games: 0, answered: 0, correct: 0, longestCombo: 0, bestStreak: 0,
      streak: { count: 0, last: -1 }, daily: { day: -1, score: 0, correct: 0, total: 0, done: false },
      settings: { theme: "gold", skin: "classic", sound: true, haptics: true, motion: false, subject: "MIXED" },
      achievements: {}, misses: [], reviewFixed: 0 };
  }
  var memory = null;
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && d.v === 1) { var base = defaults(); for (var k in d) base[k] = d[k]; base.settings = Object.assign(defaults().settings, d.settings); return base; }
      }
    } catch (e) { /* storage unavailable */ }
    return memory || defaults();
  }
  var S = load();
  function save() { memory = S; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }

  /* ---------- helpers ---------- */
  var reduceMotion = function () { return S.settings.motion || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function fmt(n) { return Math.round(n).toLocaleString("en-US"); }
  function announce(t) { var l = $("live"); l.textContent = ""; setTimeout(function () { l.textContent = t; }, 30); }
  function toast(html) { var t = el("div", "toast"); t.innerHTML = html; $("toasts").appendChild(t); setTimeout(function () { t.remove(); }, 3700); }
  function haptic(ms) { if (S.settings.haptics && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* ignore */ } } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function countTo(node, to, ms) {
    var from = Number(node.dataset.v || 0); node.dataset.v = to;
    if (reduceMotion() || from === to) { node.textContent = fmt(to); return; }
    var t0 = performance.now();
    (function step(t) { var p = Math.min(1, (t - t0) / ms); node.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0);
  }

  /* ---------- sound ---------- */
  var ac = null;
  function tone(f, d, type, vol, at) {
    if (!S.settings.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (at || 0);
      o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
    } catch (e) { /* audio unavailable */ }
  }
  var SFX = {
    pick: function () { tone(520, .06, "triangle", .05); },
    right: function () { [523, 659, 784].forEach(function (f, i) { tone(f, .18, "triangle", .08, i * .07); }); },
    wrong: function () { tone(180, .28, "sawtooth", .05); tone(150, .3, "sawtooth", .04, .08); },
    place: function () { tone(220, .09, "square", .05); tone(330, .06, "triangle", .04, .03); },
    clear: function (n) { for (var i = 0; i < 4 + Math.min(n, 4); i++) tone(440 * Math.pow(1.122, i + n), .14, "triangle", .07, i * .05); },
    level: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, .3, "triangle", .09, i * .1); }); },
    over: function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, .3, "sine", .08, i * .16); }); }
  };

  /* ---------- particles ---------- */
  function Fx(canvas, full) {
    var ctx = canvas.getContext("2d"), ps = [], running = false, dpr = Math.min(2, window.devicePixelRatio || 1);
    function size() { var r = canvas.getBoundingClientRect(); canvas.width = Math.max(1, r.width * dpr); canvas.height = Math.max(1, r.height * dpr); }
    function loop(t) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ps = ps.filter(function (p) { return p.life > 0 && p.y < canvas.height + 40; });
      ps.forEach(function (p) {
        p.vy += p.g; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 1;
        ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 25)); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * (p.round ? 1 : .6)); ctx.restore();
      });
      if (ps.length) requestAnimationFrame(loop); else running = false;
    }
    return {
      burst: function (x, y, color, n, power) {
        if (reduceMotion()) return; size();
        for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, v = (1 + Math.random() * 3.5) * (power || 1) * dpr;
          ps.push({ x: x * dpr, y: y * dpr, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5 * dpr, g: .12 * dpr, s: (4 + Math.random() * 6) * dpr, c: color, life: 28 + Math.random() * 26, rot: Math.random() * 6, vr: (Math.random() - .5) * .4, round: true }); }
        if (!running) { running = true; requestAnimationFrame(loop); }
      },
      confetti: function () {
        if (reduceMotion()) return; size();
        var cols = ["#f3cd97", "#e6b170", "#ffffff", "#8fd19e", "#8fb0ff", "#ff9a62"];
        for (var i = 0; i < 150; i++) ps.push({ x: Math.random() * canvas.width, y: -20 * dpr - Math.random() * canvas.height * .4, vx: (Math.random() - .5) * 3 * dpr, vy: (1 + Math.random() * 3) * dpr, g: .05 * dpr, s: (6 + Math.random() * 7) * dpr, c: cols[i % cols.length], life: 140 + Math.random() * 80, rot: Math.random() * 6, vr: (Math.random() - .5) * .3, round: false });
        if (!running) { running = true; requestAnimationFrame(loop); }
      }
    };
  }
  var boardFx = Fx($("fx")), confettiFx = Fx($("confetti"), true);

  /* ---------- progress ---------- */
  function levelInfo() { return B.levelFromXp(S.xp); }
  function unlocked(list, level) { return list.filter(function (x) { return x[2] <= level; }); }
  function renderXp(animate) {
    var li = levelInfo();
    $("lv").textContent = "Lv " + li.level;
    $("xpn").textContent = fmt(li.xpIntoLevel) + " / " + fmt(li.xpForNext) + " XP";
    $("xpfill").style.width = Math.round(li.xpIntoLevel / li.xpForNext * 100) + "%";
  }
  function addXp(n) {
    if (!n) return 0;
    var before = levelInfo().level; S.xp += n; var after = levelInfo().level;
    G.xp += n; renderXp();
    if (after > before) {
      SFX.level(); confettiFx.confetti(); haptic([30, 40, 60]);
      var ups = B.LEVEL_UNLOCKS.filter(function (u) { return u.level > before && u.level <= after && u.type !== "avatar"; });
      toast("<b>Level " + after + "!</b>" + (ups.length ? " Unlocked: " + ups.map(function (u) { return esc(u.name); }).join(", ") : ""));
      check("level-5");
    }
    return n;
  }
  function award(id) {
    if (S.achievements[id]) return;
    S.achievements[id] = Date.now();
    var a = ACHIEVEMENTS.filter(function (x) { return x[0] === id; })[0];
    toast("<b>Achievement:</b> " + esc(a[1]) + " (+50 XP)");
    addXp(50);
  }
  function check(id) {
    var li = levelInfo();
    switch (id) {
      case "first-game": if (S.games >= 1) award(id); break;
      case "streak-5": if (G.streak >= 5) award(id); break;
      case "streak-15": if (G.streak >= 15) award(id); break;
      case "combo-3": if (G.combo >= 3) award(id); break;
      case "combo-5": if (G.combo >= 5) award(id); break;
      case "level-5": if (li.level >= 5) award(id); break;
      case "century": if (S.answered >= 100) award(id); break;
      case "mistakes": if (S.reviewFixed >= 5) award(id); break;
      case "rounded": if (B.MATH_SKILLS.concat(B.READING_SKILLS).every(function (k) { return S.learner.skills[k] && S.learner.skills[k].attempts > 0; })) award(id); break;
    }
  }

  /* ---------- game state ---------- */
  var G = null;
  function newGame(mode) {
    G = { mode: mode, board: Array.from({ length: N }, function () { return Array(N).fill(0); }), pieces: [], score: 0, combo: 0, longestCombo: 0, lines: 0,
      asked: 0, right: 0, streak: 0, longestStreak: 0, xp: 0, phase: "idle", q: null, plan: null, seen: {}, missed: [], locked: false,
      dailyQs: null, dailyIdx: 0, finishing: false, reviewQs: null, selected: -1, cursor: { r: 3, c: 3 }, seed: Date.now() };
    return G;
  }
  newGame("adaptive");

  /* ---------- board rendering ---------- */
  var boardEl = $("board"), cellEls = [];
  for (var i = 0; i < N * N; i++) { var c = el("div", "cell"); boardEl.appendChild(c); cellEls.push(c); }
  function renderBoard() {
    for (var r = 0; r < N; r++) for (var c2 = 0; c2 < N; c2++) {
      var e = cellEls[r * N + c2], v = G.board[r][c2];
      e.className = "cell" + (v ? " f c" + v : "");
    }
  }
  function grid() { return G.board.map(function (row) { return row.map(function (v) { return v !== 0; }); }); }
  function fitsAt(shape, r, c) {
    for (var i = 0; i < shape.length; i++) for (var j = 0; j < shape[i].length; j++) {
      if (!shape[i][j]) continue;
      var rr = r + i, cc = c + j;
      if (rr < 0 || cc < 0 || rr >= N || cc >= N || G.board[rr][cc]) return false;
    }
    return true;
  }
  function anywhere(shape) { for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (fitsAt(shape, r, c)) return true; return false; }
  function cellsOf(shape) { var n = 0; shape.forEach(function (row) { row.forEach(function (v) { if (v) n++; }); }); return n; }

  var pvCells = [];
  function clearPreview() { pvCells.forEach(function (e) { e.classList.remove("pv", "wc"); e.style.removeProperty("--cc"); }); pvCells = []; }
  function preview(piece, r, c) {
    clearPreview();
    if (!fitsAt(piece.shape, r, c)) return false;
    var filled = grid(), color = "var(--p" + piece.color + ")";
    piece.shape.forEach(function (row, i) { row.forEach(function (v, j) { if (v) filled[r + i][c + j] = true; }); });
    var rows = [], cols = [];
    for (var i = 0; i < N; i++) if (filled[i].every(Boolean)) rows.push(i);
    for (var j = 0; j < N; j++) if (filled.every(function (row) { return row[j]; })) cols.push(j);
    piece.shape.forEach(function (row, i) { row.forEach(function (v, j) { if (v) { var e = cellEls[(r + i) * N + c + j]; e.classList.add("pv"); e.style.setProperty("--cc", color); pvCells.push(e); } }); });
    rows.forEach(function (i) { for (var j2 = 0; j2 < N; j2++) { var e = cellEls[i * N + j2]; e.classList.add("wc"); pvCells.push(e); } });
    cols.forEach(function (j2) { for (var i2 = 0; i2 < N; i2++) { var e = cellEls[i2 * N + j2]; e.classList.add("wc"); pvCells.push(e); } });
    return true;
  }

  /* ---------- tray ---------- */
  var trayEl = $("tray"), slotEls = [];
  var LOCK = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  function shapeNode(shape, color, px, cls) {
    var n = el("div", cls || "shape"); n.style.gridTemplateColumns = "repeat(" + shape[0].length + ", " + px + "px)"; n.style.gridAutoRows = px + "px"; n.style.gap = cls === "ghost" ? boardGap() + "px" : "3px";
    n.style.setProperty("--cc", "var(--p" + color + ")");
    shape.forEach(function (row) { row.forEach(function (v) { n.appendChild(el("i", v ? "" : "off")); }); });
    return n;
  }
  function boardGap() { return parseFloat(getComputedStyle(boardEl).columnGap) || 4; }
  function buildTray(locked) {
    trayEl.innerHTML = ""; slotEls = [];
    for (var k = 0; k < 3; k++) {
      var p = G.pieces[k], b = el("button", "slot"); b.type = "button"; b.dataset.i = k;
      if (p) {
        var px = Math.max(10, Math.min(20, Math.floor(80 / Math.max(p.shape.length, p.shape[0].length))));
        b.appendChild(shapeNode(p.shape, p.color, px));
        b.setAttribute("aria-label", (locked ? "Locked piece " : "Piece ") + (k + 1) + ", " + cellsOf(p.shape) + " blocks");
      } else b.setAttribute("aria-label", "Empty slot");
      b.insertAdjacentHTML("beforeend", LOCK);
      b.setAttribute("aria-disabled", "true");
      b.addEventListener("pointerdown", onPiecePointerDown);
      b.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggleSelect(+ev.currentTarget.dataset.i); } });
      trayEl.appendChild(b); slotEls.push(b);
    }
  }
  function setTrayReady(animate) {
    G.pieces.forEach(function (p, i) {
      var b = slotEls[i]; if (!b || p.used) return;
      b.classList.add("ready"); b.removeAttribute("aria-disabled");
      b.setAttribute("aria-label", "Piece " + (i + 1) + ", " + cellsOf(p.shape) + " blocks. Press Enter to pick it up.");
      if (animate && !reduceMotion()) { b.classList.add("unlocking"); b.style.animationDelay = (i * 110) + "ms"; setTimeout(function () { b.classList.remove("unlocking"); b.style.animationDelay = ""; }, 900 + i * 110); }
    });
  }

  /* ---------- input: drag, select, keyboard ---------- */
  var drag = null;
  function stepInfo() {
    var a = cellEls[0].getBoundingClientRect(), b = cellEls[1].getBoundingClientRect();
    return { w: a.width, step: b.left - a.left, left: a.left, top: a.top };
  }
  function anchorFor(piece, cx, cy) {
    var s = stepInfo(), h = piece.shape.length, w = piece.shape[0].length;
    return { r: Math.round((cy - h * s.step / 2 - s.top) / s.step + (s.step - s.w) / s.step / 2), c: Math.round((cx - w * s.step / 2 - s.left) / s.step + (s.step - s.w) / s.step / 2) };
  }
  function playable() { return G.phase === "place" && !G.locked; }
  function onPiecePointerDown(ev) {
    var i = +ev.currentTarget.dataset.i, p = G.pieces[i];
    if (!p || p.used || !playable() || ev.button > 0) return;
    ev.preventDefault();
    var slot = ev.currentTarget, s = stepInfo(), px = s.w;
    var ghost = shapeNode(p.shape, p.color, px, "ghost"); document.body.appendChild(ghost);
    drag = { i: i, slot: slot, ghost: ghost, x0: ev.clientX, y0: ev.clientY, moved: false, id: ev.pointerId, lift: ev.pointerType === "touch" ? 58 : 0, anchor: null };
    try { slot.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    moveGhost(ev.clientX, ev.clientY); ghost.style.opacity = "0";
    slot.addEventListener("pointermove", onMove); slot.addEventListener("pointerup", onUp); slot.addEventListener("pointercancel", onCancel);
    SFX.pick();
  }
  function moveGhost(x, y) {
    var g = drag.ghost, w = g.offsetWidth, h = g.offsetHeight, cy = y - drag.lift - (drag.lift ? h / 2 : 0);
    g.style.transform = "translate(" + (x - w / 2) + "px," + (cy - h / 2) + "px)";
    drag.cx = x; drag.cy = cy;
  }
  function onMove(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) > 6) { drag.moved = true; drag.ghost.style.opacity = "1"; drag.slot.classList.add("dragging"); select(-1, true); }
    if (!drag.moved) return;
    moveGhost(ev.clientX, ev.clientY);
    var p = G.pieces[drag.i], a = anchorFor(p, drag.cx, drag.cy);
    drag.anchor = preview(p, a.r, a.c) ? a : null;
  }
  function endDrag() {
    if (!drag) return; var d = drag; drag = null;
    d.slot.removeEventListener("pointermove", onMove); d.slot.removeEventListener("pointerup", onUp); d.slot.removeEventListener("pointercancel", onCancel);
    d.slot.classList.remove("dragging"); clearPreview(); return d;
  }
  function onUp(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    var d = endDrag();
    if (!d.moved) { d.ghost.remove(); toggleSelect(d.i); return; }
    if (d.anchor) { d.ghost.remove(); placePiece(d.i, d.anchor.r, d.anchor.c); }
    else { d.ghost.classList.add("back"); setTimeout(function () { d.ghost.remove(); }, 230); haptic(10); }
  }
  function onCancel() { var d = endDrag(); if (d) d.ghost.remove(); }

  function select(i, silent) {
    G.selected = i;
    slotEls.forEach(function (b, k) { b.classList.toggle("selected", k === i); });
    if (i < 0) { clearPreview(); cellEls.forEach(function (e) { e.classList.remove("cursor"); }); }
    else if (!silent) { SFX.pick(); moveCursor(0, 0); }
  }
  function toggleSelect(i) { if (!playable()) return; var p = G.pieces[i]; if (!p || p.used) return; select(G.selected === i ? -1 : i); if (G.selected === i) announce("Piece " + (i + 1) + " selected. Use the arrow keys to aim, Enter to place."); }
  function moveCursor(dr, dc) {
    if (G.selected < 0) return; var p = G.pieces[G.selected];
    G.cursor.r = Math.max(0, Math.min(N - p.shape.length, G.cursor.r + dr)); G.cursor.c = Math.max(0, Math.min(N - p.shape[0].length, G.cursor.c + dc));
    cellEls.forEach(function (e) { e.classList.remove("cursor"); });
    var ok = preview(p, G.cursor.r, G.cursor.c);
    if (!ok) { var e0 = cellEls[G.cursor.r * N + G.cursor.c]; e0.classList.add("cursor"); }
    announce("Row " + (G.cursor.r + 1) + ", column " + (G.cursor.c + 1) + (ok ? "" : ", blocked"));
  }
  boardEl.addEventListener("pointermove", function (ev) {
    if (drag || G.selected < 0 || !playable() || ev.pointerType === "touch") return;
    var p = G.pieces[G.selected], a = anchorFor(p, ev.clientX, ev.clientY); G.cursor = { r: Math.max(0, a.r), c: Math.max(0, a.c) }; preview(p, a.r, a.c);
  });
  boardEl.addEventListener("pointerleave", function () { if (!drag) clearPreview(); });
  boardEl.addEventListener("click", function (ev) {
    if (drag || G.selected < 0 || !playable()) return;
    var p = G.pieces[G.selected], a = anchorFor(p, ev.clientX, ev.clientY);
    if (fitsAt(p.shape, a.r, a.c)) placePiece(G.selected, a.r, a.c); else { haptic(10); announce("That piece does not fit there."); }
  });
  document.addEventListener("keydown", function (ev) {
    if (document.querySelector(".overlay:not([hidden])")) { if (ev.key === "Escape") closeTop(); return; }
    if (ev.target && /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)) return;
    var k = ev.key;
    if (G.phase === "question" && !G.locked) {
      var idx = "1234".indexOf(k); if (idx < 0) idx = "abcd".indexOf(k.toLowerCase());
      if (idx >= 0 && k.length === 1) { var b = $("q-choices").children[idx]; if (b) b.click(); }
      return;
    }
    if (G.phase === "question" && G.answered && k === "Enter" && !$("q-next").hidden) { $("q-next").click(); return; }
    if (!playable()) { if (k === "Enter" && !$("q-next").hidden && document.activeElement === document.body) $("q-next").click(); return; }
    if (k >= "1" && k <= "3") { toggleSelect(+k - 1); return; }
    if (G.selected < 0) return;
    if (k === "Escape") select(-1);
    else if (k === "ArrowUp") { ev.preventDefault(); moveCursor(-1, 0); }
    else if (k === "ArrowDown") { ev.preventDefault(); moveCursor(1, 0); }
    else if (k === "ArrowLeft") { ev.preventDefault(); moveCursor(0, -1); }
    else if (k === "ArrowRight") { ev.preventDefault(); moveCursor(0, 1); }
    else if (k === "Enter" || k === " ") { ev.preventDefault(); var p = G.pieces[G.selected]; if (fitsAt(p.shape, G.cursor.r, G.cursor.c)) placePiece(G.selected, G.cursor.r, G.cursor.c); else { haptic(10); announce("That piece does not fit there."); } }
  });

  /* ---------- placing and clearing ---------- */
  function popScore(text, r, c) {
    var wrap = $("board-wrap"), a = cellEls[r * N + c].getBoundingClientRect(), w = wrap.getBoundingClientRect();
    var p = el("div", "score-pop", text); p.style.left = (a.left - w.left + a.width / 2) + "px"; p.style.top = (a.top - w.top) + "px"; wrap.appendChild(p); setTimeout(function () { p.remove(); }, 950);
  }
  function banner(text) { var b = $("banner"); b.textContent = text; b.classList.remove("show"); void b.offsetWidth; b.classList.add("show"); }
  function bump(id) { var s = $(id).parentNode; s.classList.remove("bump"); void s.offsetWidth; s.classList.add("bump"); }

  function placePiece(i, r, c) {
    var p = G.pieces[i]; if (!p || p.used || !fitsAt(p.shape, r, c)) return;
    G.locked = true; select(-1, true); clearPreview(); cellEls.forEach(function (e) { e.classList.remove("cursor"); });
    p.used = true; slotEls[i].classList.remove("ready", "selected"); slotEls[i].classList.add("used"); slotEls[i].setAttribute("aria-label", "Piece " + (i + 1) + " placed");
    var placed = [];
    p.shape.forEach(function (row, y) { row.forEach(function (v, x) { if (v) { G.board[r + y][c + x] = p.color; placed.push([r + y, c + x]); } }); });
    renderBoard();
    if (!reduceMotion()) placed.forEach(function (rc) { cellEls[rc[0] * N + rc[1]].classList.add("pop"); });
    SFX.place(); haptic(12);

    var rows = [], cols = [];
    for (var y = 0; y < N; y++) if (G.board[y].every(Boolean)) rows.push(y);
    for (var x = 0; x < N; x++) if (G.board.every(function (row) { return row[x]; })) cols.push(x);
    var lines = rows.length + cols.length, pts = B.computePlacementScore(cellsOf(p.shape));
    G.combo = lines > 0 ? G.combo + 1 : 0; G.longestCombo = Math.max(G.longestCombo, G.combo);
    var clearPts = B.computeClearScore(lines, G.combo);
    G.score += pts + clearPts; G.lines += lines;
    countTo($("score"), G.score, 500); bump("score");
    var cs = $("combo-stat"); cs.hidden = G.combo < 2; $("combo").textContent = "x" + G.combo;
    popScore("+" + (pts + clearPts), placed[0][0], placed[0][1]);

    var delay = 0;
    if (lines > 0) {
      var kill = {}; rows.forEach(function (y2) { for (var x2 = 0; x2 < N; x2++) kill[y2 * N + x2] = G.board[y2][x2]; });
      cols.forEach(function (x2) { for (var y3 = 0; y3 < N; y3++) kill[y3 * N + x2] = G.board[y3][x2]; });
      var bw = boardEl.getBoundingClientRect();
      Object.keys(kill).forEach(function (k) {
        var e = cellEls[k]; e.classList.add("clearing"); var cr = e.getBoundingClientRect();
        boardFx.burst(cr.left - bw.left + cr.width / 2, cr.top - bw.top + cr.height / 2, getComputedStyle(document.documentElement).getPropertyValue("--p" + kill[k]).trim() || "#e6b170", lines > 1 ? 5 : 3, 1 + G.combo * .15);
        G.board[Math.floor(k / N)][k % N] = 0;
      });
      delay = 430; SFX.clear(lines); haptic([20, 30, 40]);
      boardEl.classList.add("glow"); setTimeout(function () { boardEl.classList.remove("glow"); }, 700);
      if (lines >= 2 || G.combo >= 3) { boardEl.classList.remove("shake"); void boardEl.offsetWidth; boardEl.classList.add("shake"); }
      var msg = lines >= 3 ? "Triple clear!" : lines === 2 ? "Double clear!" : G.combo >= 2 ? "Combo x" + G.combo : "";
      if (G.combo >= 2 && lines >= 2) msg = "Combo x" + G.combo + "!";
      if (msg) banner(msg);
      addXp(B.XP_REWARDS.lineClear * lines + (G.combo >= 2 ? B.XP_REWARDS.comboBonus : 0));
      announce(lines + (lines === 1 ? " line" : " lines") + " cleared. " + (G.combo >= 2 ? "Combo " + G.combo + "." : ""));
      if (lines >= 3) award("triple"); check("combo-3"); check("combo-5");
      S.longestCombo = Math.max(S.longestCombo, G.combo);
    }
    setTimeout(function () {
      renderBoard(); G.locked = false;
      var left = G.pieces.filter(function (q) { return !q.used; });
      if (left.length === 0) { afterPieces(); }
      else if (!left.some(function (q) { return anywhere(q.shape); })) endGame("The remaining pieces do not fit anywhere.");
    }, delay);
  }

  function afterPieces() {
    if (G.finishing) { endGame("You finished every question."); return; }
    nextQuestion();
  }

  /* ---------- questions ---------- */
  var qEls = { card: $("qcard"), meta: $("q-meta"), passage: $("q-passage"), prompt: $("q-prompt"), choices: $("q-choices"), result: $("q-result"), verdict: $("q-verdict"), explain: $("q-explain"), next: $("q-next") };
  function setPhase(p) { G.phase = p; $("stage").dataset.phase = p; var gt = $("gate-text"); gt.textContent = p === "question" ? "Answer the question to unlock your pieces." : "Pick a mode to begin."; }

  function pickNext() {
    if (G.mode === "daily") { var q = G.dailyQs[G.dailyIdx++]; if (G.dailyIdx >= G.dailyQs.length) G.finishing = true; return { question: q, plan: { reason: "balanced" } }; }
    if (G.mode === "review") {
      var m = G.reviewQs.shift(); if (G.reviewQs.length === 0) G.finishing = true;
      return { question: m, plan: { reason: "review", template: m.template } };
    }
    G.seed = (G.seed * 1664525 + 1013904223) >>> 0;
    return B.nextQuestion(S.learner, { subject: S.settings.subject, seed: G.seed, seen: new Set(Object.keys(G.seen)) });
  }

  function nextQuestion() {
    var r = pickNext(), q = r.question; G.q = q; G.plan = r.plan; G.answered = false; G.seen[q.id] = 1;
    setPhase("question"); G.pieces = []; buildTray(true);
    qEls.card.className = "qcard enter"; qEls.result.hidden = true; qEls.next.hidden = true;
    qEls.meta.innerHTML = "";
    qEls.meta.appendChild(el("span", "chip", LABELS[q.skill] || q.skill));
    qEls.meta.appendChild(el("span", "chip", "Level " + q.level));
    if (G.mode === "daily") qEls.meta.appendChild(el("span", "chip", "Question " + G.dailyIdx + " of " + G.dailyQs.length));
    var why = G.mode === "adaptive" ? WHY[r.plan.reason] : ""; if (why) qEls.meta.appendChild(el("span", "chip why", why));
    if (q.passage) { qEls.passage.textContent = q.passage; qEls.passage.hidden = false; qEls.passage.scrollTop = 0; } else qEls.passage.hidden = true;
    qEls.prompt.textContent = q.prompt;
    qEls.choices.innerHTML = "";
    q.choices.forEach(function (text, i) {
      var b = el("button", "choice"); b.type = "button";
      b.appendChild(el("span", "l", "ABCD"[i])); b.appendChild(el("span", "t", text));
      b.addEventListener("click", function () { answer(i, b); });
      qEls.choices.appendChild(b);
    });
    setTimeout(function () { qEls.card.classList.remove("enter"); }, 500);
    announce("New question. " + (q.passage ? "There is a reading passage. " : "") + q.prompt);
    if (window.innerWidth < 900) qEls.card.scrollIntoView({ block: "nearest", behavior: reduceMotion() ? "auto" : "smooth" });
  }

  function answer(i, btn) {
    if (G.phase !== "question" || G.answered || G.locked) return;
    G.answered = true; var q = G.q, ok = i === q.correctIndex;
    G.asked++; S.answered++; if (ok) { G.right++; S.correct++; }
    var kids = qEls.choices.children;
    Array.prototype.forEach.call(kids, function (b, k) { b.disabled = true; if (k === q.correctIndex) b.classList.add("right"); else if (k === i) b.classList.add("wrong"); else b.classList.add("dim"); });
    var template = (G.plan && G.plan.template) || q.template;
    S.learner = B.recordAnswer(S.learner, { skill: q.skill, template: G.mode === "review" ? q.template : template, level: q.level, correct: ok });
    qEls.result.hidden = false; qEls.explain.textContent = q.explanation;
    if (ok) {
      G.streak++; G.longestStreak = Math.max(G.longestStreak, G.streak); S.bestStreak = Math.max(S.bestStreak, G.streak);
      SFX.right(); haptic(25);
      qEls.verdict.className = "verdict good"; qEls.verdict.textContent = "Correct. +" + B.XP_REWARDS.correctAnswer + " XP";
      addXp(B.XP_REWARDS.correctAnswer); check("streak-5"); check("streak-15"); check("century"); check("rounded");
      if (G.mode === "review") { S.reviewFixed++; S.misses = S.misses.filter(function (m) { return m.id !== q.id; }); check("mistakes"); }
      if (G.mode === "daily") { G.dailyRight = (G.dailyRight || 0) + 1; }
      var hand = B.dealPieces(grid(), B.createRng((Math.random() * 2147483647) | 0));
      G.pieces = hand.map(function (shape) { return { shape: shape, color: 1 + Math.floor(Math.random() * 5), used: false }; });
      buildTray(false); setTrayReady(true);
      var canMove = G.pieces.some(function (p) { return anywhere(p.shape); });
      qEls.card.classList.add("done"); qEls.next.hidden = true;
      setPhase("place"); announce("Correct. Three pieces unlocked.");
      if (!canMove) setTimeout(function () { endGame("No piece fits on the board."); }, 900);
      if (window.innerWidth < 900) $("board-wrap").scrollIntoView({ block: "center", behavior: reduceMotion() ? "auto" : "smooth" });
    } else {
      G.streak = 0; SFX.wrong(); haptic([40, 40]);
      qEls.verdict.className = "verdict bad"; qEls.verdict.textContent = "Not quite. The answer is " + "ABCD"[q.correctIndex] + ". +" + B.XP_REWARDS.incorrectAnswerConsolation + " XP";
      addXp(B.XP_REWARDS.incorrectAnswerConsolation);
      G.missed.push(q);
      if (G.mode !== "review" && !S.misses.some(function (m) { return m.id === q.id; })) { S.misses.push(q); if (S.misses.length > 40) S.misses.shift(); }
      qEls.next.textContent = G.finishing ? "See results" : "Next question"; qEls.next.hidden = false; qEls.next.focus();
      announce("Not quite. The correct answer was " + "ABCD"[q.correctIndex] + ". " + q.explanation);
      if (window.innerWidth < 900) qEls.next.scrollIntoView({ block: "nearest", behavior: reduceMotion() ? "auto" : "smooth" });
    }
    save();
  }
  qEls.next.addEventListener("click", function () { if (G.finishing) endGame("You finished every question."); else nextQuestion(); });

  /* ---------- game flow ---------- */
  function resetBoardUi() {
    renderBoard(); boardEl.classList.remove("over"); $("score").dataset.v = 0; $("score").textContent = "0"; $("combo-stat").hidden = true;
    $("best").textContent = fmt(S.best); qEls.card.className = "qcard"; qEls.result.hidden = true; qEls.meta.innerHTML = ""; qEls.prompt.textContent = ""; qEls.choices.innerHTML = ""; qEls.passage.hidden = true;
    buildTray(true);
  }
  function start(mode) {
    closeAll(); newGame(mode); resetBoardUi();
    if (mode === "daily") { G.dailyQs = B.dailyChallenge(B.dayNumber()); }
    if (mode === "review") { G.reviewQs = S.misses.slice(-10).reverse(); if (!G.reviewQs.length) { openOverlay("ov-start"); return; } }
    nextQuestion();
  }
  function endGame(reason) {
    if (G.phase === "over") return;
    setPhase("over"); G.locked = true; select(-1, true); clearPreview(); SFX.over(); haptic([60, 40, 60]);
    boardEl.classList.add("over");
    S.games++;
    addXp(B.XP_REWARDS.gameCompleted);
    var newBest = G.score > S.best; if (newBest) S.best = G.score;
    var today = B.dayNumber(), daily = null;
    if (G.mode === "daily") {
      var d = S.daily; if (d.day !== today || !d.done || G.score > d.score) { S.daily = { day: today, score: G.score, correct: G.right, total: G.asked, done: true }; }
      if (d.day !== today || !d.done) { addXp(B.XP_REWARDS.dailyChallenge); award("daily"); if (G.right >= 10) award("daily-perfect"); }
      daily = S.daily;
    }
    // Day streak: counts any finished game on a new day.
    if (S.streak.last !== today) { S.streak.count = S.streak.last === today - 1 ? S.streak.count + 1 : 1; S.streak.last = today; addXp(B.XP_REWARDS.streakDay); }
    check("first-game"); save();
    setTimeout(function () { showOver(reason, newBest, today); }, 900);
  }
  function showOver(reason, newBest, today) {
    $("over-title").textContent = G.mode === "daily" ? "Daily challenge done" : "Game over";
    $("over-sub").textContent = reason;
    var sc = $("over-score"); sc.dataset.v = 0; countTo(sc, G.score, 900);
    $("over-best").hidden = !newBest || G.score === 0;
    var acc = G.asked ? Math.round(G.right / G.asked * 100) : 0;
    $("over-stats").innerHTML = [["Questions", G.right + " / " + G.asked], ["Accuracy", acc + "%"], ["Lines", G.lines], ["Best combo", G.longestCombo], ["Best streak", G.longestStreak], ["XP earned", "+" + G.xp]]
      .map(function (s) { return "<div><dt>" + s[0] + "</dt><dd>" + s[1] + "</dd></div>"; }).join("");
    var li = levelInfo(); $("over-xp").textContent = "Level " + li.level + ": " + fmt(li.xpIntoLevel) + " of " + fmt(li.xpForNext) + " XP to level " + (li.level + 1) + (S.streak.count > 1 ? ". " + S.streak.count + "-day streak." : "");
    $("o-review").hidden = G.missed.length === 0; $("o-share").hidden = G.mode !== "daily";
    var m = $("over-missed"); m.hidden = true; m.innerHTML = "";
    $("o-again").textContent = G.mode === "daily" ? "Play practice" : "Play again";
    openOverlay("ov-over");
    if (G.score > 0 && newBest) confettiFx.confetti();
  }
  $("o-review").addEventListener("click", function () {
    var m = $("over-missed"); m.hidden = false; m.innerHTML = "";
    G.missed.forEach(function (q) {
      var d = el("details"); d.appendChild(el("summary", null, q.prompt.length > 70 ? q.prompt.slice(0, 70) + "…" : q.prompt));
      d.appendChild(el("p", "ans", "Answer: " + "ABCD"[q.correctIndex] + ". " + q.choices[q.correctIndex]));
      d.appendChild(el("p", null, q.explanation)); m.appendChild(d);
    });
    m.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  $("o-share").addEventListener("click", function () {
    var n = B.dayNumber(), txt = "BlockSAT daily #" + n + "\n" + G.right + "/" + G.asked + " correct, " + fmt(G.score) + " points\nhttps://eshunburge.github.io/BlockSAT.app/play/";
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { toast("Result copied."); }, function () { toast("Copy failed. Select and copy manually: " + esc(txt.split("\n")[1])); });
  });
  $("o-again").addEventListener("click", function () { start("adaptive"); });
  $("o-menu").addEventListener("click", function () { closeAll(); refreshMenu(); openOverlay("ov-start"); });

  /* ---------- overlays ---------- */
  var lastFocus = null;
  function openOverlay(id) {
    var o = $(id); if (!o.hidden && id !== "ov-start") return;
    lastFocus = document.activeElement; o.hidden = false;
    var f = o.querySelector("button:not([hidden]), input:checked, select"); if (f) setTimeout(function () { f.focus(); }, 30);
  }
  function closeAll() { Array.prototype.forEach.call(document.querySelectorAll(".overlay"), function (o) { o.hidden = true; }); }
  function closeTop() {
    var open = Array.prototype.filter.call(document.querySelectorAll(".overlay"), function (o) { return !o.hidden; }).pop();
    if (!open || open.id === "ov-over") return;
    if (open.id === "ov-start" && G.phase === "idle") return;
    open.hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-close]"), function (b) { b.addEventListener("click", function () { closeTop(); }); });
  Array.prototype.forEach.call(document.querySelectorAll(".overlay"), function (o) { o.addEventListener("click", function (ev) { if (ev.target === o) closeTop(); }); });
  // Keep Tab inside the open dialog.
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Tab") return;
    var o = document.querySelector(".overlay:not([hidden])"); if (!o) return;
    var f = o.querySelectorAll("button:not([hidden]):not([disabled]), input:not([type=hidden]), select, a[href]"), list = Array.prototype.filter.call(f, function (x) { return x.offsetParent !== null || x.type === "radio"; });
    if (!list.length) return; var first = list[0], last = list[list.length - 1];
    if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); } else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
  });

  function refreshMenu() {
    var today = B.dayNumber(), d = S.daily;
    Array.prototype.forEach.call(document.querySelectorAll('input[name="subject"]'), function (r) { r.checked = r.value === S.settings.subject; });
    $("m-daily-sub").textContent = d.day === today && d.done ? "Done today: " + d.correct + "/" + d.total + ". Play again for a better score." : "Ten questions, the same for everyone today";
    var n = S.misses.length; $("m-review").hidden = n === 0; $("m-review-sub").textContent = n + " question" + (n === 1 ? "" : "s") + " to retry";
    var live = S.streak.last === today || S.streak.last === today - 1 ? S.streak.count : 0;
    $("m-streak").textContent = live > 0 ? live + "-day streak" : "Level " + levelInfo().level;
    $("start-sub").textContent = S.games > 0 ? "Pick up where you left off." : "Every piece starts locked. Answer a question to unlock three.";
  }
  Array.prototype.forEach.call(document.querySelectorAll('input[name="subject"]'), function (r) { r.addEventListener("change", function () { S.settings.subject = r.value; save(); }); });
  $("m-practice").addEventListener("click", function () { start("adaptive"); });
  $("m-daily").addEventListener("click", function () { start("daily"); });
  $("m-review").addEventListener("click", function () { start("review"); });
  $("m-progress").addEventListener("click", function () { renderProgress(); openOverlay("ov-progress"); });
  $("m-settings").addEventListener("click", function () { renderSettings(); openOverlay("ov-settings"); });
  $("btn-progress").addEventListener("click", function () { renderProgress(); openOverlay("ov-progress"); });
  $("btn-settings").addEventListener("click", function () { renderSettings(); openOverlay("ov-settings"); });
  $("btn-sound").addEventListener("click", function () { S.settings.sound = !S.settings.sound; save(); applySettings(); if (S.settings.sound) SFX.pick(); });

  /* ---------- progress screen ---------- */
  function renderProgress() {
    var li = levelInfo(), acc = S.answered ? Math.round(S.correct / S.answered * 100) : 0, today = B.dayNumber();
    var live = S.streak.last === today || S.streak.last === today - 1 ? S.streak.count : 0;
    $("prog-top").innerHTML = [["Level " + li.level, fmt(S.xp) + " XP total"], [fmt(S.best), "Best score"], [acc + "%", S.answered + " answered"], [live, "Day streak"]]
      .map(function (s) { return "<div><b>" + s[0] + "</b><span>" + s[1] + "</span></div>"; }).join("");
    var box = $("skills"); box.innerHTML = "";
    B.MATH_SKILLS.concat(B.READING_SKILLS).forEach(function (k) {
      var s = S.learner.skills[k], row = el("div", "skill"), bar = el("div", "bar" + (s ? "" : " new")), fill = el("i");
      row.appendChild(el("span", null, LABELS[k])); bar.appendChild(fill); row.appendChild(bar);
      row.appendChild(el("small", null, s ? B.displayRating(s).toFixed(1) : "new")); box.appendChild(row);
      var pct = s ? Math.round((s.rating - 1) / 9 * 100) : 0; requestAnimationFrame(function () { requestAnimationFrame(function () { fill.style.width = Math.max(s ? 4 : 0, pct) + "%"; }); });
    });
    $("ach").innerHTML = ACHIEVEMENTS.map(function (a) { return '<div class="' + (S.achievements[a[0]] ? "got" : "") + '"><b>' + esc(a[1]) + "</b><span>" + esc(a[2]) + "</span></div>"; }).join("");
    $("unlocks").innerHTML = THEMES.slice(1).map(function (t) { return '<span class="' + (t[2] <= li.level ? "got" : "") + '">' + t[1] + " theme, level " + t[2] + "</span>"; }).concat(SKINS.slice(1).map(function (t) { return '<span class="' + (t[2] <= li.level ? "got" : "") + '">' + t[1] + " style, level " + t[2] + "</span>"; })).join("");
  }

  /* ---------- settings ---------- */
  function fillSelect(id, list, current) {
    var s = $(id), lvl = levelInfo().level; s.innerHTML = "";
    list.forEach(function (t) { var o = el("option", null, t[1] + (t[2] > lvl ? " (level " + t[2] + ")" : "")); o.value = t[0]; o.disabled = t[2] > lvl; if (t[0] === current) o.selected = true; s.appendChild(o); });
  }
  function renderSettings() {
    fillSelect("s-theme", THEMES, S.settings.theme); fillSelect("s-skin", SKINS, S.settings.skin);
    $("s-sound").checked = S.settings.sound; $("s-haptics").checked = S.settings.haptics; $("s-motion").checked = S.settings.motion;
    $("s-haptics").closest("label").hidden = !navigator.vibrate;
  }
  $("s-theme").addEventListener("change", function (e) { S.settings.theme = e.target.value; save(); applySettings(); });
  $("s-skin").addEventListener("change", function (e) { S.settings.skin = e.target.value; save(); applySettings(); });
  $("s-sound").addEventListener("change", function (e) { S.settings.sound = e.target.checked; save(); applySettings(); });
  $("s-haptics").addEventListener("change", function (e) { S.settings.haptics = e.target.checked; save(); });
  $("s-motion").addEventListener("change", function (e) { S.settings.motion = e.target.checked; save(); applySettings(); });
  $("s-export").addEventListener("click", function () {
    var a = el("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: "application/json" })); a.download = "blocksat-progress.json"; document.body.appendChild(a); a.click(); a.remove();
  });
  $("s-import").addEventListener("change", function (e) {
    var f = e.target.files[0]; if (!f) return;
    f.text().then(function (t) { var d = JSON.parse(t); if (!d || d.v !== 1 || !d.learner) throw 0; S = Object.assign(defaults(), d); save(); applySettings(); renderXp(); toast("Progress imported."); refreshMenu(); renderSettings(); }).catch(function () { toast("That file is not a BlockSAT progress export."); });
  });
  $("s-reset").addEventListener("click", function () {
    if (!confirm("Erase all BlockSAT progress on this device? This cannot be undone.")) return;
    S = defaults(); save(); applySettings(); renderXp(); $("best").textContent = "0"; refreshMenu(); renderSettings(); toast("Progress erased.");
  });
  function applySettings() {
    var li = levelInfo().level, t = THEMES.filter(function (x) { return x[0] === S.settings.theme && x[2] <= li; })[0] ? S.settings.theme : "gold";
    var k = SKINS.filter(function (x) { return x[0] === S.settings.skin && x[2] <= li; })[0] ? S.settings.skin : "classic";
    document.documentElement.dataset.theme = t; document.documentElement.dataset.skin = k;
    document.documentElement.classList.toggle("reduce-motion", !!S.settings.motion);
    var sb = $("btn-sound"); sb.setAttribute("aria-pressed", String(S.settings.sound));
    sb.setAttribute("aria-label", S.settings.sound ? "Sound on" : "Sound off");
  }

  /* ---------- boot ---------- */
  applySettings(); renderXp(); $("best").textContent = fmt(S.best); $("best").dataset.v = S.best; renderBoard(); buildTray(true); setPhase("idle"); refreshMenu();
  window.addEventListener("resize", function () { clearPreview(); });
  window.__blocksat = { state: function () { return G; }, save: function () { return S; }, start: start }; // for automated tests
})();
