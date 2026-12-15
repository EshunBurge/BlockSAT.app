/* Hero background: blocks fall, stack, and clear rows. Decorative, paused when hidden or off screen. */
(function () {
  var host = document.getElementById("hero-fx");
  if (!host || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
  var canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
  canvas.setAttribute("aria-hidden", "true"); host.appendChild(canvas);
  var CS = 30, cols = 0, rows = 0, heap, piece, flash = [], visible = true, last = 0, spawnAt = 0, dpr = Math.min(2, devicePixelRatio || 1);
  var COLORS = ["#f3cd97", "#e6b170", "#cf9a5c", "#d4d4d4", "#c9785a"];
  var SHAPES = [[[1]], [[1, 1]], [[1, 1, 1]], [[1], [1]], [[1, 1], [1, 1]], [[1, 0], [1, 1]], [[1, 1, 1, 1]]];

  function resize() {
    var r = host.getBoundingClientRect(); canvas.width = r.width * dpr; canvas.height = r.height * dpr; canvas.style.width = r.width + "px"; canvas.style.height = r.height + "px";
    cols = Math.max(6, Math.floor(r.width / CS)); rows = Math.max(8, Math.floor(r.height / CS));
    heap = []; for (var y = 0; y < rows; y++) heap.push(new Array(cols).fill(null)); piece = null;
  }
  function fits(s, r, c) {
    for (var y = 0; y < s.length; y++) for (var x = 0; x < s[0].length; x++) if (s[y][x]) { var rr = r + y, cc = c + x; if (cc < 0 || cc >= cols || rr >= rows || (rr >= 0 && heap[rr][cc])) return false; }
    return true;
  }
  function spawn() {
    var s = SHAPES[Math.floor(Math.random() * SHAPES.length)], c = Math.floor(Math.random() * (cols - s[0].length + 1));
    piece = { s: s, r: -s.length, c: c, color: COLORS[Math.floor(Math.random() * COLORS.length)] };
    if (!fits(piece.s, piece.r + 1, piece.c) && piece.r + 1 >= 0) heap.forEach(function (row) { row.fill(null); });
  }
  function lockPiece() {
    piece.s.forEach(function (row, y) { row.forEach(function (v, x) { if (v && piece.r + y >= 0) heap[piece.r + y][piece.c + x] = piece.color; }); });
    for (var y = 0; y < rows; y++) if (heap[y].every(Boolean)) flash.push({ y: y, t: 0 });
    piece = null;
    var h = 0; for (var y2 = 0; y2 < rows; y2++) if (heap[y2].some(Boolean)) { h = rows - y2; break; }
    if (h > rows * 0.55) { // top out: sweep the heap away
      for (var k = rows - 1; k > rows - 4; k--) flash.push({ y: k, t: 0 });
    }
  }
  function tick(now) {
    if (visible && !document.hidden && now - last > 120) {
      last = now;
      if (!piece && now > spawnAt) { spawn(); spawnAt = now + 200; }
      if (piece) { if (fits(piece.s, piece.r + 1, piece.c)) piece.r++; else lockPiece(); }
      flash.forEach(function (f) { f.t++; });
      flash = flash.filter(function (f) {
        if (f.t < 4) return true;
        heap.splice(f.y, 1); heap.unshift(new Array(cols).fill(null));
        flash.forEach(function (g) { if (g !== f && g.y < f.y) g.y++; });
        return false;
      });
      draw();
    }
    requestAnimationFrame(tick);
  }
  function box(x, y, color, a) { ctx.globalAlpha = a; ctx.fillStyle = color; var p = 2 * dpr, s = CS * dpr; ctx.fillRect(x * s + p, y * s + p, s - p * 2, s - p * 2); }
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var ox = 0;
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) if (heap[y][x]) {
      var f = flash.filter(function (q) { return q.y === y; })[0];
      box(x + ox, y, f && f.t % 2 === 0 ? "#ffffff" : heap[y][x], f ? 0.9 : 0.55);
    }
    if (piece) piece.s.forEach(function (row, y) { row.forEach(function (v, x) { if (v && piece.r + y >= 0) box(piece.c + x, piece.r + y, piece.color, 0.8); }); });
    ctx.globalAlpha = 1;
  }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(host);
  var t; addEventListener("resize", function () { clearTimeout(t); t = setTimeout(resize, 200); });
  resize(); requestAnimationFrame(tick);
})();
