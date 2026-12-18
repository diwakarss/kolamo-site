/* The further information: the live site's four sections, each with one example pack of its own (data-pack),
   loaded from sections/<id>.js when they come near, played once when about a third is in view, paused off
   screen or on a hidden tab. Then the closing kolam, drawn by scroll position. Refactored from the live
   site's main.js without the old hero, its subject switch, the slim bar or the thread down the gutter. */
(() => {
  'use strict'
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches
  const P = window.PACKS
  const safe = f => { try { return f() } catch (e) { console.warn(e) } }
  const call = (s, m, a) => { if (s.inst && typeof s.inst[m] === 'function') safe(() => s.inst[m](a)) }

  const SEC = $$('.sec[data-s]').map(el => ({ id: el.dataset.s, pack: el.dataset.pack, el, root: $('.mount', el), inst: null, played: false, fin: false, off: true, loading: false }))
  for (const s of SEC) {
    const p = P.find(x => x.id === s.pack)
    if (p) { s.el.style.setProperty('--pack-d', p.colour[0]); s.el.style.setProperty('--pack-l', p.colour[1]) }
  }

  function look() {
    const vh = innerHeight, stop = document.hidden
    for (const s of SEC) {
      if (!s.inst) continue
      const r = s.root.getBoundingClientRect(), v = Math.min(r.bottom, vh) - Math.max(r.top, 0), off = v <= 0
      // a demo that has started and leaves the view jumps to its rest state rather than waiting half way
      if (off !== s.off) { s.off = off; if (off) { if (s.played && !s.fin) { s.fin = true; call(s, 'finish') } } else if (!stop && !s.fin) call(s, 'resume') }
      if (!off && !s.played && v >= 0.35 * Math.min(r.height, vh) && !stop) { s.played = true; s.fin = RM; call(s, RM ? 'finish' : 'play') }
    }
  }
  document.addEventListener('visibilitychange', () => {
    for (const s of SEC) if (s.inst && !s.off && !s.fin) call(s, document.hidden ? 'pause' : 'resume')
    if (!document.hidden) look()
  })

  // lazy: fetch a section's files when it is a screen or so away
  function load(s) {
    if (s.loading) return
    s.loading = true
    let n = 0
    const done = () => { if (++n === 2) mount(s) }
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
  function mount(s) {
    const def = (window.SECTIONS || {})[s.id]
    s.inst = def ? safe(() => def.mount(s.root, { reduced: RM })) || null : null
    if (!s.inst) { s.el.classList.add('failed'); return }
    s.el.classList.add('ready')
    call(s, 'show', s.pack)
    if (RM) { call(s, 'finish'); s.played = true; s.fin = true }
    s.off = true
    look()
  }
  const near = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return
    near.unobserve(e.target)
    load(SEC.find(s => s.el === e.target))
  }), { rootMargin: '250% 0px' })
  SEC.forEach(s => near.observe(s.el))

  /* ---- the closing: the Kolam pack's 13-dot one-line kolam, drawn as the closing scrolls into view ---- */
  const kolam = $('.closing .kolam'), kl = $('.kl'), kdots = $$('.kd circle')
  const K = window.TOOLS && window.TOOLS.draw && window.TOOLS.draw.line
  let lit = []
  if (K && kl) {
    kl.setAttribute('d', 'M' + K.poly.map(p => p[0].toFixed(3) + ' ' + p[1].toFixed(3)).join('L') + 'Z')
    // a dot lights once the line has gone round it
    const cl = [0]
    for (let i = 1; i < K.poly.length; i++) cl.push(cl[i - 1] + Math.hypot(K.poly[i][0] - K.poly[i - 1][0], K.poly[i][1] - K.poly[i - 1][1]))
    const tot = cl[cl.length - 1]
    lit = kdots.map(c => {
      const x = +c.getAttribute('cx'), y = +c.getAttribute('cy')
      let bi = 0
      K.poly.forEach((q, i) => { if (Math.hypot(q[0] - x, q[1] - y) < 0.75) bi = i })
      return cl[bi] / tot
    })
  }
  function drawKolam() {
    if (!K || !kl) return
    let p = 1
    if (!RM) {
      const r = kolam.getBoundingClientRect(), vh = innerHeight
      // starts once a third of it is in view; finished with its bottom a little above the fold
      p = Math.min(1, Math.max(0, (vh - r.top - r.height / 3) / (r.height * 2 / 3 + Math.min(80, vh * 0.08))))
      const max = document.documentElement.scrollHeight - vh
      if (scrollY >= max - 2) p = 1
    }
    kl.style.strokeDashoffset = 1 - p
    kl.style.visibility = p > 0.001 ? 'visible' : 'hidden'
    kdots.forEach((c, i) => c.classList.toggle('on', lit[i] !== undefined && p >= lit[i] - 0.0005))
  }

  let tick = 0
  addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; look(); drawKolam() }) }, { passive: true })
  addEventListener('resize', () => { look(); drawKolam() })
  drawKolam()
  window.__lower = () => SEC.map(s => ({ id: s.id, pack: s.pack, m: !!s.inst, played: s.played, off: s.off }))
})()
