/* Question lab: builds a worksheet with the same engine the game uses. */
(function () {
  var B = window.BlockSAT, $ = function (id) { return document.getElementById(id); };
  if (!B) { $("paper").innerHTML = '<p class="warn">The question engine did not load. Check your connection and reload.</p>'; return; }
  var LABELS = { ALGEBRA: "Algebra", GEOMETRY: "Geometry", ADVANCED_MATH: "Advanced math", FUNCTIONS: "Functions", DATA_ANALYSIS: "Data analysis", WORD_PROBLEMS: "Word problems", STATISTICS: "Statistics", MAIN_IDEA: "Main idea", AUTHORS_PURPOSE: "Author's purpose", VOCABULARY: "Vocabulary in context", INFERENCE: "Inference", EVIDENCE: "Evidence", COMMAND_OF_EVIDENCE: "Command of evidence" };
  var MATH = B.MATH_TOPICS, READ = B.READING_TOPICS;
  var form = $("controls"), current = null;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var list = $("topic-list");
  MATH.concat(READ).forEach(function (t) {
    var l = document.createElement("label"); l.dataset.kind = MATH.indexOf(t) > -1 ? "MATH" : "READING";
    l.innerHTML = '<input type="checkbox" value="' + t + '"><span>' + LABELS[t] + "</span>"; list.appendChild(l);
  });
  ["f-min", "f-max"].forEach(function (id) { var s = $(id); for (var i = 1; i <= 10; i++) { var o = document.createElement("option"); o.value = i; o.textContent = i + (i === 1 ? " (easiest)" : i === 10 ? " (hardest)" : ""); s.appendChild(o); } });
  $("f-min").value = 1; $("f-max").value = 10;

  function subject() { return form.elements.subject.value; }
  function syncTopics() {
    var s = subject();
    Array.prototype.forEach.call(list.children, function (l) {
      var show = s === "MIXED" || l.dataset.kind === s; l.classList.toggle("hide", !show);
      var cb = l.querySelector("input"); if (!show) cb.checked = false;
    });
    $("level-note").textContent = s === "READING" ? "Reading levels come from the question type and passage length: main idea is easiest, command of evidence hardest." : "Levels run from 1 (easy) to 10 (hard).";
  }
  function pickedTopics() {
    return Array.prototype.filter.call(list.querySelectorAll("input"), function (c) { return c.checked && !c.closest("label").classList.contains("hide"); }).map(function (c) { return c.value; });
  }
  function setPicked(arr) { Array.prototype.forEach.call(list.querySelectorAll("input"), function (c) { c.checked = arr.indexOf(c.value) > -1; }); }
  function setAll(on) { Array.prototype.forEach.call(list.querySelectorAll("input"), function (c) { c.checked = on && !c.closest("label").classList.contains("hide"); }); }

  /* ---- state in the URL ---- */
  function readHash() {
    var h = location.hash.slice(1); if (!h) return false;
    var p = {}; h.split("&").forEach(function (kv) { var a = kv.split("="); p[a[0]] = decodeURIComponent(a[1] || ""); });
    if (p.s) form.elements.subject.value = ["MATH", "READING", "MIXED"].indexOf(p.s) > -1 ? p.s : "MATH";
    syncTopics(); if (p.t) setPicked(p.t.split(","));
    if (p.min) $("f-min").value = clamp(+p.min, 1, 10); if (p.max) $("f-max").value = clamp(+p.max, 1, 10);
    if (p.n) $("f-count").value = clamp(+p.n, 1, 40); if (p.seed) $("f-seed").value = clamp(+p.seed, 0, 999999);
    if (p.title) $("f-title").value = p.title.slice(0, 60);
    $("f-key").checked = p.key !== "0"; $("f-expl").checked = p.ex !== "0"; $("f-name").checked = p.nm !== "0";
    return true;
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, isNaN(n) ? a : n)); }
  function settings() {
    var lo = +$("f-min").value, hi = +$("f-max").value; if (lo > hi) { var t = lo; lo = hi; hi = t; }
    return { s: subject(), t: pickedTopics(), min: lo, max: hi, n: clamp(+$("f-count").value, 1, 40), seed: clamp(+$("f-seed").value, 0, 999999), title: $("f-title").value.trim() || "SAT practice", key: $("f-key").checked, ex: $("f-expl").checked, nm: $("f-name").checked };
  }
  function hashFor(c) { return "#s=" + c.s + "&t=" + c.t.join(",") + "&min=" + c.min + "&max=" + c.max + "&n=" + c.n + "&seed=" + c.seed + "&title=" + encodeURIComponent(c.title) + "&key=" + (c.key ? 1 : 0) + "&ex=" + (c.ex ? 1 : 0) + "&nm=" + (c.nm ? 1 : 0); }

  /* ---- generation ---- */
  function normalizeMath(q) { return { subject: "Math", topic: LABELS[q.mathTopic], difficulty: q.difficulty, prompt: q.prompt, passage: "", choices: [q.choiceA, q.choiceB, q.choiceC, q.choiceD], answer: "ABCD".indexOf(q.correct), explanation: q.explanation }; }
  function normalizeRead(q) { return { subject: "Reading", topic: LABELS[q.readingTopic], difficulty: q.difficulty, prompt: q.prompt, passage: q.passage, choices: [q.choiceA, q.choiceB, q.choiceC, q.choiceD], answer: "ABCD".indexOf(q.correct), explanation: q.explanation }; }
  function make(c) {
    var mathTopics = c.t.filter(function (x) { return MATH.indexOf(x) > -1; }), readTopics = c.t.filter(function (x) { return READ.indexOf(x) > -1; });
    var wantMath = c.s !== "READING", wantRead = c.s !== "MATH";
    if (c.s === "MATH" && !mathTopics.length) mathTopics = MATH.slice();
    if (c.s === "READING" && !readTopics.length) readTopics = READ.slice();
    if (c.s === "MIXED") { if (!mathTopics.length && !readTopics.length) { mathTopics = MATH.slice(); readTopics = READ.slice(); } else { wantMath = mathTopics.length > 0; wantRead = readTopics.length > 0; } }
    var nRead = wantRead ? (wantMath ? Math.floor(c.n / 2) : c.n) : 0, nMath = c.n - nRead, notes = [];
    var m = [], r = [];
    if (wantMath && nMath) { m = B.generateQuestions({ count: nMath, seed: c.seed, topics: mathTopics, levels: [c.min, c.max] }).map(normalizeMath); if (m.length < nMath) notes.push("Only " + m.length + " Math questions fit those settings."); }
    if (wantRead && nRead) {
      var allowed = {}; for (var L = c.min; L <= c.max; L++) allowed[B.levelToDifficulty(L)] = 1;
      r = B.generateReadingQuestions({ count: 400, seed: c.seed, topics: readTopics }).filter(function (q) { return allowed[q.difficulty]; }).slice(0, nRead).map(normalizeRead);
      if (r.length < nRead) notes.push("Only " + r.length + " Reading questions fit those settings. Try a wider level range or more topics.");
    }
    var out = []; // interleave
    for (var i = 0; i < Math.max(m.length, r.length); i++) { if (m[i]) out.push(m[i]); if (r[i]) out.push(r[i]); }
    return { items: out, notes: notes };
  }

  /* ---- rendering ---- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; }); }
  function render(c, res) {
    var h = "";
    h += '<h2 class="ws-title">' + esc(c.title) + "</h2>";
    h += '<p class="ws-meta">' + res.items.length + " question" + (res.items.length === 1 ? "" : "s") + " &middot; Seed " + c.seed + " &middot; blocksat</p>";
    if (c.nm) h += '<div class="ws-name"><span>Name</span><span>Date</span></div>';
    res.notes.forEach(function (n) { h += '<p class="warn">' + esc(n) + "</p>"; });
    res.items.forEach(function (q, i) {
      h += '<div class="q" style="--d:' + (reduce ? 0 : Math.min(i, 14) * 60) + 'ms"><div class="q-head">' + (i + 1) + ". " + esc(q.topic) + "</div>";
      if (q.passage) h += '<div class="q-pass">' + esc(q.passage) + "</div>";
      h += '<p class="q-text">' + esc(q.prompt) + '</p><ol class="ch">';
      q.choices.forEach(function (t, k) { h += "<li><b>" + "ABCD"[k] + ".</b><span>" + esc(t) + "</span></li>"; });
      h += "</ol></div>";
    });
    if (c.key && res.items.length) {
      h += '<div class="key"><h3>Answer key</h3>';
      res.items.forEach(function (q, i) { h += "<p><b>" + (i + 1) + ". " + "ABCD"[q.answer] + "</b>" + (c.ex ? " &mdash; " + esc(q.explanation) : "") + "</p>"; });
      h += "</div>";
    }
    h += '<p class="ws-foot">Made with the BlockSAT question lab. Practice material, not affiliated with the College Board.</p>';
    $("paper").innerHTML = res.items.length ? h : '<p class="warn">' + esc(res.notes[0] || "No questions matched those settings.") + "</p>";
    $("out-actions").hidden = !res.items.length;
  }
  function run(push) {
    var c = settings(); current = { c: c, res: make(c) }; render(c, current.res);
    if (push) history.replaceState(null, "", hashFor(c));
    $("said").textContent = "";
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); run(true); $("paper").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); });
  Array.prototype.forEach.call(form.querySelectorAll('input[name="subject"]'), function (r) { r.addEventListener("change", function () { syncTopics(); }); });
  $("t-all").addEventListener("click", function () { setAll(true); });
  $("t-none").addEventListener("click", function () { setAll(false); });
  $("f-newseed").addEventListener("click", function () { $("f-seed").value = Math.floor(Math.random() * 999999); run(true); });

  /* ---- actions ---- */
  function say(t) { $("said").textContent = t; setTimeout(function () { if ($("said").textContent === t) $("said").textContent = ""; }, 2500); }
  function asText() {
    var c = current.c, t = c.title + "\nSeed " + c.seed + "\n\n";
    current.res.items.forEach(function (q, i) { t += (i + 1) + ". " + (q.passage ? q.passage + "\n   " : "") + q.prompt + "\n" + q.choices.map(function (x, k) { return "   " + "ABCD"[k] + ". " + x; }).join("\n") + "\n\n"; });
    if (c.key) { t += "Answer key\n"; current.res.items.forEach(function (q, i) { t += (i + 1) + ". " + "ABCD"[q.answer] + (c.ex ? " - " + q.explanation : "") + "\n"; }); }
    return t;
  }
  function copy(text, ok) { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { say(ok); }, function () { say("Copy is blocked in this browser."); }); }
  $("a-print").addEventListener("click", function () { window.print(); });
  $("a-copy").addEventListener("click", function () { copy(asText(), "Copied as text."); });
  $("a-link").addEventListener("click", function () { copy(location.href.split("#")[0] + hashFor(current.c), "Link copied."); });
  $("a-csv").addEventListener("click", function () {
    var rows = [["number", "subject", "topic", "difficulty", "passage", "question", "A", "B", "C", "D", "answer", "explanation"]];
    current.res.items.forEach(function (q, i) { rows.push([i + 1, q.subject, q.topic, q.difficulty, q.passage, q.prompt].concat(q.choices, ["ABCD"[q.answer], q.explanation])); });
    var csv = rows.map(function (r) { return r.map(function (v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(","); }).join("\n");
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "blocksat-worksheet.csv"; document.body.appendChild(a); a.click(); a.remove();
  });

  syncTopics();
  if (readHash()) run(false); else { $("f-seed").value = Math.floor(Math.random() * 999999); }
  window.__lab = { run: run };
})();
