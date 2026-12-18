(function () {
'use strict';
var NS = 'http://www.w3.org/2000/svg', U = 0, TL = .4, TO = window.TOOLS = window.TOOLS || {};
function at(e, a) { for (var k in a) e.setAttribute(k, a[k]); return e; }
function S(t, a, p) { var e = at(document.createElementNS(NS, t), a); if (p) p.appendChild(e); return e; }
function E(t, c, p, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (p) p.appendChild(e); return e; }
function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
function lp(a, b, t) { return a + (b - a) * t; }
function sm(c, t, dt, r) { return c + (t - c) * (1 - Math.exp(-dt * r)); }
function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5; return x - Math.floor(x); }
function f1(n) { return Math.round(n * 10) / 10; }
function pad(n) { return (n < 10 ? '0' : '') + n; }
function mx(a, b, t) { return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(lp(a[i], b[i], t)); }).join() + ')'; }
var CR = [[241, 226, 192], [203, 175, 124]], GO = [[222, 160, 82], [168, 106, 44]], DE = [[150, 86, 38], [92, 50, 20]];
function crust(b, i) { return mx(mx2(CR[i], GO[i], Math.min(b * 2, 1)), DE[i], i ? cl((b - .25) * 1.3, 0, 1) : cl((b - .5) * .8, 0, 1)); }
function mx2(a, b, t) { return [0, 1, 2].map(function (i) { return lp(a[i], b[i], t); }); }
function Raf(f) {
  var r = 0, l = 0, on = 0;
  function t(n) { if (!on) return; var dt = l ? Math.min(.05, (n - l) / 1000) : 0; l = n; if (f(dt) === false) { on = 0; return; } r = requestAnimationFrame(t); }
  return { go: function () { if (!on) { on = 1; l = 0; r = requestAnimationFrame(t); } }, stop: function () { on = 0; cancelAnimationFrame(r); } };
}
function fit(box, svg, x0, y0, w, h, cb) {
  if (!window.ResizeObserver) return { disconnect: function () {} };
  var ro = new ResizeObserver(function () {
    var r = box.getBoundingClientRect(); if (!r.width || !r.height) return;
    var vh = Math.max(h, w * r.height / r.width), vw = Math.max(w, h * r.width / r.height);
    if (cb) cb(r.width / r.height); svg.setAttribute('viewBox', f1(x0 + (w - vw) / 2) + ' ' + f1(y0 + (h - vh) / 2) + ' ' + f1(vw) + ' ' + f1(vh));
  });
  ro.observe(box); return ro;
}

