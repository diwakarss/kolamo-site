/* Kolamo landing page: the two SQL tools (query, joins) on one tiny query engine (no eval). */
(function () {
  'use strict'
  // Carla and Farid never ordered. Farid has no country (NULL). Order 107 belongs to customer 9, who does not exist.
  const CUS = { name: 'Customers', cols: ['CustomerID', 'Name', 'Country'], rows: [[1, 'Asha', 'India'], [2, 'Ben', 'UK'], [3, 'Carla', 'Spain'], [4, 'Dev', 'India'], [5, 'Elin', 'Sweden'], [6, 'Farid', null]] }
  const ORD = { name: 'Orders', cols: ['OrderID', 'CustomerID', 'Total'], rows: [[101, 1, 120], [102, 1, 45], [103, 2, 80], [104, 2, 30], [105, 4, 200], [106, 5, 60], [107, 9, 75]] }
  const DB = { customers: CUS, orders: ORD }

  /* ---------- engine ---------- */
  const E = (m) => { throw { sql: m } }
  const lc = (s) => s.toLowerCase()
  const KW = new Set('SELECT DISTINCT FROM WHERE ORDER BY ASC DESC INNER LEFT RIGHT FULL OUTER JOIN ON AS AND OR NOT IS NULL GROUP HAVING UNION TOP LIMIT'.split(' '))

  function lex(s) {
    const t = []
    let i = 0, m
    while (i < s.length) {
      const c = s[i], r = s.slice(i)
      if (/\s/.test(c)) { i++; continue }
      if (r.startsWith('--')) { i += (r.indexOf('\n') + 1 || r.length); continue }
      if (c === "'") {
        let j = i + 1, v = ''
        for (;; j++) {
          if (j >= s.length) E("Text is missing its closing quote (').")
          if (s[j] === "'") { if (s[j + 1] === "'") { v += "'"; j++ } else break } else v += s[j]
        }
        t.push({ k: 'str', v }); i = j + 1; continue
      }
      if ((m = /^\d+(\.\d+)?/.exec(r))) { t.push({ k: 'num', v: +m[0] }); i += m[0].length; continue }
      if ((m = /^[A-Za-z_]\w*/.exec(r))) { t.push({ k: 'id', v: m[0], u: m[0].toUpperCase() }); i += m[0].length; continue }
      if ((m = /^(<>|!=|<=|>=|[=<>(),.*;-])/.exec(r))) { t.push({ k: 'op', v: m[0] === '!=' ? '<>' : m[0] }); i += m[0].length; continue }
      E(`I don't know what to do with "${c}".`)
    }
    t.push({ k: 'end' })
    return t
  }

  function parse(src) {
    const T = lex(src)
    let i = 0, bare = null
    const pk = () => T[i], nx = () => T[i++]
    const isK = (w, o = pk()) => o.k === 'id' && o.u === w
    const eatK = (w) => (isK(w) ? (i++, true) : false)
    const eatO = (v) => (pk().k === 'op' && pk().v === v ? (i++, true) : false)
    const show = (o) => (o.k === 'end' ? 'the end of the query' : `"${o.k === 'str' ? "'" + o.v + "'" : o.v}"`)
    const needK = (w, hint = '') => { if (!eatK(w)) E(`Expected ${w}${hint} but found ${show(pk())}.`) }
    const needO = (v) => { if (!eatO(v)) E(`Expected "${v}" but found ${show(pk())}.`) }
    const name = (what) => { const o = pk(); if (o.k !== 'id' || KW.has(o.u)) E(`Expected ${what} but found ${show(o)}.`); i++; return o.v }
    const subq = () => E('Subqueries are not supported. A LEFT JOIN with IS NULL answers "who has none" too.')

    function prim() {
      const o = nx()
      if (o.k === 'num' || o.k === 'str') return { t: 'lit', v: o.v }
      if (o.k === 'op' && o.v === '-' && pk().k === 'num') return { t: 'lit', v: -nx().v }
      if (o.k === 'op' && o.v === '(') { if (isK('SELECT')) subq(); const e = expr(); needO(')'); return e }
      if (o.k === 'id') {
        if (o.u === 'NULL') return { t: 'lit', v: null }
        if (KW.has(o.u)) { i--; E(`Expected a column or a value but found ${o.u}.`) }
        if (pk().v === '(') E(`Functions like ${o.v}() are not available here.`)
        if (eatO('.')) return eatO('*') ? { t: 'star', q: o.v } : { t: 'col', q: o.v, n: name('a column name') }
        return { t: 'col', n: o.v }
      }
      i--
      return E(`Expected a column or a value but found ${show(o)}.`)
    }
    function cmpE() {
      const a = prim()
      if (eatK('IS')) { const ng = eatK('NOT'); needK('NULL'); return { t: 'isnull', a, ng } }
      const o = pk()
      if (o.k === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(o.v)) { i++; return { t: 'cmp', op: o.v, a, b: prim() } }
      return a
    }
    const notE = () => (eatK('NOT') ? { t: 'not', a: notE() } : cmpE())
    const andE = () => { let a = notE(); while (eatK('AND')) a = { t: 'and', a, b: notE() }; return a }
    function expr() { let a = andE(); while (eatK('OR')) a = { t: 'or', a, b: andE() }; return a }
    const alias = () => (eatK('AS') ? name('an alias') : pk().k === 'id' && !KW.has(pk().u) ? nx().v : null)
    const tref = () => {
      const n = name('a table name'), tb = DB[lc(n)]
      if (!tb) E(`I don't know a table called ${n}. Try Customers or Orders.`)
      return { tb, a: alias() || tb.name }
    }

    if (['INSERT', 'UPDATE', 'DELETE', 'DROP'].includes(pk().u)) E('This editor only reads data. Start with SELECT.')
    needK('SELECT')
    const q = { distinct: eatK('DISTINCT'), items: [], joins: [], order: [] }
    do {
      if (eatO('*')) { q.items.push({ star: true }); continue }
      const e = prim()
      if (e.t === 'star') { q.items.push({ star: true, q: e.q }); continue }
      const al = alias()
      if (al && !isK('FROM') && pk().k === 'id') bare = al
      q.items.push({ e, al })
    } while (eatO(','))
    if (!isK('FROM') && bare && pk().k === 'id') E(`I took "${bare}" as a nickname for a column. Did you mean FROM?`)
    needK('FROM', ' after the columns')
    q.from = tref()
    for (;;) {
      let kind = 'inner'
      if (isK('LEFT') || isK('RIGHT') || isK('FULL')) { kind = lc(nx().u); eatK('OUTER') } else if (!eatK('INNER') && !isK('JOIN')) break
      needK('JOIN')
      const t = tref()
      needK('ON', ` after JOIN ${t.tb.name} (say how the tables match)`)
      q.joins.push({ kind, t, on: expr() })
    }
    if (eatK('WHERE')) q.where = expr()
    if (eatK('ORDER')) {
      needK('BY')
      do { const e = prim(); q.order.push({ e, d: eatK('DESC') ? -1 : (eatK('ASC'), 1) }) } while (eatO(','))
    }
    eatO(';')
    if (pk().k !== 'end') E(KW.has(pk().u) ? `${pk().u} is not available in this editor. It handles SELECT, JOIN, WHERE and ORDER BY.` : `I didn't expect ${show(pk())} here.`)
    return q
  }

  const tbl = (ts, a) => ts.some((t) => lc(t.a) === lc(a)) || E(`There is no table or alias called ${a} here.`)
  function bind(e, ts) {
    if (!e) return
    if (e.t === 'col') {
      if (e.q) tbl(ts, e.q)
      const hits = []
      ts.forEach((t, ti) => {
        const ci = t.tb.cols.findIndex((c) => lc(c) === lc(e.n))
        if (ci >= 0 && (!e.q || lc(t.a) === lc(e.q))) hits.push([ti, ci])
      })
      if (!hits.length) E(`I can't find a column called ${e.n}. ` + ts.map((t) => `${t.tb.name} has ${t.tb.cols.join(', ')}`).join('; ') + '.')
      if (hits.length > 1) E(`${e.n} is in both tables. Write ${ts[hits[0][0]].a}.${e.n} or ${ts[hits[1][0]].a}.${e.n}.`)
      e.r = hits[0]; e.cn = ts[hits[0][0]].tb.cols[hits[0][1]]
      return
    }
    bind(e.a, ts); bind(e.b, ts)
  }

  function cmp(a, b) {
    if (a === null || b === null) return null
    if (typeof a !== typeof b) {
      const x = +a, y = +b
      if (isNaN(x) || isNaN(y)) E(`Can't compare ${a} with ${b}: one is text, one is a number.`)
      a = x; b = y
    } else if (typeof a === 'string') { a = lc(a); b = lc(b) }
    return a < b ? -1 : a > b ? 1 : 0
  }
  // three-valued logic: true, false, or null for unknown
  const bool = (v) => (v === null || typeof v === 'boolean' ? v : E('A condition was expected here, like Total > 50.'))
  const and3 = (a, b) => (a === false || b === false ? false : a === null || b === null ? null : true)
  const not3 = (a) => (a === null ? null : !a)

  function ev(e, cb) {
    const v = (x) => ev(x, cb)
    switch (e.t) {
      case 'lit': return e.v
      case 'col': { const r = cb[e.r[0]]; return r ? r[e.r[1]] : null }
      case 'not': return not3(bool(v(e.a)))
      case 'and': { const a = bool(v(e.a)); return a === false ? false : and3(a, bool(v(e.b))) }
      case 'or': { const a = bool(v(e.a)); return a === true ? true : not3(and3(not3(a), not3(bool(v(e.b))))) }
      case 'isnull': return (v(e.a) === null) !== e.ng
      default: {
        const c = cmp(v(e.a), v(e.b))
        return c === null ? null : { '=': c === 0, '<>': c !== 0, '<': c < 0, '>': c > 0, '<=': c <= 0, '>=': c >= 0 }[e.op]
      }
    }
  }

  function run(src) {
    try {
      if (!src.trim()) E('Type a query, then run it.')
      const q = parse(src)
      const ts = [q.from, ...q.joins.map((j) => j.t)]
      ts.forEach((t, k) => { if (ts.findIndex((u) => lc(u.a) === lc(t.a)) !== k) E(`The name ${t.a} is used twice. Give one table its own alias.`) })
      q.joins.forEach((j, k) => bind(j.on, ts.slice(0, k + 2)))
      bind(q.where, ts)
      const outs = []
      for (const it of q.items) {
        if (it.star) {
          if (it.q) tbl(ts, it.q)
          ts.forEach((t, ti) => { if (!it.q || lc(t.a) === lc(it.q)) t.tb.cols.forEach((c, ci) => outs.push({ n: c, e: { t: 'col', r: [ti, ci] } })) })
        } else { bind(it.e, ts); outs.push({ n: it.al || it.e.cn || '(no name)', e: it.e, al: it.al }) }
      }
      let rows = q.from.tb.rows.map((r) => [r])
      q.joins.forEach((j, k) => {
        const out = [], used = new Set()
        for (const cb of rows) {
          let hit = false
          j.t.tb.rows.forEach((r, ri) => { const c = [...cb, r]; if (bool(ev(j.on, c)) === true) { out.push(c); used.add(ri); hit = true } })
          if (!hit && (j.kind === 'left' || j.kind === 'full')) out.push([...cb, null])
        }
        if (j.kind === 'right' || j.kind === 'full') j.t.tb.rows.forEach((r, ri) => { if (!used.has(ri)) out.push([...Array(k + 1).fill(null), r]) })
        rows = out
      })
      if (q.where) rows = rows.filter((c) => bool(ev(q.where, c)) === true)
      const keys = q.order.map(({ e }) => {
        const h = e.t === 'col' && !e.q && outs.find((x) => x.al && lc(x.al) === lc(e.n))
        if (h) return h.e
        if (e.t === 'lit') E('ORDER BY needs a column.')
        bind(e, ts); return e
      })
      if (keys.length) {
        const dec = rows.map((c) => ({ c, k: keys.map((e) => ev(e, c)) }))
        dec.sort((x, y) => { // NULL sorts first, like SQL Server
          for (let z = 0; z < keys.length; z++) {
            const a = x.k[z], b = y.k[z], d = a === b ? 0 : a === null ? -1 : b === null ? 1 : cmp(a, b)
            if (d) return d * q.order[z].d
          }
          return 0
        })
        rows = dec.map((x) => x.c)
      }
      let res = rows.map((c) => outs.map((o) => ev(o.e, c)))
      if (q.distinct) { const seen = new Set(); res = res.filter((r) => { const k = JSON.stringify(r.map((x) => (typeof x === 'string' ? lc(x) : x))); return seen.has(k) ? false : (seen.add(k), true) }) }
      return { cols: outs.map((o) => o.n), rows: res }
    } catch (x) {
      if (x && x.sql) return { error: x.sql }
      throw x
    }
  }

  const WANT = ['Carla', 'Farid']
  const plural = (n) => `${n} row${n === 1 ? '' : 's'}`
  const list = (a) => a.map((v) => (v === null ? 'NULL' : v)).join(', ')
  // checks a result against the question "Which customers have never ordered?"
  function check(r) {
    let ci = r.cols.findIndex((c) => lc(c) === 'name')
    if (ci < 0 && r.cols.length === 1) ci = 0
    if (ci < 0) return { ok: false, msg: 'Include the customer Name column to check your answer.' }
    const got = r.rows.map((x) => x[ci])
    const miss = WANT.filter((w) => !got.includes(w)), extra = [...new Set(got.filter((g) => !WANT.includes(g)))]
    if (!miss.length && !extra.length) {
      return got.length === WANT.length ? { ok: true, msg: `Correct: ${plural(got.length)} match` } : { ok: false, msg: `Right customers, but ${plural(got.length)}. Each should appear once.` }
    }
    return { ok: false, msg: `${plural(got.length)}. ${miss.length ? `Missing: ${list(miss)}. ` : ''}${extra.length ? `Not expected: ${list(extra)}.` : ''}`.trim() }
  }

  /* ---------- shared bits ---------- */
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
  // a step runner that can be paused and cancelled: steps are [delayMs, fn]
  function seq() {
    let s = [], i = 0, tm = 0, t0 = 0, left = 0, paused = false, alive = false
    const arm = (ms) => { left = ms; t0 = performance.now(); if (!paused) tm = setTimeout(fire, ms) }
    function fire() { tm = 0; s[i++][1](); if (i < s.length) arm(s[i][0]); else alive = false }
    return {
      start(steps) { this.stop(); s = steps; i = 0; alive = true; arm(s[0][0]) },
      stop() { clearTimeout(tm); tm = 0; alive = false; s = [] },
      pause() { if (tm) { clearTimeout(tm); tm = 0; left -= performance.now() - t0 } paused = true },
      resume() { paused = false; if (alive && !tm) { t0 = performance.now(); tm = setTimeout(fire, Math.max(0, left)) } },
      get on() { return alive }
    }
  }
  function watchUse(root, onUse) {
    let used = false
    const f = () => { if (!used) { used = true; onUse && onUse() } }
    root.addEventListener('pointerdown', f, true); root.addEventListener('keydown', f, true)
    return () => { root.removeEventListener('pointerdown', f, true); root.removeEventListener('keydown', f, true) }
  }
  const box = (cls, html, root, reduced) => { const w = document.createElement('div'); w.className = cls + (reduced ? ' ' + cls + '-rm' : ''); w.innerHTML = html; root.append(w); return w }

  /* ---------- tool: query ---------- */
  const Q = 'SELECT c.Name\nFROM Customers c\nLEFT JOIN Orders o\n  ON o.CustomerID = c.CustomerID\nWHERE o.OrderID IS NULL'
  const KWS = /^(SELECT|DISTINCT|FROM|WHERE|ORDER|BY|ASC|DESC|INNER|LEFT|RIGHT|FULL|OUTER|JOIN|ON|AS|AND|OR|NOT|IS|NULL)$/i
  const hl = (s) => esc(s).replace(/(--[^\n]*)|('(?:[^']|'')*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)/g, (m, c, st, n, w) =>
    c ? `<i class="t-query-c">${c}</i>` : st || n ? `<i class="t-query-s">${m}</i>` : KWS.test(w) ? `<i class="t-query-k">${w}</i>` : m)

  function mountQuery(root, o) {
    const w = box('t-query-w', '<div class="t-query-l"><div class="t-query-q"><span>Which customers have never ordered?</span><button type="button" class="t-query-run">Run<kbd aria-hidden="true">Ctrl+Enter</kbd></button></div>' +
      '<div class="t-query-ed"><div class="t-query-gut" aria-hidden="true"></div><div class="t-query-cd"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" aria-label="SQL query"></textarea></div></div>' +
      '<p class="t-query-sch"><b>Customers</b> CustomerID, Name, Country<br><b>Orders</b> OrderID, CustomerID, Total</p></div>' +
      '<div class="t-query-r"><div class="t-query-st" role="status"></div><div class="t-query-tb"></div></div>', root, o.reduced)
    const $ = (s) => w.querySelector(s)
    const ta = $('textarea'), pre = $('pre'), gut = $('.t-query-gut'), st = $('.t-query-st'), tb = $('.t-query-tb'), btn = $('.t-query-run')
    const sq = seq()
    let typing = false, nl = 0

    function refresh() {
      pre.innerHTML = hl(ta.value) + (typing ? '<b class="t-query-cur"></b>' : '') + '\n'
      const n = Math.max(5, ta.value.split('\n').length)
      if (n !== nl) { nl = n; gut.textContent = Array.from({ length: n }, (_, k) => k + 1).join('\n') }
      sync()
    }
    function sync() { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; gut.style.transform = `translateY(${-ta.scrollTop}px)` }
    function show(res, anim) {
      const c = res.error ? { msg: res.error } : check(res)
      st.className = 't-query-st ' + (c.ok ? 't-query-ok' : 't-query-bad')
      st.innerHTML = `<span aria-hidden="true">${c.ok ? '✓' : '!'}</span>` + esc(c.msg)
      tb.classList.toggle('t-query-old', !!res.error)
      if (res.error) return
      const cell = (v) => (v === null ? '<td class="t-query-nu">NULL</td>' : `<td${typeof v === 'number' ? ' class="t-query-num"' : ''}>${esc(v)}</td>`)
      tb.innerHTML = `<table><thead><tr>${res.cols.map((x) => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${res.rows.map((r, k) => `<tr${anim ? ` class="t-query-a" style="--i:${k}"` : ''}>${r.map(cell).join('')}</tr>`).join('')}</tbody></table>`
    }
    const go = (anim) => show(run(ta.value), anim)
    const clickRun = () => go(!o.reduced)
    ta.addEventListener('input', refresh)
    ta.addEventListener('scroll', sync)
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); clickRun() } })
    btn.addEventListener('click', clickRun)
    const unuse = watchUse(root, o.onUse)
    ta.value = Q; refresh(); go(false)

    return {
      demo() {
        typing = true; ta.value = ''; st.className = 't-query-st'; st.textContent = ''; tb.innerHTML = ''; tb.classList.remove('t-query-old'); refresh()
        const steps = [[500, () => {}]]
        for (let k = 1; k <= Q.length; k++) steps.push([Q[k - 1] === '\n' ? 260 : 26, () => { ta.value = Q.slice(0, k); refresh() }])
        steps.push([450, () => { typing = false; refresh(); btn.classList.add('t-query-press') }])
        steps.push([260, () => { btn.classList.remove('t-query-press'); go(true) }])
        sq.start(steps)
      },
      stopDemo() { if (sq.on || typing) { sq.stop(); typing = false; ta.value = Q; refresh(); btn.classList.remove('t-query-press'); go(false) } },
      pause() { sq.pause(); w.classList.add('t-query-hold') }, resume() { sq.resume(); w.classList.remove('t-query-hold') },
      destroy() { sq.stop(); unuse(); w.remove() }
    }
  }

  /* ---------- tool: joins ---------- */
  const MODES = [['inner', 'Inner', 'Only rows that match on both sides'], ['left', 'Left', 'All customers, orders where they exist'], ['right', 'Right', 'All orders, customers where they exist'], ['full', 'Full', 'Everything, matched where possible']]
  // every row the full join can produce, in a stable order; each join type shows a subset of it
  const RES = []
  CUS.rows.forEach((c, ci) => { const os = ORD.rows.map((x, oi) => (x[1] === c[0] ? oi : -1)).filter((x) => x >= 0); if (os.length) os.forEach((oi) => RES.push({ c: ci, o: oi })); else RES.push({ c: ci, o: null }) })
  ORD.rows.forEach((x, oi) => { if (!CUS.rows.some((c) => c[0] === x[1])) RES.push({ c: null, o: oi }) })
  const INC = { inner: (r) => r.c !== null && r.o !== null, left: (r) => r.c !== null, right: (r) => r.o !== null, full: () => true }

  function mountJoins(root, o) {
    const nul = '<span class="t-joins-nu">NULL</span>'
    const opt = (label, inner) => `<div class="t-joins-r" role="option" aria-selected="false" tabindex="-1" aria-label="${label}">${inner}</div>`
    const w = box('t-joins-w', '<div class="t-joins-bar" role="radiogroup" aria-label="Join type">' + MODES.map((m) => `<button type="button" role="radio" class="t-joins-m" data-m="${m[0]}">${m[1]}</button>`).join('') + '</div>' +
      '<p class="t-joins-say" aria-live="polite"></p>' +
      '<div class="t-joins-tbs"><div class="t-joins-hd">Customers</div><div></div><div class="t-joins-hd t-joins-hdo">Orders</div>' +
      `<div class="t-joins-lc" role="listbox" aria-label="Customers">${CUS.rows.map((c) => opt(`Customer ${c[0]}, ${c[1]}`, `<span>${c[1]}</span><b>${c[0]}</b>`)).join('')}</div>` +
      '<div class="t-joins-g"><svg aria-hidden="true"></svg>' + RES.map((r, k) => (r.o === null ? `<div class="t-joins-st t-joins-sc" data-k="${k}" style="--i:${r.c}"><i></i><b>NULL</b></div>` : r.c === null ? `<div class="t-joins-st t-joins-so" data-k="${k}" style="--i:${r.o}"><b>NULL</b><i></i></div>` : '')).join('') + '</div>' +
      `<div class="t-joins-lo" role="listbox" aria-label="Orders">${ORD.rows.map((x) => opt(`Order ${x[0]}, customer ${x[1]}, total ${x[2]}`, `<b>${x[1]}</b><span>${x[0]}</span><em>${x[2]}</em>`)).join('')}</div></div>` +
      '<div class="t-joins-rs"><div class="t-joins-li t-joins-rh"><span>Name</span><span>Order</span><span>Total</span></div><ul class="t-joins-res">' +
      RES.map((r) => { const c = r.c === null ? null : CUS.rows[r.c], x = r.o === null ? null : ORD.rows[r.o]; return `<li class="t-joins-li" style="--dx:${r.o === null ? '-18px' : r.c === null ? '18px' : '0px'}"><span>${c ? c[1] : nul}</span><span>${x ? x[0] : nul}</span><span>${x ? x[2] : nul}</span></li>` }).join('') + '</ul></div>', root, o.reduced)
    const $ = (s) => w.querySelector(s), $$ = (s) => [...w.querySelectorAll(s)]
    const btns = $$('.t-joins-m'), say = $('.t-joins-say'), svg = $('svg'), gut = $('.t-joins-g')
    const rowsC = $$('.t-joins-lc .t-joins-r'), rowsO = $$('.t-joins-lo .t-joins-r'), lis = $$('.t-joins-res li'), stubs = $$('.t-joins-st')
    const paths = []
    RES.forEach((r, k) => { if (r.c !== null && r.o !== null) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.dataset.k = k; svg.append(p); paths.push(p) } })
    const sq = seq()
    let mode = 'full', hv = null, RH = 26, RR = 26, narrow = false, pos = [], demoOn = false

    function lines(anim) {
      const W = gut.clientWidth || 60
      svg.setAttribute('width', W); svg.setAttribute('height', ORD.rows.length * RH)
      paths.forEach((p, j) => {
        const r = RES[+p.dataset.k], y1 = (r.c + 0.5) * RH, y2 = (r.o + 0.5) * RH
        p.setAttribute('d', `M0 ${y1}C${W / 2} ${y1} ${W / 2} ${y2} ${W} ${y2}`)
        const L = p.getTotalLength() || 80
        p.style.strokeDasharray = L
        if (anim) { p.style.transition = 'none'; p.style.strokeDashoffset = L } else p.style.strokeDashoffset = 0
        p.style.setProperty('--dl', j * 90 + 'ms')
      })
      if (anim) { svg.getBoundingClientRect(); paths.forEach((p) => { p.style.transition = ''; p.style.strokeDashoffset = 0 }) }
    }
    const place = () => lis.forEach((li, k) => { const p = pos[k]; li.style.setProperty('--c', narrow && p >= 5 ? 1 : 0); li.style.setProperty('--y', narrow ? p % 5 : p) })
    function hi() {
      const rel = new Set(), pc = new Set(), po = new Set()
      if (hv) RES.forEach((r, k) => { if ((hv.s === 'c' ? r.c === hv.i : r.o === hv.i) && INC[mode](r)) { rel.add(k); if (r.c !== null) pc.add(r.c); if (r.o !== null) po.add(r.o) } })
      const mark = (el, k) => { el.classList.toggle('on', rel.has(k)); el.classList.toggle('dim', !!hv && !rel.has(k)) }
      lis.forEach(mark); paths.forEach((p) => mark(p, +p.dataset.k)); stubs.forEach((s) => mark(s, +s.dataset.k))
      ;[[rowsC, pc, 'c'], [rowsO, po, 'o']].forEach(([rows, set, s]) => rows.forEach((e, i) => { e.classList.toggle('pal', !!hv && set.has(i)); e.classList.toggle('hov', !!hv && hv.s === s && hv.i === i) }))
    }
    function paint() {
      const inc = RES.map(INC[mode]), kc = new Set(), ko = new Set()
      let rank = 0
      lis.forEach((li, k) => { pos[k] = inc[k] ? rank++ : k; li.classList.toggle('gone', !inc[k]); li.setAttribute('aria-hidden', !inc[k]) })
      RES.forEach((r, k) => { if (inc[k]) { kc.add(r.c); ko.add(r.o) } })
      rowsC.forEach((e, i) => e.classList.toggle('drop', !kc.has(i))); rowsO.forEach((e, i) => e.classList.toggle('drop', !ko.has(i)))
      stubs.forEach((s) => s.classList.toggle('off', !inc[+s.dataset.k]))
      say.innerHTML = `<b>${rank} rows.</b> ${MODES.find((x) => x[0] === mode)[2]}`
      btns.forEach((b) => { const on = b.dataset.m === mode; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1 })
      place(); hi()
    }
    const setMode = (m) => { mode = m; paint() }
    const setHv = (v) => { hv = v; hi() }

    btns.forEach((b, i) => {
      b.addEventListener('click', () => setMode(b.dataset.m))
      b.addEventListener('keydown', (e) => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
        if (!d) return
        e.preventDefault(); const n = btns[(i + d + 4) % 4]; setMode(n.dataset.m); n.focus()
      })
    })
    ;[[rowsC, 'c'], [rowsO, 'o']].forEach(([rows, s]) => {
      rows.forEach((el, i) => {
        el.addEventListener('pointerenter', () => setHv({ s, i }))
        el.addEventListener('pointerleave', () => setHv(null))
        el.addEventListener('focus', () => { rows.forEach((x) => (x.tabIndex = -1)); el.tabIndex = 0; setHv({ s, i }) })
        el.addEventListener('blur', () => setHv(null))
        el.addEventListener('keydown', (e) => {
          const n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: rows.length - 1 }[e.key]
          if (n === undefined) return
          e.preventDefault(); if (rows[n]) rows[n].focus()
        })
      })
      rows[0].tabIndex = 0
    })

    function size() {
      const H = root.clientHeight || 400
      narrow = (root.clientWidth || 600) < 480
      w.classList.toggle('t-joins-n', narrow)
      if (narrow) RH = RR = Math.max(22, Math.min(30, Math.floor((H - 138) / 12)))
      else { RH = Math.max(24, Math.min(36, Math.floor((H - 106) / 7))); RR = Math.max(22, Math.min(36, Math.floor((H - 46) / 10))) }
      w.style.setProperty('--rh', RH + 'px'); w.style.setProperty('--rr', RR + 'px')
      place(); lines(false)
    }
    const ro = new ResizeObserver(size)
    ro.observe(root)
    const unuse = watchUse(root, o.onUse)
    size(); paint()

    return {
      demo() {
        demoOn = true; setHv(null); setMode('inner'); lines(!o.reduced)
        sq.start([[1100, () => setHv({ s: 'c', i: 0 })], [950, () => { setHv(null); setMode('left') }], [1500, () => setMode('right')], [1500, () => setMode('full')], [1400, () => setHv({ s: 'c', i: 2 })], [1100, () => { setHv(null); demoOn = false }]])
      },
      stopDemo() { if (demoOn) { sq.stop(); demoOn = false; setHv(null) } },
      pause() { sq.pause(); w.classList.add('t-joins-hold') }, resume() { sq.resume(); w.classList.remove('t-joins-hold') },
      destroy() { sq.stop(); ro.disconnect(); unuse(); w.remove() }
    }
  }

  const T = (window.TOOLS = window.TOOLS || {})
  T.query = { mount: mountQuery, engine: { run, check } }
  T.joins = { mount: mountJoins }
})()
