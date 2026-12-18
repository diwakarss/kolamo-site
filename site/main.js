(() => {
  'use strict'
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const P = window.PACKS
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches
  const GUT = matchMedia('(max-width: 1099px)')
  const root = document.documentElement
  const hero = $('.hero'), say = $('.subj'), caret = $('.caret i'), line = $('.ln'), list = $('.lessons')
  const wrap = $('.winwrap'), win = $('.win'), ptitle = $('.ptitle'), tabsEl = $('.tabs'), box = $('.toolbox')
  const capEl = $('figcaption'), sw = $$('.hero .switch [data-i]'), pauseB = $('.hero .pause')

  /* ---- one pausable timeline. 's' = the scene (headline, line, window), 'r' = the hold before the next subject
     (also waits while the visitor uses the window), tools run their own demos ---- */
  const jobs = [], G = { s: 0, d: 0 }, T = { s: 0, d: 0, r: 0 }, hold = new Set(), whold = new Set()
  let last = 0
  const wait = (k, ms) => new Promise(r => jobs.push({ k, at: T[k] + ms, r }))
  const tween = (k, ms, fn, ez) => new Promise(r => { fn(0); jobs.push({ k, t0: T[k], ms, fn, ez: ez || (x => x), r }) })
  const cancel = k => { G[k]++; for (let i = jobs.length; i--;) if (jobs[i].k === k || (k === 's' && jobs[i].k === 'r')) jobs.splice(i, 1) }
  const fin = j => { jobs.splice(jobs.indexOf(j), 1); j.r() }
  function frame(t) {
    const dt = last ? Math.min(50, t - last) : 0
    last = t
    if (!hold.size) { T.d += dt; T.s += dt; if (!whold.size) T.r += dt }
    for (const j of jobs.slice()) {
      if (!jobs.includes(j)) continue
      const n = T[j.k]
      if (j.tick) { if (n > j.prev) j.tick(n - j.prev); j.prev = n }
      else if (j.fn) { const x = Math.min(1, (n - j.t0) / j.ms); j.fn(j.ez(x)); if (x >= 1) fin(j) }
      else if (n >= j.at) fin(j)
    }
    // while held (off screen, hidden tab, paused) the clock stands still, so the loop sleeps until released
    if (hold.size) { looping = false; last = 0 } else requestAnimationFrame(frame)
  }
  let looping = true
  const sine = x => (1 - Math.cos(Math.PI * x)) / 2
  const out = x => 1 - Math.pow(1 - x, 3)
  const inq = x => x * x

  /* ---- the thread: caret, down and across, then woven round the lesson dots (as in Kolam.tsx) ---- */
  let geo = null, prog = 0
  function build() {
    const H = hero.getBoundingClientRect(), c = caret.getBoundingClientRect()
    const pts = []
    let g = 0
    for (const li of list.children) {
      if (li.classList.contains('mod')) { g++; continue }
      const r = $('.dot', li).getBoundingClientRect()
      pts.push({ x: r.left + r.width / 2 - H.left, y: r.top + r.height / 2 - H.top, g, li })
    }
    const x0 = pts[0].x, h = (pts[1].y - pts[0].y) / 2, A = Math.min(13, h * 0.62) * 1.33
    const side = i => (i % 2 ? 1 : -1) * A * (1 + (((i * 7) % 5) - 2) * 0.03)
    const S = [c.left + c.width / 2 - H.left, c.bottom - H.top - 1]
    const segs = [], marks = []
    let cur = S
    const C = (a, b, e) => { segs.push([cur, a, b, e]); cur = e }
    const L = e => C([cur[0] + (e[0] - cur[0]) / 3, cur[1] + (e[1] - cur[1]) / 3], [cur[0] + (e[0] - cur[0]) * 2 / 3, cur[1] + (e[1] - cur[1]) * 2 / 3], e)
    const top = [x0, pts[0].y - h], d0 = [side(0), h / 2]
    const dx = S[0] - x0, dy = top[1] - S[1]
    if (dx > 120 || GUT.matches) {
      // underline the subject from the caret back to the pack, then go down into it
      let r = Math.min(34, c.height * 0.36), R = Math.max(14, Math.min(76, (top[1] - S[1]) / 2.4))
      if (dx < r + R + 12) { r = Math.max(5, Math.min(r, dx / 3)); R = Math.max(5, Math.min(R, dx / 3)) }
      const U = S[1] + Math.max(r * 0.85, c.height * 0.46) // clear of the descenders
      C([S[0], S[1] + r * 0.6], [S[0] - r * 0.35, U + 1], [S[0] - r, U + 2])
      const a0 = cur[0], len = a0 - x0 - R
      C([a0 - len / 3, U + 9], [x0 + R + len / 3, U + 4], [x0 + R, U])
      C([x0 + R * 0.3, U - 1], [x0, U + R * 0.45], [x0, U + R])
      if (top[1] - cur[1] > h * 3) L([x0, top[1] - h * 1.4])
      C([x0, cur[1] + (top[1] - cur[1]) * 0.45], [x0 - d0[0] * 0.9, top[1] - d0[1] * 0.9], top)
    } else C([S[0], S[1] + dy * 0.5], [x0, top[1] - dy * 0.55], top)
    // first strand: over one dot, under the next
    pts.forEach((p, i) => {
      const s = side(i)
      if (i && p.g !== pts[i - 1].g) { const d = [-side(i - 1), h / 2]; C([cur[0] + d[0], cur[1] + d[1]], [x0 - d[0], p.y - h - d[1]], [x0, p.y - h]) }
      C([x0 + s, p.y - h / 2], [x0 + s, p.y + h / 2], [x0, p.y + h])
      marks.push(segs.length - 1)
    })
    // the turn at the end, then the second strand comes back the other way and closes the loop
    const n = pts.length - 1, sl = side(n), B = cur, curl = segs.length
    C([x0 - sl * 1.7, B[1] + h * 1.25], [x0 + sl * 1.7, B[1] + h * 1.25], B)
    for (let i = n; i >= 0; i--) {
      const p = pts[i], s = -side(i)
      if (i < n && p.g !== pts[i + 1].g) { const d = [side(i + 1), -h / 2]; C([cur[0] + d[0], cur[1] + d[1]], [x0 - d[0], p.y + h - d[1]], [x0, p.y + h]) }
      C([x0 + s, p.y + h / 2], [x0 + s, p.y - h / 2], [x0, p.y - h])
    }
    // lengths, so lesson titles appear as the line reaches their dot
    const len = segs.map(([a, b, c2, e]) => {
      let l = 0, px = a[0], py = a[1]
      for (let k = 1; k <= 16; k++) {
        const t = k / 16, u = 1 - t
        const x = u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c2[0] + t * t * t * e[0]
        const y = u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c2[1] + t * t * t * e[1]
        l += Math.hypot(x - px, y - py); px = x; py = y
      }
      return l
    })
    const acc = []; let sum = 0
    len.forEach(l => { acc.push(sum); sum += l })
    const f = (i, part) => (acc[i] + len[i] * part) / sum
    const fs = n2 => +n2.toFixed(1)
    line.setAttribute('d', 'M' + S.map(fs) + segs.map(s => 'C' + s.slice(1).map(q => q.map(fs)).join(' ')).join(''))
    geo = { pts, f: marks.map(m => f(m, 0.45)), close: f(curl, 0) }
  }
  function setLine(p) {
    prog = p
    if (!geo) return
    line.style.strokeDashoffset = 1 - p
    line.style.visibility = p > 0.002 ? 'visible' : 'hidden'
    geo.pts.forEach((q, i) => {
      const on = p >= geo.f[i]
      q.li.classList.toggle('on', on)
      const m = q.li.previousElementSibling
      if (m && m.classList.contains('mod')) m.classList.toggle('on', p >= geo.f[i] - 0.03)
    })
  }

  /* ---- the window: the pack's title, its two tools as tabs, and the tool edge to edge ---- */
  function winTo(v) {
    wrap.style.opacity = v
    wrap.style.transform = v < 1 ? `translateY(${((1 - v) * 18).toFixed(1)}px)` : ''
    wrap.style.visibility = v > 0 ? '' : 'hidden'
    if (!v) whold.clear()
  }
  const tabStyle = (b, v) => { b.style.opacity = v; b.style.transform = v < 1 ? `translateY(${((1 - v) * 5).toFixed(1)}px)` : '' }
  const safe = f => { try { return f() } catch (e) { console.warn(e) } }
  let pack = P[0], inst = null, toolIx = 0, auto = !RM
  function render(p) {
    pack = p
    list.innerHTML = p.mods.map(([m, ls]) => `<li class="mod">${m}</li>` + ls.map(t => `<li class="les"><i class="dot"></i><span>${t}</span></li>`).join('')).join('')
    ptitle.textContent = p.title
    tabsEl.innerHTML = p.tools.map(t => `<button role="tab" type="button" aria-selected="false" tabindex="-1">${t[1]}</button>`).join('')
    capEl.textContent = p.caption
    win.style.setProperty('--pack-d', p.colour[0])
    win.style.setProperty('--pack-l', p.colour[1])
    unmount()
    geo = null
  }
  function unmount() {
    if (inst) safe(() => inst.destroy())
    inst = null
    box.textContent = ''
    box.className = 'toolbox'
    box.removeAttribute('style')
  }
  function mount(i, demo) {
    unmount()
    toolIx = i
    const [key, name] = pack.tools[i], tool = (window.TOOLS || {})[key]
    $$('button', tabsEl).forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1 })
    box.setAttribute('aria-label', name)
    if (!tool) return
    const me = safe(() => tool.mount(box, { reduced: RM, onUse: () => { if (inst && inst === me) used() } }))
    inst = me || null
    if (!inst) return
    if (demo && !RM) safe(() => inst.demo())
    if (hold.size) safe(() => inst.pause())
  }
  // the visitor took over: the tool stays, the page stops rotating for good
  function used() { auto = false; if (inst) safe(() => inst.stopDemo()) }
  function choose(i, focus) {
    auto = false
    box.style.opacity = ''
    mount(i, true)
    if (focus) $$('button', tabsEl)[i].focus()
  }
  tabsEl.addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) choose($$('button', tabsEl).indexOf(b)) })
  tabsEl.addEventListener('keydown', e => {
    const n = pack.tools.length, to = { ArrowRight: (toolIx + 1) % n, ArrowLeft: (toolIx + n - 1) % n, Home: 0, End: n - 1 }[e.key]
    if (to !== undefined) { e.preventDefault(); choose(to, true) }
  })
  function arrive(speed) {
    const bs = $$('button', tabsEl)
    bs.forEach(b => tabStyle(b, 0))
    box.style.opacity = 0
    tween('s', 650 * speed, winTo, out)
    bs.forEach((b, k) => wait('s', (220 + k * 150) * speed).then(() => tween('s', 280, v => tabStyle(b, v), out)))
    wait('s', (260 + bs.length * 150) * speed).then(() => {
      mount(0, true)
      box.style.opacity = 0
      tween('s', 360, v => { box.style.opacity = v }, out)
    })
  }
  function showAll() {
    winTo(1)
    $$('button', tabsEl).forEach(b => tabStyle(b, 1))
    mount(0, true)
  }

  /* ---- the headline and the scene ---- */
  async function type(s, g) {
    for (let k = 1; k <= s.length; k++) {
      say.textContent = s.slice(0, k)
      await wait('s', 30 + ((k * 53) % 30) + (s[k - 1] === ' ' ? 40 : 0))
      if (g !== G.s) return
    }
  }
  async function erase(g) {
    const s = say.textContent
    for (let k = s.length - 1; k >= 0; k--) { say.textContent = s.slice(0, k); await wait('s', 14); if (g !== G.s) return }
  }
  async function scene(i, mode) {
    cancel('s')
    const g = G.s, ok = () => g === G.s, p = P[i]
    sw.forEach((b, k) => b.setAttribute('aria-pressed', k === i))
    subject(i)
    const instant = RM || hold.has('u')
    render(p)
    winTo(0)
    if (mode === 'auto') {
      tween('s', 400, v => { list.style.opacity = v })
      await type(p.say, g)
      if (!ok()) return
      await wait('s', 200)
      if (!ok()) return
    } else { list.style.opacity = 1; say.textContent = p.say }
    build()
    if (instant) { setLine(1); showAll(); return }
    let shown = false
    const dur = mode === 'auto' ? 2300 : mode === 'click' ? 1400 : 1600
    await tween('s', dur, x => {
      setLine(x)
      if (!shown && x >= geo.close - 0.06) { shown = true; arrive(mode === 'auto' ? 1 : 0.6) }
    }, sine)
    if (!ok()) return
    await wait('r', 8000)
    if (!ok() || !auto) return
    // cross to the second tool
    await tween('s', 220, v => { box.style.opacity = 1 - v })
    if (!ok() || !auto) { box.style.opacity = ''; return }
    mount(1, true)
    box.style.opacity = 0
    await tween('s', 320, v => { box.style.opacity = v }, out)
    if (!ok()) return
    await wait('r', 8000)
    if (!ok() || !auto) return
    tween('s', 500, v => winTo(1 - v), inq)
    await tween('s', 800, x => setLine(1 - x), x => x * x * (3 - 2 * x))
    if (!ok()) return
    unmount()
    tween('s', 260, v => { list.style.opacity = 1 - v })
    await erase(g)
    if (!ok()) return
    scene((i + 1) % P.length, 'auto')
  }

  /* ---- controls and holds ---- */
  sw.forEach(b => { b.onclick = () => { auto = false; scene(+b.dataset.i, 'click') } })
  const setHold = (set, key, on) => {
    const was = hold.size
    if (on) set.add(key); else set.delete(key)
    root.classList.toggle('held', hold.has('u'))
    if (inst && !was !== !hold.size) safe(() => (hold.size ? inst.pause() : inst.resume()))
    if (!hold.size && !looping) { looping = true; requestAnimationFrame(frame) }
  }
  pauseB.onclick = () => {
    const on = !hold.has('u')
    setHold(hold, 'u', on)
    pauseB.setAttribute('aria-label', on ? 'Play the animation' : 'Pause the animation')
    held()
  }
  document.addEventListener('visibilitychange', () => { setHold(hold, 'h', document.hidden); held() })
  new IntersectionObserver(es => setHold(hold, 'o', !es[0].isIntersecting)).observe(hero)
  win.addEventListener('pointerenter', () => whold.add('p'))
  win.addEventListener('pointerleave', () => whold.delete('p'))
  win.addEventListener('focusin', () => whold.add('f'))
  win.addEventListener('focusout', e => { if (!win.contains(e.relatedTarget)) whold.delete('f') })
  let rz = 0
  new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (geo) { build(); setLine(prog) } relayout() }) }).observe(hero)

  /* ======== the page below the first screen ========
     One subject for the whole page: the hero's scene() calls subject(i) whatever started it (its own clock,
     its switch, or the bar, whose buttons press the hero's). Sections mount lazily from sections/<id>.js. */
  const page = $('.page'), sp = $('.sp'), knotG = $('.knots'), kolamEl = $('.kolam')
  const bar = $('.sbar'), bsw = $$('.sbar [data-i]'), bpause = $('.sbar .pause')
  const SEC = $$('.sec[data-s]').map(el => ({ id: el.dataset.s, el, h: $('h2', el), text: $('.sec-text', el), root: $('.mount', el), inst: null, played: null, off: true, loading: false }))
  let subj = P[0].id, sgeo = null, anc = null, drawn = 0, want = 0, drawing = 0, rl = 0, ticking = 0
  const call = (s, m, a) => { if (s.inst && typeof s.inst[m] === 'function') safe(() => s.inst[m](a)) }
  const stopped = () => hold.has('u') || hold.has('h')

  function subject(i) {
    const p = P[i]
    bsw.forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i))
    page.style.setProperty('--pack-d', p.colour[0])
    page.style.setProperty('--pack-l', p.colour[1])
    if (p.id === subj) { relayout(); return }
    subj = p.id
    // keep the section being read where it is while everything above it changes height
    anc = anc && performance.now() < anc.until ? { el: anc.el, top: anc.top, y: anc.y, until: performance.now() + 900 } : pickAnchor()
    if (anc && !root.classList.contains('anchoring')) { root.classList.add('anchoring'); requestAnimationFrame(holdAnchor) }
    for (const s of SEC) {
      if (!s.inst) continue
      call(s, 'show', subj)
      s.played = null
      if (RM) { call(s, 'finish'); s.played = subj }
    }
    fixAnchor()
    relayout()
  }
  function pickAnchor() {
    const vh = innerHeight
    let best = null, bv = 0
    for (const s of SEC) {
      const r = s.el.getBoundingClientRect(), v = Math.min(r.bottom, vh) - Math.max(r.top, 0)
      if (v > bv) { bv = v; best = s }
    }
    return best ? { el: best.el, top: best.el.getBoundingClientRect().top, y: scrollY, until: performance.now() + 900 } : null
  }
  function fixAnchor() {
    if (!anc) return
    // if anything else scrolled the page meanwhile (the visitor), let go
    if (Math.abs(scrollY - anc.y) > 1) { anc = null; root.classList.remove('anchoring'); return }
    const d = anc.el.getBoundingClientRect().top - anc.top
    if (Math.abs(d) >= 0.5) scrollBy(0, d)
    anc.y = scrollY
  }
  function holdAnchor() {
    if (!anc) return
    fixAnchor()
    if (!anc) return
    if (performance.now() < anc.until) requestAnimationFrame(holdAnchor)
    else { anc = null; root.classList.remove('anchoring') }
  }

  // play once per subject when about 35% is in view; pause off screen, on a hidden tab or with the pause button
  function start(s) {
    s.played = subj
    s.fin = RM || hold.has('u')
    call(s, RM || hold.has('u') ? 'finish' : 'play')
  }
  function look() {
    const vh = innerHeight, stop = stopped()
    for (const s of SEC) {
      if (!s.inst) continue
      const r = s.root.getBoundingClientRect(), v = Math.min(r.bottom, vh) - Math.max(r.top, 0), off = v <= 0
      // a demo that has started and leaves the view jumps to its rest state rather than waiting half way
      if (off !== s.off) { s.off = off; if (off) { if (s.played === subj && !s.fin) { s.fin = true; call(s, 'finish') } } else if (!stop && !s.fin) call(s, 'resume') }
      if (!off && s.played !== subj && v >= 0.35 * Math.min(r.height, vh) && !document.hidden) start(s)
    }
  }
  function held() {
    const stop = stopped()
    for (const s of SEC) if (s.inst && !s.off && !s.fin) call(s, stop ? 'pause' : 'resume')
    bpause.setAttribute('aria-label', hold.has('u') ? 'Play the animation' : 'Pause the animation')
    if (!stop) look()
  }

  // lazy: fetch a section's files when it is a screen or so away
  function load(s) {
    if (s.loading) return
    s.loading = true
    let n = 0
    const done = () => { if (++n === 2) mountSec(s) }
    const css = document.createElement('link'), js = document.createElement('script')
    css.rel = 'stylesheet'
    css.href = 'sections/' + s.id + '.css'
    css.onload = css.onerror = done
    js.src = 'sections/' + s.id + '.js'
    js.onload = done
    js.onerror = () => s.el.classList.add('failed')
    document.head.append(css)
    document.body.append(js)
  }
  function mountSec(s) {
    const def = (window.SECTIONS || {})[s.id]
    s.inst = def ? safe(() => def.mount(s.root, { reduced: RM })) || null : null
    if (!s.inst) { s.el.classList.add('failed'); return }
    s.el.classList.add('ready')
    call(s, 'show', subj)
    if (RM) { call(s, 'finish'); s.played = subj }
    s.off = true
    relayout()
  }
  const near = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return
    near.unobserve(e.target)
    load(SEC.find(s => s.el === e.target))
  }), { rootMargin: '250% 0px' })
  SEC.forEach(s => near.observe(s.el))

  /* ---- the spine: from the hero's last lesson down the gutter, a loop round a dot at each heading,
     into the closing kolam. One path, drawn by scroll position. ---- */
  const overG = $('.over'), kdots = $$('.kd circle')
  function buildSpine() {
    const dots = $$('.les .dot', list), ld = dots[dots.length - 1]
    if (!ld) return
    const pr = page.getBoundingClientRect(), X = x => x - pr.left, Y = y => y - pr.top
    const gx = parseFloat(getComputedStyle(page).paddingLeft) + 12.5
    const dr = ld.getBoundingClientRect()
    const S = [X(dr.left + dr.width / 2), Y(ld.parentElement.getBoundingClientRect().bottom)]
    const segs = []
    let cur = S
    const C = (a, b, e) => { segs.push([cur, a, b, e]); cur = e }
    const L = e => C([cur[0], cur[1] + (e[1] - cur[1]) / 3], [e[0], cur[1] + (e[1] - cur[1]) * 2 / 3], e)
    const ky = SEC.map(s => {
      const lh = parseFloat(getComputedStyle(s.h).lineHeight) || 50
      const top = getComputedStyle(s.text).position === 'sticky'
        ? s.el.getBoundingClientRect().top + parseFloat(getComputedStyle(s.el).paddingTop) : s.h.getBoundingClientRect().top
      return Y(top) + lh / 2
    })
    const r = 11, marks = []
    if (Math.abs(S[0] - gx) > 4) {
      // wide: drop below the hero's copy, then swing left into the gutter
      let clear = S[1]
      for (const el of $$('.lede, .cta, .note', hero)) clear = Math.max(clear, Y(el.getBoundingClientRect().bottom))
      const y1 = Math.max(S[1] + 24, clear + 24)
      const dy = Math.max(48, Math.min(220, ky[0] - 6 * r - y1, Math.abs(S[0] - gx) * 0.8))
      L([S[0], y1])
      C([S[0], y1 + dy * 0.6], [gx, y1 + dy * 0.4], [gx, y1 + dy])
    }
    ky.forEach(cy => {
      if (cur[1] < cy - 5 * r) L([gx, cy - 5 * r])
      const kx = gx - 1.3 * r, cx = gx, d = 0.55 * r, k = 0.64 * r, q = 1.15 * r
      marks.push(segs.length)
      C([cur[0], cy - 3 * r], [kx - 1.3 * r, cy - 1.3 * r], [kx, cy])
      C([kx + d, cy + d], [cx - k, cy + q], [cx, cy + q])
      C([cx + k, cy + q], [cx + q, cy + k], [cx + q, cy])
      C([cx + q, cy - k], [cx + k, cy - q], [cx, cy - q])
      C([cx - k, cy - q], [kx + d, cy - d], [kx, cy])
      C([kx - 1.3 * r, cy + 1.3 * r], [cx, cy + 3 * r], [cx, cy + 5 * r])
    })
    // the finale: the thread weaves the 13-dot one-line kolam of the Kolam pack's drawing board (TOOLS.draw.line)
    const K = window.TOOLS && window.TOOLS.draw && window.TOOLS.draw.line
    const kr = kolamEl.getBoundingClientRect(), sc = kr.width / 6.1, m = q => [X(kr.left) + (q[0] + 3.05) * sc, Y(kr.top) + (q[1] + 3.05) * sc]
    const kTop = Y(kr.top), kBot = Y(kr.bottom)
    let k0 = -1, P = null
    if (K) {
      P = K.poly.map(m)
      const E = P[0], u = [P[1][0] - E[0], P[1][1] - E[1]], ul = Math.hypot(u[0], u[1]) || 1, h = Math.max(50, Math.min(140, (E[1] - cur[1]) / 2))
      if (cur[1] < E[1] - 2 * h) L([gx, E[1] - 2 * h])
      C([cur[0], cur[1] + h * 0.9], [E[0] - (u[0] / ul) * h * 1.4, E[1] - (u[1] / ul) * h * 1.4], E)
      k0 = segs.length
      for (let i = 1; i < P.length; i++) segs.push(['L', P[i]])
      cur = P[P.length - 1]
    } else {
      const E = [X(kr.left + kr.width / 2), kTop]
      if (cur[1] < E[1] - 90) L([gx, E[1] - 90])
      C([cur[0], E[1] - 30], [E[0] - (E[0] - cur[0]) * 0.6, E[1]], E)
    }
    // samples for scroll position -> length. y is a running max, as loops go back up; inside the kolam
    // it runs evenly from its top to its bottom, so the kolam is woven steadily as the closing scrolls in
    const ys = [], ls = [], segStart = []
    let tot = 0, px = S[0], py = S[1], my = -1e9
    const add = (x, y, pseudo) => { tot += Math.hypot(x - px, y - py); px = x; py = y; my = Math.max(my, pseudo ?? y); ys.push(my); ls.push(tot) }
    segs.forEach((s, i) => {
      segStart.push(tot)
      if (s[0] === 'L') return add(s[1][0], s[1][1], null)
      const [a, b, c2, e] = s
      for (let j = 1; j <= 16; j++) {
        const t = j / 16, u = 1 - t
        add(u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c2[0] + t * t * t * e[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c2[1] + t * t * t * e[1])
      }
    })
    if (P) {
      const a = segStart[k0], n = ys.length - (P.length - 1), y0 = Math.max(kTop, ys[n - 1])
      for (let i = n; i < ys.length; i++) ys[i] = Math.max(ys[i - 1], y0 + (kBot - y0) * (ls[i] - a) / (tot - a))
    }
    const fs = n => +n.toFixed(1)
    sp.setAttribute('d', 'M' + S.map(fs) + segs.map(s => s[0] === 'L' ? 'L' + s[1].map(fs) : 'C' + s.slice(1).map(q => q.map(fs)).join(' ')).join(''))
    knotG.innerHTML = ky.map(cy => `<circle cx="${fs(gx)}" cy="${fs(cy)}" r="3"/>`).join('')
    // over and under: the over strand at each crossing is laid again on a gap cut in the page colour
    const over = [], lit = []
    overG.textContent = ''
    if (P) {
      const a = segStart[k0], cl = [0]
      for (let i = 1; i < P.length; i++) cl.push(cl[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
      const at = v => { const i = cl.findIndex(c => c >= v); return i < 0 ? P.length - 1 : i }
      for (const c of K.cross) {
        if (!c.over) continue
        for (const [rr, cls] of [[0.2, 'sp-halo'], [0.27, 'sp-ov']]) {
          const i0 = at(cl[c.at] - rr * sc), i1 = at(cl[c.at] + rr * sc)
          const el = document.createElementNS('http://www.w3.org/2000/svg', 'path')
          el.setAttribute('class', cls)
          el.setAttribute('pathLength', '1')
          el.setAttribute('d', 'M' + P.slice(i0, i1 + 1).map(q => q.map(fs)).join('L'))
          overG.append(el)
          over.push({ el, a: a + cl[i0], l: Math.max(1, cl[i1] - cl[i0]) })
        }
      }
      K.dots.forEach((d, j) => {
        // a dot lights once the line has gone all the way round it
        let bi = 0
        K.poly.forEach((q, i) => { if (Math.hypot(q[0] - d[0], q[1] - d[1]) < 0.75) bi = i })
        lit.push((a + cl[bi]) / tot)
      })
    }
    sgeo = { ys, ls, tot, top: pr.top + scrollY, S, kTop, kBot, over, lit, knot: marks.map(i => segStart[i] / tot), circles: [...knotG.children] }
  }
  function target() {
    if (!sgeo) return 0
    const vh = innerHeight, y = scrollY, max = root.scrollHeight - vh
    if (max < 40) return 1
    const k = 0.68 + 0.32 * Math.min(1, Math.max(0, (y - (max - vh * 0.5)) / (vh * 0.5)))
    const { ys, ls, S, kTop, kBot } = sgeo
    let tip = y + vh * k - sgeo.top
    // nothing below the hero is drawn until the visitor scrolls, so the first screen stays as it was
    if (tip > S[1]) tip = S[1] + (tip - S[1]) * Math.min(1, y / Math.min(vh * 0.4, max))
    // the kolam starts once a third of it is in view and is finished with its bottom a little above the fold
    const kh = kBot - kTop, view = y + vh - sgeo.top, p = (view - (kTop + kh / 3)) / (kh * 2 / 3 + Math.min(80, vh * 0.08))
    if (p > 0) tip = Math.max(tip, kTop + Math.min(1, p) * kh + (p >= 1 ? 1 : 0))
    let lo = 0, hi = ys.length
    while (lo < hi) { const mid = (lo + hi) >> 1; if (ys[mid] > tip) hi = mid; else lo = mid + 1 }
    if (lo >= ys.length) return 1
    const y0 = lo ? ys[lo - 1] : sgeo.S[1], l0 = lo ? ls[lo - 1] : 0
    const part = ys[lo] > y0 ? Math.min(1, Math.max(0, (tip - y0) / (ys[lo] - y0))) : 0
    return (l0 + (ls[lo] - l0) * part) / sgeo.tot
  }
  function paint() {
    sp.style.strokeDashoffset = 1 - drawn
    sp.style.visibility = drawn > 0.0005 ? 'visible' : 'hidden'
    if (!sgeo) return
    sgeo.circles.forEach((c, i) => c.classList.toggle('on', drawn >= sgeo.knot[i] + 0.002))
    const L = drawn * sgeo.tot
    for (const o of sgeo.over) {
      const f = Math.min(1, Math.max(0, (L - o.a) / o.l))
      o.el.style.strokeDashoffset = 1 - f
      o.el.style.visibility = f > 0 ? 'visible' : 'hidden'
    }
    kdots.forEach((c, i) => c.classList.toggle('on', sgeo.lit[i] !== undefined && drawn >= sgeo.lit[i] - 0.0005))
  }
  // ease toward the scroll position, so a loop that doubles back is drawn rather than popping in
  function draw() {
    want = target()
    if (RM || !sgeo) { drawn = want; paint(); return }
    if (!drawing) drawing = requestAnimationFrame(step)
  }
  function step() {
    drawing = 0
    const d = want - drawn
    drawn = Math.abs(d) < 0.0004 ? want : drawn + d * 0.2
    paint()
    if (drawn !== want) drawing = requestAnimationFrame(step)
  }
  function relayout() {
    if (rl) return
    rl = requestAnimationFrame(() => { rl = 0; fixAnchor(); buildSpine(); draw(); look() })
  }
  addEventListener('scroll', () => { if (!ticking) ticking = requestAnimationFrame(() => { ticking = 0; draw(); look() }) }, { passive: true })
  new ResizeObserver(relayout).observe(page)

  // the bar: same subjects and pause as the hero's switch, shown once that has scrolled away
  bsw.forEach(b => { b.onclick = () => sw[+b.dataset.i].click() })
  bpause.onclick = () => pauseB.click()
  new IntersectionObserver(([e]) => bar.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top < 0)).observe($('.hero .switch'))

  window.__page = () => ({ subj, drawn, want, anc: !!anc, secs: SEC.map(s => ({ id: s.id, m: !!s.inst, played: s.played, off: s.off })) })
  window.__kolamo = { state: () => ({ say: say.textContent, prog, auto, jobs: jobs.length, on: $$('.les.on').length, les: $$('.les').length, tool: inst ? pack.tools[toolIx][0] : null, kids: box.childElementCount, h1: $('h1').offsetHeight, pressed: sw.findIndex(b => b.getAttribute('aria-pressed') === 'true') }) }
  requestAnimationFrame(frame)
  scene(0, 'first')
})()
