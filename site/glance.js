/* "I want to learn something…": drifting lanes of topics, a box that keeps typing one topic after another,
   and the four sample packs further down. The stage (stage.js) talks to this through window.GLANCE. */
(() => {
  'use strict'
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches
  const P = window.PACKS, T = window.TOOLS || {}, TOP = window.TOPICS || []
  const any = $('.any'), typed = $('.typed'), blank = $('.blank')
  const safe = f => { try { return f() } catch (e) { console.warn(e) } }

  /* topics: dealt round-robin into three lanes so every lane mixes subjects. Each lane holds its set twice,
     so drifting by half its width loops without a seam. */
  const HUES = [['#dc9a66', '#a0602b'], ['#86abf0', '#2f62bd'], ['#8cc79a', '#2f7d45'], ['#e39ac2', '#a23d76'], ['#ecbc4e', '#a87708'], ['#b3a3f0', '#5b45b8']]
  const lanes = $$('.drift')
  const deal = lanes.map(() => [])
  const info = {}
  TOP.forEach((t, i) => {
    const name = t[0], svg = t[t.length - 1], hue = HUES[(t.length === 3 ? t[1] : i) % HUES.length]
    info[name] = { name, svg, hue }
    deal[i % lanes.length].push(name)
  })
  lanes.forEach((el, r) => {
    const lane = document.createElement('div')
    lane.className = 'lane' + (r === 1 ? ' back' : '')
    lane.style.setProperty('--dur', [150, 170, 135][r] + 's')
    lane.style.setProperty('--off', [-20, -70, -45][r] + 's')
    const html = deal[r].map(n => {
      const { svg, hue } = info[n]
      return `<div class="tp ic" data-t="${n}" style="--tc-d:${hue[0]};--tc-l:${hue[1]}"><svg viewBox="0 0 48 48">${svg}</svg><b>${n}</b></div>`
    }).join('')
    lane.innerHTML = html + html
    el.append(lane)
  })

  /* the box: types every topic in turn, rings its card, clears, and starts again once all have had a turn.
     The order mixes subjects so neighbours come from different places. Held while the first screen is
     out of view, the tab is hidden or the stage has taken the box over; none of it under reduced motion. */
  const ORDER = ['Chess openings', 'Spanish', 'First aid', 'The night sky', 'Python', 'Bird calls', 'Piano', 'Photography', 'Algebra', 'Sourdough',
    'Sign language', 'Physics', 'Knots', 'Tax returns', 'Basketball', 'Watercolour', 'Mandarin', 'Electronics', 'Coffee', 'Ancient Rome',
    'Yoga', 'Spreadsheets', 'Guitar chords', 'Anatomy', 'Sailing', 'Japanese', 'Cooking', 'Statistics', 'Gardening', 'Morse code',
    'Driving test', 'Chemistry', 'Knitting', 'Wine', 'Cricket rules', 'Geography', 'Music theory', 'Bike repair'].filter(n => info[n])
  for (const n in info) if (!ORDER.includes(n)) ORDER.push(n)
  const SAY = { 'Chess openings': 'chess openings', 'First aid': 'first aid', 'The night sky': 'the night sky', 'Bird calls': 'bird calls', Piano: 'the piano',
    Knots: 'to tie knots', 'Tax returns': 'tax returns', 'Sign language': 'sign language', Coffee: 'about coffee', 'Ancient Rome': 'about Rome',
    'Guitar chords': 'guitar chords', Sailing: 'to sail', Cooking: 'to cook', 'Driving test': 'to drive', Knitting: 'to knit', Wine: 'about wine',
    'Cricket rules': 'cricket rules', 'Music theory': 'music theory', 'Bike repair': 'bike repair', 'Morse code': 'Morse code' }
  const keep = new Set(['Spanish', 'Python', 'Mandarin', 'Japanese'])
  const say = n => SAY[n] || (keep.has(n) ? n : n.toLowerCase())

  const holds = new Set()
  let wake = null, lit = null, last = []
  const hold = (k, on) => {
    if (on) holds.add(k); else holds.delete(k)
    any.classList.toggle('still', holds.size > 0)
    if (!holds.size && wake) { const w = wake; wake = null; w() }
  }
  const gate = () => holds.size ? new Promise(r => { wake = r }) : null
  // a wait that stands still while held
  async function sleep(ms) {
    let left = ms
    while (left > 0) {
      const g = gate(); if (g) await g
      const t0 = performance.now()
      await new Promise(r => setTimeout(r, Math.min(left, 100)))
      if (!holds.size) left -= performance.now() - t0
    }
  }
  const ring = n => { lit = n; $$('.tp').forEach(t => t.classList.toggle('on', t.dataset.t === n)); if (n) { last = last.filter(x => x !== n); last.push(n) } }
  // keep a long word inside the box on a narrow screen
  function fit() {
    blank.style.fontSize = ''
    const room = any.clientWidth - 24, w = blank.scrollWidth
    if (w > room) blank.style.fontSize = (room / w).toFixed(3) + 'em'
  }
  let mine = true // false while the stage has put its own word in the box
  let fresh = false // set when the box is given back: the word in progress is dropped and the next one starts
  async function word(n) {
    const w = say(n)
    for (const ch of w) { await sleep(78); if (fresh || !mine) return; typed.textContent += ch; fit() }
    ring(n)
    await sleep(1800)
    if (fresh || !mine) return
    ring(null)
    while (typed.textContent) { await sleep(32); if (fresh || !mine) return; typed.textContent = typed.textContent.slice(0, -1); fit() }
    await sleep(700)
  }
  async function play() {
    await sleep(2600)
    for (;;) for (const n of ORDER) {
      fresh = false
      await word(n)
      // taken by the stage: wait until it gives the box back, then go on with the next topic
      while (!mine) await sleep(200)
    }
  }
  if (!RM) {
    play()
    document.addEventListener('visibilitychange', () => hold('tab', document.hidden))
    new IntersectionObserver(es => hold('view', !es[0].isIntersecting || +getComputedStyle(any).opacity < 0.05)).observe(any)
  }
  addEventListener('resize', fit)

  window.GLANCE = {
    info, say, RM,
    hold,
    lit: () => lit,
    recent: () => last.slice().reverse(),
    // the stage takes the box: it shows that word and the rotation stops touching the box until it is given back
    take(n) { mine = false; typed.textContent = say(n); ring(null); $$('.tp').forEach(t => t.classList.toggle('on', t.dataset.t === n)); fit() },
    give() { if (mine) return; mine = true; fresh = true; typed.textContent = ''; ring(null); fit() }
  }

  /* below: each pack opens its demo window with the site's real tool */
  const dlg = $('.demo'), ptitle = $('.ptitle', dlg), tabsEl = $('.tabs', dlg), box = $('.toolbox', dlg), win = $('.win', dlg)
  const K = T.draw && T.draw.line
  if (K) {
    const NS = 'http://www.w3.org/2000/svg', art = $('.k-art'), d = q => q.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(3) + ' ' + p[1].toFixed(3)).join('')
    K.dots.forEach(([x, y]) => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', '.11'); $('.k-dots', art).append(c) })
    $('.k-line', art).setAttribute('d', d(K.poly) + 'Z')
    $('.k-done', art).setAttribute('d', d(K.poly.slice(0, Math.round(K.poly.length * .58))))
  }
  let inst = null, pack = null
  function unmount() { if (inst) safe(() => inst.destroy()); inst = null; box.textContent = ''; box.className = 'toolbox'; box.removeAttribute('style') }
  function mount(i) {
    unmount()
    const [key, name] = pack.tools[i], tool = T[key]
    $$('button', tabsEl).forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1 })
    box.setAttribute('aria-label', name)
    if (!tool) return
    inst = safe(() => tool.mount(box, { reduced: RM, onUse: () => inst && safe(() => inst.stopDemo()) })) || null
    if (inst && !RM) safe(() => inst.demo())
  }
  function open(i) {
    pack = P[i]
    ptitle.textContent = pack.title
    tabsEl.innerHTML = pack.tools.map(t => `<button role="tab" type="button" aria-selected="false" tabindex="-1">${t[1]}</button>`).join('')
    win.style.setProperty('--pack-d', pack.colour[0])
    win.style.setProperty('--pack-l', pack.colour[1])
    dlg.setAttribute('aria-label', pack.title)
    dlg.showModal()
    mount(0)
  }
  tabsEl.addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) mount($$('button', tabsEl).indexOf(b)) })
  $('.demo-x').addEventListener('click', () => dlg.close())
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close() })
  dlg.addEventListener('close', unmount)
  $$('.pk').forEach(t => $('.pk-btn', t).addEventListener('click', () => open(+t.dataset.i)))
})()
