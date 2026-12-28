// The pixel girl of the New Tab page: she stands in a ring of bookmarks, her eyes follow the
// pointer and she blushes when a bookmark is touched. Loaded only when a page shows her.
// Nothing here runs by itself: every picture is drawn after the pointer, a click or a new size.
// The three girls are original characters, drawn by this code on a grid of 64 x 64.
(function () {
  "use strict";

  var GIRLS = {
    cream: { hair: "#fbe3c8", dark: "#e2b48f", light: "#fff7ea", tip: "#f59ab0", ear: "#f7a8b8", eye: "#c9702b", eye2: "#f4b45c", line: "#5b3440", cloth: "#e5678c", cloth2: "#ffffff", clipColor: "#e5678c", cut: "long", clip: ["aa.aa", "aaaaa", "aaaaa", ".aaa.", "..a.."] },
    mint: { hair: "#8fd9c4", dark: "#56ab9b", light: "#c9f5e6", tip: "#8fd9c4", ear: "#ffc3b8", eye: "#a8466f", eye2: "#ee8db0", line: "#29474c", cloth: "#f6d365", cloth2: "#fffaf0", clipColor: "#f6d365", cut: "bob", clip: ["..a..", ".aaa.", "aaaaa", ".aaa.", ".a.a."] },
    night: { hair: "#3d3a5c", dark: "#28253f", light: "#6e69a0", tip: "#6fb7e8", ear: "#c98bb0", eye: "#2f7fc1", eye2: "#8fdcf5", line: "#191629", cloth: "#6fb7e8", cloth2: "#f3f6ff", clipColor: "#ffe08a", cut: "twin", clip: [".aaa.", "aa...", "aa...", "aa..a", ".aaa."] },
  };
  var SKIN = "#ffe6d8";
  var SKIN_DARK = "#f5c4b3";
  var WHITE = "#fffdfb";
  var GRID = 64;
  // States of the changing part in the sheet of a person's own picture, for day and for night.
  var SHY_STATE = 18;
  var STATES = 19;

  // A plain canvas in memory: these pictures are tiny, and the graphics card would keep copies.
  function context(canvas) {
    return canvas.getContext("2d", { willReadFrequently: true });
  }

  // ------------------------------------------------------------------
  // The three girls
  // ------------------------------------------------------------------

  function emptyLayer() {
    return new Array(GRID * GRID).fill(null);
  }

  function put(layer, x, y, color) {
    if (x >= 0 && y >= 0 && x < GRID && y < GRID) layer[y * GRID + x] = color;
  }

  function polygon(layer, points, color) {
    for (var y = 0; y < GRID; y++) {
      var middle = y + 0.5;
      var cuts = [];
      for (var i = 0; i < points.length; i++) {
        var a = points[i];
        var b = points[(i + 1) % points.length];
        if ((a[1] <= middle) !== (b[1] <= middle)) cuts.push(a[0] + (middle - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
      }
      cuts.sort(function (p, q) { return p - q; });
      for (var c = 0; c + 1 < cuts.length; c += 2) {
        for (var x = Math.round(cuts[c]); x < Math.round(cuts[c + 1]); x++) put(layer, x, y, color);
      }
    }
  }

  function bothSides(layer, points, color) {
    polygon(layer, points, color);
    polygon(layer, points.map(function (p) { return [GRID - p[0], p[1]]; }), color);
  }

  function insideHead(x, y) {
    return Math.pow((x + 0.5 - 32) / 23, 2) + Math.pow((y + 0.5 - 31) / 23, 2) <= 1;
  }

  // Darker pixels where a shape ends below.
  function shadeBelow(layer, color, from) {
    var old = layer.slice();
    for (var y = from; y < GRID - 1; y++) {
      for (var x = 0; x < GRID; x++) {
        if (old[y * GRID + x] && !old[(y + 1) * GRID + x]) layer[y * GRID + x] = color;
      }
    }
  }

  function lay(target, layer) {
    layer.forEach(function (color, i) { if (color) target[i] = color; });
  }

  function stamp(layer, x, y, art, colors) {
    art.forEach(function (row, j) {
      for (var i = 0; i < row.length; i++) {
        if (colors[row[i]]) put(layer, x + i, y + j, colors[row[i]]);
      }
    });
  }

  function drawEyes(all, g, look, shy) {
    [19, 37].forEach(function (x, right) {
      var top = 34;
      var i;
      var j;
      function inside(a, b) {
        return a >= 0 && a < 8 && b >= 0 && b < 9 && !((b === 0 || b === 8) && (a === 0 || a === 7));
      }
      for (j = 0; j < 9; j++) {
        for (i = 0; i < 8; i++) if (inside(i, j)) put(all, x + i, top + j, j < 2 ? "#eadfe6" : WHITE);
      }
      var ix = 2 + look[0];
      var iy = 1 + look[1];
      for (j = 0; j < 7; j++) {
        for (i = 0; i < 5; i++) {
          if ((j === 0 || j === 6) && (i === 0 || i === 4)) continue;
          if (!inside(ix + i, iy + j)) continue;
          var pupil = i > 0 && i < 4 && j > 1 && j < 4;
          put(all, x + ix + i, top + iy + j, j < 2 || pupil ? g.line : j > 3 ? g.eye2 : g.eye);
        }
      }
      if (inside(ix + 1, iy + 1)) {
        put(all, x + ix + 1, top + iy + 1, WHITE);
        put(all, x + ix + 1, top + iy + 2, WHITE);
      }
      if (inside(ix + 3, iy + 5)) put(all, x + ix + 3, top + iy + 5, WHITE);
      for (i = 0; i < 8; i++) put(all, x + i, top - 1, g.line);
      for (i = 2; i < 6; i++) {
        put(all, x + i, top - 2, g.dark);
        put(all, x + i, top + 9, SKIN_DARK);
      }
      var outer = right ? 8 : -1;
      put(all, x + outer, top - 1, g.line);
      put(all, x + outer, top, g.line);
      put(all, x + outer, top + 1, g.line);
      put(all, x + outer + (right ? 1 : -1), top - 1, g.line);
      for (i = 2; i < 7; i++) put(all, x + i, top - 5 - (shy ? 1 : 0) + ((right ? i > 4 : i < 4) ? 1 : 0), g.dark);
    });
  }

  function drawGirl(canvas, g, look, blush) {
    var all = emptyLayer();
    var layer = emptyLayer();
    var x;
    var y;
    var shy = blush === 2;

    // Hair behind.
    for (y = 0; y < GRID; y++) for (x = 0; x < GRID; x++) if (insideHead(x, y)) put(layer, x, y, g.dark);
    if (g.cut === "long") {
      bothSides(layer, [[9, 30], [32, 30], [32, 62], [13, 62], [8, 54]], g.dark);
      bothSides(layer, [[8, 50], [20, 52], [20, 62], [12, 62]], g.tip);
    } else if (g.cut === "bob") {
      bothSides(layer, [[9, 30], [32, 30], [32, 50], [11, 51], [8, 46]], g.dark);
    } else {
      bothSides(layer, [[9, 28], [14, 30], [13, 44], [9, 60], [2, 56], [1, 42]], g.hair);
      bothSides(layer, [[2, 50], [11, 50], [9, 60], [3, 57]], g.tip);
    }
    lay(all, layer);

    // Shoulders and neck.
    bothSides(all, [[32, 55], [25, 55], [15, 59], [13, 64], [32, 64]], g.cloth);
    bothSides(all, [[32, 60], [26, 55], [22, 57], [28, 64], [32, 64]], g.cloth2);
    polygon(all, [[28, 49], [36, 49], [37, 57], [32, 60], [27, 57]], SKIN_DARK);

    // Face.
    layer = emptyLayer();
    polygon(layer, [[14, 30], [16, 22], [48, 22], [50, 30], [49, 41], [45, 47], [37, 53], [34, 54], [30, 54], [27, 53], [19, 47], [15, 41]], SKIN);
    shadeBelow(layer, SKIN_DARK, 45);
    lay(all, layer);

    // Ears.
    bothSides(all, [[9, 23], [10, 4], [13, 3], [27, 13]], g.hair);
    bothSides(all, [[12, 18], [12.5, 8], [21, 14]], g.ear);

    // Hair in front.
    layer = emptyLayer();
    for (y = 8; y < 27; y++) for (x = 0; x < GRID; x++) if (insideHead(x, y)) put(layer, x, y, g.hair);
    bothSides(layer, [[9, 26], [17, 26], [17, 38], [15, 48], [12, 51], [10, 46]], g.hair);
    if (g.cut === "long") {
      bothSides(layer, [[17, 26], [25, 26], [20, 33], [17, 35]], g.hair);
      polygon(layer, [[24, 26], [33, 26], [28, 33]], g.hair);
      polygon(layer, [[31, 26], [41, 26], [36, 32]], g.hair);
    } else if (g.cut === "bob") {
      polygon(layer, [[15, 26], [49, 26], [48, 30], [43, 31], [41, 29], [37, 32], [33, 30], [28, 32], [24, 30], [20, 32], [16, 31]], g.hair);
    } else {
      polygon(layer, [[16, 26], [40, 26], [33, 29], [25, 33], [17, 35]], g.hair);
      polygon(layer, [[38, 26], [48, 26], [47, 35], [43, 31]], g.hair);
    }
    shadeBelow(layer, g.dark, 25);
    lay(all, layer);

    // Shine.
    for (x = 16; x < 48; x++) {
      y = Math.round(15 + Math.pow((x - 31.5) / 9, 2));
      if (y >= 23 || x % 7 === 3) continue;
      put(all, x, y, g.light);
      if (x % 7 !== 2 && x % 7 !== 4) put(all, x, y + 1, g.light);
    }
    stamp(all, 43, 22, g.clip, { a: g.clipColor });

    drawEyes(all, g, look, shy);

    // Cheeks: a little pink always, a lot when she is shy.
    var pink = ["#ffc9c4", "#ff9fae", "#ff7f9a"][blush];
    [17, 43].forEach(function (left) {
      var i;
      for (i = 0; i < 4; i++) {
        put(all, left + i, 45, pink);
        if (blush) put(all, left + i, 46, pink);
      }
      for (i = -1; shy && i < 5; i += 2) {
        put(all, left + i, 44, "#ff7f9a");
        put(all, left + i, 47, "#ff9fae");
      }
    });
    put(all, 32, 45, SKIN_DARK);
    if (shy) stamp(all, 29, 47, ["mmmmmm", ".rrrr.", "..rr.."], { m: g.line, r: "#e8607c" });
    else stamp(all, 28, 48, ["m..m..m", ".mm.mm."], { m: g.line });

    // One line around everything.
    var c = context(canvas);
    c.clearRect(0, 0, GRID, GRID);
    for (y = 0; y < GRID; y++) {
      for (x = 0; x < GRID; x++) {
        var color = all[y * GRID + x];
        if (!color) {
          var touches = (x > 0 && all[y * GRID + x - 1]) || (x < GRID - 1 && all[y * GRID + x + 1]) ||
            (y > 0 && all[(y - 1) * GRID + x]) || (y < GRID - 1 && all[(y + 1) * GRID + x]);
          if (!touches) continue;
          color = g.line;
        }
        c.fillStyle = color;
        c.fillRect(x, y, 1, 1);
      }
    }
  }

  // ------------------------------------------------------------------
  // A person's own picture: parts copied from one sheet (see src/looks.rs)
  // ------------------------------------------------------------------

  function drawOwn(canvas, own, sheet, look, blush, night) {
    var c = context(canvas);
    var size = own.size;
    var p = own.patch;
    c.clearRect(0, 0, size, size);
    c.drawImage(sheet, night ? size : 0, 0, size, size, 0, 0, size, size);
    var state = blush === 2 ? SHY_STATE : blush * 9 + (look[0] + 1) * 3 + look[1] + 1;
    var index = (night ? STATES : 0) + state;
    var columns = Math.floor(size * 2 / p[2]);
    c.clearRect(p[0], p[1], p[2], p[3]);
    c.drawImage(sheet, index % columns * p[2], size + Math.floor(index / columns) * p[3], p[2], p[3], p[0], p[1], p[2], p[3]);
  }

  // ------------------------------------------------------------------
  // Behind her: stars, or a field of flowers. The same each time.
  // ------------------------------------------------------------------

  function steadyRandom() {
    var seed = 1;
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function dimmed(hex) {
    var v = [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); });
    return "rgb(" + Math.floor(v[0] * 0.8) + "," + Math.floor(v[1] * 0.72) + "," + Math.floor(v[2] * 0.8) + ")";
  }

  function drawStars(c, w, h) {
    var random = steadyRandom();
    for (var n = w * h / 420; n > 0; n--) {
      var x = Math.floor(random() * w);
      var y = Math.floor(random() * h);
      var kind = random();
      c.fillStyle = kind < 0.6 ? "#4b4066" : kind < 0.9 ? "#8674a6" : "#ffe9c4";
      c.fillRect(x, y, 1, 1);
      if (kind > 0.95) {
        c.fillStyle = "#6d5c8c";
        c.fillRect(x - 1, y, 1, 1);
        c.fillRect(x + 1, y, 1, 1);
        c.fillRect(x, y - 1, 1, 1);
        c.fillRect(x, y + 1, 1, 1);
      }
    }
  }

  function drawMeadow(c, w, h, night) {
    var random = steadyRandom();
    function dot(x, y, color) {
      c.fillStyle = color;
      c.fillRect(x, y, 1, 1);
    }
    c.fillStyle = night ? "#1c3a3e" : "#96cea6";
    c.fillRect(0, 0, w, h);

    var grass = night
      ? ["#224749", "#183236", "#28524f", "#2f5e57", "#224749"]
      : ["#88c29e", "#7db797", "#a4d8b0", "#b2e0b8", "#88c29e"];
    var n;
    for (n = w * h / 16; n > 0; n--) {
      var blade = grass[Math.floor(random() * 5)];
      var length = 2 + Math.floor(random() * 5);
      var lean = random() < 0.5 ? -1 : 1;
      var gx = Math.floor(random() * w);
      var gy = Math.floor(random() * h);
      for (var i = 0; i < length; i++) {
        dot(gx, gy - i, blade);
        if (i % 2 && random() < 0.6) gx += lean;
      }
    }

    // Petals, then the colours of petal, shade and middle.
    var kinds = [
      [6, "#ffd45c", "#f6b83e", "#e8973a"],
      [5, "#d98ce4", "#b862c6", "#ffcf5c"],
      [5, "#ff9db8", "#ea6a92", "#ffd873"],
      [9, "#fffdf8", "#d8d0ea", "#ffcf50"],
      [5, "#dcc4f2", "#b795d8", "#fff2b8"],
      [8, "#ffe08a", "#f3b545", "#dd8f34"],
    ];
    if (night) kinds = kinds.map(function (k) { return [k[0]].concat(k.slice(1).map(dimmed)); });
    var flowers = [];
    for (var fy = 0; fy < h + 15; fy += 15) {
      for (var fx = 0; fx < w + 15; fx += 15) {
        var keep = random() < 0.74;
        var at = [fx + Math.floor(random() * 15), fy + Math.floor(random() * 15), 3 + random() * 3.6, kinds[Math.floor(random() * kinds.length)]];
        if (keep) flowers.push(at);
      }
    }
    flowers.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (f) {
      var turn = random() * 6.28;
      var petals = f[3][0];
      var r = f[2];
      var reach = Math.ceil(r) + 1;
      function wave(x, y) { return Math.cos(Math.atan2(y, x) * petals + turn); }
      function hit(x, y) { return Math.hypot(x, y) <= r - 1 + (wave(x, y) > -0.2 ? 1 : 0); }
      var x;
      var y;
      for (y = -reach; y <= reach + 1; y++) {
        for (x = -reach; x <= reach; x++) {
          if (!hit(x, y) && (hit(x, y - 1) || hit(x - 1, y) || hit(x + 1, y))) dot(f[0] + x, f[1] + y, night ? "#142c31" : "#6fa98a");
        }
      }
      for (y = -reach; y <= reach; y++) {
        for (x = -reach; x <= reach; x++) {
          if (!hit(x, y)) continue;
          var far = Math.hypot(x, y);
          dot(f[0] + x, f[1] + y, far <= Math.max(1, r * 0.32) ? f[3][3] : wave(x, y) < 0.1 && far > r * 0.35 ? f[3][2] : f[3][1]);
        }
      }
    });

    var petalColors = night ? ["#8d8aa6", "#94804f", "#8f6a86"] : ["#fffdf8", "#ffd45c", "#ffb3c8"];
    for (n = w * h / 260; n > 0; n--) {
      c.fillStyle = petalColors[Math.floor(random() * 3)];
      c.fillRect(Math.floor(random() * w), Math.floor(random() * h), 2, 2);
    }
    // Fireflies.
    for (n = night ? w * h / 1500 : 0; n > 0; n--) {
      var lx = Math.floor(random() * w);
      var ly = Math.floor(random() * h);
      dot(lx - 1, ly, "#7f8a55");
      dot(lx + 1, ly, "#7f8a55");
      dot(lx, ly - 1, "#7f8a55");
      dot(lx, ly + 1, "#7f8a55");
      dot(lx, ly, "#fff3a6");
    }
  }

  // ------------------------------------------------------------------
  // The pointer as a lamp: dark far away, clear and warm near it
  // ------------------------------------------------------------------

  var DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) { return (v + 0.5) / 16; });
  var DARK_STEPS = 22;
  var WARM_STEPS = 12;

  function ink(r, g, b, a) {
    return ((Math.round(a * 255) << 24) | (b << 16) | (g << 8) | r) >>> 0;
  }

  function drawLamp(c, image, atX, atY, far, night) {
    var w = image.width;
    var h = image.height;
    var near = far * 0.3;
    var out = new Uint32Array(image.data.buffer);
    var dark = [];
    var warm = [];
    var k;
    for (k = 0; k <= DARK_STEPS; k++) dark.push(night ? ink(6, 6, 20, 0.8 * k / DARK_STEPS) : ink(44, 30, 78, 0.58 * k / DARK_STEPS));
    for (k = 0; k <= WARM_STEPS; k++) warm.push(ink(255, 206, 120, (night ? 0.3 : 0.32) * k / WARM_STEPS));
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var away = Math.sqrt((x - atX) * (x - atX) + (y - atY) * (y - atY));
        var grain = DITHER[(y & 3) * 4 + (x & 3)];
        if (away < near) {
          out[y * w + x] = warm[Math.min(WARM_STEPS, Math.floor((1 - away / near) * WARM_STEPS + grain))];
        } else {
          var t = Math.min(1, (away - near) / (far - near));
          out[y * w + x] = dark[Math.min(DARK_STEPS, Math.floor(t * t * (3 - 2 * t) * DARK_STEPS + grain))];
        }
      }
    }
    c.putImageData(image, 0, 0);
  }

  // ------------------------------------------------------------------
  // On the New Tab page
  // ------------------------------------------------------------------

  // `root`: the page. `before`: the element that comes after her. `hooks.icon(link)` draws the
  // icon of a bookmark, `hooks.open(link, inBackground)` opens it.
  function create(root, before, hooks) {
    var box = document.createElement("div");
    var face = document.createElement("canvas");
    var lamp = document.createElement("canvas");
    var field = document.createElement("canvas");
    box.className = "scene";
    face.className = "scene-face";
    lamp.className = "scene-lamp";
    field.className = "scene-field";
    [face, lamp, field].forEach(function (c) { c.setAttribute("aria-hidden", "true"); });
    box.append(face, lamp);
    before.insertAdjacentElement("beforebegin", box);
    root.prepend(field);

    var opts = null; // what the page shows now; null while it is hidden
    var sheet = null;
    var sheetUrl = "";
    var look = [0, 0];
    var blush = 0;
    var hovered = false;
    var timer = 0;
    var frame = 0;
    var pointer = null;
    var drawnFace = "";
    var drawnField = "";
    var drawnLinks = "";
    var lampImage = null;
    // Also when the sidebar opens or a toolbar row comes.
    var resized = new ResizeObserver(onResize);

    function gridSize() { return opts.own ? opts.own.size : GRID; }
    function meadow() { return !!opts.own && opts.own.backdrop === "meadow"; }

    // Width of one drawn pixel on the screen.
    function cellSize() {
      return meadow() ? Math.max(1, face.getBoundingClientRect().width / gridSize()) : 4;
    }

    function drawFace() {
      if (!opts || (opts.own && !sheet)) return;
      var key = [opts.scene, opts.night, look, blush].join();
      if (key === drawnFace) return;
      drawnFace = key;
      if (opts.own) drawOwn(face, opts.own, sheet, blush === 2 ? [0, 0] : look, blush, opts.night);
      else drawGirl(face, GIRLS[opts.scene], blush === 2 ? [-1, 1] : look, blush);
    }

    function drawField() {
      var empty = !opts.backdrop || (!meadow() && !opts.night);
      var area = root.getBoundingClientRect();
      var cell = cellSize();
      var w = empty ? 0 : Math.ceil(area.width / cell);
      var h = empty ? 0 : Math.ceil(area.height / cell);
      var key = [w, h, opts.night, meadow()].join();
      if (key === drawnField) return;
      drawnField = key;
      field.width = w;
      field.height = h;
      if (empty) return;
      field.style.width = w * cell + "px";
      field.style.height = h * cell + "px";
      if (meadow()) drawMeadow(context(field), w, h, opts.night);
      else drawStars(context(field), w, h);
    }

    function drawLight() {
      if (!opts.light) {
        lampImage = null;
        lamp.width = lamp.height = 0;
        return;
      }
      var area = root.getBoundingClientRect();
      var cell = cellSize();
      var w = Math.ceil(area.width / cell);
      var h = Math.ceil(area.height / cell);
      if (!lampImage || lampImage.width !== w || lampImage.height !== h) {
        lamp.width = w;
        lamp.height = h;
        lamp.style.width = w * cell + "px";
        lamp.style.height = h * cell + "px";
        lampImage = new ImageData(w, h);
      }
      var her = face.getBoundingClientRect();
      var at = pointer || [her.left + her.width / 2, her.top + her.height / 2];
      var far = Math.max(250, Math.min(area.width, area.height) * 0.5) / cell;
      drawLamp(context(lamp), lampImage, Math.floor((at[0] - area.left) / cell), Math.floor((at[1] - area.top) / cell), far, opts.night);
    }

    function follow() {
      if (!pointer) return;
      var her = face.getBoundingClientRect();
      var center = opts.own ? opts.own.center : [0.5, 0.6];
      var dx = pointer[0] - (her.left + her.width * center[0]);
      var dy = pointer[1] - (her.top + her.height * center[1]);
      var away = Math.hypot(dx, dy) || 1;
      var turn = Math.min(1, away / 100);
      look = [Math.round((opts.own ? 1.4 : 2) * dx / away * turn), Math.round((opts.own ? 1.3 : 1.4) * dy / away * turn)];
    }

    // One picture per frame, however often the pointer moves.
    function onPointer(e) {
      pointer = [e.clientX, e.clientY];
      if (frame) return;
      frame = requestAnimationFrame(function () {
        frame = 0;
        if (!opts) return;
        follow();
        drawFace();
        if (opts.light) drawLight();
      });
    }

    function onResize() {
      if (!opts) return;
      drawField();
      drawLight();
    }

    function setBlush(level) {
      blush = level;
      drawFace();
    }

    // Very shy for a moment, then calm again.
    function shy() {
      clearTimeout(timer);
      setBlush(2);
      timer = setTimeout(function () {
        setBlush(1);
        timer = setTimeout(function () { setBlush(hovered ? 1 : 0); }, 700);
      }, 2400);
    }

    function renderLinks(links) {
      var key = JSON.stringify(links);
      if (key === drawnLinks) return;
      drawnLinks = key;
      box.querySelectorAll(".scene-link").forEach(function (a) { a.remove(); });
      links.forEach(function (link, i) {
        var a = document.createElement("a");
        a.className = "link scene-link";
        a.href = link.url;
        a.title = link.url;
        a.draggable = false;
        a.style.setProperty("--a", (i * 360 / links.length - 90) + "deg");
        var name = document.createElement("span");
        name.className = "name";
        name.textContent = link.title;
        a.append(hooks.icon(link), name);
        a.addEventListener("pointerenter", function () {
          hovered = true;
          if (blush === 0) setBlush(1);
        });
        a.addEventListener("pointerleave", function () {
          hovered = false;
          if (blush === 1) setBlush(0);
        });
        // At the press, so that it is seen before the page opens.
        a.addEventListener("pointerdown", function (e) { if (e.button < 2) shy(); });
        a.addEventListener("click", function (e) {
          e.preventDefault();
          if (e.detail === 0) shy();
          hooks.open(link, e.ctrlKey || e.metaKey);
        });
        a.addEventListener("auxclick", function (e) {
          if (e.button !== 1) return;
          e.preventDefault();
          hooks.open(link, true);
        });
        box.append(a);
      });
    }

    function loadSheet(own) {
      if (!own) {
        sheet = null;
        sheetUrl = "";
        return;
      }
      if (own.url === sheetUrl) return;
      sheet = null;
      sheetUrl = own.url;
      var picture = new Image();
      picture.onload = function () {
        if (sheetUrl !== own.url) return;
        sheet = picture;
        drawnFace = "";
        drawFace();
      };
      picture.src = own.url;
    }

    return {
      // next: scene, own (or null), night, light, backdrop (hers, not a picture or gradient), links
      show: function (next) {
        var first = !opts;
        var changed = first || opts.scene !== next.scene;
        opts = next;
        box.hidden = false;
        root.dataset.scene = meadow() ? "meadow" : "plain";
        root.dataset.sceneMode = next.night ? "night" : "day";
        root.toggleAttribute("data-scene-light", next.light);
        if (changed) {
          face.width = face.height = gridSize();
          // She grows in steps that keep her pixels even.
          box.style.setProperty("--step", gridSize() / (gridSize() > 100 ? 4 : 2) + "px");
          root.dataset.sceneSize = opts.own ? "large" : "small";
          drawnFace = "";
          look = [0, 0];
          loadSheet(next.own);
        }
        if (first) {
          clearTimeout(timer);
          blush = 0;
          hovered = false;
          window.addEventListener("pointermove", onPointer, { passive: true });
          resized.observe(root);
        }
        renderLinks(next.links);
        drawFace();
        drawField();
        drawLight();
      },
      // Lets go of the pictures: the page can stay hidden for hours.
      hide: function () {
        if (!opts) return;
        opts = null;
        box.hidden = true;
        clearTimeout(timer);
        window.removeEventListener("pointermove", onPointer);
        resized.disconnect();
        [face, lamp, field].forEach(function (c) { c.width = c.height = 0; });
        lampImage = sheet = null;
        drawnFace = drawnField = sheetUrl = "";
        delete root.dataset.scene;
        delete root.dataset.sceneMode;
        delete root.dataset.sceneSize;
        root.removeAttribute("data-scene-light");
      },
    };
  }

  window.mbScene = {
    create: create,
    // Her picture alone, for the preview in Settings.
    paint: function (canvas, scene, own, night) {
      if (!own) {
        canvas.width = canvas.height = GRID;
        drawGirl(canvas, GIRLS[scene] || GIRLS.cream, [0, 0], 0);
        return;
      }
      var picture = new Image();
      picture.onload = function () {
        if (canvas.dataset.own !== own.url) return;
        canvas.width = canvas.height = own.size;
        drawOwn(canvas, own, picture, [0, 0], 0, night);
      };
      canvas.dataset.own = own.url;
      picture.src = own.url;
    },
  };
})();
