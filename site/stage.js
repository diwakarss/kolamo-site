/* The pinned stage: the first screen, "Each interest becomes a pack" and "Works with the AI you have" share one
   sticky frame. Everything on it is a function of one number, the scroll position through .flow (0..1), so it
   runs forwards and backwards with the wheel, touch, keys or the scrollbar and never moves the page itself.
   Without JavaScript, with reduced motion or on a very short window there is no pin: the chapters stack. */
(() => {
  'use strict'
  const root = document.documentElement
  const G = window.GLANCE, SP = window.STAGE_PACKS || {}
  if (!G || G.RM) { root.classList.remove('pinning'); return }
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
  const seg = (x, a, b) => clamp((x - a) / (b - a))
  const ease = x => x * x * (3 - 2 * x)
  const lerp = (a, b, t) => a + (b - a) * t

  const flow = $('.flow'), any = $('.any'), lanes = $$('.any .drift'), ask = $('.ask'), go = $('.go')
  const ch2 = $('.ch2'), ch3 = $('.ch3'), t2 = $('.ch-text', ch2), t3 = $('.ch-text', ch3)
  const pw = $('.pw'), pwIc = $('.pw-ic svg'), pwTitle = $('.pw-tt b'), pwSub = $('.pw-tt small'), pwBody = $('.pw-body')
  const eng = $('.eng'), chips = $$('.eng-c'), engFoot = $('.eng-foot')
  const fly = $('.fly'), flyBox = $('.fly-box'), flyIc = $('.fly-ic'), flySvg = $('.fly-ic svg'), flyName = $('.fly-name')
  const touched = new Set()
  const css = (el, o) => { touched.add(el); for (const k in o) el.style[k] = o[k] }
  const show = (el, v, dy = 0) => css(el, { opacity: v.toFixed(3), transform: dy && v < 1 ? `translateY(${((1 - v) * dy).toFixed(1)}px)` : '', visibility: v > 0.01 ? '' : 'hidden' })

  /* ---- which card becomes the pack: the one the box is typing if it has a pack, else the last one typed that
     does and is in view, else any card in view that has one, nearest the middle ---- */
  let pick = null // { name, card, from: rects }
  function instances(name) { return $$('.tp').filter(t => t.dataset.t === name) }
  function nearest(name) {
    const W = innerWidth
    let best = null, bd = 1e9
    for (const t of instances(name)) { const r = t.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - W / 2); if (d < bd) { bd = d; best = t } }
    return best
  }
  const inView = t => { const r = t.getBoundingClientRect(); return r.left >= innerWidth * 0.03 && r.right <= innerWidth * 0.97 }
  // returns [name, card]; card is null when no card with a pack is in view (a phone shows only a few),
  // and then the pack opens out of the box itself
  function choose() {
    const seen = n => instances(n).filter(inView)
    const lit = G.lit()
    if (lit && SP[lit] && seen(lit).length) return [lit, nearest(lit)]
    for (const n of G.recent()) if (SP[n] && seen(n).length) return [n, nearest(n)]
    let best = null, bd = 1e9
    for (const t of $$('.tp')) {
      if (!SP[t.dataset.t] || !inView(t)) continue
      const r = t.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - innerWidth / 2) + Math.abs(r.top - innerHeight / 2) * 0.3
      if (d < bd) { bd = d; best = t }
    }
    if (best) return [best.dataset.t, best]
    return [(lit && SP[lit] && lit) || G.recent().find(n => SP[n]) || 'Chess openings', null]
  }
  function take() {
    const [name, card] = choose(), d = SP[name], inf = G.info[name]
    G.hold('stage', true)
    G.take(name)
    for (const el of [pw, fly]) { el.style.setProperty('--tc-d', inf.hue[0]); el.style.setProperty('--tc-l', inf.hue[1]) }
    pwIc.innerHTML = inf.svg
    flySvg.innerHTML = inf.svg
    flyName.textContent = name
    pwTitle.textContent = name
    pwSub.textContent = `Your pack, from “I want to learn ${G.say(name)}”`
    pwBody.innerHTML = window.renderPackBody(d)
    if (card) card.classList.add('gone')
    pick = { name, card }
    measure()
  }
  function release() {
    if (!pick) return
    if (pick.card) pick.card.classList.remove('gone')
    pick = null
    G.give()
    G.hold('stage', false)
  }
  let R = null
  function measure() {
    if (!pick) return
    const box = r => ({ x: r.left, y: r.top, w: r.width, h: r.height })
    const c = pick.card
    R = { pw: box(pw.getBoundingClientRect()), pic: box(pwIc.getBoundingClientRect()), tt: box(pwTitle.getBoundingClientRect()), fs: parseFloat(getComputedStyle(pwTitle).fontSize), fw: getComputedStyle(pwTitle).fontWeight }
    if (c) Object.assign(R, { card: box(c.getBoundingClientRect()), ic: box($('svg', c).getBoundingClientRect()), name: box($('b', c).getBoundingClientRect()) })
    else {
      const k = box($('.blank').getBoundingClientRect()), z = k.h * 0.62
      Object.assign(R, { card: k, ic: { x: k.x + k.h * 0.2, y: k.y + (k.h - z) / 2, w: z, h: z }, name: null })
    }
    parts()
  }
  // the parts of the window that come in one by one
  let P = null
  function parts() {
    P = {
      les: $('.pw-les', pw), prac: $('.pw-prac', pw), tool: $('.pw-tool', pw), rows: $$('.pw-les li', pw),
      a: $('.pw-a', pw), ok: $('.pw-ok', pw), acc: $$('.pw-art .a, .pw-art .as, .pw-art .kw', pw)
    }
  }
  parts()

  /* ---- the timeline: windows of progress ---- */
  function render(q) {
    // the first screen steps back
    const f = ease(seg(q, 0, 0.13))
    show(ask, 1 - f)
    show(go, 1 - ease(seg(q, 0, 0.08)))
    lanes.forEach((l, i) => css(l, { opacity: (1 - f).toFixed(3), transform: f ? `translateY(${((i ? 1 : -1) * 70 * f).toFixed(1)}px)` : '' }))
    css(any, { visibility: f >= 1 ? 'hidden' : '' })
    // the card lifts out of its lane and opens into the pack's window
    const m = ease(seg(q, 0.02, 0.24))
    if (pick && R && q > 0 && m < 1) {
      const b = { x: lerp(R.card.x, R.pw.x, m), y: lerp(R.card.y, R.pw.y, m), w: lerp(R.card.w, R.pw.w, m), h: lerp(R.card.h, R.pw.h, m) }
      css(fly, { visibility: 'visible', opacity: (1 - seg(m, 0.9, 1)).toFixed(3) })
      css(flyBox, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px', borderRadius: lerp(14, 12, m).toFixed(1) + 'px' })
      // icon and label ride inside the box (offsets from its corner), so they never wander outside it
      css(flyIc, { left: b.x + lerp(R.ic.x - R.card.x, R.pic.x - R.pw.x, m) + 'px', top: b.y + lerp(R.ic.y - R.card.y, R.pic.y - R.pw.y, m) + 'px', width: lerp(R.ic.w, R.pic.w, m) + 'px', height: lerp(R.ic.h, R.pic.h, m) + 'px' })
      // the card's label fades, and comes back as the pack's title
      const late = m > 0.45 || !R.name, at = late ? { x: R.tt.x - R.pw.x, y: R.tt.y - R.pw.y } : { x: R.name.x - R.card.x, y: R.name.y - R.card.y }
      css(flyName, { left: b.x + at.x + 'px', top: b.y + at.y + 'px', fontSize: late ? R.fs + 'px' : '', fontWeight: late ? R.fw : '', opacity: (late ? seg(m, 0.55, 0.9) : 1 - seg(m, 0, 0.3)).toFixed(3) })
    } else css(fly, { visibility: 'hidden' })
    show(pw, ease(seg(m, 0.82, 1)))
    // chapter 2: the words, then the lessons, a marked answer and the tool
    show(t2, ease(seg(q, 0.13, 0.23)) * (1 - ease(seg(q, 0.6, 0.66))), 24)
    const n = P.rows.length
    P.rows.forEach((li, i) => show(li, ease(seg(q, 0.25 + i * (0.14 / n), 0.28 + i * (0.14 / n))), 8))
    show(P.prac, ease(seg(q, 0.38, 0.43)), 12)
    show(P.a, ease(seg(q, 0.42, 0.45)))
    css(P.ok, { opacity: ease(seg(q, 0.45, 0.48)).toFixed(3), transform: `scale(${lerp(0.7, 1, ease(seg(q, 0.45, 0.48))).toFixed(3)})` })
    show(P.tool, ease(seg(q, 0.46, 0.51)), 12)
    const acc = ease(seg(q, 0.5, 0.56)).toFixed(3)
    P.acc.forEach(el => css(el, { opacity: acc }))
    // chapter 3: who writes it
    show(t3, ease(seg(q, 0.62, 0.69)), 24)
    css(pwBody, { opacity: (1 - 0.55 * ease(seg(q, 0.62, 0.69))).toFixed(3) })
    show(eng, ease(seg(q, 0.64, 0.71)), 40)
    chips.forEach((c, i) => show(c, ease(seg(q, 0.68 + i * 0.045, 0.72 + i * 0.045)), 10))
    chips[0].classList.toggle('is-on', q >= 0.84)
    show(engFoot, ease(seg(q, 0.86, 0.9)))
  }

  /* ---- scroll position in, displayed progress out (eased a little toward it, never the page itself) ---- */
  let want = 0, now = 0, raf = 0
  const target = () => {
    const r = flow.getBoundingClientRect(), run = flow.offsetHeight - innerHeight
    return run > 0 ? clamp(-r.top / run) : 0
  }
  function frame() {
    raf = 0
    const d = want - now
    now = Math.abs(d) < 0.0006 ? want : now + d * 0.24
    if (now > 0 && !pick) take()
    if (now === 0 && want === 0 && pick) release()
    render(now)
    if (now !== want) raf = requestAnimationFrame(frame)
  }
  const kick = () => { want = target(); if (!raf) raf = requestAnimationFrame(frame) }

  /* ---- pin only where it fits; otherwise put everything back as it was and let the page stack ---- */
  let on = false
  const pwStyle = pw.getAttribute('style') || ''
  const want0 = () => (want = target())
  const fits = () => innerHeight >= 520 && innerWidth >= 320
  function mode() {
    const want = fits()
    if (want === on) return
    on = want
    root.classList.toggle('pinning', on)
    if (on) { now = want0(); if (now > 0 && !pick) take(); measure(); render(now) } else {
      release()
      for (const el of touched) el.removeAttribute('style')
      touched.clear()
      pw.setAttribute('style', pwStyle)
      chips[0].classList.add('is-on')
    }
  }
  root.classList.remove('pinning')
  mode()
  addEventListener('scroll', () => { if (on) kick() }, { passive: true })
  let rz = 0
  addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { mode(); if (on) { measure(); render(now); kick() } }) })
  window.__stage = () => ({ on, now, want, pick: pick && pick.name })
})()
