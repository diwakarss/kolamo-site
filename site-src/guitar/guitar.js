/* Kolamo landing: the guitar pack's two tools, chord trainer (chords) and strum along (strum) */
(() => {
  const T = (window.TOOLS = window.TOOLS || {})
  const NS = 'http://www.w3.org/2000/svg'
  const mk = (tag, a, par, svg) => {
    const e = svg ? document.createElementNS(NS, tag) : document.createElement(tag)
    for (const k in a || {}) k === 'text' ? (e.textContent = a[k]) : e.setAttribute(k, a[k])
    if (par) par.append(e)
    return e
  }
  const sv = (tag, a, par) => mk(tag, a, par, 1)
  const OPEN = [82.41, 110, 146.83, 196, 246.94, 329.63] // low E to high E
  const SNAME = ['low E', 'A', 'D', 'G', 'B', 'high E']

  /* sound: made only after the visitor's own action; Karplus-Strong plucks, soft clicks */
  function Sound() {
    let ctx, out, muted = false
    const cache = {}
    const get = () => {
      if (muted) return null
      if (!ctx) {
        const C = window.AudioContext || window.webkitAudioContext
        if (!C) return null
        ctx = new C(); out = ctx.createGain(); out.gain.value = 0.2
        const lp = ctx.createBiquadFilter(); lp.frequency.value = 3400
        out.connect(lp); lp.connect(ctx.destination)
      }
      if (ctx.state === 'suspended') ctx.resume()
      return ctx
    }
    const buf = f => {
      const k = Math.round(f)
      if (cache[k]) return cache[k]
      const sr = ctx.sampleRate, n = sr * 2.2 | 0, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0)
      const p = Math.round(sr / f), r = new Float32Array(p)
      let s = 0
      for (let i = 0; i < p; i++) { s = s * 0.55 + (Math.random() * 2 - 1) * 0.45; r[i] = s }
      for (let i = 0, j = 0; i < n; i++) {
        const nx = j + 1 === p ? 0 : j + 1
        d[i] = r[j] * Math.min(1, i / 60)
        r[j] = 0.4988 * (r[j] + r[nx]); j = nx
      }
      return (cache[k] = b)
    }
    return {
      pluck(f, at, v) {
        const c = get(); if (!c) return
        const src = c.createBufferSource(), g = c.createGain()
        src.buffer = buf(f); g.gain.value = v
        src.connect(g); g.connect(out); src.start(c.currentTime + at)
      },
      click(acc) {
        const c = get(); if (!c) return
        const o = c.createOscillator(), g = c.createGain(), t = c.currentTime
        o.frequency.value = acc ? 1760 : 1180
        g.gain.setValueAtTime(acc ? 0.45 : 0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.045)
        o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.05)
      },
      mute(m) { muted = m; if (ctx) m ? ctx.suspend() : ctx.resume() },
      close() { if (ctx) ctx.close(); ctx = null }
    }
  }
  const ICON = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8h3l4-3.5v11L6 12H3z"/><path class="t-guitar-w" d="M13 7.5a3.5 3.5 0 0 1 0 5M15.2 5.5a6.4 6.4 0 0 1 0 9"/><path class="t-guitar-x" d="M13 8l4 4m0-4l-4 4"/></svg>'
  const muteBtn = (par, snd) => {
    const b = mk('button', { type: 'button', class: 't-guitar-mute', 'aria-pressed': 'false', 'aria-label': 'Mute' }, par)
    b.innerHTML = ICON
    b.onclick = () => { const m = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', m); snd.mute(m) }
    return b
  }

  /* one rAF loop per mount with a pausable clock and a queue of timed calls */
  function Loop(tick) {
    let raf = 0, last = 0, held = false, now = 0
    const q = []
    const f = t => {
      raf = 0
      const dt = last ? Math.min(48, t - last) : 16
      last = t; now += dt
      while (q.length && q[0][0] <= now) q.shift()[1]()
      if ((tick(dt) || q.length) && !held) raf = requestAnimationFrame(f)
      else last = 0
    }
    const go = () => { if (!raf && !held) { last = 0; raf = requestAnimationFrame(f) } }
    return {
      go,
      at(ms, fn, tag) { q.push([now + ms, fn, tag]); q.sort((a, b) => a[0] - b[0]); go() },
      drop(tag) { for (let i = q.length; i--;) if (q[i][2] === tag) q.splice(i, 1) },
      hold(h) { held = h; if (h) { cancelAnimationFrame(raf); raf = 0; last = 0 } else go() },
      end() { held = true; cancelAnimationFrame(raf); q.length = 0 }
    }
  }
  const freeze = (root, h) => root.getAnimations({ subtree: true }).forEach(a => h ? a.pause() : a.play())
  const watchUse = (root, o, stop) => {
    let used = false
    const u = () => { if (used) return; used = true; stop(); o.onUse && o.onUse() }
    root.addEventListener('pointerdown', u, true); root.addEventListener('keydown', u, true)
    return () => { root.removeEventListener('pointerdown', u, true); root.removeEventListener('keydown', u, true) }
  }

  /* ---------------- chord trainer ---------------- */
  // frets and fingers per string, low E to high E; x = not played
  const CH = {
    Em: ['022000', '012000', 'All six strings ring.'],
    G: ['320003', '210003', 'All six strings ring.'],
    C: ['x32010', '032010', 'Leave the low E silent.'],
    D: ['xx0232', '000132', 'Strum from the D string down.'],
    Am: ['x02210', '002310', 'Leave the low E silent.']
  }
  const fretOf = (n, i) => CH[n][0][i] === 'x' ? -1 : +CH[n][0][i]

  T.chords = {
    mount(root, o) {
      const RM = !!o.reduced, snd = Sound()
      let cur = 'Em', G = null, amp = [0, 0, 0, 0, 0, 0], age = [0, 0, 0, 0, 0, 0], strs = [], marks = [], fing = [], drag = null, user = false
      const w = mk('div', { class: 't-guitar t-guitar-c' }, root)
      const row = mk('div', { class: 't-guitar-chords', role: 'group', 'aria-label': 'Chord' }, w)
      const btn = {}
      Object.keys(CH).forEach(n => {
        btn[n] = mk('button', { type: 'button', 'aria-pressed': 'false', text: n }, row)
        btn[n].onclick = () => { user = true; set(n, true) }
      })
      const stage = mk('div', { class: 't-guitar-stage' }, w)
      const svg = sv('svg', { class: 't-guitar-board', role: 'button', tabindex: '0' }, stage)
      const foot = mk('div', { class: 't-guitar-foot' }, w)
      const note = mk('p', { class: 't-guitar-note', 'aria-live': 'polite' }, foot)
      const sb = mk('button', { type: 'button', class: 't-guitar-btn', text: 'Strum' }, foot)
      muteBtn(foot, snd)
      sb.onclick = () => { user = true; strum(1, 1) }

      const loop = Loop(dt => {
        let on = false
        if (RM) return false
        strs.forEach((p, i) => {
          if (!amp[i]) return
          age[i] += dt / 1000
          const A = amp[i] * Math.exp(-age[i] * 2)
          if (A < 0.15) { amp[i] = 0; p.forEach(e => e.setAttribute('d', line(i, 0))); return }
          on = true
          const d = line(i, A * Math.sin(age[i] * (150 + i * 7)))
          p.forEach(e => e.setAttribute('d', d))
        })
        return on
      })
      const fx = k => G.x0 + G.S * (1 - Math.pow(2, -k / 12))
      const sy = i => G.y0 + (5 - i) * G.ss
      const spot = (i, f) => [fx(f) - 0.42 * (fx(f) - fx(f - 1)), sy(i)]
      const startX = i => { const f = fretOf(cur, i); return f > 0 ? fx(f) : G.x0 }
      const line = (i, a) => {
        const x = startX(i), y = sy(i)
        return `M${G.x0} ${y}H${x}` + (a ? `Q${(x + G.W) / 2} ${y + 2 * a} ${G.W + 2} ${y}` : `H${G.W + 2}`)
      }
      const tr = (p, s) => `translate(${p[0]}px,${p[1]}px)` + (s ? ` scale(${s})` : '')

      function draw() {
        const r = stage.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height)
        if (!W || !H) return
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
        svg.textContent = ''
        const nf = W >= 440 ? 5 : 4, x0 = 38
        const ss = Math.max(19, Math.min(44, (H - 34) / 6.1))
        const y0 = Math.round((H - 22 - 5 * ss) / 2 + 2)
        G = { W, nf, x0, ss, y0, S: (W - x0) / (1 - Math.pow(2, -(nf + 0.45) / 12)), r: 0 }
        G.r = Math.min(ss * 0.43, (fx(nf) - fx(nf - 1)) * 0.3, 17)
        const top = y0 - ss * 0.56, bot = y0 + 5 * ss + ss * 0.56
        sv('rect', { class: 't-guitar-neck', x: x0, y: top, width: W - x0 + 4, height: bot - top }, svg)
        ;[3, 5].forEach(k => k <= nf && sv('circle', { class: 't-guitar-inlay', cx: (fx(k) + fx(k - 1)) / 2, cy: y0 + 2.5 * ss, r: Math.max(4, ss * 0.19) }, svg))
        for (let k = 1; k <= nf; k++) {
          sv('line', { class: 't-guitar-fret', x1: fx(k), x2: fx(k), y1: top, y2: bot }, svg)
          sv('text', { class: 't-guitar-fn', x: (fx(k) + fx(k - 1)) / 2, y: bot + 17, text: k }, svg)
        }
        sv('rect', { class: 't-guitar-nut', x: x0 - 6, y: top - 1, width: 7, height: bot - top + 2, rx: 1.5 }, svg)
        strs = []; marks = []
        for (let i = 0; i < 6; i++) {
          const g = sv('g', { class: 't-guitar-str' + (i < 3 ? ' t-guitar-wound' : '') }, svg)
          const p = [sv('path', { 'stroke-width': [2.9, 2.4, 1.95, 1.45, 1.15, 0.9][i] }, g)]
          if (i < 3) p.push(sv('path', { class: 't-guitar-wind', 'stroke-width': [2.9, 2.4, 1.95][i] }, g))
          strs.push(p)
          const m = sv('g', { class: 't-guitar-mark', transform: `translate(${x0 - 21} ${sy(i)})` }, svg)
          sv('circle', { r: 5.5 }, m); sv('path', { d: 'M-5-5L5 5M5-5L-5 5' }, m)
          marks.push(m)
        }
        fing = []
        for (let f = 1; f <= 4; f++) {
          const g = sv('g', { class: 't-guitar-f' }, svg)
          sv('circle', { class: 't-guitar-ring', r: G.r + 5 }, g)
          sv('circle', { r: G.r }, g)
          sv('text', { dy: '0.35em', text: f, style: `font-size:${Math.max(12.5, G.r * 1.05)}px` }, g)
          g.style.opacity = 0
          fing.push(g)
        }
        amp = amp.map(() => 0)
        set(cur, false)
      }

      function where(n, f) { for (let i = 0; i < 6; i++) if (+CH[n][1][i] === f) return [i, fretOf(n, i)] }
      function set(n, anim) {
        const prev = cur; cur = n
        const moving = anim && !RM && prev !== n, stay = []
        for (const k in btn) btn[k].setAttribute('aria-pressed', k === n)
        if (!G) return
        fing.forEach((g, ix) => {
          const f = ix + 1, a = where(prev, f), b = where(n, f)
          const pa = a && spot(a[0], a[1]), pb = b && spot(b[0], b[1])
          const keep = prev !== n && a && b && a[0] === b[0] && a[1] === b[1]
          if (keep) stay.push(f)
          g.classList.toggle('t-guitar-anchor', !!keep)
          g.setAttribute('aria-hidden', !b)
          if (b) {
            g.style.transform = tr(pb); g.style.opacity = 1
            if (moving && a && !keep) {
              const mid = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2 - G.ss * 0.35]
              g.animate([{ transform: tr(pa) }, { transform: tr(mid, 1.16), offset: 0.45 }, { transform: tr(pb) }], { duration: 620, delay: ix * 35, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'backwards' })
            } else if (moving && !a) {
              g.animate([{ transform: tr(pb, 0.4), opacity: 0 }, { transform: tr(pb), opacity: 1 }], { duration: 380, delay: 260, easing: 'cubic-bezier(.2,.8,.3,1.2)', fill: 'backwards' })
            } else if (moving && keep) {
              g.firstChild.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.35)', opacity: 0.2 }, { transform: 'scale(1)', opacity: 1 }], { duration: 900, easing: 'ease-in-out' })
            }
          } else {
            if (moving && a) g.animate([{ transform: tr(pa), opacity: 1 }, { transform: tr(pa, 0.4), opacity: 0 }], { duration: 260, easing: 'ease-in' })
            g.style.opacity = 0
          }
        })
        for (let i = 0; i < 6; i++) {
          const f = fretOf(n, i)
          marks[i].setAttribute('class', 't-guitar-mark' + (f === 0 ? ' t-guitar-o' : f < 0 ? ' t-guitar-xx' : ''))
          strs[i][0].parentNode.classList.toggle('t-guitar-dead', f < 0)
          amp[i] = 0; strs[i].forEach(e => e.setAttribute('d', line(i, 0)))
        }
        const say = stay.length && prev !== n
          ? `${n}: finger${stay.length > 1 ? 's ' + stay.join(' and ') + ' stay' : ' ' + stay[0] + ' stays'} put, the rest glide.`
          : `${n}: ${CH[n][2]}`
        note.textContent = say
        svg.setAttribute('aria-label', `Fretboard showing ${n}. Space strums, arrow keys change chord.`)
      }

      function pluck(i, v) {
        if (fretOf(cur, i) < 0) return
        if (RM) {
          const g = strs[i][0].parentNode
          g.classList.add('t-guitar-lit'); loop.at(260, () => g.classList.remove('t-guitar-lit'))
        } else { amp[i] = G.ss * 0.22 * v; age[i] = 0; loop.go() }
        if (user) snd.pluck(OPEN[i] * Math.pow(2, fretOf(cur, i) / 12), 0, v * (i < 3 ? 0.9 : 0.75))
      }
      function strum(dir, v, tag) {
        for (let k = 0; k < 6; k++) { const i = dir > 0 ? k : 5 - k; loop.at(k * 24, () => pluck(i, v), tag) }
      }

      svg.addEventListener('pointerdown', e => {
        user = true; svg.setPointerCapture(e.pointerId)
        const r = svg.getBoundingClientRect()
        drag = { y: e.clientY - r.top, y1: e.clientY - r.top, t: e.timeStamp, r }
      })
      svg.addEventListener('pointermove', e => {
        if (!drag || !G) return
        const y = e.clientY - drag.r.top, lo = Math.min(y, drag.y), hi = Math.max(y, drag.y)
        const v = Math.min(1, 0.45 + Math.abs(y - drag.y) / Math.max(1, e.timeStamp - drag.t) * 0.5)
        const hit = []
        for (let i = 0; i < 6; i++) if (sy(i) > lo && sy(i) <= hi) hit.push(i)
        ;(y > drag.y ? hit.reverse() : hit).forEach(i => pluck(i, v))
        drag.y = y; drag.t = e.timeStamp
      })
      const up = e => {
        if (!drag || !G) return
        if (Math.abs(drag.y - drag.y1) < 5) {
          let best = 0
          for (let i = 1; i < 6; i++) if (Math.abs(sy(i) - drag.y) < Math.abs(sy(best) - drag.y)) best = i
          if (Math.abs(sy(best) - drag.y) < G.ss * 0.6) pluck(best, 0.8); else strum(1, 0.8)
        }
        drag = null
      }
      svg.addEventListener('mousedown', e => e.preventDefault())
      svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', () => (drag = null))
      const names = Object.keys(CH)
      svg.addEventListener('keydown', e => {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault(); if (!e.repeat) { user = true; strum(e.key === 'ArrowUp' ? -1 : 1, 0.85) }
        } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault(); user = true
          set(names[(names.indexOf(cur) + (e.key === 'ArrowRight' ? 1 : names.length - 1)) % names.length], true)
        }
      })

      const ro = new ResizeObserver(draw); ro.observe(stage)
      draw()
      const stopDemo = () => loop.drop('demo')
      const unUse = watchUse(root, o, stopDemo)
      return {
        demo() {
          if (RM) return
          stopDemo(); user = false
          if (cur !== 'Em') set('Em', true)
          ;[[300, () => strum(1, 0.9, 'demo')], [1500, () => set('G', true)], [2250, () => strum(1, 0.9, 'demo')],
            [3400, () => set('C', true)], [4150, () => strum(1, 0.9, 'demo')], [5300, () => set('D', true)], [6050, () => strum(1, 0.9, 'demo')]]
            .forEach(([t, fn]) => loop.at(t, fn, 'demo'))
        },
        stopDemo,
        pause() { loop.hold(true); freeze(root, true) },
        resume() { freeze(root, false); loop.hold(false) },
        destroy() { loop.end(); ro.disconnect(); unUse(); snd.close(); w.remove() }
      }
    }
  }

  /* ---------------- strum along ---------------- */
  const PAT = 'D-DU-UDU', CNT = '1&2&3&4&', BARS = ['G', 'D', 'Em', 'C']
  const ARROW = {
    D: 'M15 6V70M5 57l10 14 10-14',
    U: 'M15 72V18M7 29l8-12 8 12'
  }
  T.strum = {
    mount(root, o) {
      const RM = !!o.reduced, snd = Sound()
      let bpm = 80, playing = false, p = 0, armed = false, seenSlot = -1, seenEnter = -1, script = null
      const w = mk('div', { class: 't-guitar t-guitar-s' }, root)
      const bars = mk('div', { class: 't-guitar-bars', 'aria-hidden': 'true' }, w)
      const barEl = BARS.map(c => mk('span', { text: c }, bars))
      const track = mk('div', { class: 't-guitar-track', role: 'button', tabindex: '0', 'aria-label': 'Strum pattern: down, rest, down up, rest, up, down up. Space taps in time.' }, w)
      const slots = [...PAT].map((c, k) => {
        const s = mk('div', { class: 't-guitar-slot' + (c === '-' ? ' t-guitar-rest' : '') }, track)
        const a = sv('svg', { viewBox: '0 0 30 78', 'aria-hidden': 'true', class: c === 'U' ? 't-guitar-up' : '' }, s)
        if (c === '-') sv('circle', { cx: 15, cy: 39, r: 3.2 }, a)
        else { sv('path', { d: ARROW[c] }, a); sv('path', { d: ARROW[c], class: 't-guitar-hot' }, a) }
        const rail = mk('span', { class: 't-guitar-rail' }, s)
        if (c !== '-') mk('b', {}, rail)
        const tick = mk('i', { class: 't-guitar-tick' }, rail)
        mk('span', { class: 't-guitar-cnt' + (k % 2 ? ' t-guitar-and' : ''), text: CNT[k] }, s)
        const fb = mk('span', { class: 't-guitar-fb' }, s)
        return { s, a, fb, tick }
      })
      const ph = mk('div', { class: 't-guitar-ph', 'aria-hidden': 'true' }, track)
      const phl = mk('i', {}, ph)
      const ro = new ResizeObserver(() => { const a = track.getBoundingClientRect(), b = slots[0].s.querySelector('.t-guitar-rail').getBoundingClientRect(); phl.style.bottom = a.bottom - b.top - b.height / 2 + 'px' })
      ro.observe(track)
      const live = mk('p', { class: 't-guitar-sr', 'aria-live': 'polite' }, w)
      const ctl = mk('div', { class: 't-guitar-ctl' }, w)
      const play = mk('button', { type: 'button', class: 't-guitar-btn t-guitar-play' }, ctl)
      const tempo = mk('div', { class: 't-guitar-tempo', role: 'group', 'aria-label': 'Tempo' }, ctl)
      const minus = mk('button', { type: 'button', class: 't-guitar-step', 'aria-label': 'Slower', text: '−' }, tempo)
      const range = mk('input', { type: 'range', min: 60, max: 120, step: 1, value: 80, 'aria-label': 'Tempo in beats per minute' }, tempo)
      const plus = mk('button', { type: 'button', class: 't-guitar-step', 'aria-label': 'Faster', text: '+' }, tempo)
      const out = mk('output', { class: 't-guitar-bpm' }, tempo)
      const tap = mk('button', { type: 'button', class: 't-guitar-btn t-guitar-tap', text: 'Tap' }, ctl)
      muteBtn(ctl, snd)

      const setBpm = v => { bpm = Math.max(60, Math.min(120, Math.round(v))); range.value = bpm; out.textContent = bpm + ' bpm' }
      const label = () => { play.textContent = playing ? 'Pause' : 'Play'; play.setAttribute('aria-label', playing ? 'Pause' : 'Play') }
      const place = () => {
        const q = ((p % 8) + 8) % 8, bar = ((Math.floor(p / 8) % 4) + 4) % 4
        ph.style.transform = `translateX(${(RM ? Math.floor(q) + 0.5 : (q + 0.5) % 8) / 8 * 100}%)`
        barEl.forEach((b, i) => b.classList.toggle('t-guitar-on', i === bar))
        const enter = Math.floor(p + 0.5), slot = Math.floor(p)
        if (enter !== seenEnter) { seenEnter = enter; const s = slots[((enter % 8) + 8) % 8]; s.fb.textContent = ''; s.s.removeAttribute('data-r') }
        if (slot !== seenSlot) {
          seenSlot = slot
          const k = ((slot % 8) + 8) % 8
          if (playing && PAT[k] !== '-') { const hot = slots[k].a.lastChild; hot.getAnimations().forEach(a => a.cancel()); RM || hot.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 30000 / bpm * 1.6, easing: 'ease-in' }) }
          if (playing && armed && k % 2 === 0) snd.click(k === 0)
        }
      }
      const loop = Loop(dt => {
        if (!playing) return false
        p += dt / 1000 * bpm / 30
        place()
        while (script && script.length && p >= script[0][0]) script.shift()[1]()
        return true
      })
      const go = (on, user) => {
        playing = on; if (user) armed = true
        label(); if (on) loop.go()
      }
      function judge(user, at) {
        if (!playing) { if (user) { p = -0.5; seenSlot = seenEnter = -9; go(true, true) } return }
        const q = (((at == null ? p : at) % 8) + 8) % 8
        let best = 0, bd = 9
        for (let k = 0; k < 8; k++) {
          if (PAT[k] === '-') continue
          let d = q - k; if (d > 4) d -= 8; if (d < -4) d += 8
          if (Math.abs(d) < Math.abs(bd)) { bd = d; best = k }
        }
        const ms = bd * 30000 / bpm, r = Math.abs(ms) <= 70 ? 'on' : ms < 0 ? 'early' : 'late'
        const s = slots[best]
        s.fb.textContent = r === 'on' ? 'on time' : r
        s.s.setAttribute('data-r', r)
        s.tick.style.left = `calc(50% + ${Math.max(-0.6, Math.min(0.6, bd)) * 100}%)`
        live.textContent = `${PAT[best] === 'D' ? 'Down' : 'Up'} on ${CNT[best] === '&' ? 'and' : CNT[best]}: ${s.fb.textContent}`
        if (!RM) s.tick.animate([{ transform: 'scaleY(.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 160, easing: 'ease-out' })
      }
      play.onclick = () => go(!playing, true)
      minus.onclick = () => setBpm(bpm - 5)
      plus.onclick = () => setBpm(bpm + 5)
      range.oninput = () => setBpm(+range.value)
      tap.addEventListener('pointerdown', e => { e.preventDefault(); judge(true) })
      const key = e => {
        if ((e.key === ' ' || e.key === 'Enter') && (e.currentTarget === track || e.target === tap)) { e.preventDefault(); if (!e.repeat) judge(true) }
      }
      track.addEventListener('keydown', key); tap.addEventListener('keydown', key)
      track.addEventListener('pointerdown', () => judge(true))

      setBpm(80); label(); place()
      const stopDemo = () => { if (script) { script = null; go(false) } }
      const unUse = watchUse(root, o, stopDemo)
      return {
        demo() {
          if (RM) return
          setBpm(80); p = -0.4; seenSlot = seenEnter = -9; armed = false
          slots.forEach(s => { s.fb.textContent = ''; s.s.removeAttribute('data-r') })
          // a learner tapping along: mostly on time, one late, one early
          script = [[0, 12], [2, -20], [3, 110], [5, 10], [6, -25], [7, 15], [8, 8], [10, -130], [11, 0], [13, 22], [14, -12], [15, -28]]
            .map(([k, ms]) => [k + ms * bpm / 30000, () => judge(false, k + ms * bpm / 30000)])
          script.push([15, () => { script = null; go(false) }])
          go(true)
        },
        stopDemo,
        pause() { loop.hold(true); freeze(root, true) },
        resume() { freeze(root, false); loop.hold(false) },
        destroy() { loop.end(); ro.disconnect(); unUse(); snd.close(); w.remove() }
      }
    }
  }
})()
