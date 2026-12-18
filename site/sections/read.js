/* Section "read": one lesson as a reading page with a hand-drawn figure. Everything is a function of one progress
   value P (0..1): the figure takes 0..0.7, the key points 0.7..0.95, the mark flips at 0.94. */
;(window.SECTIONS ||= {}).read = (() => {
  'use strict'
  const NS = 'http://www.w3.org/2000/svg'
  const $s = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a || {}) e.setAttribute(k, a[k]); p && p.append(e); return e }
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
  const seg = (p, a, b) => clamp((p - a) / (b - a))
  const ease = x => x * x * (3 - 2 * x)
  const out3 = x => 1 - Math.pow(1 - x, 3)
  const lerp = (a, b, t) => a + (b - a) * t
  const DUR = 6000
  let uid = 0

  const DATA = {
    guitar: {
      crumb: 'Smooth chord changes', title: 'Anchor fingers', min: 9, level: 'Basic', fig: 'guitar', gen: 1, src: [['Guitar chord (Wikipedia)', 'en.wikipedia.org']],
      alt: 'A fretboard. Changing from A minor to C, fingers 1 and 2 stay on the B string, fret 1, and the D string, fret 2. Finger 3 moves from the G string, fret 2, to the A string, fret 3.',
      cap: 'Am to C. Fingers 1 and 2 stay on the B string, fret 1, and the D string, fret 2. Finger 3 moves from the G string, fret 2, to the A string, fret 3.',
      paras: [
        'A chord change feels hard because it feels like moving everything. Usually it is not. Between Am and C, your first and second fingers stay on the same strings at the same frets. Only your third finger travels.',
        'Treat those two fingers as an anchor. Keep them pressed down while the third lifts, crosses the D string and lands on the A string. You are moving one finger instead of three, and the rest of the shape stays in your hand.',
        'Change slowly and listen. If the first and second fingers lift as well, your hand has to rebuild the whole chord from nothing, and the change is slow again.'
      ],
      keys: ['Fingers 1 and 2 stay put from Am to C: B string fret 1 and D string fret 2.', 'Only finger 3 moves, from the G string fret 2 to the A string fret 3.', 'Keep the anchors pressed while the moving finger travels.']
    },
    sourdough: {
      crumb: 'The bake from mix to oven', title: 'Bulk fermentation', min: 9, level: 'Basic', fig: 'sourdough', gen: 1, src: [['Sourdough (Wikipedia)', 'en.wikipedia.org']],
      alt: 'A jar of dough at four levels of rise: just mixed, up a quarter, up by half and doubled, each with what it usually means.',
      cap: 'A guide for most white flours at room temperature. A warm kitchen is quicker and a cool one slower, so judge by the rise, not the clock.',
      paras: [
        'Bulk fermentation is the long rest after mixing and before you shape the loaf. The starter’s yeast and bacteria make gas, and the dough slowly puffs up. The aim is to stop at the right point, and the most reliable sign is how far the dough has risen, not how many hours have passed.',
        'Put the dough in a straight-sided jar or a clear tub and mark its level with a rubber band or a piece of tape. For most white flours at room temperature, a rise of around half is a good place to shape a first loaf. A quarter is usually too early. Double is usually too far.',
        'Warmth changes the pace, so treat the times in a recipe as a guess and the jar as the measurement. A domed top, bubbles at the edge and a gentle wobble when you tilt the jar all say the same thing.'
      ],
      keys: ['Judge by the rise and by how the dough looks, not by the clock.', 'For most white flours at room temperature, a rise of around half is a good point to shape a first loaf.', 'A quarter risen is usually too early. Doubled is usually too far.']
    },
    kolam: {
      crumb: 'Loops around dots', title: 'Going around a dot', min: 6, level: 'Intermediate', fig: 'kolam', chk: 0,
      src: [['Kolam (Wikipedia)', 'en.wikipedia.org']],
      alt: 'A grid of four dots with a closed loop round each one. The loops pass through points half a step from their dot and touch their neighbours halfway between the dots.',
      cap: 'Four dots, four loops. Each loop goes through the four points half a step from its dot. Neighbouring loops touch at the point halfway between their dots.',
      paras: [
        'Until now the lines joined dots. A loop does something different: it goes around a dot without touching it. The Wikipedia article on kolam lists a kind of pattern in which a stroke runs once around each dot and returns to its starting point.',
        'Take a dot. Mark the four points half a step above, to the right of, below and to the left of it. A smooth closed curve through those four points circles the dot.',
        'Besides the score, the app counts which dots lie inside a closed line. If a dot you should have gone around is left outside, the feedback says so.'
      ],
      keys: ['A loop is a closed line; a dot is enclosed when it lies inside a loop.', 'In these exercises a loop goes round a dot at half a step from it, through the points between dots.', 'The app tells you how many dots are not enclosed.']
    },
    sql: {
      crumb: 'Joins', title: 'LEFT JOIN', min: 2, level: 'Basic', fig: 'sql', chk: 1, nohint: 1, src: '',
      alt: 'Three customers, two with orders and one without, joined to the Orders table. The result has four rows. The customer with no order is kept, with NULL in the OrderID column.',
      cap: 'Vaasa Kone Oy has no order, so it is kept, with NULL where an order would be. A customer with two orders appears twice.',
      paras: [
        'A LEFT JOIN keeps every row from the left table. Where the right side has no match, its columns come back as NULL. Use it when the question is “all X, and their Y if any”.',
        'A customer with 5 orders appears 5 times; a customer with none appears once, with NULLs in the Orders columns. The left table is the one you want to keep in full, and swapping the tables changes the result.',
        '<code>COUNT(*)</code> counts the NULL-extended row as 1, so a customer with no orders shows 1. Use <code>COUNT(o.OrderID)</code>, which skips NULLs, to get 0.'
      ],
      keys: ['A LEFT JOIN keeps every row from the left table.', 'Where the right side has no match, its columns come back as NULL.', 'COUNT(o.OrderID) skips NULLs, so it gives 0 for a customer with no orders.']
    }
  }

  /* ---------- figures: each returns { render(f, P) } and draws at the width it is given ---------- */

  function guitar(host, w, D) {
    const h = Math.round(clamp(w * 0.74, 272, 480))
    const svg = $s('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: 'img', 'aria-label': D.alt }, host)
    host.style.minHeight = h + 'px'
    const x0 = 56, x1 = w - 12, top = 48, ss = (h - 92) / 5
    const S = (x1 - x0) / (1 - 2 ** (-4.4 / 12)), L = f => x0 + S * (1 - 2 ** (-f / 12)), mid = f => (L(f - 1) + L(f)) / 2
    const Y = k => top + k * ss, r = Math.min(ss * 0.42, 15), n0 = Y(0) - ss * 0.55, nh = ss * 6.1
    const g = $s('g', {}, svg)
    $s('rect', { class: 's-read-neck', x: x0, y: n0, width: x1 - x0 + 2, height: nh, rx: 3 }, g)
    for (let f = 1; f <= 4; f++) $s('line', { class: 's-read-fret', x1: L(f), x2: L(f), y1: n0, y2: n0 + nh }, g)
    $s('rect', { class: 's-read-nut', x: x0 - 4, y: n0, width: 5, height: nh }, g)
    ;['e', 'B', 'G', 'D', 'A', 'E'].forEach((nm, k) => {
      $s('line', { class: 's-read-str', x1: x0, x2: x1, y1: Y(k), y2: Y(k), 'stroke-width': 1 + k * 0.45 }, g)
      $s('text', { class: 's-read-t', x: 14, y: Y(k) + 5, 'text-anchor': 'middle' }, g).textContent = nm
    })
    $s('text', { class: 's-read-t', x: 14, y: h - 10 }, g).textContent = 'fret'
    for (let f = 1; f <= 4; f++) $s('text', { class: 's-read-t', x: mid(f), y: h - 10, 'text-anchor': 'middle' }, g).textContent = f
    const mx = x0 - 18
    $s('path', { class: 's-read-mk', d: `M${mx - 5} ${Y(5) - 5}l10 10M${mx + 5} ${Y(5) - 5}l-10 10` }, g)
    const ring = k => $s('circle', { class: 's-read-mk', cx: mx, cy: Y(k), r: 5 }, g)
    ring(0)
    const ringA = ring(4), ringG = ring(2)
    const name1 = $s('text', { class: 's-read-t s-read-h', x: x0, y: n0 - 9, 'font-weight': 650 }, svg), name2 = $s('text', { class: 's-read-t s-read-h', x: x0, y: n0 - 9, 'font-weight': 650 }, svg)
    name1.textContent = 'Am'; name2.textContent = 'Am to C'
    const G = [mid(2), Y(2)], A = [mid(3), Y(4)], bz = t => { const u = 1 - t; return [u * u * G[0] + 2 * u * t * A[0] + t * t * A[0], u * u * G[1] + 2 * u * t * G[1] + t * t * A[1]] }
    const trail = $s('path', { class: 's-read-trail' }, svg)
    const ghost = $s('circle', { class: 's-read-ghost', cx: G[0], cy: G[1], r }, svg)
    const gt = $s('text', { class: 's-read-t s-read-gt', x: G[0], y: G[1] + 5, 'text-anchor': 'middle' }, svg); gt.textContent = 3
    const tip = $s('path', { class: 's-read-tip', d: `M${A[0] - 5} ${A[1] - r - 12}L${A[0] + 5} ${A[1] - r - 12}L${A[0]} ${A[1] - r - 3}Z` }, svg)
    const lab = (txt, x, y) => { const t = $s('text', { class: 's-read-t s-read-halo', x, y, 'text-anchor': 'middle' }, svg); t.textContent = txt; return t }
    const stay1 = lab('stays', mid(1), Y(1) + r + 15), stay2 = lab('stays', mid(2), Y(3) + r + 15), moves = lab('moves', mid(3), Y(1.5) + 5)
    const finger = (n, x, y, anchor) => {
      const e = $s('g', {}, svg)
      if (anchor) $s('circle', { class: 's-read-ring', r: r + 5 }, e)
      $s('circle', { class: 's-read-fing', r }, e)
      if (anchor) $s('circle', { class: 's-read-anc', r }, e)
      $s('text', { class: 's-read-num', 'text-anchor': 'middle', y: 5.5 }, e).textContent = n
      e._xy = [x, y]
      return e
    }
    const fs = [finger(1, mid(1), Y(1), 1), finger(2, mid(2), Y(3), 1), finger(3, G[0], G[1])]
    const place = (e, x, y, s) => e.setAttribute('transform', `translate(${x} ${y}) scale(${s})`)
    return {
      render(f) {
        g.style.opacity = seg(f, 0, 0.1)
        fs.forEach((e, i) => {
          const s = i < 2 ? out3(seg(f, 0.1 + 0.07 * i, 0.2 + 0.07 * i)) : 0
          const pop = i < 2 ? s : out3(seg(f, 0.24, 0.34))
          const a = seg(f, 0.36, 0.46)
          if (i < 2) { e.children[0].style.opacity = a; e.children[2].style.opacity = a }
          if (i < 2) place(e, e._xy[0], e._xy[1], Math.max(pop, 0.001))
        })
        const t = ease(seg(f, 0.5, 0.88)), p = bz(t)
        place(fs[2], p[0], p[1], Math.max(out3(seg(f, 0.24, 0.34)), 0.001))
        ghost.style.opacity = gt.style.opacity = t > 0.02 ? 1 : 0
        let d = ''
        for (let i = 0; i <= 28; i++) { const q = bz(t * i / 28); if (Math.hypot(q[0] - G[0], q[1] - G[1]) < r + 2) continue; d += (d ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1) }
        trail.setAttribute('d', t > 0.01 ? d : '')
        tip.style.opacity = seg(t, 0.9, 1)
        stay1.style.opacity = stay2.style.opacity = seg(f, 0.4, 0.5)
        moves.style.opacity = seg(t, 0.25, 0.5)
        ringA.style.opacity = 1 - seg(t, 0.6, 1); ringG.style.opacity = seg(t, 0.15, 0.55)
        name1.style.opacity = t < 0.5 ? 1 : 0; name2.style.opacity = t < 0.5 ? 0 : 1
      }
    }
  }

  function kolam(host, w, D) {
    const S = Math.min(w, 480), m = 30, u = (S - 2 * m) / 2, ox = (w - S) / 2, h = Math.round(S + 30)
    const svg = $s('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: 'img', 'aria-label': D.alt }, host)
    host.style.minHeight = h + 'px'
    const px = x => ox + m + (x + 0.5) * u, py = y => m + (y + 0.5) * u, k = 0.2762 * u
    const dots = [[0, 0], [1, 0], [1, 1], [0, 1]]
    const loopD = ([cx, cy]) => {
      const a = [px(cx), py(cy - 0.5)], b = [px(cx + 0.5), py(cy)], c = [px(cx), py(cy + 0.5)], e = [px(cx - 0.5), py(cy)]
      return `M${a} C${a[0] + k} ${a[1]} ${b[0]} ${b[1] - k} ${b} C${b[0]} ${b[1] + k} ${c[0] + k} ${c[1]} ${c} C${c[0] - k} ${c[1]} ${e[0]} ${e[1] + k} ${e} C${e[0]} ${e[1] - k} ${a[0] - k} ${a[1]} ${a}`
    }
    const t = (txt, x, y, cls, anchor) => { const e = $s('text', { class: 's-read-t ' + (cls || ''), x, y, 'text-anchor': anchor || 'middle' }, svg); e.textContent = txt; return e }
    const touch = [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]].map(([x, y]) => $s('circle', { class: 's-read-touch', cx: px(x), cy: py(y), r: 8 }, svg))
    const loops = dots.map(c => $s('path', { class: 's-read-loop', d: loopD(c), pathLength: 1 }, svg))
    const pts = [[0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]].map(([x, y]) => $s('circle', { class: 's-read-pt', cx: px(x), cy: py(y), r: 4.5 }, svg))
    const dim = $s('path', { class: 's-read-dim', d: `M${px(0)} ${py(0) - 8}V${py(-0.5) + 5}M${px(0) - 5} ${py(-0.5) + 5}h10` }, svg)
    const half = t('½ step', px(0) - 9, (py(0) + py(-0.5)) / 2 + 5, 's-read-halo', 'end')
    const tl = t('touch', px(1) + 15, py(0.5) + 5, 's-read-halo', 'start')
    const dd = dots.map(([x, y]) => $s('circle', { class: 's-read-dot', cx: px(x), cy: py(y), r: Math.max(4.5, Math.min(6.5, u * 0.045)) }, svg))
    const cnt = t('', ox + m, h - 6, 's-read-cnt', 'start')
    const T = [[0.22, 0.42], [0.46, 0.58], [0.58, 0.7], [0.7, 0.82]]
    return {
      render(f) {
        let n = 0
        dd.forEach(d => (d.style.opacity = seg(f, 0, 0.1)))
        pts.forEach((p, i) => (p.style.opacity = seg(f, 0.1 + 0.025 * i, 0.15 + 0.025 * i)))
        dim.style.opacity = half.style.opacity = seg(f, 0.14, 0.2)
        loops.forEach((l, i) => {
          const q = ease(seg(f, T[i][0], T[i][1]))
          l.style.strokeDashoffset = 1 - q; l.style.visibility = q > 0 ? 'visible' : 'hidden'
          if (q >= 1) n++, dd[i].classList.add('s-read-in')
          else dd[i].classList.remove('s-read-in')
        })
        touch.forEach(c => (c.style.opacity = seg(f, 0.86, 0.96))); tl.style.opacity = seg(f, 0.88, 0.97)
        cnt.textContent = `Dots inside a loop: ${n} of 4`
      }
    }
  }

  function sourdough(host, w, D) {
    const nar = w < 440, RH = nar ? 54 : 76, Hh = RH * 4, jx = 8, jw = nar ? 120 : 190, gap = nar ? 46 : 60, W = jx + jw + gap
    const id = 'sdc' + uid++, yt = 10, yb = Hh - 8, h0 = (yb - yt) * 0.4
    const LV = [
      { r: 1, t: 'Doubled', d: 'Usually gone too far. The dough is slack and sour, and harder to shape.' },
      { r: 0.5, t: 'Up by half', d: 'For most white flours at room temperature, a good point to shape a first loaf.', ok: 1 },
      { r: 0.25, t: 'Up by a quarter', d: 'Usually too early. The dough is still dense, with little gas in it.' },
      { r: 0, t: 'Just mixed', d: 'Mark the level on the jar with a rubber band or a piece of tape.' }
    ]
    const Yr = r => yb - h0 * (1 + r)
    host.style.minHeight = ''
    const box = document.createElement('div'); box.className = 's-read-sd' + (nar ? ' s-read-n' : ''); host.append(box)
    const svg = $s('svg', { width: W, height: Hh, viewBox: `0 0 ${W} ${Hh}`, 'aria-hidden': 'true' }); box.append(svg)
    const ol = document.createElement('ol'); ol.setAttribute('aria-label', D.alt); box.append(ol)
    ol.style.setProperty('--rh', RH + 'px')
    const defs = $s('defs', {}, svg), cp = $s('clipPath', { id }, defs)
    $s('rect', { x: jx + 1, y: yt, width: jw - 2, height: yb - yt, rx: 16 }, cp)
    $s('rect', { class: 's-read-jar', x: jx, y: yt, width: jw, height: yb - yt, rx: 16 }, svg)
    $s('path', { class: 's-read-jar', d: `M${jx - 4} ${yt}H${jx + jw + 4}` }, svg)
    const cg = $s('g', { 'clip-path': `url(#${id})` }, svg), dough = $s('path', { class: 's-read-dough' }, cg)
    const hs = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v) }
    const cols = nar ? 6 : 8, nb = cols * 7
    const bub = Array.from({ length: nb }, (_, i) => ({ x: jx + 8 + ((i % cols) + 0.15 + 0.7 * hs(i, 1)) / cols * (jw - 16), y: yb - 8 - (Math.floor(i / cols) + 0.15 + 0.7 * hs(i, 2)) / 7 * (h0 * 2 - 10), r: 2 + hs(i, 3) * 3, th: hs(i, 4), e: $s('circle', { class: 's-read-bub' }, cg) }))
    const lines = [], leads = [], rows = []
    LV.forEach((v, i) => {
      const y = Yr(v.r), cy = RH * (i + 0.5)
      lines.push($s('path', { class: v.r ? 's-read-lv' : 's-read-lv s-read-band', d: v.r ? `M${jx} ${y}H${jx + jw}` : `M${jx - 3} ${y}H${jx + jw + 3}` }, svg))
      const pc = v.r ? '+' + v.r * 100 + '%' : 'Start'
      if (nar) { const t = $s('text', { class: 's-read-t', x: jx + jw + 8, y: y + 4.5 }, svg); t.textContent = pc; leads.push($s('path', { d: '' }))}
      else leads.push($s('path', { class: 's-read-lead', d: `M${jx + jw} ${y}H${jx + jw + 8}C${jx + jw + 8 + gap * 0.4} ${y} ${W - gap * 0.4} ${cy} ${W - 2} ${cy}` }, svg))
      const li = document.createElement('li'); li.innerHTML = `<b>${nar ? '<em>' + pc + '</em> ' : ''}${v.t}</b><span>${v.d}</span>`; ol.append(li); rows.push(li)
    })
    const sl = document.createElement('label'); sl.className = 's-read-sl'
    sl.innerHTML = '<span>Risen</span><input type="range" min="0" max="100" step="1" value="50"><output>50%</output>'
    box.append(sl)
    const inp = sl.querySelector('input'), outp = sl.querySelector('output')
    const api = {
      render(f, P) {
        const r = P >= 1 ? api.r : 0.5 * ease(seg(f, 0.1, 0.88))
        const y = Yr(r), dome = 3 + 11 * r
        dough.setAttribute('d', `M${jx} ${y}Q${jx + jw / 2} ${y - dome} ${jx + jw} ${y}V${yb}H${jx}Z`)
        bub.forEach(b => { const on = b.th <= r * 2 && b.y > y + 8; b.e.setAttribute('cx', b.x); b.e.setAttribute('cy', b.y); b.e.setAttribute('r', (b.r * (0.5 + Math.min(1, r * 2) * 0.7)).toFixed(1)); b.e.style.opacity = on ? 1 : 0 })
        let on = 3
        LV.forEach((v, i) => { if (r >= v.r - 0.001 && i < on) on = i })
        rows.forEach((li, i) => {
          const seen = P >= 1 || r >= LV[i].r - 0.001 || (i === 0 && f > 0.92)
          li.classList.toggle('s-read-on', i === on); li.style.opacity = seen ? 1 : 0.38
          leads[i].classList.toggle('s-read-lon', i === on)
          lines[i].style.opacity = seen ? 1 : 0.35
        })
        const pc = Math.round(r * 100); if (document.activeElement !== inp) inp.value = pc
        outp.textContent = pc + '%'
      },
      r: 0.5
    }
    inp.oninput = () => { api.r = inp.value / 100; api.touch && api.touch() }
    api.input = inp
    return api
  }

  function sql(host, w, D) {
    host.style.minHeight = ''
    const box = document.createElement('div'); box.className = 's-read-sq' + (w < 460 ? ' s-read-n' : ''); host.append(box)
    const C = [[12, 'Stavanger Offshore Supply AS'], [22, 'Nordvik Industri AB'], [23, 'Vaasa Kone Oy']], O = [[19, 12], [40, 22], [47, 22]]
    const R = [['Stavanger Offshore Supply AS', 19], ['Nordvik Industri AB', 40], ['Nordvik Industri AB', 47], ['Vaasa Kone Oy', null]]
    box.innerHTML = `<pre class="s-read-q" aria-label="The query"><code>SELECT c.Name, o.OrderID
FROM Customers c
LEFT JOIN Orders o ON o.CustomerID = c.CustomerID</code></pre>
<div class="s-read-tt" role="img" aria-label="${D.alt}">
<table class="s-read-tb"><caption>Customers</caption><thead><tr><th><span class="f">CustomerID</span><span class="s">ID</span><th>Name</thead><tbody>${C.map(c => `<tr><td>${c[0]}<td>${c[1]}`).join('')}</tbody></table>
<table class="s-read-tb"><caption>Orders</caption><thead><tr><th>OrderID<th><span class="f">CustomerID</span><span class="s">Customer</span></thead><tbody>${O.map(o => `<tr><td>${o[0]}<td>${o[1]}`).join('')}<tr class="s-read-void"><td><td></tbody></table>
<svg class="s-read-cn" aria-hidden="true"></svg></div>
<table class="s-read-tb s-read-res"><caption>Result</caption><thead><tr><th>Name<th>OrderID</thead><tbody>${R.map(r => `<tr><td>${r[0]}<td>${r[1] === null ? '<i>NULL</i>' : r[1]}`).join('')}</tbody></table>`
    const q = box.querySelector('.s-read-q'), tt = box.querySelector('.s-read-tt'), cn = box.querySelector('.s-read-cn')
    const lt = tt.children[0].tBodies[0].rows, rt = tt.children[1].tBodies[0].rows, res = box.querySelector('.s-read-res tbody').rows
    const link = [[0, 0], [1, 1], [1, 2], [2, -1]]
    cn.replaceChildren()
    const paths = link.map(([a, b]) => $s('path', { class: b < 0 ? 's-read-cl s-read-nolink' : 's-read-cl', ...(b < 0 ? {} : { pathLength: 1 }) }, cn))
    const nm = $s('text', { class: 's-read-t s-read-nm', 'text-anchor': 'middle' }, cn); nm.textContent = 'no match'
    const geo = () => {
      const T = tt.getBoundingClientRect(), A = tt.children[0].getBoundingClientRect(), B = tt.children[1].getBoundingClientRect()
      cn.setAttribute('viewBox', `0 0 ${T.width} ${T.height}`)
      link.forEach(([a, b], i) => {
        const ra = lt[a].getBoundingClientRect(), x1 = A.right - T.left, y1 = ra.top + ra.height / 2 - T.top
        if (b < 0) { const gp = B.left - A.right; paths[i].setAttribute('d', `M${x1} ${y1}H${x1 + gp * 0.7}`); nm.setAttribute('x', x1 + gp / 2); nm.setAttribute('y', y1 + 19); nm.style.display = gp < 70 ? 'none' : ''; return }
        const rb = rt[b].getBoundingClientRect(), x2 = B.left - T.left, y2 = rb.top + rb.height / 2 - T.top, mx = (x1 + x2) / 2
        paths[i].setAttribute('d', `M${x1} ${y1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`)
      })
    }
    return {
      render(f) {
        geo()
        q.style.opacity = seg(f, 0, 0.1)
        ;[...lt, ...rt].forEach((r, i) => (r.style.opacity = r.classList.contains('s-read-void') ? 0 : seg(f, 0.08 + 0.015 * i, 0.18 + 0.015 * i)))
        paths.forEach((p, i) => {
          const a = ease(seg(f, 0.26 + 0.07 * i, 0.38 + 0.07 * i))
          p.style.strokeDashoffset = link[i][1] < 0 ? 0 : 1 - a; p.style.visibility = a > 0 ? 'visible' : 'hidden'
          if (link[i][1] < 0) nm.style.opacity = a
        })
        ;[...res].forEach((r, i) => { const a = seg(f, 0.58 + 0.07 * i, 0.68 + 0.07 * i); r.style.opacity = a; r.style.transform = `translateX(${(1 - a) * -8}px)` })
        res[3].classList.toggle('s-read-hot', f > 0.9)
        box.querySelector('.s-read-res caption').style.opacity = seg(f, 0.55, 0.62)
      }
    }
  }

  const FIG = { guitar, sourdough, kolam, sql }

  /* ---------- the page ---------- */
  function mount(root, opts) {
    const reduced = !!(opts && opts.reduced)
    root.classList.add('s-read')
    let D = DATA.guitar, P = reduced ? 1 : 0, raf = 0, last = 0, playing = false, paused = false, auto = true, chk = false
    let fig = null, fw = 0, art, inner, keys, mark, chkBtn, ro, pid = 'guitar'

    function build() {
      D = DATA[pid] || DATA.guitar
      root.replaceChildren()
      art = document.createElement('article'); art.className = 's-read-art'
      const src = Array.isArray(D.src)
        ? `<ul class="s-read-srcs">${D.src.map(s => `<li><svg viewBox="0 0 16 16" aria-label="Reachable"><circle cx="8" cy="8" r="6.5"/><path d="M5 8.2l2.2 2.2L11 6"/></svg><span>${s[0]}</span><small>${s[1]}</small></li>`).join('')}</ul>`
        : `<p class="s-read-unsrc">Unsourced: nothing in this lesson is backed by a link yet.</p>${D.src ? `<p class="s-read-note">${D.src}</p>` : ''}`
      art.innerHTML = `<div class="s-read-l"><header class="s-read-head"><p class="s-read-crumb">${D.crumb}</p><h3>${D.title}</h3>
<div class="s-read-meta"><span>${D.min} min</span><span>${D.level}</span><span class="s-read-mark${D.gen ? '' : ' s-read-plain'}" role="status"><i></i><b><span></span><span class="s-read-sz" aria-hidden="true">Written by AI, not checked yet</span></b></span></div></header>
<div class="s-read-text">${D.paras.map(p => `<p>${p}</p>`).join('')}</div>
<section class="s-read-src"><h4>Sources</h4>${src}
<button type="button" role="checkbox" aria-checked="false" class="s-read-chk"><i><svg viewBox="0 0 16 16"><path d="M3.5 8.4l3 3 6-6.4"/></svg></i><span><b>I\u2019ve checked this</b>${D.nohint ? '' : '<small>The lesson agrees with its sources.</small>'}</span></button></section></div>
<div class="s-read-r"><figure class="s-read-fig"><div class="s-read-fv"><div class="s-read-in"></div></div><figcaption>${D.cap}</figcaption></figure>
<aside class="s-read-keys" aria-label="Key points"><h4>Key points</h4><ul>${D.keys.map(k => `<li>${k}</li>`).join('')}</ul></aside></div>`
      root.append(art)
      inner = art.querySelector('.s-read-in'); keys = [...art.querySelectorAll('.s-read-keys li')]
      mark = art.querySelector('.s-read-mark'); chkBtn = art.querySelector('.s-read-chk')
      chkBtn.onclick = () => { finish(); auto = false; chk = !chk; setMark() }
      fw = 0; fig = null; fit()
    }
    function fit() {
      if (!inner) return
      const w = Math.floor(inner.getBoundingClientRect().width)
      if (w < 40 || Math.abs(w - fw) < 2 && fig) return
      fw = w; inner.replaceChildren(); inner.style.minHeight = ''
      fig = FIG[D.fig](inner, w, D)
      if (fig.input) { fig.input.addEventListener('input', () => { finish(); fig.render(1, 1) }); fig.touch = () => { finish(); fig.render(1, 1) } }
      draw()
    }
    function setMark() {
      mark.classList.toggle('s-read-ok', chk)
      mark.querySelector("b span").textContent = !D.gen ? 'Built in' : chk ? 'Checked by you' : 'Written by AI, not checked yet'
      chkBtn.setAttribute('aria-checked', chk)
    }
    function draw() {
      if (!art) return
      fig && fig.render(seg(P, 0, 0.7), P)
      keys.forEach((li, i) => { const a = seg(P, 0.7 + 0.06 * i, 0.82 + 0.06 * i); li.style.opacity = a; li.style.transform = `translateY(${(1 - a) * 8}px)` })
      if (auto) chk = D.gen ? P >= 0.94 : !!D.chk
      setMark()
    }
    const stop = () => { cancelAnimationFrame(raf); raf = 0 }
    function step(t) {
      const dt = last ? Math.min(60, t - last) : 0
      last = t; P = Math.min(1, P + dt / DUR); draw()
      if (P >= 1) { playing = false; return }
      raf = requestAnimationFrame(step)
    }
    function play() {
      stop(); auto = true
      if (reduced) return finish()
      P = 0; playing = true; last = 0; draw()
      if (!paused) raf = requestAnimationFrame(step)
    }
    function finish() { stop(); playing = false; P = 1; draw() }
    const touch = e => { if (!playing) return; finish(); if (D.gen && chkBtn.contains(e.target)) { auto = false; chk = false; setMark() } }
    root.addEventListener('pointerdown', touch, true); root.addEventListener('keydown', touch, true)
    ro = window.ResizeObserver ? new ResizeObserver(() => fit()) : null
    build(); ro && ro.observe(root)
    return {
      show(id) { stop(); playing = false; pid = id; auto = true; P = reduced ? 1 : 0; build(); draw() },
      play, finish,
      pause() { paused = true; stop() },
      resume() { paused = false; if (playing) { last = 0; raf = requestAnimationFrame(step) } },
      destroy() { stop(); ro && ro.disconnect(); root.removeEventListener('pointerdown', touch, true); root.removeEventListener('keydown', touch, true); root.replaceChildren(); root.classList.remove('s-read') }
    }
  }
  return { mount }
})()
