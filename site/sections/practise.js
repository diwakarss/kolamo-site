// Practise: four kinds of practice in one frame, each scored the way the app scores it.
// guitar = diagnose (rubric verdicts, weighted: covered 1, partly 0.5, missed 0; rubric.ts scoreFromVerdicts)
// sourdough = sequence (longest in-order run / n; shared/sequence.ts)
// kolam = drawing board (min of recall and precision over 1/16-unit samples; shared/canvas.ts compareStrokes)
// sql = query (result sets compared; right or wrong, 100% or 0%; services/grader.ts)
(() => {
const NS = 'http://www.w3.org/2000/svg', P = 's-practise-'

// ---- scoring, ported from the app ----
function verdictScore(points) {
  const V = { covered: 1, partial: 0.5, missed: 0 }
  let tot = 0, got = 0
  points.forEach(p => { const w = p.w > 0 ? p.w : 1; tot += w; got += w * V[p.v] })
  return tot ? got / tot : 0
}
function inOrder(order) {
  const n = order.length, len = Array(n).fill(1), prev = Array(n).fill(-1)
  let best = -1
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) if (order[j] < order[i] && len[j] + 1 > len[i]) { len[i] = len[j] + 1; prev[i] = j }
    if (best < 0 || len[i] > len[best]) best = i
  }
  const out = new Set()
  for (let i = best; i >= 0; i = prev[i]) out.add(i)
  return out
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
function smooth(p, closed) {
  const n = p.length
  if (n < 3) return closed && n === 2 ? [...p, p[0]] : p.slice()
  const at = i => closed ? p[((i % n) + n) % n] : p[Math.max(0, Math.min(n - 1, i))]
  const out = [p[0]]
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2)
    const steps = Math.max(1, Math.min(16, Math.ceil(dist(b, c) / 0.08)))
    for (let k = 1; k <= steps; k++) {
      const t = k / steps, f = j => 0.5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t * t * t)
      out.push([f(0), f(1)])
    }
  }
  return out
}
function poly(s) {
  const p = s.points
  if (s.curve && p.length > 2) return smooth(p, !!s.closed)
  return s.closed && p.length > 1 ? [...p, p[0]] : p.slice()
}
function samples(s) {
  const q = poly(s), out = [q[0]]
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1], b = q[i], n = Math.max(1, Math.ceil(dist(a, b) * 16))
    for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n])
  }
  return out
}
function near(ext, sets, tol) { // the app's NearMask: 16 cells a unit, 3 units of margin
  const w = Math.ceil((ext + 6) * 16) + 1, data = new Uint8Array(w * w), r = Math.ceil(tol * 16), r2 = (tol * 16) ** 2
  for (const st of sets) for (const p of st) {
    const cx = Math.floor((p[0] + 3) * 16), cy = Math.floor((p[1] + 3) * 16)
    for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
      if (x < 0 || y < 0 || x >= w || y >= w) continue
      const dx = x + 0.5 - (p[0] + 3) * 16, dy = y + 0.5 - (p[1] + 3) * 16
      if (dx * dx + dy * dy <= r2) data[y * w + x] = 1
    }
  }
  return pt => { const x = Math.floor((pt[0] + 3) * 16), y = Math.floor((pt[1] + 3) * 16); return x >= 0 && y >= 0 && x < w && y < w && data[y * w + x] === 1 }
}
function inside(pt, q) {
  let r = false
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
    const [xi, yi] = q[i], [xj, yj] = q[j]
    if (yi > pt[1] !== yj > pt[1] && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) r = !r
  }
  return r
}
// 2 x 2 dot grid, snap "between": tolerance 0.2, no shift, pass mark 80%
function compare(ref, sub, dots) {
  const rs = ref.map(samples), ss = sub.map(samples), nr = near(1, rs, 0.2), ns = near(1, ss, 0.2)
  const quads = [0, 1, 2, 3].map(() => ({ ref: 0, miss: 0, sub: 0, extra: 0 })), q = p => (p[1] < 0.5 ? 0 : 2) + (p[0] < 0.5 ? 0 : 1)
  let rn = 0, rh = 0, sn = 0, sh = 0
  rs.flat().forEach(p => { rn++; const Q = quads[q(p)]; Q.ref++; if (ns(p)) rh++; else Q.miss++ })
  ss.flat().forEach(p => { sn++; const Q = quads[q(p)]; Q.sub++; if (nr(p)) sh++; else Q.extra++ })
  const recall = rh / rn, precision = sn ? sh / sn : 0, names = ['upper-left', 'upper-right', 'lower-left', 'lower-right'], hints = []
  const m = quads.map((Q, i) => [Q, i]).filter(([Q]) => Q.ref >= Math.max(8, rn * 0.08) && Q.miss / Q.ref >= 0.4).sort((a, b) => b[0].miss - a[0].miss)[0]
  if (m) hints.push(`The ${names[m[1]]} part of the pattern is missing.`)
  const x = quads.map((Q, i) => [Q, i]).filter(([Q]) => Q.extra >= Math.max(8, sn * 0.1) && Q.extra / Math.max(1, Q.sub) >= 0.4).sort((a, b) => b[0].extra - a[0].extra)[0]
  if (x) hints.push(`There is extra drawing in the ${names[x[1]]} part.`)
  const enc = strokes => dots.filter(d => strokes.some(s => s.closed && inside(d, poly(s))))
  const lost = enc(ref).filter(d => !enc(sub).includes(d))
  if (lost.length) hints.push(`${lost.length} ${lost.length === 1 ? 'dot is' : 'dots are'} not enclosed.`)
  return { score: Math.min(recall, precision), recall, precision, hints, lost, missRuns: runs(rs, ns), extraRuns: runs(ss, nr) }
}
function runs(sets, hit) { // the parts of each stroke the other drawing does not reach
  const out = []
  for (const st of sets) { let cur = null; st.forEach((p, i) => { if (!hit(p)) { if (!cur) out.push(cur = i ? [st[i - 1]] : []); cur.push(p) } else if (cur) { cur.push(p); cur = null } }) }
  return out
}

