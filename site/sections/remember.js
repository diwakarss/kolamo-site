/* remember: one item's returns over 80 days, drawn as a thread that loops round the dot of each return */
(() => {
  'use strict'
  const NS = 'http://www.w3.org/2000/svg', HORIZON = 80, TEN_MIN = 10 / 1440
  const GRADES = [['again', 'Again'], ['hard', 'Hard'], ['good', 'Good'], ['easy', 'Easy']]
  const STORY = ['good', 'good', 'again'] // right, right, missed on day 4, then right from there on
  const TICKS = [[0, 'Today'], [7, '1 week'], [30, '1 month'], [60, '2 months']]
  const SUBJ = {
    guitar: { q: 'Which fingers stay down from Am to C?', yes: 'Fingers 1 and 2. Only 3 moves, to the A string.', no: 'Just finger 1.' },
    sourdough: { q: 'How much water for 500 g of flour at 72%?', yes: '360 g', no: '350 g' },
    kolam: { q: 'A grid has rows of 1, 3, 5, 3 and 1 dots. How many dots does it have?', yes: '13', no: '15' },
    sql: { q: 'Which rows does a LEFT JOIN keep?', yes: 'Every row of the left table, with NULLs where nothing matches.', no: 'Only the rows that match in both tables.' }
  }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  const round2 = n => Math.round(n * 100) / 100
  const sine = x => (1 - Math.cos(Math.PI * x)) / 2

  /* The date rule of schedule() in src/main/study/progress.ts. Returns the new state and the wait in days. */
  function schedule(prev, grade) {
    const pi = prev ? prev.intervalDays : 0
    let ease = prev ? prev.ease : 2.5, interval, wait
    if (grade === 'again') { ease = Math.max(1.3, round2(ease - 0.2)); interval = 0; wait = TEN_MIN }
    else if (grade === 'hard') { ease = Math.max(1.3, round2(ease - 0.15)); interval = Math.max(1, pi * 1.2) }
    else if (grade === 'easy') { ease = round2(ease + 0.15); interval = pi <= 0 ? 3 : pi * ease * 1.3 }
    else interval = pi <= 0 ? 1 : pi === 1 ? 3 : pi * ease
    return { ease, intervalDays: Math.round(interval * 10_000) / 10_000, wait: wait ?? interval }
  }
  /* Every answer from today until the next date falls past the horizon. */
  function timeline(ratings) {
    const ret = []
    let st, day = 0
    for (let k = 0; k < 14 && day <= HORIZON; k++) {
      const g = ratings[k] || 'good'
      st = schedule(st, g)
      ret.push({ day, g, wait: st.wait, retry: k > 0 && ret[k - 1].g === 'again' })
      day += st.wait
    }
    return { ret, next: day }
  }
  const days = d => {
    if (d < 1) return '10 minutes'
    const n = Math.abs(d - Math.round(d)) < 0.05 || d >= 2 ? Math.round(d) : d.toFixed(1)
    return n + (n == 1 ? ' day' : ' days')
  }

  function mount(root, { reduced } = {}) {
    const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; parent.append(e); return e }
    const sv = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.append(e); return e }
    const wrap = el('div', 's-remember', root)
    const stage = el('div', 's-remember-stage', wrap)
    const svg = sv('svg', { class: 's-remember-svg', 'aria-hidden': 'true' }, stage)
    const uid = 's-remember-m' + Math.random().toString(36).slice(2, 8)
    const mask = sv('mask', { id: uid, maskUnits: 'userSpaceOnUse' }, sv('defs', {}, svg))
    const maskBg = sv('rect', { fill: '#fff' }, mask), cutG = sv('g', {}, mask)
    const dayG = sv('g', {}, svg), ptr = sv('path', { class: 's-remember-ptr' }, svg), retG = sv('g', {}, svg)
    const main = sv('path', { class: 's-remember-ln', mask: `url(#${uid})` }, svg), overG = sv('g', {}, svg)
    const labs = el('div', 's-remember-labs', stage)
    const hits = el('div', 's-remember-hits', stage)
    hits.setAttribute('role', 'group')
    hits.setAttribute('aria-label', 'Returns of this card')
    const card = el('div', 's-remember-card', stage)
    const head = el('div', 's-remember-head', card), when = el('span', 's-remember-when', head)
    const nav = d => {
      const b = el('button', 's-remember-nav', head)
      b.type = 'button'
      b.setAttribute('aria-label', d < 0 ? 'Earlier return' : 'Later return')
      b.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d < 0 ? 'M10 3.5 5.5 8l4.5 4.5' : 'M6 3.5 10.5 8 6 12.5'}"/></svg>`
      b.onclick = () => select(sel + d)
      return b
    }
    const prevB = nav(-1), nextB = nav(1)
    const qEl = el('p', 's-remember-q', card), aEl = el('p', 's-remember-a', card)
    const seg = el('div', 's-remember-seg', card)
    seg.setAttribute('role', 'radiogroup')
    seg.setAttribute('aria-label', 'How it went')
    const radios = GRADES.map(([g, label], i) => {
      const b = el('button', '', seg, label)
      b.type = 'button'
      b.setAttribute('role', 'radio')
      b.onclick = () => rate(g)
      b.onkeydown = e => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: 3, ArrowUp: 3 }[e.key]
        if (!d) return
        e.preventDefault()
        radios[(i + d) % 4].focus()
        rate(GRADES[(i + d) % 4][0])
      }
      return b
    })
    const nextEl = el('p', 's-remember-due', card)
    nextEl.setAttribute('aria-live', 'polite')
    el('p', 's-remember-note', wrap, 'Each card keeps its own dates. Review gathers whatever is due today across the pack, and when nothing is due it offers cards you have not tried yet.')

    let S = SUBJ.guitar, ratings = STORY.slice(), tl = timeline(ratings), G = null, L = null, T = null
    let sel = 0, drawn = 1, demo = false, alive = true

    /* ---- a small pausable clock ---- */
    let raf = 0, last = 0, held = false, anim = null
    const loop = now => {
      raf = 0
      const dt = last ? Math.min(50, now - last) : 16
      last = now
      const a = anim
      if (a) { a.e += dt; const k = Math.min(1, a.e / a.d); a.f(k); if (k >= 1 && anim === a) { anim = null; if (a.done) a.done() } }
      if (anim && !held && alive) raf = requestAnimationFrame(loop); else last = 0
    }
    const kick = () => { if (!raf && !held && anim && alive) raf = requestAnimationFrame(loop) }
    const run = (d, f, done) => { anim = { d, e: 0, f, done }; kick() }
    const stop = () => { anim = null; cancelAnimationFrame(raf); raf = 0; last = 0 }

    /* ---- geometry: t runs along time, n across it (negative is the card's side) ---- */
    function measure() {
      const W = stage.clientWidth, H = stage.clientHeight
      G = W < 700
        ? { v: 1, W, H, T0: 30, T1: H - 44, end: H - 4, X0: W < 300 ? 74 : 96, D: 30, rMin: 7, rMax: 12, gap: 22, rgap: 26, cx: W < 300 ? 104 : 128, ch: card.offsetHeight }
        : { v: 0, W, H, T0: 50, T1: W - 40, end: W - 2, Y0: card.offsetHeight + 58, D: 48, rMin: 8, rMax: 19, gap: 26, rgap: 30, cw: card.offsetWidth, ch: card.offsetHeight }
      maskBg.setAttribute('x', -40); maskBg.setAttribute('y', -40)
      maskBg.setAttribute('width', W + 80); maskBg.setAttribute('height', H + 80)
    }
    const P = (t, n) => G.v ? [G.X0 - n, t] : [t, G.Y0 + n]
    const tOf = d => G.T0 + (G.T1 - G.T0) * Math.sqrt(Math.max(0, d) / HORIZON)
    function layout(t) {
      const xs = [], rho = []
      t.ret.forEach((r, k) => xs.push(k ? Math.max(tOf(r.day), xs[k - 1] + (r.retry ? G.rgap : G.gap)) : tOf(0)))
      const nx = t.next <= HORIZON ? Math.max(tOf(t.next), xs[xs.length - 1] + G.gap) : null
      xs.forEach((x, k) => {
        const a = k ? x - xs[k - 1] : 99, b = (k < xs.length - 1 ? xs[k + 1] : nx ?? G.end + 40) - x
        rho.push(clamp(0.34 * Math.min(a, b), G.rMin, G.rMax))
      })
      return { xs, rho, nx }
    }

    /* ---- the thread as one polyline, with the two passes through each crossing ---- */
    function thread(L) {
      const pts = [], cross = []
      let cur
      const add = p => pts.push(P(p[0], p[1]))
      const cub = (b, c, e) => {
        const a = cur, n = Math.max(6, Math.ceil(Math.hypot(e[0] - a[0], e[1] - a[1]) / 4))
        for (let i = 1; i <= n; i++) {
          const t = i / n, u = 1 - t, f = j => u * u * u * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * c[j] + t * t * t * e[j]
          add([f(0), f(1)])
        }
        cur = e
      }
      const lin = e => { const a = cur, n = Math.max(1, Math.ceil(Math.hypot(e[0] - a[0], e[1] - a[1]) / 6)); for (let i = 1; i <= n; i++) add([a[0] + (e[0] - a[0]) * i / n, a[1] + (e[1] - a[1]) * i / n]); cur = e }
      const D = G.D, n = L.xs.length
      const at = k => { const r = L.rho[k], c = r * Math.SQRT2; return { x: L.xs[k], r, c, w: (D - c) * 1.5, h: (D - c) * 0.55 } }
      const down = p => cub([p.x + p.h, p.c + p.h], [p.x + p.w * 0.55, D], [p.x + p.w, D])
      const up = p => { if (cur[0] < p.x - p.w) lin([p.x - p.w, D]); cub([p.x - p.w * 0.55, D], [p.x - p.h, p.c + p.h], [p.x, p.c]) }
      const p0 = at(0)
      cur = [Math.max(0, p0.x - p0.w - 34), D]
      add(cur)
      for (let k = 0; k < n; k++) {
        const p = at(k)
        if (k) {
          const q = at(k - 1), dx = p.x - q.x
          if (dx > q.w + p.w + 6) { down(q); up(p) } else { const h = dx * 0.42; cub([q.x + h, q.c + h], [p.x - h, p.c + h], [p.x, p.c]) }
        } else up(p)
        // a round loop: in along 45 degrees, three quarters of a circle round the dot, out along 45 degrees
        const s1 = pts.length - 1, q = p.r * Math.SQRT1_2
        lin([p.x + q, q])
        const m = Math.max(16, Math.ceil(p.r * 1.6))
        for (let i = 1; i <= m; i++) { const a = Math.PI / 4 - i / m * Math.PI * 1.5; add([p.x + p.r * Math.cos(a), p.r * Math.sin(a)]) }
        cur = [p.x - q, q]
        lin([p.x, p.c])
        cross.push({ s1, s2: pts.length - 1 })
      }
      const q = at(n - 1)
      down(q)
      if (L.nx != null) { lin([L.nx - D * 1.3, D]); cub([L.nx - D * 0.5, D], [L.nx, D * 0.7], [L.nx, 8]) } else lin([G.end, D])
      const cum = [0]
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
      // over and under alternate from one loop to the next, as in a kolam
      const patches = cross.map((c, k) => {
        const s = cum[k % 2 ? c.s1 : c.s2], d = Math.min(8, L.rho[k] * 0.9)
        let i0 = cum.findIndex(v => v >= s - d), i1 = cum.findIndex(v => v >= s + d)
        if (i1 < 0) i1 = cum.length - 1
        return { a: cum[i0], l: cum[i1] - cum[i0], d: dOf(pts.slice(i0, i1 + 1)) }
      })
      return { pts, cum, total: cum[cum.length - 1], loops: cross.map(c => cum[c.s1]), patches, d: dOf(pts) }
    }
    const dOf = p => 'M' + p.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L')

    /* ---- drawing ---- */
    function drawStatic() {
      dayG.replaceChildren()
      for (let d = 0; d <= HORIZON; d++) {
        const tick = TICKS.some(t => t[0] === d), [x, y] = P(tOf(d), 0)
        sv('circle', { cx: x, cy: y, r: tick ? 2.4 : 1.4, class: tick ? 's-remember-tick' : 's-remember-day' }, dayG)
      }
    }
    function place() { placeThread(); labels(); buttons() }
    function placeThread() {
      T = thread(L)
      main.setAttribute('d', T.d)
      main.style.strokeDasharray = T.total + 1
      cutG.replaceChildren(); overG.replaceChildren()
      T.patches.forEach(p => {
        p.els = [sv('path', { d: p.d, class: 's-remember-cut' }, cutG), sv('path', { d: p.d, class: 's-remember-ln' }, overG)]
        p.els.forEach(e => { e.style.strokeDasharray = p.l + 1 })
      })
      retG.replaceChildren()
      L.xs.forEach((x, k) => {
        const r = tl.ret[k], [cx, cy] = P(x, 0)
        sv('circle', { cx, cy, r: 3.4, class: 's-remember-ret' + (r && r.g === 'again' ? ' is-miss' : '') }, retG)
      })
      if (L.nx != null) { const [cx, cy] = P(L.nx, 0); sv('circle', { cx, cy, r: 4.2, class: 's-remember-nx' }, retG) }
    }
    /* a label at (t, n), anchored by the fraction ax of its width; dropped if it would touch one already placed */
    let boxes = []
    function label(text, t, n, cls, ax, k, nudge) {
      const e = el('span', 's-remember-lab ' + cls, labs, text), [x0, y] = P(t, n), w = e.offsetWidth
      const hit = b => boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])
      let x = x0, box
      // a crowded label may move a little to the right along its row
      for (let s = 0; s <= (nudge || 0); s += 4) {
        x = x0 + s
        if (x - w * ax < 2) x = 2 + w * ax
        box = [x - w * ax - 5, y - 8, x + w * (1 - ax) + 5, y + 8]
        if (!hit(box)) break
      }
      if (box[2] > G.W || hit(box)) { e.remove(); return null }
      boxes.push(box)
      e.style.left = x + 'px'
      e.style.top = y + 'px'
      e.style.transform = `translate(${-ax * 100}%,-50%)`
      if (k != null) e.dataset.k = k
      return e
    }
    function labels() {
      labs.replaceChildren()
      boxes = []
      const R = tl.ret, v = G.v, low = v ? G.D + 8 : G.D + 19
      R.forEach((r, k) => { if (r.g === 'again') label(v ? 'Missed' : 'Missed, back in 10 minutes', L.xs[k], low, 's-remember-miss', v ? 1 : 0.94, k) || label('Missed', L.xs[k], low, 's-remember-miss', v ? 1 : 0.8, k) })
      TICKS.forEach(([d, text]) => label(text, tOf(d), v ? G.D + 8 : G.D + 47, 's-remember-axis', v ? 1 : d ? 0.5 : 0.3))
      if (v) return
      // the gap after each answer: in the dip of the thread when there is room, else just under it
      R.forEach((r, k) => {
        if (r.g === 'again') return
        const last = k === R.length - 1, a = L.xs[k], b = last ? L.nx ?? G.end : L.xs[k + 1], text = days(r.wait)
        const t = last ? a + (b - a) * 0.6 : (a + b) / 2
        const reach = r => Math.max(0, G.D - 14 - r * Math.SQRT2) + 6
        const room = b - a - reach(L.rho[k]) - (last ? 0 : reach(L.rho[k + 1]))
        if (room > text.length * 7.2 + 8) label(text, t, G.D - 14, 's-remember-gap', 0.5, k + 1)
        else label(text, t, low, 's-remember-gap', 0.5, k + 1, 48)
      })
    }
    function buttons() {
      hits.replaceChildren()
      L.xs.forEach((x, k) => {
        const r = tl.ret[k], b = el('button', 's-remember-hit', hits), [cx, cy] = P(x, 0)
        b.type = 'button'
        b.style.left = cx + 'px'
        b.style.top = cy + 'px'
        b.setAttribute('aria-label', `${whenText(k)}: ${GRADES.find(g => g[0] === r.g)[1]}`)
        b.onclick = () => select(k)
        b.onkeydown = e => {
          const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
          if (d) { e.preventDefault(); select(sel + d, true) }
        }
      })
    }
    function reveal() {
      const len = drawn * T.total
      main.style.strokeDashoffset = T.total + 1 - len
      main.style.visibility = len > 0.5 ? '' : 'hidden'
      T.patches.forEach(p => { const o = p.l + 1 - clamp(len - p.a, 0, p.l); p.els.forEach(e => { e.style.strokeDashoffset = o; e.style.visibility = len - p.a > 0.5 ? '' : 'hidden' }) })
      for (const e of labs.children) if (e.dataset.k) e.classList.toggle('is-on', drawn >= 1 || len >= (T.loops[+e.dataset.k] ?? T.total) - 2)
    }
    const whenText = k => {
      const r = tl.ret[k]
      return !k ? 'Today' : r.retry ? `Day ${Math.round(r.day)}, 10 minutes later` : `Day ${Math.round(r.day)}`
    }
    function showCard() {
      const r = tl.ret[sel], x = L.xs[sel], ok = r.g !== 'again'
      when.textContent = whenText(sel)
      qEl.textContent = S.q
      aEl.innerHTML = '<span>Your answer</span>'
      aEl.append(ok ? S.yes : S.no)
      aEl.classList.toggle('is-miss', !ok)
      nextEl.textContent = ok ? `Next in ${days(r.wait)}` : 'Back in 10 minutes'
      radios.forEach((b, i) => { const on = GRADES[i][0] === r.g; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1 })
      prevB.disabled = sel === 0
      nextB.disabled = sel === tl.ret.length - 1
      ;[...hits.children].forEach((b, k) => { b.tabIndex = k === sel ? 0 : -1; b.setAttribute('aria-pressed', k === sel) })
      ;[...retG.children].forEach((c, k) => c.classList.toggle('is-sel', k === sel))
      const rho = L.rho[sel]
      if (G.v) {
        const [px, py] = P(x, 0), top = clamp(py - G.ch / 2, 0, G.H - G.ch)
        card.style.transform = `translate(${G.cx}px,${top.toFixed(1)}px)`
        ptr.setAttribute('d', `M${px + rho + 8} ${py}H${G.cx - 1}`)
      } else {
        const left = clamp(x - G.cw / 2, 0, G.W - G.cw)
        card.style.transform = `translate(${left.toFixed(1)}px,0)`
        ptr.setAttribute('d', `M${x} ${G.ch + 1}V${G.Y0 - rho - 8}`)
      }
    }

    /* ---- state changes ---- */
    function full() { measure(); drawStatic(); L = layout(tl); place(); reveal(); showCard() }
    function finishDemo() { if (!demo) return; demo = false; stop(); drawn = 1; sel = tl.ret.length - 1; reveal(); showCard() }
    function select(k, focus) {
      finishDemo()
      sel = clamp(k, 0, tl.ret.length - 1)
      showCard()
      if (focus) hits.children[sel].focus()
    }
    function rate(g) {
      finishDemo()
      if (anim) { stop(); L = layout(tl); place() }
      if ((ratings[sel] || 'good') === g) return
      // earlier returns keep their answers; the ones after this are answered "Good"
      ratings = ratings.slice(0, sel)
      ratings[sel] = g
      const from = L
      tl = timeline(ratings)
      const to = layout(tl)
      if (reduced) { L = to; place(); reveal(); showCard(); return }
      const off = G.end + 90, n = Math.max(from.xs.length, to.xs.length)
      const get = (A, i, key, d) => i < A[key].length ? A[key][i] : d
      const mix = (a, b, e) => a + (b - a) * e
      labs.classList.add('is-moving')
      run(650, k => {
        const e = sine(k)
        if (k < 1) {
          const ix = [...Array(n).keys()]
          L = { xs: ix.map(i => mix(get(from, i, 'xs', off), get(to, i, 'xs', off), e)), rho: ix.map(i => mix(get(from, i, 'rho', G.rMin), get(to, i, 'rho', G.rMin), e)), nx: mix(from.nx ?? off, to.nx ?? off, e) }
          if (L.nx > G.end) L.nx = null
          placeThread()
        } else { L = to; place(); labs.classList.remove('is-moving') }
        reveal()
        showCard()
      })
    }

    /* the visitor takes over: the demo ends at once and their action applies */
    const take = e => { if (demo && (e.type !== 'keydown' || !/^(Tab|Shift|Alt|Control|Meta)$/.test(e.key))) finishDemo() }
    wrap.addEventListener('pointerdown', take, true)
    wrap.addEventListener('keydown', take, true)
    let rz = 0
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(rz)
      rz = requestAnimationFrame(() => {
        if (!alive) return
        const was = anim
        if (was && !demo) { stop(); L = layout(tl) }
        measure(); drawStatic(); L = layout(tl); place(); reveal(); showCard()
        if (was && demo) kick()
      })
    })
    ro.observe(stage)

    return {
      show(id) {
        stop(); demo = false
        S = SUBJ[id] || SUBJ.guitar
        ratings = STORY.slice(); tl = timeline(ratings)
        drawn = reduced ? 1 : 0
        sel = reduced ? tl.ret.length - 1 : 0
        full()
      },
      play() {
        if (reduced) { this.finish(); return }
        stop()
        ratings = STORY.slice(); tl = timeline(ratings)
        if (!L || L.xs.length !== tl.ret.length) L = layout(tl)
        drawn = 0; sel = 0; demo = true
        place(); reveal(); showCard()
        run(5600, k => {
          drawn = sine(k)
          const len = drawn * T.total
          let s = 0
          T.loops.forEach((v, i) => { if (len >= v - 2) s = i })
          if (s !== sel) { sel = s; showCard() }
          reveal()
        }, () => { demo = false; drawn = 1; sel = tl.ret.length - 1; reveal(); showCard() })
      },
      finish() {
        if (demo) { finishDemo(); return }
        if (anim) { stop(); L = layout(tl); place() }
        if (drawn < 1) { drawn = 1; sel = tl.ret.length - 1 }
        reveal(); showCard()
      },
      pause() { held = true; cancelAnimationFrame(raf); raf = 0; last = 0 },
      resume() { held = false; kick() },
      destroy() {
        alive = false; stop(); cancelAnimationFrame(rz); ro.disconnect()
        wrap.removeEventListener('pointerdown', take, true)
        wrap.removeEventListener('keydown', take, true)
        root.replaceChildren()
      }
    }
  }

  ;(window.SECTIONS ||= {}).remember = { mount, schedule, timeline }
})()