/* One piece of dough, drawn as a 3/4 view dome: silhouette, soft light and shade, gloss, bubbles, flour, score. */
var CT = [[-.62, .2, .6, -.12, .2, 1], [-.4, -.04, -.26, -.26, 0, .5], [-.06, -.12, .08, -.34, 0, .5], [.26, -.2, .38, -.4, 0, .5], [-.34, .34, -.2, .5, 0, .45], [.04, .26, .18, .42, 0, .45]];
function Dome(par) {
  var g = S('g', {}, par), id = 'tg' + U++, df = S('defs', {}, g), n;
  function gr(t, at, st) {
    var e = S(t, at, df); st.forEach(function (x) { S('stop', { offset: x[0], 'stop-color': x[1], 'stop-opacity': x[2] == null ? 1 : x[2] }, e); }); return e;
  }
  var lg = gr('linearGradient', { id: id + 'a', x1: 0, y1: 0, x2: 0, y2: 1 }, [[0, '#fff'], [1, '#000']]), s1 = lg.firstChild, s2 = lg.lastChild;
  gr('radialGradient', { id: id + 'b' }, [[0, '#fff', .8], [1, '#fff', 0]]);
  gr('radialGradient', { id: id + 'c', cx: .42, cy: .38, r: .72, fx: .3, fy: .22 }, [[0, '#4a2a0a', 0], [.55, '#4a2a0a', 0], [1, '#4a2a0a', .5]]);
  gr('radialGradient', { id: id + 'd' }, [[0, '#1a1006', .5], [.6, '#1a1006', .22], [1, '#1a1006', 0]]);
  var sh = S('ellipse', { fill: 'url(#' + id + 'd)' }, g),
    body = S('path', { fill: 'url(#' + id + 'a)', stroke: 'rgba(92,60,26,.7)', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, g),
    vg = S('path', { fill: 'url(#' + id + 'c)' }, g), gl = S('ellipse', { fill: 'url(#' + id + 'b)' }, g), bu = [], sp = [], cu = [];
  for (n = 0; n < 10; n++) bu.push(S('ellipse', { fill: 'rgba(255,248,228,.3)', stroke: 'rgba(110,76,36,.34)', 'stroke-width': .8 }, g));
  for (n = 0; n < 18; n++) sp.push(S('circle', { fill: '#fffdf2' }, g));
  for (n = 0; n < CT.length; n++) cu.push([S('path', { fill: '#f4e1b4', stroke: 'rgba(84,42,12,.55)', 'stroke-width': .8, 'stroke-linejoin': 'round' }, g), S('path', { fill: 'none', stroke: '#8a4a1c', 'stroke-width': 2, 'stroke-linecap': 'round' }, g)]);
  return {
    g: g,
    set: function (P) {
      var a = P.a, b = a * TL, db = a * .14, cx = P.cx, by = P.by, N = 64, tp = [], fr = [], i, j, u, m, y, q, bk = P.bake || 0, wb = P.wob || 0;
      function hg(u, v) {
        var r = u * u + v * v, h; if (r >= 1) return 0; h = P.H * Math.pow(1 - r, P.k) * (1 + .08 * wb * u);
        if (P.rough) h *= 1 + P.rough * (.2 * Math.sin(u * 7 + 1.3) + .16 * Math.sin(v * 9 + u * 3) + .1 * Math.sin(u * 13 - v * 5));
        return h;
      }
      function pt(u, v) { return [cx + a * u, by + b * v - hg(u, v)]; }
      for (i = 0; i <= N; i++) {
        u = Math.sin((i / N - .5) * Math.PI); m = Math.sqrt(Math.max(0, 1 - u * u)); q = 1e9;
        for (j = -6; j <= 6; j++) { y = by + b * m * j / 6 - hg(u, m * j / 6); if (y < q) q = y; }
        q += wb * a * .012 * Math.sin(u * 5 + 2) * m;
        tp.push(f1(cx + a * u) + ' ' + f1(q)); fr.unshift(f1(cx + a * u) + ' ' + f1(by + db * m * (1 + .1 * wb * Math.sin(u * 4.3 + 1))));
      }
      var d = 'M' + tp.join('L') + 'L' + fr.join('L') + 'Z', gp = pt(-.26, -.34);
      at(body, { d: d }); at(vg, { d: d });
      s1.setAttribute('stop-color', crust(bk, 0)); s2.setAttribute('stop-color', crust(bk, 1));
      at(sh, { cx: f1(cx + a * .1), cy: f1(by + db * .55), rx: f1(a * 1.14), ry: f1(db * 1.7) }); sh.style.display = P.noshadow ? 'none' : '';
      at(gl, { cx: f1(gp[0]), cy: f1(gp[1]), rx: f1(a * (.34 + .14 * P.s)), ry: f1((a * .12 + P.H * .12) * (.7 + .6 * P.s)), transform: 'rotate(-16 ' + f1(gp[0]) + ' ' + f1(gp[1]) + ')', opacity: f1((.18 + .35 * P.s) * (1 - bk)) });
      for (n = 0; n < bu.length; n++) {
        var ang = rnd(n * 3) * 6.283, rad = .2 + .62 * rnd(n * 3 + 1), p2 = pt(rad * Math.cos(ang), rad * Math.sin(ang) * .9),
          rr = (1.6 + 2.6 * rnd(n * 3 + 2)) * (a / 60) * (.6 + .9 * P.s) * (P.bub || 0);
        at(bu[n], { cx: f1(p2[0]), cy: f1(p2[1]), rx: f1(rr), ry: f1(rr * .72) }); bu[n].style.display = rr < .4 ? 'none' : '';
      }
      for (n = 0; n < sp.length; n++) {
        var an = rnd(n + 50) * 6.283, rd = .9 * Math.sqrt(rnd(n + 80)), p3 = pt(rd * Math.cos(an), rd * Math.sin(an));
        at(sp[n], { cx: f1(p3[0]), cy: f1(p3[1]), r: f1((.5 + .8 * rnd(n + 20)) * (a / 60 + .4) * (1 - .5 * bk)), opacity: f1(.55 * (1 - .7 * bk)) });
      }
      var op = P.open || 0, cw = op * (2 + a * .06);
      for (n = 0; n < CT.length; n++) {
        var c = CT[n], e = '', lipd = '', t2, L = [], R2 = [], pp = [];
        if (op > .03) {
          var du = c[2] - c[0], dv = c[3] - c[1], dl = Math.sqrt(du * du + dv * dv);
          for (t2 = 0; t2 <= 10; t2++) { var bw = c[4] * Math.sin(Math.PI * t2 / 10); pp.push(pt(lp(c[0], c[2], t2 / 10) - dv / dl * bw, lp(c[1], c[3], t2 / 10) + du / dl * bw)); }
          for (t2 = 0; t2 <= 10; t2++) {
            var A1 = pp[Math.max(0, t2 - 1)], B1 = pp[Math.min(10, t2 + 1)], dx = B1[0] - A1[0], dy = B1[1] - A1[1], ln = Math.sqrt(dx * dx + dy * dy) || 1, hw = cw * c[5] * .5 * Math.pow(Math.sin(Math.PI * t2 / 10), .8);
            L.push(f1(pp[t2][0] - dy / ln * hw) + ' ' + f1(pp[t2][1] + dx / ln * hw)); R2.unshift(f1(pp[t2][0] + dy / ln * hw) + ' ' + f1(pp[t2][1] - dx / ln * hw));
          }
          e = 'M' + L.join('L') + 'L' + R2.join('L') + 'Z'; lipd = c[5] > .9 ? 'M' + L.join('L') : '';
        }
        at(cu[n][0], { d: e }); at(cu[n][1], { d: lipd });
      }
    }
  };
}

/* ---------- Bake timer ---------- */
var ST = [['Autolyse', 'Autolyse', 30], ['Mix', 'Mix', 10], ['Bulk', 'Bulk fermentation', 240], ['Shape', 'Shape', 20], ['Proof', 'Proof', 720], ['Bake', 'Bake', 45]],
  SUB = ['Flour and water only. Let it rest.', 'Add levain and salt, squeeze it in.', 0, 'Pull it into a tight round.', 'Cover it. Rest it in the fridge.', 'Steam for 30 min, then lid off.'],
  DD = [.9, .7, 2.7, .8, 1.3, 1.5], CUM = [0, 30, 40, 280, 300, 1020];
function clk(m) { m = (m % 1440 + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
function rem(s) { s = Math.ceil(s); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + pad(m) : pad(m)) + ':' + pad(s % 60); }
function dur(k) { return ST[k][2] * 60; }

function Vessel(bg, fg, cx, cy, rx, ry, D, fw, ribs) {
  var d = 'M' + (cx - rx) + ' ' + cy + 'A' + rx + ' ' + ry + ' 0 0 0 ' + (cx + rx) + ' ' + cy + 'C' + (cx + rx) + ' ' + (cy + D * .8) + ' ' + (cx + fw + 14) + ' ' + (cy + D) + ' ' + (cx + fw) + ' ' + (cy + D) +
    'L' + (cx - fw) + ' ' + (cy + D) + 'C' + (cx - fw - 14) + ' ' + (cy + D) + ' ' + (cx - rx) + ' ' + (cy + D * .8) + ' ' + (cx - rx) + ' ' + cy + 'Z', k, f, w;
  S('ellipse', { cx: cx, cy: cy, rx: rx, ry: ry, class: 't-bake-in' }, bg);
  S('path', { d: d, class: 't-bake-wl' }, fg);
  for (k = 1; k <= ribs; k++) {
    f = k / (ribs + 1); w = rx - (rx - fw) * Math.pow(f, 1.8);
    S('path', { d: 'M' + (cx - w) + ' ' + f1(cy + f * D) + 'A' + f1(w) + ' ' + f1(ry * w / rx) + ' 0 0 0 ' + (cx + w) + ' ' + f1(cy + f * D), class: 't-bake-rb' }, fg);
  }
  S('path', { d: 'M' + (cx - rx) + ' ' + cy + 'A' + rx + ' ' + ry + ' 0 0 0 ' + (cx + rx) + ' ' + cy, class: 't-bake-rm' }, fg);
}

function Jar(par) {
  var cx = 120, rx = 56, ry = 15, yb = 152, H0 = 45, g = S('g', {}, par), gid = 'tg' + U++, bu = [], n, df = S('defs', {}, g),
    lg = S('linearGradient', { id: gid, x1: 0, y1: 0, x2: 1, y2: 0 }, df);
  S('stop', { offset: 0, 'stop-color': 'rgba(80,46,14,0)' }, lg); S('stop', { offset: 1, 'stop-color': 'rgba(80,46,14,.3)' }, lg);
  S('ellipse', { cx: cx, cy: 34, rx: rx, ry: ry, class: 't-bake-gl t-bake-gf' }, g);
  var body = S('path', { class: 't-bake-do' }, g), shd = S('path', { fill: 'url(#' + gid + ')' }, g),
    top = S('ellipse', { cx: cx, rx: rx, ry: ry, class: 't-bake-dt' }, g), dome = S('ellipse', { cx: cx, rx: rx - 7, ry: ry - 4, class: 't-bake-dd' }, g);
  for (n = 0; n < 16; n++) bu.push(S('circle', { class: 't-bake-bb' }, g));
  S('path', { d: 'M' + (cx - rx) + ' ' + (yb - H0) + 'A' + rx + ' ' + ry + ' 0 0 0 ' + (cx + rx) + ' ' + (yb - H0), class: 't-bake-bd' }, g);
  S('path', { d: 'M' + (cx - rx) + ' ' + f1(yb - H0 * 1.5) + 'A' + rx + ' ' + ry + ' 0 0 0 ' + (cx + rx) + ' ' + f1(yb - H0 * 1.5), class: 't-bake-tg' }, g);
  S('path', { d: 'M' + (cx - rx) + ' 34V' + yb + 'A' + rx + ' ' + ry + ' 0 0 0 ' + (cx + rx) + ' ' + yb + 'V34', class: 't-bake-gl' }, g);
  S('path', { d: 'M' + (cx - rx + 9) + ' 60V' + (yb - 8), class: 't-bake-hl' }, g);
  return {
    g: g,
    set: function (p) {
      var hh = H0 * (1 + .62 * p), ys = yb - hh, d = 'M' + (cx - rx) + ' ' + f1(ys) + 'V' + yb + 'A' + rx + ' ' + ry + ' 0 0 0 ' + (cx + rx) + ' ' + yb + 'V' + f1(ys) + 'Z', i;
      body.setAttribute('d', d); shd.setAttribute('d', d); top.setAttribute('cy', f1(ys)); dome.setAttribute('cy', f1(ys - 2 - 2 * p));
      for (i = 0; i < bu.length; i++) {
        var xr = (rnd(i * 5) * 2 - 1) * .86, r = (2 + 4.2 * rnd(i * 5 + 1)) * cl((p * 1.25 - rnd(i * 5 + 2) * .85) * 3, 0, 1),
          ar = ys + ry * Math.sqrt(1 - xr * xr), y = cl(yb - (.12 + .8 * rnd(i * 5 + 3)) * hh, ar + r + 4, yb - r - 3);
        bu[i].setAttribute('cx', f1(cx + xr * (rx - 6))); bu[i].setAttribute('cy', f1(y)); bu[i].setAttribute('r', f1(r)); bu[i].style.display = r < .5 ? 'none' : '';
      }
    }
  };
}

function mkBake(root, o) {
  var rm = o.reduced, W = E('div', 't-bake' + (rm ? ' t-bake-red' : ''), root), i = 2, el = 9600, run = false, fin = false, done = [1, 1, 0, 0, 0, 0].map(Boolean),
    t0 = 1020, paused = false, demo = null, used = false, k, lastSub = '', lastT = '', total = 1065;
  var line = E('div', 't-bake-line', W), trk = E('div', 't-bake-trk', line), fill = E('div', 't-bake-fill', line), ol = E('ol', 't-bake-nodes', line), nd = [];
  var main = E('div', 't-bake-main', W), stage = E('div', 't-bake-stage', main), txt = E('div', 't-bake-txt', main), ctl = E('div', 't-bake-ctl', main), foot = E('div', 't-bake-foot', W);
  for (k = 0; k < 6; k++) (function (k) {
    var li = E('li', '', ol), b = E('button', 't-bake-nd', li), dot = E('span', 't-bake-dot', b), x = {};
    b.type = 'button'; x.b = b; x.tm = null;
    var sv = S('svg', { viewBox: '0 0 12 12', 'aria-hidden': 'true' }, dot); S('path', { d: 'M2.6 6.4l2.3 2.3 4.5-5' }, sv);
    E('span', 't-bake-nm', b, ST[k][0]); x.tm = E('span', 't-bake-tm', b);
    b.addEventListener('click', function () { jump(k); });
    nd.push(x);
  })(k);
  var name = E('div', 't-bake-name', txt), sub = E('div', 't-bake-sub', txt);
  var ring = E('div', 't-bake-ring', ctl), rs = S('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, ring);
  S('circle', { cx: 50, cy: 50, r: 44, class: 't-bake-rt0' }, rs); var arc = S('circle', { cx: 50, cy: 50, r: 44, class: 't-bake-rt1', 'stroke-dasharray': '276.5', 'stroke-dashoffset': '276.5', transform: 'rotate(-90 50 50)' }, rs);
  var rtime = E('div', 't-bake-time', ring); rtime.setAttribute('role', 'timer'); var rlab = E('div', 't-bake-left', ring, 'left');
  var bt = E('div', 't-bake-btns', ctl), go = E('button', 't-bake-go', bt, 'Start'), ok = E('button', 't-bake-ok', bt, 'Done'); go.type = ok.type = 'button';
  var st = E('span', 't-bake-st', foot), mi = E('button', 't-bake-pm', foot, '−'), pl = E('button', 't-bake-pm', foot, '+'), rd = E('span', 't-bake-rd', foot);
  mi.type = pl.type = 'button'; mi.setAttribute('aria-label', 'Start 30 minutes earlier'); pl.setAttribute('aria-label', 'Start 30 minutes later');
  /* scene */
  var sv = S('svg', { class: 't-bake-sv', viewBox: '10 14 220 168', 'aria-hidden': 'true', focusable: 'false' }, stage), ro = fit(stage, sv, 10, 14, 220, 168);
  S('ellipse', { cx: 120, cy: 150, rx: 104, ry: 21, class: 't-bake-bdy' }, sv);
  var gBo = S('g', { class: 't-bake-sc' }, sv), gJa = S('g', { class: 't-bake-sc' }, sv), gBa = S('g', { class: 't-bake-sc' }, sv), gBd = S('g', { class: 't-bake-sc' }, sv),
    gBf = S('g', { class: 't-bake-sc' }, sv), gSt = S('g', { class: 't-bake-sc t-bake-steam' }, sv);
  var bb = S('g', {}, gBo); var dBo = Dome(gBo); Vessel(bb, S('g', {}, gBo), 120, 100, 74, 20, 50, 36, 0); gBo.insertBefore(bb, gBo.firstChild);
  var jar = Jar(gJa);
  var bb2 = S('g', {}, gBa); Vessel(bb2, gBf, 120, 106, 70, 19, 46, 40, 5); gBa.appendChild(bb2);
  var dBd = Dome(gBd);
  [-22, 0, 22].forEach(function (x, q) { S('path', { d: 'M' + (120 + x) + ' 58c8-9-8-17 0-27s-6-14-1-20', style: 'animation-delay:' + q * 0.8 + 's' }, gSt); });
  var cu = { ba: 56, bH: 34, bk: .45, br: .8, jp: 0, da: 50, dH: 30, dy: 140, dbk: 0, dop: 0 };
    function tgt() {
    var s = fin ? 5 : i, p = fin ? 1 : cl(el / dur(i), 0, 1), T = { ba: 56, bH: 34, bk: .45, br: .8, jp: 0, da: 58, dH: 40, dy: 140, dbk: 0, dop: 0 };
    if (s == 0) { T.bH = 30 + 8 * p; T.br = 1.1 - .3 * p; }
    if (s == 1) { T.bH = 40 + 6 * p; T.br = .55 - .45 * p; }
    if (s == 2) T.jp = p;
    if (s == 3) { T.da = lp(64, 58, p); T.dH = T.da * lp(.5, .92, p); }
    if (s == 4) { T.dy = 108; T.da = 62; T.dH = 62 * lp(.9, 1.15, p); }
    if (s == 5) { T.da = lp(62, 76, p); T.dH = T.da * lp(.8, .9, cl(p * 2.5, 0, 1)); T.dbk = cl((p - .06) / .84, 0, 1) * .78; T.dop = cl((p - .1) / .45, 0, 1); }
    return T;
  }
  function draw() {
    var s = fin ? 5 : i;
    gBo.classList.toggle('t-bake-on', s < 2); gJa.classList.toggle('t-bake-on', s == 2); gBa.classList.toggle('t-bake-on', s == 4); gBf.classList.toggle('t-bake-on', s == 4);
    gBd.classList.toggle('t-bake-on', s >= 3); gSt.classList.toggle('t-bake-on', s == 5 && !fin);
    dBo.set({ cx: 120, by: 106, a: cu.ba, H: cu.bH, k: cu.bk, rough: cu.br, s: .5, bub: .6, noshadow: 1, wob: 1 });
    jar.set(cu.jp);
    dBd.set({ cx: 120, by: cu.dy, a: cu.da, H: cu.dH, k: .44, rough: 0, s: .3, bub: 0, bake: cu.dbk, open: cu.dop, wob: .5 });
  }
  function ui() {
    for (k = 0; k < 6; k++) {
      var x = nd[k], cur = k == i && !fin;
      x.tm.textContent = clk(t0 + CUM[k]);
      x.b.className = 't-bake-nd' + (done[k] ? ' t-bake-d' : '') + (cur ? ' t-bake-c' : '');
      x.b.setAttribute('aria-label', ST[k][1] + ', ' + (ST[k][2] >= 60 ? ST[k][2] / 60 + ' h' : ST[k][2] + ' min') + ', starts ' + clk(t0 + CUM[k]) + (done[k] ? ', done' : ''));
      if (cur) x.b.setAttribute('aria-current', 'step'); else x.b.removeAttribute('aria-current');
    }
    name.textContent = fin ? 'Ready' : ST[i][1];
    go.textContent = run ? 'Pause' : fin ? 'Again' : 'Start'; ok.style.visibility = fin ? 'hidden' : '';
    st.textContent = 'Start ' + clk(t0); var e = t0 + total; rd.textContent = 'Ready ' + clk(e); rd.setAttribute('data-n', e >= 1440 ? ' next day' : '');
    rd.title = 'Out of the oven' + (e >= 1440 ? ' the next day' : '');
    ring.classList.toggle('t-bake-fin', fin); lastSub = ''; lastT = null;
    tick();
  }
  function tick() {
    var d = dur(i), p = fin ? 1 : cl(el / d, 0, 1), s, t;
    fill.style.transform = 'scaleX(' + f1(fin ? 1 : cl((i + p) / 5, 0, 1)).toFixed(3) + ')';
    arc.setAttribute('stroke-dashoffset', (276.5 * (1 - p)).toFixed(1));
    t = fin ? '' : rem(d - el); if (t !== lastT) { lastT = t; rtime.textContent = t; rtime.className = 't-bake-time' + (t.length > 5 ? ' t-bake-lg' : ''); rlab.style.visibility = fin ? 'hidden' : ''; }
    if (fin) s = 'Let it cool for an hour before you cut.';
    else if (i == 2) { var f = Math.floor(el / 1800); s = f < 4 ? 'Stretch and fold ' + (f + 1) + ' of 4 in ' + rem(1800 * (f + 1) - el) : 'Rest. Look for a 50% rise.'; }
    else s = SUB[i];
    if (s !== lastSub) { lastSub = s; sub.textContent = s; }
  }
  function nxt() {
    done[i] = true; if (i == 5) { fin = true; run = false; el = dur(5); } else { i++; el = 0; } ui();
  }
  function jump(j) { stop(); for (k = 0; k < 6; k++) done[k] = k < j; i = j; el = 0; fin = false; run = false; ui(); rf.go(); }
  function fr(dt) {
    var busy = false, T, q, p;
    if (demo) {
      demo.t += dt; p = demo.t / DD[demo.k]; busy = true;
      if (p >= 1) { done[demo.k] = true; demo.k++; demo.t = 0; if (demo.k > 5) { demo = null; fin = true; i = 5; el = dur(5); } else { i = demo.k; el = 0; } ui(); }
      else { i = demo.k; el = p * dur(i); }
    } else if (run) { el += dt; if (el >= dur(i)) nxt(); busy = true; }
    T = tgt(); for (q in T) { cu[q] = rm ? T[q] : sm(cu[q], T[q], dt, 7); if (Math.abs(cu[q] - T[q]) > .003) busy = true; }
    draw(); tick(); return busy;
  }
  var rf = Raf(fr);
  function stop() { demo = null; }
  go.addEventListener('click', function () {
    if (fin) { for (k = 0; k < 6; k++) done[k] = false; i = 0; el = 0; fin = false; run = true; } else run = !run; stop(); ui(); rf.go();
  });
  ok.addEventListener('click', function () { stop(); nxt(); rf.go(); });
  mi.addEventListener('click', function () { t0 -= 30; ui(); }); pl.addEventListener('click', function () { t0 += 30; ui(); });
  function use() { if (!used) { used = true; o.onUse && o.onUse(); } }
  W.addEventListener('pointerdown', use, true); W.addEventListener('keydown', use, true);
  for (k in cu) cu[k] = tgt()[k]; ui(); draw();
  if (!rm) rf.go(); else { rf.go(); }
  return {
    demo: function () { if (rm) return; for (k = 0; k < 6; k++) done[k] = false; i = 0; el = 0; fin = false; run = false; demo = { k: 0, t: 0 }; ui(); rf.go(); },
    stopDemo: function () { if (demo) { demo = null; run = false; ui(); rf.go(); } },
    pause: function () { paused = true; rf.stop(); W.classList.add('t-bake-pz'); },
    resume: function () { paused = false; W.classList.remove('t-bake-pz'); rf.go(); },
    destroy: function () { rf.stop(); ro.disconnect && ro.disconnect(); W.remove(); }
  };
}
TO.bake = { mount: mkBake };

/* ---------- Dough calculator ---------- */
var SL = [[[0, 0]], [[-.5, 0], [.5, 0]], [[-.5, -.5], [.5, -.5], [0, .5]], [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]], M = [1, .64, .5, .5], SL2 = [[[0, 0]], [[-.5, -.5], [.5, .5]], [[-.5, -.8], [.5, -.8], [0, .7]], [[-.5, -.7], [.5, -.7], [-.5, .7], [.5, .7]]], M2 = [1.15, .82, .68, .68], VR = [1, .95, 1.04, .97];
var FEEL = [[65, 'Stiff and easy to shape.'], [70, 'Firm. It holds its shape.'], [75, 'Soft but manageable. A good start.'], [80, 'Slack and sticky. Wet your hands.'], [99, 'Very slack. It spreads and slumps.']];
function num(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ','); }
function mkDough(root, o) {
  var rm = o.reduced, W = E('div', 't-dough' + (rm ? ' t-dough-red' : ''), root), hy = 72, n = 2, ch = 72, tall = false, paused = false, demo = null, used = false, j;
  var stage = E('div', 't-dough-stage', W), svbox = E('div', 't-dough-box', stage), feel = E('p', 't-dough-feel', stage), ctl = E('div', 't-dough-ctl', W), am = E('div', 't-dough-am', ctl);
  var sv = S('svg', { class: 't-dough-sv', viewBox: '0 0 300 170', 'aria-hidden': 'true', focusable: 'false' }, svbox), ro = fit(svbox, sv, 0, 0, 300, 170, function (r) { var t = r < 1.45; if (t != tall) { tall = t; rf.go(); } });
  for (j = 0; j < 70; j++) { var an = rnd(j + 7) * 6.283, rd = Math.sqrt(rnd(j + 90)); S('circle', { cx: f1(150 + 160 * rd * Math.cos(an)), cy: f1(100 + 62 * rd * Math.sin(an)), r: f1(.6 + rnd(j + 3) * 1.4), class: 't-dough-fl' }, sv); }
  var balls = [], cells = {};
  for (j = 0; j < 4; j++) balls.push({ d: Dome(sv), x: 0, y: 0, sc: .3, al: 0 });
  [['Flour', 'fl'], ['Water', 'wa'], ['Levain', 'le'], ['Salt', 'sa']].forEach(function (c) {
    var d = E('div', 't-dough-c', am), l = E('div', 't-dough-l', d); E('span', '', l, c[0]); var p = E('span', 't-dough-p', l), v = E('div', 't-dough-v', d), b = E('div', 't-dough-b', d), bi = E('i', c[1] == 'wa' ? 't-dough-w' : '', b);
    cells[c[1]] = { v: v, p: p, b: bi };
  });
  function slider(lab, min, max, v) {
    var d = E('div', 't-dough-s', ctl), l = E('label', '', d), tx = E('span', '', l, lab), out = E('output', '', l), r = E('input', '', d);
    r.type = 'range'; r.min = min; r.max = max; r.step = 1; r.value = v; r.setAttribute('aria-label', lab); return { r: r, out: out };
  }
  var sN = slider('Loaves', 1, 4, n), sH = slider('Hydration', 60, 85, hy);
  function refresh() {
    var h = Math.round(hy), fl = 500 * n, wa = Math.round(fl * h / 100), k;
    cells.fl.v.innerHTML = num(fl) + '<small>g</small>'; cells.wa.v.innerHTML = num(wa) + '<small>g</small>'; cells.le.v.innerHTML = num(100 * n) + '<small>g</small>'; cells.sa.v.innerHTML = num(10 * n) + '<small>g</small>';
    cells.fl.p.textContent = '100%'; cells.wa.p.textContent = h + '%'; cells.le.p.textContent = '20%'; cells.sa.p.textContent = '2%';
    cells.fl.b.style.transform = 'scaleX(1)'; cells.wa.b.style.transform = 'scaleX(' + h / 100 + ')'; cells.le.b.style.transform = 'scaleX(.2)'; cells.sa.b.style.transform = 'scaleX(.03)';
    sN.out.textContent = n + (n == 1 ? ' loaf' : ' loaves'); sH.out.textContent = h + '%';
    sN.r.setAttribute('aria-valuetext', sN.out.textContent); sH.r.setAttribute('aria-valuetext', h + ' percent');
    sN.r.style.setProperty('--p', (n - 1) / 3 * 100 + '%'); sH.r.style.setProperty('--p', (h - 60) / 25 * 100 + '%');
    for (k = 0; k < FEEL.length; k++) if (h < FEEL[k][0]) { feel.textContent = FEEL[k][1]; break; }
  }
  function A(s) { return 64 * Math.pow(.9 / (.9 - .66 * s), 1 / 3); }
  function draw() {
    var s = cl((ch - 60) / 25, 0, 1), hr = .9 - .66 * s, a0 = A(s), m = (tall ? M2 : M)[n - 1], pX = 2 * a0 * m, pY = tall ? pX * .5 : 76 * m, q, b, a;
    for (q = 0; q < 4; q++) {
      b = balls[q]; a = a0 * b.sc * VR[q];
      b.d.g.style.opacity = f1(cl(b.al, 0, 1)); b.d.g.style.display = b.al < .02 ? 'none' : '';
      b.d.set({ cx: 150 + b.x * pX, by: 112 + b.y * pY, a: a, H: a * hr, k: .5 - .15 * s, rough: 0, s: s, bub: .9, wob: .9, lip: s });
    }
  }
  function fr(dt) {
    var busy = false, q, b, sl, tx, ty, ts, ta, t, v;
    if (demo) {
      t = demo.t += dt; busy = true;
      v = t < .9 ? 62 : t < 4.2 ? lp(62, 80, (t - .9) / 3.3) : t < 5.2 ? 80 : t < 6.6 ? lp(80, 72, (t - 5.2) / 1.4) : 72;
      if (t > 4.7 && n != 2) { n = 2; sN.r.value = 2; } if (t < .9 && n != 1) { n = 1; sN.r.value = 1; }
      hy = v; sH.r.value = Math.round(v); refresh(); if (t > 7) demo = null;
    }
    ch = rm ? hy : sm(ch, hy, dt, 7); if (Math.abs(ch - hy) > .03) busy = true;
    for (q = 0; q < 4; q++) {
      b = balls[q]; sl = (tall ? SL2 : SL)[n - 1][q];
      if (sl) { tx = sl[0]; ty = sl[1]; ts = (tall ? M2 : M)[n - 1]; ta = 1; } else { tx = b.x; ty = b.y; ts = .3; ta = 0; }
      if (rm || !b.init) { b.x = tx; b.y = ty; b.sc = ts; b.al = ta; b.init = 1; }
      else { b.x = sm(b.x, tx, dt, 8); b.y = sm(b.y, ty, dt, 8); b.sc = sm(b.sc, ts, dt, 8); b.al = sm(b.al, ta, dt, 9); }
      if (Math.abs(b.x - tx) + Math.abs(b.y - ty) + Math.abs(b.sc - ts) + Math.abs(b.al - ta) > .004) busy = true;
    }
    draw(); return busy;
  }
  var rf = Raf(fr);
  function onIn() { demo = null; n = +sN.r.value; hy = +sH.r.value; refresh(); rf.go(); }
  sN.r.addEventListener('input', onIn); sH.r.addEventListener('input', onIn);
  function use() { if (!used) { used = true; o.onUse && o.onUse(); } }
  W.addEventListener('pointerdown', use, true); W.addEventListener('keydown', use, true);
  refresh(); rf.go();
  return {
    demo: function () { if (rm) return; demo = { t: 0 }; rf.go(); },
    stopDemo: function () { demo = null; },
    pause: function () { paused = true; rf.stop(); },
    resume: function () { paused = false; rf.go(); },
    destroy: function () { rf.stop(); ro.disconnect && ro.disconnect(); W.remove(); }
  };
}
TO.dough = { mount: mkDough };
})();