// ---- content ----
const pct = s => Math.round(s * 100) + '%'
const LOOP = (x, y, r = 0.5) => ({ points: [[x, y - r], [x + r, y], [x, y + r], [x - r, y]], closed: true, curve: true })
const DOTS = [[0, 0], [1, 0], [0, 1], [1, 1]]
const REF = [LOOP(0, 0), LOOP(1, 0), LOOP(1, 1), LOOP(0, 1)]
const DRAWN = [LOOP(0, 0), LOOP(1, 0), LOOP(1, 1), LOOP(0, 1, 1)] // the last loop is drawn too large: it runs through the dots beside it
const BAKE = ['Feed the starter and wait for it to peak', 'Autolyse: mix the flour and water, then rest', 'Add the levain and the salt, and mix', 'Bulk ferment, with stretch and folds', 'Shape and build tension', 'Proof, and check with the poke test', 'Score, add steam and bake']
const SQLQ = (fixed) => [
  'SELECT c.CustomerID, c.Name, COUNT(o.OrderID) AS OpenOrders', 'FROM Customers c',
  `LEFT JOIN Orders o ON o.CustomerID = c.CustomerID${fixed ? ' <mark>AND o.Status = \'Open\'</mark>' : ''}`,
  `WHERE c.Country = 'Norway'${fixed ? '' : ' <mark>AND o.Status = \'Open\'</mark>'}`, 'GROUP BY c.CustomerID, c.Name', 'ORDER BY c.CustomerID;']
const NOR = [[2, 'Fjordtech AS', 1], [7, 'Oslo Rørlegger AS', 1], [12, 'Stavanger Offshore Supply AS', 0], [17, 'Bergen Marine AS', 0], [21, 'Trondheim Verktøy AS', 0]]

const SUBJ = {
  guitar: {
    meta: 'Diagnose · Fixing buzz and muted strings', title: 'A dull C chord',
    prompt: 'Your C chord sounds dull. Plucked one at a time, the high E string is dead and the rest ring. What is wrong, and how do you fix it?',
    points: [
      { w: 2, v: 'covered', p: 'Names the cause: the first finger, on the B string, leans on the high E', n: '“its soft underside leans on the high E”' },
      { w: 1, v: 'covered', p: 'Gives the fix: arch that finger and press with the tip', n: '“Arch that finger and come down on the fingertip”' },
      { w: 1, v: 'missed', p: 'Checks the hand behind it: thumb lower or wrist forward, then pluck each string again to confirm', n: 'Not mentioned. A thumb high over the neck flattens the fingers.' }]
  },
  sourdough: { meta: 'Sequence · The bake from mix to oven', title: 'Order of the bake', prompt: 'Put the stages of a sourdough bake in order.' },
  kolam: { meta: 'Drawing board · Going around a dot', title: 'One loop round each of four dots', prompt: 'Draw a small loop round each of the four dots, from the points half a step above, right, below and left of it.' },
  sql: { meta: 'Query editor · ON or WHERE?', title: 'Open orders per Norwegian customer', prompt: 'List every customer in Norway with the number of open orders they have. Customers with none should show 0.' }
}

