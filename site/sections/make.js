/* make: the brief, the machine's drafted outline, and the learner's own edits on it (pencil over print). */
;(window.SECTIONS ||= {}).make = (() => {
  const ROW = 40, MOD = 46
  const E = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  // What the learner writes, and the edits they make on the draft. Indices point into the pack's own lessons (from packs.js).
  // Built-in packs (kolam, sql) are read only in the app: the learner duplicates, edits the copy, and asks Studio to extend it.
  const BRIEFS = {
    guitar: { brief: 'I know a few open chords, but my changes are slow. I want to get through a whole song without stopping. I can practise for twenty minutes a day.', level: 1, goal: 'Skill', pasted: 'Pasted: practice sheet from my teacher',
      strike: [0, 0], up: [1, 1], rename: [2, 1, 'Playing a whole song'], add: [2, 'Playing along with a recording'] },
    sourdough: { brief: 'My starter bubbles and I have never baked a loaf. I will follow one recipe in a Dutch oven, and I want to know why a loaf goes wrong.', level: 0, goal: 'Skill', pasted: 'Pasted: my bake log',
      strike: [0, 1], rename: [1, 4, 'Scoring and baking in a Dutch oven'], add: [2, 'Why my loaf came out flat'] },
    kolam: { built: 1, brief: 'I have the first patterns. Add a module on bigger kolams for a festival morning, built from loops and symmetry.', level: 1, goal: 'General', pasted: '',
      ext: ['Kolams for a festival morning', ['Planning a bigger grid', 'Joining small patterns', 'Drawing it at full size']],
      strike: [0, 0], up: [3, 2], rename: [2, 1, 'Draw one for the front step'] },
    sql: { built: 1, brief: 'I can write a SELECT. Add a module on aggregates, because the support tickets I read all use GROUP BY.', level: 1, goal: 'Interview', pasted: 'Pasted: a job advert',
      ext: ['Aggregates', ['GROUP BY and COUNT', 'HAVING', 'Aggregates over a join']],
      strike: [0, 2], up: [1, 2], rename: [1, 1, 'Filtering groups with HAVING'], add: [1, 'Counting tickets per customer'] }
  }
  const LEVELS = ['New to it', 'Know some', 'Experienced']
  const T = { copy: 1100, rows: 1450, up: 1900, strike: 2450, ren: 2950, renEnd: 3600, add: 3850, write: 4400, per: 450 }
  const DL = [
    ['Your AI', 'Uses your own Claude, through Claude Code or an API key, or a local Ollama model.'],
    ['No AI', 'Built-in packs, your own writing and everything you can mark yourself still work.'],
    ['Your files', 'Packs, notes and progress are plain files in one folder on your computer.'],
    ['Share', 'Export a pack as one file. Private notes are never in it.']
  ]
  const W = { strike: 'M1 6 C12 3 22 8 34 5 S58 3 68 7 S90 4 99 5.5', under: 'M1 7 C14 4.5 26 8.5 40 6.5 S72 5 99 7.5', loop: 'M3 7 C30 2 70 3 97 5 C100 12 99 20 97 25 C70 29 30 27 4 26 C0 20 1 12 6 4' }
  const mk = (cls, d, h) => `<svg class="s-make-mk ${cls}" data-d="${d}" data-h="${h || 10}" aria-hidden="true"><path pathLength="1"/></svg>`
  // template paths are drawn on a 100 x h grid; scale them to the real pixel size so the pen keeps one thickness
  const fit = (svg) => {
    const w = Math.max(10, svg.getBoundingClientRect().width), h = +svg.dataset.h, hh = svg.getBoundingClientRect().height || h
    svg.setAttribute('viewBox', `0 0 ${w} ${hh}`)
    svg.firstChild.setAttribute('d', svg.dataset.d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => (x * w / 100).toFixed(1) + ' ' + (y * hh / h).toFixed(1)))
  }

  function mount(root, opts) {
    const reduced = !!opts.reduced
    let spec, data, rows = [], mods = [], vis = new Map(), raf = 0, t0 = 0, el = 0, paused = false, playing = false, dead = false, last = {}
    root.classList.add('s-make')
    root.innerHTML = `<div class="s-make-in">
      <div class="s-make-brief"><div class="s-make-h"><span class="s-make-lab" data-l="lab"></span></div>
        <p class="s-make-text" data-l="text"></p>
        <p class="s-make-pasted" data-l="pasted"></p>
        <div class="s-make-opts"><div class="s-make-seg" role="group" aria-label="Current level" data-l="level"></div><span class="s-make-goal" data-l="goal"></span></div>
      </div>
      <div class="s-make-outline"><div class="s-make-h s-make-oh">
        <span class="s-make-lab">Outline</span>
        <span class="s-make-who"><span class="s-make-w1" data-l="w1"></span><span class="s-make-w2" data-l="w2"></span></span></div>
        <div class="s-make-list" data-l="list"></div>
        <div class="s-make-foot"><span data-l="count"></span><span class="s-make-key"><svg viewBox="0 0 26 8" aria-hidden="true"><path d="M1 5C6 1 11 7 15 4S22 3 25 4"/></svg>Your changes are in yellow. Struck lessons are left out when it writes.</span></div>
      </div>
      <dl class="s-make-dl">${DL.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>`
    const $ = (n) => root.querySelector(`[data-l="${n}"]`)
    const list = $('list')

    function build(id) {
      spec = BRIEFS[id]
      const pk = PACKS.find((p) => p.id === id)
      mods = pk.mods.map(([t, ls]) => ({ t, ls: [...ls], ext: 0 }))
      if (spec.ext) mods.push({ t: spec.ext[0], ls: [...spec.ext[1]], ext: 1 })
      rows = []
      mods.forEach((m, mi) => {
        m.id = 'm' + mi
        m.ids = m.ls.map((_, li) => mi + '.' + li)
        rows.push({ id: m.id, mod: 1, mi, text: m.t })
        m.ls.forEach((t, li) => rows.push({ id: mi + '.' + li, mi, li, text: t }))
      })
      if (spec.add) { m(spec.add[0]).addId = spec.add[0] + '.add'; rows.push({ id: spec.add[0] + '.add', mi: spec.add[0], text: spec.add[1], add: 1 }) }
      const sk = spec.strike && spec.strike.join('.'), rn = spec.rename && spec.rename[0] + '.' + spec.rename[1]
      rows.forEach((r) => (r.base = r.id === sk, r.ren = r.id === rn ? spec.rename[2] : ''))
      vis = new Map(); last = {}
      list.innerHTML = rows.map((r) => r.mod
        ? `<div class="s-make-row s-make-mod" data-id="${r.id}"><span class="s-make-t">${E(r.text)}</span><span class="s-make-st" data-st></span></div>`
        : `<button type="button" class="s-make-row s-make-les${r.add ? ' is-add' : ''}" data-id="${r.id}" aria-pressed="false"><i class="s-make-dot"></i><span class="s-make-t"><span class="s-make-tx">${E(r.text)}</span>${mk('s-make-strike', W.strike)}${r.ren ? mk('s-make-under', W.under) : ''}${r.add ? mk('s-make-loop', W.loop, 30) : ''}</span><span class="sr" data-sr></span></button>`).join('') +
        '<svg class="s-make-arc" aria-hidden="true"><path pathLength="1"/><path class="s-make-ah" d=""/></svg>'
      list.querySelectorAll('.s-make-les').forEach((b) => b.addEventListener('click', () => { if (playing) finish(); const r = rows.find((x) => x.id === b.dataset.id); vis.set(r.id, !eff(r)); last = {}; render(el) }))
      const total = layout(true)
      list.style.height = total + 'px'
      fitAll()
      $('lab').textContent = spec.built ? 'Ask for more' : 'Brief'
      const t = $('text'), p = $('pasted'); p.textContent = spec.pasted; p.hidden = !spec.pasted
      $('level').innerHTML = LEVELS.map((l, i) => `<span class="${i === spec.level ? 'is-on' : ''}" ${i === spec.level ? 'aria-current="true"' : ''}>${l}</span>`).join('')
      $('goal').innerHTML = 'Goal <b>' + spec.goal + '</b>'
      $('w1').innerHTML = spec.built ? '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>Built in, read only <b class="s-make-pb">Duplicate to edit</b>' : 'Drafted by your AI'
      $('w2').textContent = spec.built ? 'Your copy' : ''
      root.querySelector('.s-make-who').classList.toggle('is-b', !!spec.built)
    }
    const m = (i) => mods[i]
    const fitAll = () => list.querySelectorAll('.s-make-mk').forEach(fit)
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => fitAll()) : null
    ro && ro.observe(list)
    document.fonts && document.fonts.ready.then(() => !dead && fitAll())
    const eff = (r) => (vis.has(r.id) ? vis.get(r.id) : r.base && state.strike)
    let state = {}

    // y of every row for the current order; `all` reserves room for everything
    function layout(all) {
      let y = 0
      const ys = {}
      mods.forEach((md) => {
        ys[md.id] = y; y += MOD
        let ids = md.ids.slice()
        if (spec.up && spec.up[0] === mods.indexOf(md) && (all || state.up)) { const k = spec.up[1]; [ids[k - 1], ids[k]] = [ids[k], ids[k - 1]] }
        if (md.addId && (all || state.add)) ids.push(md.addId)
        ids.forEach((id) => { ys[id] = y; y += ROW })
      })
      layout.ys = ys
      return y
    }

    function stateAt(t) {
      return { type: Math.min(1, t / 1300), copy: t >= T.copy, rows: t < T.rows ? 0 : Math.floor((t - T.rows) / 36) + 1, up: t >= T.up, strike: t >= T.strike,
        ren: t < T.ren ? 0 : t >= T.renEnd ? 2 : 1, rc: Math.max(0, Math.min(1, (t - T.ren) / (T.renEnd - T.ren))), add: t >= T.add,
        write: (i) => (t < T.write + i * T.per ? 0 : t >= T.write + (i + 1) * T.per ? 3 : t < T.write + i * T.per + T.per / 2 ? 1 : 2) }
    }

    function render(t) {
      state = stateAt(t)
      const s = state
      const full = spec.brief, nChars = Math.round(full.length * s.type)
      if (last.n !== nChars) { $('text').innerHTML = E(full.slice(0, nChars)) + '<span class="s-make-rest">' + E(full.slice(nChars)) + '</span>'; last.n = nChars }
      const root1 = root.querySelector('.s-make-who'); root1.classList.toggle('is-copy', s.copy)
      layout(false)
      let lessons = 0, mc = 0, ri = 0
      mods.forEach((x) => (x.w = 0))
      rows.forEach((r) => {
        const e = list.querySelector(`[data-id="${r.id}"]`)
        const idx = ri++
        const isExtMod = r.mod && mods[r.mi].ext, built = spec.built && !(r.mod ? isExtMod : mods[r.mi].ext)
        const on = r.add ? s.add : s.rows > idx
        e.classList.toggle('is-on', on)
        e.style.transform = `translateY(${layout.ys[r.id]}px)`
        if (on) r.mod ? mc++ : eff(r) || lessons++
        if (r.mod) {
          const w = built ? 3 : s.write(r.mi - (spec.built ? mods.findIndex((q) => q.ext) : 0))
          const st = e.querySelector('[data-st]')
          const txt = w === 3 ? 'Written' : w === 2 ? 'Practice items' : w === 1 ? 'Lessons' : ''
          if (st.dataset.w !== txt) { st.dataset.w = txt; st.className = 's-make-st' + (w === 3 ? ' is-done' : w ? ' is-run' : ''); st.innerHTML = txt ? (w === 3 ? '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.6 2.6L10 3.4"/></svg>' : '<i></i>') + txt : '' }
          mods[r.mi].w = w
        } else {
          const strike = on && !!eff(r)
          e.classList.toggle('is-struck', strike); e.setAttribute('aria-pressed', strike)
          e.querySelector('[data-sr]').textContent = strike ? ' (removed)' : ''
          const mdw = mods[r.mi].w == null ? 0 : mods[r.mi].w
          e.classList.toggle('is-written', mdw === 3 || !!(spec.built && !mods[r.mi].ext))
          if (r.ren) {
            const tx = e.querySelector('.s-make-tx'), n = s.ren === 2 ? r.ren.length : s.ren === 1 ? Math.round(r.ren.length * s.rc) : 0
            const str = s.ren ? r.ren.slice(0, n) : r.text
            if (e.dataset.rt !== str + s.ren) { e.dataset.rt = str + s.ren; tx.textContent = str; tx.insertAdjacentHTML('beforeend', s.ren === 1 ? '<i class="s-make-caret"></i>' : ''); if (s.ren === 2) fitAll() }
            e.classList.toggle('is-editing', s.ren === 1); e.classList.toggle('is-renamed', s.ren === 2)
          }
        }
      })
      // Arc in the gutter for the moved row
      const arc = list.querySelector('.s-make-arc'), ps = arc.querySelectorAll('path')
      if (spec.up && s.up) {
        const k = spec.up[1], a = spec.up[0] + '.' + k, b = spec.up[0] + '.' + (k - 1)
        // old position of the moved row = where its neighbour sits now; new = its own y
        const yNew = layout.ys[a] + ROW / 2, yOld = layout.ys[b] + ROW / 2
        const d = `M24 ${yOld} C-2 ${yOld} -2 ${yNew + 5} 21 ${yNew + 3}`
        ps[0].setAttribute('d', d); ps[1].setAttribute('d', `M14 ${yNew - 2} L22 ${yNew + 3} L13 ${yNew + 8}`)
      }
      arc.classList.toggle('is-on', !!(spec.up && s.up))
      // totals
      const cnt = `${mc} ${mc === 1 ? 'module' : 'modules'}, ${lessons} lessons`
      if (last.c !== cnt) { $('count').textContent = cnt; last.c = cnt }
      root.classList.toggle('is-wrote', mods.every((x) => x.w === 3 || !!(spec.built && !x.ext)))
    }

    function tick(now) {
      if (dead || paused || !playing) return
      el = now - t0
      if (el >= 6000) return finish()
      render(el); raf = requestAnimationFrame(tick)
    }
    function show(id) { cancelAnimationFrame(raf); playing = false; build(id); root.classList.toggle('is-reduced', reduced); el = reduced ? 1e9 : 0; render(el); root.dataset.pack = id }
    function play() {
      if (reduced) return finish()
      cancelAnimationFrame(raf); vis = new Map(); last = {}; el = 0; playing = true; paused = false; t0 = performance.now()
      root.classList.add('is-playing'); render(0); raf = requestAnimationFrame(tick)
    }
    function finish() { cancelAnimationFrame(raf); playing = false; el = 1e9; root.classList.remove('is-playing'); last = {}; render(el) }
    const pause = () => { if (playing && !paused) { paused = true; cancelAnimationFrame(raf); el = performance.now() - t0 } }
    const resume = () => { if (playing && paused) { paused = false; t0 = performance.now() - el; raf = requestAnimationFrame(tick) } }
    const destroy = () => { dead = true; ro && ro.disconnect(); cancelAnimationFrame(raf); root.innerHTML = ''; root.classList.remove('s-make') }
    return { show, play, finish, pause, resume, destroy }
  }
  return { mount }
})()