function mount(root, { reduced }) {
  const el = document.createElement('div')
  el.className = P + 'wrap'
  root.append(el)
  let id = null, timers = [], evs = [], t0 = 0, left = 0, state = 'idle', raf = 0, st = {}

  const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)]
  const clear = () => { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf) }
  const reveal = t => $$(`[data-t="${t}"]`).forEach(e => e.classList.add('on'))
  function schedule(from) {
    clear(); t0 = performance.now() - from
    for (const [t, f] of evs) if (t >= from) timers.push(setTimeout(f, t - from))
  }

  function ring(s, pass, animate) {
    const r = $('.' + P + 'ring'), num = $('.' + P + 'num')
    r.classList.toggle('is-miss', !pass)
    r.setAttribute('aria-label', 'Score ' + pct(s))
    $('.' + P + 'fg').style.strokeDashoffset = 100 - s * 100
    $('.' + P + 'verdict').textContent = pass ? 'Passed' : 'Not yet'
    cancelAnimationFrame(raf)
    if (!animate) { num.textContent = pct(s); return }
    const a = performance.now()
    const step = n => { const k = Math.min(1, (n - a) / 700); num.textContent = pct(s * (1 - (1 - k) ** 3)); if (k < 1) raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step)
  }

  // the frame shared by every subject
  function frame(s, work, aside) {
    el.innerHTML = `<article class="${P}card ${P}${id}">
      <header class="${P}head"><span>${s.meta}</span><span>Pass mark ${id === 'kolam' ? '80' : '70'}%</span></header>
      <h3 class="${P}title">${s.title}</h3><p class="${P}prompt">${s.prompt}</p>
      <div class="${P}body"><div class="${P}work">${work}</div>
      <aside class="${P}result" aria-live="polite"><p class="${P}wait" aria-hidden="true">Checking</p>
        <div class="${P}x ${P}top" data-t="R"><div class="${P}ring" role="img"><svg viewBox="0 0 64 64" aria-hidden="true"><circle r="28" cx="32" cy="32"/><circle class="${P}fg" r="28" cx="32" cy="32" pathLength="100"/></svg><b class="${P}num">0%</b></div>
        <div><p class="${P}verdict"></p><p class="${P}by"></p><p class="${P}sum"></p></div></div>${aside}</aside></div></article>`
  }

  const build = {
    guitar() {
      const s = SUBJ.guitar
      st.points = s.points.map(p => ({ ...p }))
      frame(s, `<p class="${P}label">Your answer</p><div class="${P}answer">Plucked string by string, only the high E is dead, so something is touching it. In C my first finger sits on the B string at the first fret and lies flat, so <span class="${P}q" data-q="0">its soft underside leans on the high E</span>. <span class="${P}q" data-q="1">Arch that finger and come down on the fingertip</span> so the E can ring.<span class="${P}x ${P}gap" data-t="3">Missed: the thumb, and plucking again to check</span></div><p class="${P}x ${P}calc" data-t="R"></p>`,
        `<ol class="${P}points">${st.points.map((p, i) => `<li class="${P}x" data-t="${i + 1}"><button type="button" class="${P}pill" data-i="${i}" aria-label="Verdict for point ${i + 1}, change to mark it yourself"></button><span>${p.p} <small>weight ${p.w}</small></span><em class="${P}note"></em></li>`).join('')}</ol>`)
      const paint = (animate) => {
        $$('.' + P + 'points li').forEach((li, i) => {
          const p = st.points[i], b = li.querySelector('button')
          b.textContent = { covered: 'Covered', partial: 'Partly', missed: 'Missed' }[p.v]
          li.className = li.className.replace(/ is-\w+/g, '') + ' is-' + p.v
          li.querySelector('em').textContent = st.self ? '' : p.n
          const q = $(`[data-q="${i}"]`); if (q) q.classList.toggle('is-off', !!st.self || p.v === 'missed')
        })
        $('.' + P + 'gap').hidden = !!st.self
        const sc = verdictScore(st.points)
        $('.' + P + 'by').textContent = st.self ? 'Marked by you' : 'Marked by your AI'
        $('.' + P + 'sum').textContent = `${st.points.filter(p => p.v === 'covered').length} of 3 points covered`
        const W = { covered: 1, partial: 0.5, missed: 0 }, got = st.points.reduce((a, p) => a + p.w * W[p.v], 0)
        $('.' + P + 'calc').textContent = `Each point counts by its weight: covered in full, partly half, missed not at all. ${String(got).replace('.5', '½')} of 4 is ${pct(sc)}.`
        ring(sc, sc >= 0.7, animate)
      }
      st.paint = paint
      st.click = e => {
        const b = e.target.closest('.' + P + 'pill'); if (!b) return
        const p = st.points[b.dataset.i]; p.v = { covered: 'partial', partial: 'missed', missed: 'covered' }[p.v]; st.self = true; paint(false)
      }
      paint(false)
      $$('.' + P + 'q').forEach((q, i) => { q.dataset.t = i + 1 })
      return [[400, () => el.classList.add('is-checking')], [1100, 1], [1900, 2], [2700, 3], [3200, 'R']]
    },

    sourdough() {
      st.order = [0, 2, 1, 3, 4, 5, 6]
      frame(SUBJ.sourdough, `<p class="${P}label">Your order</p><ol class="${P}steps" aria-label="Your order. Move a step with Alt and the up or down arrow."></ol>`,
        `<p class="${P}x ${P}why" data-t="R">Autolyse is flour and water alone; the levain and the salt go in after the rest.</p><div class="${P}x" data-t="R"><p class="${P}label">Correct order</p><ol class="${P}right">${BAKE.map(s => `<li>${s}</li>`).join('')}</ol></div>`)
      const ol = $('.' + P + 'steps')
      const paint = (animate) => {
        const keep = inOrder(st.order), sc = keep.size / 7
        ol.innerHTML = st.order.map((s, k) => `<li tabindex="0" class="${P}step ${keep.has(k) ? 'is-ok' : 'is-miss'}" data-k="${k}"><span class="${P}x ${P}mark" data-t="${k + 1}" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="${keep.has(k) ? 'M3.5 8.5l3 3 6-7' : 'M4.5 4.5l7 7M11.5 4.5l-7 7'}"/></svg></span><i class="${P}num0">${k + 1}</i><span class="${P}txt">${BAKE[s]}</span>${keep.has(k) ? '' : `<span class="${P}x ${P}tag" data-t="${k + 1}">${s === k ? 'In place, but the steps around it are not' : 'Belongs at ' + (s + 1)}</span>`}</li>`).join('')
        $('.' + P + 'by').textContent = 'Marked straight away'
        $('.' + P + 'sum').textContent = `${keep.size} of 7 steps in a correct relative order`
        $('.' + P + 'why').hidden = sc === 1
        if (state === 'done') $$('[data-t]').forEach(e => e.classList.add('on'))
        ring(sc, sc >= 0.7, animate)
      }
      st.paint = paint
      const move = (k, to) => { if (to < 0 || to > 6 || to === k) return; const [s] = st.order.splice(k, 1); st.order.splice(to, 0, s); paint(false); ol.children[to].focus() }
      ol.addEventListener('keydown', e => { const li = e.target.closest('li'); if (li && e.altKey && /Arrow(Up|Down)/.test(e.key)) { e.preventDefault(); move(+li.dataset.k, +li.dataset.k + (e.key === 'ArrowUp' ? -1 : 1)) } })
      ol.addEventListener('pointerdown', e => {
        const li = e.target.closest('li'); if (!li || e.button || (e.pointerType !== 'mouse' && !e.target.closest('.' + P + 'num0'))) return
        let k = +li.dataset.k, y0 = e.clientY
        li.setPointerCapture(e.pointerId)
        const mv = ev => {
          const cur = ol.children[k], h = cur.offsetHeight + 6, dy = ev.clientY - y0
          if (Math.abs(dy) > h * 0.6) { const to = k + Math.sign(dy); if (to >= 0 && to <= 6) { move(k, to); k = to; y0 += Math.sign(dy) * h; ol.children[k].setPointerCapture(ev.pointerId); ol.children[k].addEventListener('pointermove', mv); ol.children[k].addEventListener('pointerup', up) } }
        }
        const up = () => { ol.querySelectorAll('li').forEach(n => { n.removeEventListener('pointermove', mv); n.removeEventListener('pointerup', up) }) }
        li.addEventListener('pointermove', mv); li.addEventListener('pointerup', up)
      })
      paint(false)
      return [[400, () => el.classList.add('is-checking')], ...[1, 2, 3, 4, 5, 6, 7].map(k => [700 + k * 280, k]), [3100, 'R']]
    },

    kolam() {
      const d = (s, k = 100) => { const q = s.points ? poly(s) : s; return 'M' + q.map(p => (p[0] * k).toFixed(1) + ' ' + (p[1] * k).toFixed(1)).join('L') }
      const dots = r => DOTS.map(([x, y]) => `<circle cx="${x * 100}" cy="${y * 100}" r="${r}"/>`).join('')
      frame(SUBJ.kolam, `<div class="${P}boards"><figure><svg class="${P}ref" viewBox="-80 -80 260 260" role="img" aria-label="The pattern from the lesson: a loop round each of four dots">${REF.map(s => `<path d="${d(s)}"/>`).join('')}<g>${dots(7)}</g></svg><figcaption>From the lesson</figcaption></figure>
        <figure><div class="${P}board"><svg viewBox="-125 -75 300 300" role="img" aria-label="Your drawing: three small loops round their dots; the fourth is too large and runs through the dots beside it"><g class="${P}drawn"></g><g class="${P}x ${P}miss" data-t="R"></g><g class="${P}dots">${dots(6)}</g><g class="${P}x ${P}lost" data-t="R"><circle cx="0" cy="0" r="17"/><circle cx="100" cy="100" r="17"/></g></svg></div><figcaption>Your drawing</figcaption></figure></div>`,
        `<ul class="${P}x ${P}lines" data-t="R"></ul><button type="button" class="${P}x ${P}fixit" data-t="R"></button>`)
      const paint = (animate) => {
        const c = compare(REF, st.drawn, DOTS), pass = c.score >= 0.8
        $('.' + P + 'drawn').innerHTML = st.drawn.map((s, i) => `<path class="${P}stroke" data-t="${i + 1}" pathLength="1" d="${d(s)}"/>`).join('')
        $('.' + P + 'miss').innerHTML = c.missRuns.map(r => `<path class="${P}gone" d="${d(r)}"/>`).join('') + c.extraRuns.map(r => `<path class="${P}extra" d="${d(r)}"/>`).join('')
        const bad = st.drawn === DRAWN
        $('.' + P + 'lost').style.display = bad ? '' : 'none'
        $('.' + P + 'fixit').textContent = bad ? 'Redraw the loop smaller' : 'Show the first drawing'
        $('.' + P + 'by').textContent = 'Marked straight away'
        $('.' + P + 'sum').textContent = `You drew ${pct(c.recall)} of the pattern, and ${pct(c.precision)} of what you drew is on it.`
        $('.' + P + 'lines').innerHTML = [`The score is the lower of the two, ${pct(c.score)}; the pass mark is 80%.`, ...(bad ? ['Your fourth loop is too large: it runs through the dots beside it.', c.hints.find(h => /extra/.test(h))] : c.hints)].filter(Boolean).map(t => `<li>${t}</li>`).join('')
        if (state === 'done') $$('[data-t]').forEach(e => e.classList.add('on'))
        ring(c.score, pass, animate)
      }
      st.drawn = DRAWN
      st.paint = paint
      $('.' + P + 'fixit').addEventListener('click', () => { st.drawn = st.drawn === REF ? DRAWN : REF; paint(true) })
      paint(false)
      return [[200, 1], [900, 2], [1600, 3], [2300, 4], [3200, () => el.classList.add('is-checking')], [3900, 'R']]
    },

    sql() {
      const table = (n) => `<table class="${P}grid"><thead><tr><th>CustomerID</th><th>Name</th><th>OpenOrders</th><th>Your result</th></tr></thead><tbody>${NOR.map((r, i) => `<tr class="${i < n ? '' : 'is-lost'}"><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${i < n ? 'Same' : 'Missing'}</td></tr>`).join('')}</tbody></table>`
      frame(SUBJ.sql, `<pre class="${P}code" aria-label="Your query"></pre><p class="${P}x ${P}why" data-t="2"></p>
        <div class="${P}x" data-t="1"><p class="${P}label ${P}yours"></p><div class="${P}exp"></div></div>`,
        `<p class="${P}x ${P}msg" data-t="R"></p><p class="${P}x ${P}note2" data-t="R">The result must match the expected rows, so a query is right or wrong: 100% or 0%.</p><button type="button" class="${P}x ${P}fixit" data-t="R"></button>`)
      const paint = (animate) => {
        const f = !!st.fixed, mine = f ? NOR : NOR.slice(0, 2)
        $('.' + P + 'code').innerHTML = SQLQ(f).map(l => `<span>${l}</span>`).join('\n')
        $('.' + P + 'yours').textContent = `Expected, 5 rows. Your result, ${mine.length} rows`
        $('.' + P + 'exp').innerHTML = table(mine.length)
        $('.' + P + 'why').textContent = f ? 'In ON, the test only decides which orders match. Customers with none still get a row, with 0.' : 'This test runs after the join. Customers with no open order have NULL in o.Status, so WHERE drops them: the LEFT JOIN now acts as an INNER JOIN.'
        $('.' + P + 'why').classList.toggle('is-fixed', f)
        $('.' + P + 'msg').textContent = f ? '5 rows match the expected result.' : 'Wrong number of rows: expected 5 rows but your query returned 2. A filter or INNER JOIN may be dropping rows.'
        $('.' + P + 'fixit').textContent = f ? 'Put the test back in WHERE' : 'Move the test into ON'
        $('.' + P + 'by').textContent = 'Marked straight away'
        $('.' + P + 'sum').textContent = f ? 'Same rows as the expected result' : '3 expected rows are missing'
        if (state === 'done') $$('[data-t]').forEach(e => e.classList.add('on'))
        ring(f ? 1 : 0, f, animate)
      }
      st.paint = paint
      $('.' + P + 'fixit').addEventListener('click', () => { st.fixed = !st.fixed; paint(true) })
      paint(false)
      return [[500, () => el.classList.add('is-checking')], [1300, 1], [2400, 2], [3200, 'R']]
    }
  }

  function start() {
    clear(); st = {}; state = 'start'
    el.className = P + 'wrap'
    const plan = build[id]()
    $('.' + P + 'fg').style.strokeDashoffset = 100
    $('.' + P + 'num').textContent = '0%'
    evs = plan.map(([t, x]) => [t, typeof x === 'function' ? x : () => { reveal(x); if (x === 'R') { el.classList.remove('is-checking'); state = 'done'; st.paint(true) } }])
    evs.push([plan[plan.length - 1][0] + 50, () => { state = 'done' }])
  }
  function finish() {
    if (!id) return
    clear(); state = 'done'
    el.classList.remove('is-checking')
    el.classList.add('is-snap')
    $$('[data-t]').forEach(e => e.classList.add('on'))
    st.paint(false)
    void el.offsetWidth
    el.classList.remove('is-snap')
  }
  // a visitor's touch ends the demonstration first, then their action applies
  const interrupt = () => { if (state === 'run' || state === 'paused' || state === 'start') finish() }
  el.addEventListener('pointerdown', interrupt, true)
  el.addEventListener('click', e => st.click && st.click(e))
  el.addEventListener('keydown', interrupt, true)

  return {
    show(pid) { if (!SUBJ[pid]) return; id = pid; start(); if (reduced) finish() },
    play() { if (!id) return; if (reduced) return finish(); start(); state = 'run'; el.classList.add('is-run'); schedule(0) },
    finish,
    pause() { if (state !== 'run') return; left = performance.now() - t0; clear(); state = 'paused'; el.classList.add('is-paused') },
    resume() { if (state !== 'paused') return; state = 'run'; el.classList.remove('is-paused'); schedule(left) },
    destroy() { clear(); state = 'idle'; el.remove() }
  }
}

;(window.SECTIONS ||= {}).practise = { mount, _calc: { verdictScore, inOrder, compare, REF, DRAWN, DOTS } }
})()
